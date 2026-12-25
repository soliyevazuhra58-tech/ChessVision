import type { DetectionRect, DetectionResult, SquareSample } from '../types/chess';

/**
 * Real HTML5 Canvas pixel-level chessboard grid detector.
 *
 * Pipeline:
 * 1. Downscale frame while preserving aspect ratio for fast local analysis.
 * 2. Convert RGB pixels to BT.601 grayscale luminance.
 * 3. Compute horizontal & vertical edge gradients (Sobel-style central difference).
 * 4. Scan candidate square bounding boxes across multiple scales & positions to find
 *    a region with 8x8 periodic grid edges and strong alternating checkerboard polarity.
 * 5. Compute an honest confidence percentage directly from measured periodicity,
 *    alternating contrast, and aspect ratio. Never fabricates piece recognition.
 */
export function detectChessboardFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  confidenceThreshold = 62
): DetectionResult {
  const start = performance.now();
  const maxDim = 480;
  const origW = sourceCanvas.width;
  const origH = sourceCanvas.height;

  if (origW < 64 || origH < 64) {
    return {
      detected: false,
      confidence: 0,
      rect: null,
      edgeAlignmentScore: 0,
      checkerboardScore: 0,
      aspectRatioScore: 0,
      contrastRatio: 0,
      imageWidth: origW,
      imageHeight: origH,
      processingMs: Math.round(performance.now() - start),
      squares: [],
      message: 'No chessboard found. Please open a chessboard.',
      pieceModelAvailable: false,
      notes: ['Image resolution too low for 8x8 grid detection.'],
    };
  }

  const scale = Math.min(1, maxDim / Math.max(origW, origH));
  const w = Math.max(64, Math.round(origW * scale));
  const h = Math.max(64, Math.round(origH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d');
  if (!ctx) {
    return {
      detected: false,
      confidence: 0,
      rect: null,
      edgeAlignmentScore: 0,
      checkerboardScore: 0,
      aspectRatioScore: 0,
      contrastRatio: 0,
      imageWidth: origW,
      imageHeight: origH,
      processingMs: Math.round(performance.now() - start),
      squares: [],
      message: 'No chessboard found. Please open a chessboard.',
      pieceModelAvailable: false,
      notes: ['Unable to initialize 2D canvas context.'],
    };
  }

  ctx.drawImage(sourceCanvas, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  // Grayscale luminance buffer
  const luma = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    luma[i] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
  }

  // Sobel-style directional gradient buffers
  const gx = new Float32Array(w * h);
  const gy = new Float32Array(w * h);
  const rowEdge = new Float32Array(h);
  const colEdge = new Float32Array(w);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const dx = Math.abs(luma[idx + 1] - luma[idx - 1]);
      const dy = Math.abs(luma[idx + w] - luma[idx - w]);
      gx[idx] = dx;
      gy[idx] = dy;
      colEdge[x] += dx;
      rowEdge[y] += dy;
    }
  }

  // Normalize projections
  const maxCol = Math.max(...colEdge, 1);
  const maxRow = Math.max(...rowEdge, 1);
  for (let x = 0; x < w; x++) colEdge[x] /= maxCol;
  for (let y = 0; y < h; y++) rowEdge[y] /= maxRow;

  // Locate candidate strong grid peaks along X and Y by finding contiguous high-edge spans
  function findBoardSpan(profile: Float32Array): [number, number] {
    const n = profile.length;
    const mean = profile.reduce((a, b) => a + b, 0) / n;
    const thresh = Math.max(0.22, mean * 1.15);
    let bestStart = 0;
    let bestEnd = n - 1;
    let bestScore = -1;

    // Test candidate window sizes from 35% to 100% of dimension
    for (let frac = 0.98; frac >= 0.35; frac -= 0.04) {
      const len = Math.floor(n * frac);
      if (len < 64) continue;
      const step = Math.max(4, Math.floor((n - len) / 14));
      for (let s = 0; s <= n - len; s += step) {
        const e = s + len;
        let periodicity = 0;
        let offPeak = 0;
        for (let k = 0; k <= 8; k++) {
          const p = Math.min(n - 1, Math.round(s + (len * k) / 8));
          const localPeak = Math.max(
            profile[Math.max(0, p - 2)],
            profile[Math.max(0, p - 1)],
            profile[p],
            profile[Math.min(n - 1, p + 1)],
            profile[Math.min(n - 1, p + 2)]
          );
          periodicity += localPeak >= thresh * 0.65 ? localPeak : localPeak * 0.25;
          if (k < 8) {
            const mid = Math.min(n - 1, Math.round(s + (len * (k + 0.5)) / 8));
            offPeak += profile[mid];
          }
        }
        const score = periodicity / 9 - (offPeak / 8) * 0.55;
        if (score > bestScore) {
          bestScore = score;
          bestStart = s;
          bestEnd = e;
        }
      }
    }
    return [bestStart, bestEnd];
  }

  // Also test full square centered crop and edge-projection crop
  const [x1, x2] = findBoardSpan(colEdge);
  const [y1, y2] = findBoardSpan(rowEdge);

  const candidates: DetectionRect[] = [
    { x: x1, y: y1, width: Math.max(64, x2 - x1), height: Math.max(64, y2 - y1) },
  ];

  // Add full-frame square candidate (for clean tightly cropped board screenshots)
  const minSide = Math.min(w, h);
  candidates.push({
    x: Math.round((w - minSide) / 2),
    y: Math.round((h - minSide) / 2),
    width: minSide,
    height: minSide,
  });

  // Add slightly inset full-frame square candidates
  for (const inset of [0.04, 0.08, 0.14]) {
    const s = Math.round(minSide * (1 - inset * 2));
    if (s >= 64) {
      candidates.push({
        x: Math.round((w - s) / 2),
        y: Math.round((h - s) / 2),
        width: s,
        height: s,
      });
    }
  }

  // Also check top/bottom aligned squares for mobile screenshots
  if (h > w * 1.15) {
    for (const frac of [0.22, 0.35, 0.5]) {
      const yStart = Math.round((h - w) * frac);
      candidates.push({ x: 0, y: yStart, width: w, height: w });
      const insetW = Math.round(w * 0.92);
      candidates.push({
        x: Math.round((w - insetW) / 2),
        y: yStart,
        width: insetW,
        height: insetW,
      });
    }
  }

  // Score each candidate rect against actual 8x8 checkerboard structure
  function evaluateRect(rect: DetectionRect) {
    const cellW = rect.width / 8;
    const cellH = rect.height / 8;
    if (cellW < 7 || cellH < 7) return { total: 0, checker: 0, edge: 0, aspect: 0, contrast: 0, squares: [] as SquareSample[] };

    const cellMeans: number[][] = [];
    const cellStds: number[][] = [];

    for (let r = 0; r < 8; r++) {
      const rowMeans: number[] = [];
      const rowStds: number[] = [];
      for (let c = 0; c < 8; c++) {
        // Sample inner border ring (avoiding pieces sitting in exact center)
        const sx = Math.floor(rect.x + c * cellW + cellW * 0.12);
        const ex = Math.floor(rect.x + (c + 1) * cellW - cellW * 0.12);
        const sy = Math.floor(rect.y + r * cellH + cellH * 0.12);
        const ey = Math.floor(rect.y + (r + 1) * cellH - cellH * 0.12);

        const samples: number[] = [];
        for (let py = sy; py < ey; py += 2) {
          for (let px = sx; px < ex; px += 2) {
            if (px < 0 || px >= w || py < 0 || py >= h) continue;
            const relX = (px - sx) / Math.max(1, ex - sx);
            const relY = (py - sy) / Math.max(1, ey - sy);
            // Prefer outer ring of each cell so chess pieces in center don't distort square brightness
            if (relX > 0.25 && relX < 0.75 && relY > 0.25 && relY < 0.75) continue;
            samples.push(luma[py * w + px]);
          }
        }
        // Fallback to all pixels if cell is small
        if (samples.length < 4) {
          for (let py = sy; py < ey; py++) {
            for (let px = sx; px < ex; px++) {
              if (px >= 0 && px < w && py >= 0 && py < h) samples.push(luma[py * w + px]);
            }
          }
        }
        const mean = samples.reduce((a, b) => a + b, 0) / Math.max(1, samples.length);
        const variance = samples.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, samples.length);
        rowMeans.push(mean);
        rowStds.push(Math.sqrt(variance));
      }
      cellMeans.push(rowMeans);
      cellStds.push(rowStds);
    }

    // Separate parity groups: (r+c)%2 === 0 vs === 1
    const evenVals: number[] = [];
    const oddVals: number[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 0) evenVals.push(cellMeans[r][c]);
        else oddVals.push(cellMeans[r][c]);
      }
    }
    const evenMean = evenVals.reduce((a, b) => a + b, 0) / evenVals.length;
    const oddMean = oddVals.reduce((a, b) => a + b, 0) / oddVals.length;
    const evenIsLight = evenMean >= oddMean;
    const lightMean = Math.max(evenMean, oddMean);
    const darkMean = Math.min(evenMean, oddMean);
    const contrast = lightMean - darkMean;
    const midpoint = (lightMean + darkMean) / 2;

    let polarityMatches = 0;
    const squares: SquareSample[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const expectedLight = ((r + c) % 2 === 0) === evenIsLight;
        const m = cellMeans[r][c];
        const matches = expectedLight ? m >= midpoint - contrast * 0.12 : m <= midpoint + contrast * 0.12;
        if (matches) polarityMatches++;
        squares.push({
          row: r,
          col: c,
          meanLuma: Math.round(m),
          stdLuma: Math.round(cellStds[r][c]),
          expectedLight,
          matchesPolarity: matches,
        });
      }
    }

    // Also measure internal edge alignment strictly along the 7 internal vertical & horizontal grid lines
    let gridEdgeSum = 0;
    let interiorEdgeSum = 0;
    let gridCount = 0;
    let interiorCount = 0;

    for (let k = 1; k < 8; k++) {
      const gxLine = Math.round(rect.x + k * cellW);
      const gyLine = Math.round(rect.y + k * cellH);
      for (let y = Math.floor(rect.y); y < Math.floor(rect.y + rect.height); y += 2) {
        if (gxLine > 1 && gxLine < w - 1 && y > 0 && y < h - 1) {
          gridEdgeSum += Math.max(gx[y * w + gxLine], gx[y * w + gxLine - 1], gx[y * w + gxLine + 1]);
          gridCount++;
        }
      }
      for (let x = Math.floor(rect.x); x < Math.floor(rect.x + rect.width); x += 2) {
        if (gyLine > 1 && gyLine < h - 1 && x > 0 && x < w - 1) {
          gridEdgeSum += Math.max(gy[gyLine * w + x], gy[(gyLine - 1) * w + x], gy[(gyLine + 1) * w + x]);
          gridCount++;
        }
      }
      // Mid-cell baseline
      const midX = Math.round(rect.x + (k - 0.5) * cellW);
      const midY = Math.round(rect.y + (k - 0.5) * cellH);
      for (let y = Math.floor(rect.y); y < Math.floor(rect.y + rect.height); y += 4) {
        if (midX > 1 && midX < w - 1 && y > 0 && y < h - 1) {
          interiorEdgeSum += gx[y * w + midX];
          interiorCount++;
        }
      }
      for (let x = Math.floor(rect.x); x < Math.floor(rect.x + rect.width); x += 4) {
        if (midY > 1 && midY < h - 1 && x > 0 && x < w - 1) {
          interiorEdgeSum += gy[midY * w + x];
          interiorCount++;
        }
      }
    }

    const avgGridEdge = gridEdgeSum / Math.max(1, gridCount);
    const avgInteriorEdge = interiorEdgeSum / Math.max(1, interiorCount);
    const edgeRatio = avgGridEdge / Math.max(1.5, avgInteriorEdge);
    const edgeScore = Math.max(0, Math.min(100, (edgeRatio - 0.85) * 48));

    const polarityFraction = polarityMatches / 64;
    const contrastBonus = Math.min(1, contrast / 42);
    const checkerScore = Math.max(0, Math.min(100, polarityFraction * 100 * contrastBonus));

    const aspect = Math.min(rect.width / rect.height, rect.height / rect.width);
    const aspectScore = Math.max(0, Math.min(100, aspect * 100));

    const total = checkerScore * 0.58 + edgeScore * 0.27 + aspectScore * 0.15;

    return {
      total,
      checker: checkerScore,
      edge: edgeScore,
      aspect: aspectScore,
      contrast,
      squares,
    };
  }

  let bestRect: DetectionRect | null = null;
  let bestEval = evaluateRect(candidates[0]);
  bestRect = candidates[0];

  for (let i = 1; i < candidates.length; i++) {
    const ev = evaluateRect(candidates[i]);
    if (ev.total > bestEval.total) {
      bestEval = ev;
      bestRect = candidates[i];
    }
  }

  const confidence = Math.round(Math.max(0, Math.min(100, bestEval.total)));
  const detected = confidence >= confidenceThreshold && bestEval.contrast >= 18;

  // Map bestRect back to original canvas coordinates
  const scaledRect: DetectionRect | null = bestRect
    ? {
        x: Math.round(bestRect.x / scale),
        y: Math.round(bestRect.y / scale),
        width: Math.round(bestRect.width / scale),
        height: Math.round(bestRect.height / scale),
      }
    : null;

  const notes: string[] = [];
  if (bestEval.contrast < 18) {
    notes.push('Low luminance difference between light and dark squares.');
  }
  if (bestEval.checker < 50) {
    notes.push('Alternating 8x8 checkerboard pattern was weak or partially obscured.');
  }
  if (bestEval.edge < 45) {
    notes.push('Internal grid borders were faint compared to square interiors.');
  }
  if (detected) {
    notes.push('Grid geometry verified via luminance parity and edge projection.');
    notes.push('Piece classification requires chess_piece_classifier.onnx (not bundled in browser).');
  }

  return {
    detected,
    confidence,
    rect: detected ? scaledRect : scaledRect,
    edgeAlignmentScore: Math.round(bestEval.edge),
    checkerboardScore: Math.round(bestEval.checker),
    aspectRatioScore: Math.round(bestEval.aspect),
    contrastRatio: Math.round(bestEval.contrast),
    imageWidth: origW,
    imageHeight: origH,
    processingMs: Math.round(performance.now() - start),
    squares: bestEval.squares,
    message: detected
      ? 'Chessboard detected successfully!'
      : 'No chessboard found. Please open a chessboard.',
    pieceModelAvailable: false,
    notes,
  };
}

/**
 * Generates a clean synthetic 8x8 chessboard PNG canvas (starting position)
 * strictly for testing the real computer vision grid detector pipeline.
 */
export function generateSyntheticTestBoardCanvas(): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const sq = size / 8;

  const light = '#EAECEF';
  const dark = '#5B6C7D';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? light : dark;
      ctx.fillRect(c * sq, r * sq, sq, sq);
    }
  }

  // Subtle starting piece silhouettes to mimic a real board screenshot
  const glyphs: Record<string, string> = {
    r: '♜', n: '♞', b: '♝', q: '♛', k: '♚', p: '♟',
    R: '♖', N: '♘', B: '♗', Q: '♕', K: '♔', P: '♙',
  };
  const rows = ['rnbqkbnr', 'pppppppp', '', '', '', '', 'PPPPPPPP', 'RNBQKBNR'];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(sq * 0.68)}px serif`;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      const isWhite = ch === ch.toUpperCase();
      ctx.fillStyle = isWhite ? '#FFFFFF' : '#111827';
      ctx.strokeStyle = isWhite ? '#1F2937' : '#F3F4F6';
      ctx.lineWidth = 2;
      ctx.strokeText(glyphs[ch], c * sq + sq / 2, r * sq + sq / 2 + 2);
      ctx.fillText(glyphs[ch], c * sq + sq / 2, r * sq + sq / 2 + 2);
    }
  }

  return canvas;
}
