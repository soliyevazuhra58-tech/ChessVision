import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eraser,
  FlipVertical2,
  Grid3X3,
  Info,
  RotateCcw,
  ScanLine,
  StopCircle,
  Upload,
} from 'lucide-react';
import type { AppSettings, DetectionResult, PlayerColor } from '../types/chess';
import type { Translations } from '../i18n/translations';
import {
  detectChessboardFromCanvas,
  generateSyntheticTestBoardCanvas,
} from '../vision/boardDetector';
import { ChessBoardView } from './ChessBoardView';
import { ChessPieceSvg } from './ChessPieces';
import { boardMapToFen, fenToBoardMap, validateFenString } from '../engine/chessEngine';

interface VisionViewProps {
  settings: AppSettings;
  t: Translations;
  onDetectionResult: (result: DetectionResult) => void;
  onOpenInAnalysis: (fen: string) => void;
  onStartScan: () => void;
  onStopScan: () => void;
}

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const PALETTE = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'];

export const VisionView: React.FC<VisionViewProps> = ({
  settings,
  t,
  onDetectionResult,
  onOpenInAnalysis,
  onStartScan,
  onStopScan,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const rawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [hasFrame, setHasFrame] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [result, setResult] = useState<DetectionResult | null>(null);

  // Manual board editor state
  const [boardMap, setBoardMap] = useState<Record<string, string>>(() => fenToBoardMap(START_FEN));
  const [turn, setTurn] = useState<PlayerColor>('w');
  const [orientation, setOrientation] = useState<PlayerColor>(settings.playerColor);
  const [selectedTool, setSelectedTool] = useState<string>('P'); // piece code or 'ERASE'

  const editorFen = useMemo(() => boardMapToFen(boardMap, turn), [boardMap, turn]);
  const fenValidation = useMemo(() => validateFenString(editorFen), [editorFen]);

  const drawOverlay = (source: HTMLCanvasElement, detection: DetectionResult | null) => {
    const out = previewCanvasRef.current;
    if (!out) return;
    out.width = source.width;
    out.height = source.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(source, 0, 0);

    if (detection && detection.rect) {
      const { x, y, width, height } = detection.rect;
      const stroke = detection.detected ? '#10B981' : '#F59E0B';

      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(2, Math.round(source.width * 0.006));
      ctx.strokeRect(x, y, width, height);

      // Draw 8x8 internal grid lines
      ctx.lineWidth = Math.max(1, Math.round(source.width * 0.002));
      ctx.globalAlpha = detection.detected ? 0.78 : 0.45;
      for (let i = 1; i < 8; i++) {
        const gx = x + (width * i) / 8;
        const gy = y + (height * i) / 8;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx, y + height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x + width, gy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Corner markers
      const cLen = Math.max(14, width * 0.06);
      ctx.lineWidth = Math.max(3, Math.round(source.width * 0.008));
      const corners = [
        [x, y, 1, 1],
        [x + width, y, -1, 1],
        [x, y + height, 1, -1],
        [x + width, y + height, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * cLen);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * cLen, cy);
        ctx.stroke();
      }
    }
  };

  const runDetection = (source: HTMLCanvasElement) => {
    onStartScan();
    setCaptureError(null);
    rawCanvasRef.current = source;
    setHasFrame(true);

    // Run real pixel-level detector synchronously after paint tick
    requestAnimationFrame(() => {
      const res = detectChessboardFromCanvas(source, settings.confidenceThreshold);
      setResult(res);
      drawOverlay(source, res);
      onDetectionResult(res);
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        runDetection(canvas);
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setCaptureError('Failed to decode the selected image file.');
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  const stopScreenCapture = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCapturing(false);
    onStopScan();
  };

  const handleScreenCapture = async () => {
    setCaptureError(null);
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      setCaptureError(
        'Browser screen capture is not available in this context. Upload a screenshot or load the sample board below.'
      );
      return;
    }

    try {
      setCapturing(true);
      onStartScan();
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'never' } as MediaTrackConstraints,
        audio: false,
      });
      streamRef.current = stream;

      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        runDetection(canvas);
      }

      // Immediately release stream after single frame capture (privacy-first)
      stream.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
      setCapturing(false);
    } catch (err) {
      setCapturing(false);
      setCaptureError(
        err instanceof Error
          ? `Screen capture cancelled or blocked: ${err.message}`
          : 'Screen capture permission denied.'
      );
      onStopScan();
    }
  };

  const handleLoadTestBoard = () => {
    const canvas = generateSyntheticTestBoardCanvas();
    runDetection(canvas);
  };

  const handleSquareClickEditor = (sq: string) => {
    setBoardMap((prev) => {
      const next = { ...prev };
      if (selectedTool === 'ERASE') {
        delete next[sq];
      } else {
        next[sq] = selectedTool;
      }
      return next;
    });
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.detection.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t.detection.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            {t.detection.uploadBtn}
          </button>
          {!capturing ? (
            <button
              type="button"
              onClick={handleScreenCapture}
              className="flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151A22] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              {t.detection.captureScreenBtn}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopScreenCapture}
              className="flex items-center gap-1.5 py-2 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <StopCircle className="w-3.5 h-3.5" />
              {t.detection.stopCapture}
            </button>
          )}
          <button
            type="button"
            onClick={handleLoadTestBoard}
            className="flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151A22] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            {t.detection.testBoardBtn}
          </button>
        </div>
      </div>

      {captureError && (
        <div className="mt-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{captureError}</span>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Real pixel canvas scanner */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium">
                <ScanLine className="w-4 h-4 text-slate-500" />
                <span>8×8 Grid Detector Canvas</span>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <span>
                  {t.detection.thresholdLabel}: {settings.confidenceThreshold}%
                </span>
                {hasFrame && rawCanvasRef.current && (
                  <button
                    type="button"
                    onClick={() => runDetection(rawCanvasRef.current!)}
                    className="text-blue-600 dark:text-blue-400 hover:underline font-sans font-medium"
                  >
                    {t.detection.runScanBtn}
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 flex items-center justify-center min-h-[340px] bg-slate-50 dark:bg-[#0D1015]">
              {!hasFrame ? (
                <div className="text-center max-w-sm py-10">
                  <Grid3X3 className="w-10 h-10 mx-auto text-slate-400" />
                  <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {t.detection.emptyStateTitle}
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t.detection.emptyStateBody}
                  </p>
                </div>
              ) : (
                <canvas
                  ref={previewCanvasRef}
                  className="max-w-full max-h-[460px] rounded-lg border border-slate-200 dark:border-slate-700"
                />
              )}
            </div>

            {/* Honest detection result banner */}
            {result && (
              <div
                className={`px-4 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-start gap-3 ${
                  result.detected
                    ? 'bg-emerald-500/8 text-emerald-700 dark:text-emerald-300'
                    : 'bg-red-500/8 text-red-700 dark:text-red-300'
                }`}
              >
                {result.detected ? (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {result.detected ? t.detection.found : t.detection.notFound}
                  </p>
                  <p className="mt-1 text-xs font-mono tabular-nums opacity-90">
                    {t.detection.confidence}: {result.confidence}% · {t.detection.edgeScore}:{' '}
                    {result.edgeAlignmentScore}% · {t.detection.checkerScore}:{' '}
                    {result.checkerboardScore}% · {t.detection.aspectScore}:{' '}
                    {result.aspectRatioScore}% · {result.processingMs} ms
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Transparent ONNX notice */}
          <div className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
            <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {t.detection.pieceModelNoticeTitle}
              </p>
              <p className="mt-1">{t.detection.pieceModelNoticeBody}</p>
            </div>
          </div>
        </div>

        {/* Right: Manual square correction & FEN validation */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.detection.manualEditorTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.detection.manualEditorHint}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
              className="flex items-center gap-1 py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
              {t.detection.flipOrientation}
            </button>
          </div>

          {/* Piece selector palette */}
          <div className="grid grid-cols-7 gap-1 p-1.5 rounded-lg bg-slate-100 dark:bg-[#0D1015] border border-slate-200 dark:border-slate-800">
            {PALETTE.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedTool(code)}
                className={`aspect-square rounded-md p-1 transition-colors ${
                  selectedTool === code
                    ? 'bg-blue-600/20 ring-2 ring-blue-500'
                    : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
                aria-label={`Select piece ${code}`}
              >
                <ChessPieceSvg code={code} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelectedTool('ERASE')}
              className={`aspect-square rounded-md flex items-center justify-center transition-colors ${
                selectedTool === 'ERASE'
                  ? 'bg-red-500/20 text-red-600 dark:text-red-400 ring-2 ring-red-500'
                  : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
              aria-label="Clear square"
            >
              <Eraser className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive editor board */}
          <ChessBoardView
            fen={editorFen}
            orientation={orientation}
            showCoordinates={settings.showCoordinates}
            interactive={false}
            editorMode
            onSquareClickEditor={handleSquareClickEditor}
          />

          {/* Side to move & board helpers */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
              <button
                type="button"
                onClick={() => setTurn('w')}
                className={`px-2.5 py-1 rounded text-xs font-medium ${
                  turn === 'w'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {t.floating.white}
              </button>
              <button
                type="button"
                onClick={() => setTurn('b')}
                className={`px-2.5 py-1 rounded text-xs font-medium ${
                  turn === 'b'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {t.floating.black}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBoardMap(fenToBoardMap(START_FEN))}
                className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.detection.startingPos}
              </button>
              <button
                type="button"
                onClick={() => setBoardMap({})}
                className="text-xs text-slate-500 hover:text-red-500"
              >
                {t.detection.clearBoard}
              </button>
            </div>
          </div>

          {/* FEN validation */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span
                className={`font-medium flex items-center gap-1.5 ${
                  fenValidation.valid
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {fenValidation.valid ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5" />
                )}
                {fenValidation.valid ? t.detection.validFen : t.detection.invalidFen}
              </span>
            </div>
            <p className="text-[11px] font-mono break-all text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0D1015] px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800">
              {editorFen}
            </p>
            <button
              type="button"
              disabled={!fenValidation.valid}
              onClick={() => onOpenInAnalysis(editorFen)}
              className="mt-1 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-medium transition-colors"
            >
              {t.detection.sendToAnalysis}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
