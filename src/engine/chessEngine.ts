import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { AnalysisResult, EngineLine, MoveClassification, MoveReviewEntry } from '../types/chess';
import { identifyOpening } from '../chess/openings';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (index 0 = a8, 63 = h1)
const PST_PAWN = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5,  5, 10, 27, 27, 10,  5,  5,
  0,  0,  0, 22, 22,  0,  0,  0,
  5, -5,-10,  0,  0,-10, -5,  5,
  5, 10, 10,-20,-20, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0,
];

const PST_KNIGHT = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 10, 15, 15, 10,  0,-30,
  -30,  5, 15, 20, 20, 15,  5,-30,
  -30,  0, 15, 20, 20, 15,  0,-30,
  -30,  5, 10, 15, 15, 10,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50,
];

const PST_BISHOP = [
  -20,-10,-10,-10,-10,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5, 10, 10,  5,  0,-10,
  -10,  5,  5, 10, 10,  5,  5,-10,
  -10,  0, 10, 10, 10, 10,  0,-10,
  -10, 10, 10, 10, 10, 10, 10,-10,
  -10,  5,  0,  0,  0,  0,  5,-10,
  -20,-10,-10,-10,-10,-10,-10,-20,
];

const PST_ROOK = [
  0,  0,  0,  0,  0,  0,  0,  0,
  5, 10, 10, 10, 10, 10, 10,  5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  0,  0,  0,  5,  5,  0,  0,  0,
];

const PST_QUEEN = [
  -20,-10,-10, -5, -5,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5,  5,  5,  5,  0,-10,
  -5,  0,  5,  5,  5,  5,  0, -5,
  0,  0,  5,  5,  5,  5,  0, -5,
  -10,  5,  5,  5,  5,  5,  0,-10,
  -10,  0,  5,  0,  0,  0,  0,-10,
  -20,-10,-10, -5, -5,-10,-10,-20,
];

const PST_KING_MID = [
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -20,-30,-30,-40,-40,-30,-30,-20,
  -10,-20,-20,-20,-20,-20,-20,-10,
  20, 20,  0,  0,  0,  0, 20, 20,
  20, 30, 10,  0,  0, 10, 30, 20,
];

const PST_KING_END = [
  -50,-40,-30,-20,-20,-30,-40,-50,
  -30,-20,-10,  0,  0,-10,-20,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-30,  0,  0,  0,  0,-30,-30,
  -50,-30,-30,-30,-30,-30,-30,-50,
];

const MATE_SCORE = 30000;
const INF = 50000;

const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

const CENTER_SQUARES = new Set(['d4', 'e4', 'd5', 'e5']);
const EXTENDED_CENTER = new Set(['c3', 'd3', 'e3', 'f3', 'c4', 'f4', 'c5', 'f5', 'c6', 'd6', 'e6', 'f6']);

interface TTEntry {
  depth: number;
  score: number;
  flag: 'exact' | 'lower' | 'upper';
  bestUci?: string;
}

class SearchContext {
  nodes = 0;
  tt = new Map<string, TTEntry>();
  killers: string[][] = Array.from({ length: 16 }, () => []);
  maxTimeMs = 1500;
  startTime = 0;
  aborted = false;

  checkTime() {
    if ((this.nodes & 1023) === 0 && performance.now() - this.startTime > this.maxTimeMs) {
      this.aborted = true;
    }
  }
}

function evaluateBoard(chess: Chess): number {
  const board = chess.board();
  let score = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let phaseMaterial = 0;

  // First pass compute material phase for king endgame taper
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      if (piece.type !== 'k' && piece.type !== 'p') {
        phaseMaterial += PIECE_VALUES[piece.type];
      }
    }
  }
  const isEndgame = phaseMaterial < 2600;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const idx = piece.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      let pst = 0;
      switch (piece.type) {
        case 'p': pst = PST_PAWN[idx]; break;
        case 'n': pst = PST_KNIGHT[idx]; break;
        case 'b':
          pst = PST_BISHOP[idx];
          if (piece.color === 'w') whiteBishops++; else blackBishops++;
          break;
        case 'r': pst = PST_ROOK[idx]; break;
        case 'q': pst = PST_QUEEN[idx]; break;
        case 'k': pst = isEndgame ? PST_KING_END[idx] : PST_KING_MID[idx]; break;
      }
      const val = PIECE_VALUES[piece.type] + pst;
      score += piece.color === 'w' ? val : -val;
    }
  }

  if (whiteBishops >= 2) score += 30;
  if (blackBishops >= 2) score -= 30;

  return chess.turn() === 'w' ? score : -score;
}

function scoreMoveOrdering(move: Move, ttBest?: string, killers: string[] = []): number {
  const uci = move.from + move.to + (move.promotion ?? '');
  if (ttBest && uci === ttBest) return 100000;
  let score = 0;
  if (move.captured) {
    score += 10000 + PIECE_VALUES[move.captured] * 10 - PIECE_VALUES[move.piece];
  }
  if (move.promotion) {
    score += 9000 + PIECE_VALUES[move.promotion];
  }
  if (move.san.includes('+')) score += 500;
  if (killers.includes(uci)) score += 400;
  if (CENTER_SQUARES.has(move.to)) score += 60;
  if (move.flags.includes('k') || move.flags.includes('q')) score += 80;
  return score;
}

function quiescence(chess: Chess, alpha: number, beta: number, ctx: SearchContext, qDepth: number): number {
  ctx.nodes++;
  ctx.checkTime();
  if (ctx.aborted) return 0;

  const standPat = evaluateBoard(chess);
  if (qDepth >= 2) return standPat;
  if (standPat >= beta) return beta;
  if (alpha < standPat) alpha = standPat;

  const captures = chess.moves({ verbose: true }).filter((m) => Boolean(m.captured) || Boolean(m.promotion));
  if (captures.length === 0) return standPat;
  captures.sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a));

  for (const move of captures) {
    chess.move(move);
    const score = -quiescence(chess, -beta, -alpha, ctx, qDepth + 1);
    chess.undo();
    if (ctx.aborted) return 0;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

function negamax(
  chess: Chess,
  depth: number,
  ply: number,
  alpha: number,
  beta: number,
  ctx: SearchContext
): { score: number; pv: Move[] } {
  ctx.nodes++;
  ctx.checkTime();
  if (ctx.aborted) return { score: 0, pv: [] };

  if (chess.isCheckmate()) {
    return { score: -MATE_SCORE + ply, pv: [] };
  }
  if (chess.isStalemate() || chess.isDraw()) {
    return { score: 0, pv: [] };
  }

  const origAlpha = alpha;
  const fenKey = chess.fen().split(' ').slice(0, 4).join(' ');
  const ttEntry = ctx.tt.get(fenKey);
  if (ttEntry && ttEntry.depth >= depth && ply > 0) {
    if (ttEntry.flag === 'exact') return { score: ttEntry.score, pv: [] };
    if (ttEntry.flag === 'lower') alpha = Math.max(alpha, ttEntry.score);
    else if (ttEntry.flag === 'upper') beta = Math.min(beta, ttEntry.score);
    if (alpha >= beta) return { score: ttEntry.score, pv: [] };
  }

  if (depth <= 0) {
    return { score: quiescence(chess, alpha, beta, ctx, 0), pv: [] };
  }

  const moves = chess.moves({ verbose: true });
  const killers = ctx.killers[ply] ?? [];
  moves.sort((a, b) => scoreMoveOrdering(b, ttEntry?.bestUci, killers) - scoreMoveOrdering(a, ttEntry?.bestUci, killers));

  let bestScore = -INF;
  let bestPv: Move[] = [];
  let bestUci: string | undefined;

  for (const move of moves) {
    chess.move(move);
    const child = negamax(chess, depth - 1, ply + 1, -beta, -alpha, ctx);
    chess.undo();
    if (ctx.aborted) return { score: 0, pv: [] };

    const score = -child.score;
    if (score > bestScore) {
      bestScore = score;
      bestPv = [move, ...child.pv];
      bestUci = move.from + move.to + (move.promotion ?? '');
    }
    if (score > alpha) alpha = score;
    if (alpha >= beta) {
      if (!move.captured && bestUci) {
        const list = ctx.killers[ply] ?? [];
        if (!list.includes(bestUci)) {
          ctx.killers[ply] = [bestUci, ...list.slice(0, 1)];
        }
      }
      break;
    }
  }

  if (ctx.tt.size < 80000) {
    const flag = bestScore <= origAlpha ? 'upper' : bestScore >= beta ? 'lower' : 'exact';
    ctx.tt.set(fenKey, { depth, score: bestScore, flag, bestUci });
  }

  return { score: bestScore, pv: bestPv };
}

export function buildExplanation(move: Move, fenAfter: string, scoreCp: number, mateIn: number | null): string {
  const parts: string[] = [];

  if (mateIn !== null && Math.abs(mateIn) <= 6) {
    return `Forces checkmate in ${Math.abs(mateIn)} move${Math.abs(mateIn) === 1 ? '' : 's'}.`;
  }

  if (move.san.includes('#')) {
    return 'Delivers immediate checkmate.';
  }

  if (move.flags.includes('k')) {
    parts.push('Castles kingside to safeguard the king and activate the rook');
  } else if (move.flags.includes('q')) {
    parts.push('Castles queenside to secure the king and connect the rooks');
  }

  if (move.promotion) {
    parts.push(`Promotes the pawn to a ${PIECE_NAMES[move.promotion]} for a decisive material gain`);
  } else if (move.captured) {
    const capturedVal = PIECE_VALUES[move.captured];
    const movingVal = PIECE_VALUES[move.piece];
    if (capturedVal > movingVal) {
      parts.push(`Wins material by capturing the ${PIECE_NAMES[move.captured]} with a lower-value ${PIECE_NAMES[move.piece]}`);
    } else if (capturedVal === movingVal) {
      parts.push(`Trades ${PIECE_NAMES[move.piece]}s on ${move.to} to simplify favorably`);
    } else {
      parts.push(`Captures the ${PIECE_NAMES[move.captured]} on ${move.to} as part of a tactical sequence`);
    }
  }

  if (move.san.includes('+')) {
    parts.push('gives check to maintain initiative and restrict the opponent’s reply');
  }

  if (parts.length === 0) {
    if (CENTER_SQUARES.has(move.to)) {
      parts.push(`Occupies the central square ${move.to} to gain space and influence`);
    } else if (EXTENDED_CENTER.has(move.to) && (move.piece === 'n' || move.piece === 'b')) {
      parts.push(`Develops the ${PIECE_NAMES[move.piece]} actively toward the center on ${move.to}`);
    } else if (move.piece === 'p' && (move.to[1] === '6' || move.to[1] === '7' || move.to[1] === '3' || move.to[1] === '2')) {
      parts.push(`Advances the pawn to ${move.to}, creating forward pressure`);
    } else if (move.piece === 'r') {
      parts.push(`Repositions the rook to ${move.to} to control key files or ranks`);
    } else if (move.piece === 'q') {
      parts.push(`Centralizes or activates the queen on ${move.to}`);
    } else {
      parts.push(`Improves ${PIECE_NAMES[move.piece]} coordination on ${move.to}`);
    }
  }

  // Check if opponent king is boxed or position has strong advantage
  try {
    const checkPos = new Chess(fenAfter);
    const opponentMoves = checkPos.moves().length;
    if (opponentMoves <= 5 && !move.san.includes('+') && !move.san.includes('#')) {
      parts.push('sharply limiting the opponent’s mobility');
    }
  } catch {
    // ignore
  }

  const evalText =
    Math.abs(scoreCp) >= 300
      ? scoreCp > 0
        ? ' Keeps a winning edge for White.'
        : ' Keeps a winning edge for Black.'
      : '';

  const sentence = parts.join(', ');
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + '.' + evalText;
}

export function formatScore(scoreCp: number, mateIn: number | null): string {
  if (mateIn !== null) {
    return mateIn > 0 ? `M${mateIn}` : `-M${Math.abs(mateIn)}`;
  }
  const pawns = scoreCp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(2)}`;
}

export function analyzePosition(
  fen: string,
  depth = 3,
  multiPv = 3,
  maxTimeMs = 1800
): AnalysisResult {
  const start = performance.now();
  const chess = new Chess(fen);
  const turn = chess.turn();
  const isCheck = chess.isCheck();
  const isCheckmate = chess.isCheckmate();
  const isStalemate = chess.isStalemate();
  const isDraw = chess.isDraw();

  if (isCheckmate || isStalemate || isDraw) {
    const terminalScore = isCheckmate ? (turn === 'w' ? -MATE_SCORE : MATE_SCORE) : 0;
    return {
      fen,
      turn,
      depth: 0,
      nodes: 1,
      timeMs: Math.round(performance.now() - start),
      lines: [],
      bestMove: null,
      threatMove: null,
      isCheck,
      isCheckmate,
      isStalemate,
      isDraw,
      scoreCp: terminalScore,
      mateIn: isCheckmate ? 0 : null,
    };
  }

  const ctx = new SearchContext();
  ctx.startTime = start;
  ctx.maxTimeMs = maxTimeMs;

  const legalMoves = chess.moves({ verbose: true });
  const targetDepth = Math.max(1, Math.min(5, depth));
  const targetMultiPv = Math.max(1, Math.min(multiPv, legalMoves.length));

  interface ScoredRoot {
    move: Move;
    scoreFromWhite: number;
    scoreFromSide: number;
    pv: Move[];
  }

  let rootResults: ScoredRoot[] = [];
  let completedDepth = 0;

  for (let d = 1; d <= targetDepth; d++) {
    const iterResults: ScoredRoot[] = [];
    // Order moves using previous iteration results
    const ordered =
      rootResults.length > 0
        ? rootResults.map((r) => r.move)
        : [...legalMoves].sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a));

    for (const move of ordered) {
      chess.move(move);
      const res = negamax(chess, d - 1, 1, -INF, INF, ctx);
      chess.undo();
      if (ctx.aborted) break;

      const scoreFromSide = -res.score;
      const scoreFromWhite = turn === 'w' ? scoreFromSide : -scoreFromSide;
      iterResults.push({
        move,
        scoreFromWhite,
        scoreFromSide,
        pv: [move, ...res.pv],
      });
    }

    if (ctx.aborted && iterResults.length === 0) break;
    if (!ctx.aborted || d === 1) {
      iterResults.sort((a, b) => b.scoreFromSide - a.scoreFromSide);
      rootResults = iterResults;
      completedDepth = d;
    }
    if (ctx.aborted) break;
  }

  // Fallback if search hit time limit immediately
  if (rootResults.length === 0) {
    rootResults = legalMoves.slice(0, targetMultiPv).map((move) => {
      chess.move(move);
      const ev = -evaluateBoard(chess);
      chess.undo();
      return {
        move,
        scoreFromSide: ev,
        scoreFromWhite: turn === 'w' ? ev : -ev,
        pv: [move],
      };
    });
    rootResults.sort((a, b) => b.scoreFromSide - a.scoreFromSide);
    completedDepth = 1;
  }

  const lines: EngineLine[] = rootResults.slice(0, targetMultiPv).map((entry, idx) => {
    const isMate = Math.abs(entry.scoreFromWhite) > MATE_SCORE - 100;
    let mateIn: number | null = null;
    if (isMate) {
      const plies = MATE_SCORE - Math.abs(entry.scoreFromWhite);
      const moves = Math.max(1, Math.ceil(plies / 2));
      mateIn = entry.scoreFromWhite > 0 ? moves : -moves;
    }

    const temp = new Chess(fen);
    temp.move(entry.move);
    const fenAfter = temp.fen();

    return {
      rank: idx + 1,
      moveUci: entry.move.from + entry.move.to + (entry.move.promotion ?? ''),
      moveSan: entry.move.san,
      from: entry.move.from,
      to: entry.move.to,
      promotion: entry.move.promotion,
      scoreCp: isMate ? (entry.scoreFromWhite > 0 ? 9900 : -9900) : entry.scoreFromWhite,
      mateIn,
      pvSan: entry.pv.map((m) => m.san),
      pvUci: entry.pv.map((m) => m.from + m.to + (m.promotion ?? '')),
      depth: completedDepth,
      explanation: buildExplanation(entry.move, fenAfter, entry.scoreFromWhite, mateIn),
    };
  });

  // Compute opponent threat move using null-turn swap (only when not in check)
  let threatMove: EngineLine | null = null;
  if (!isCheck) {
    const parts = fen.split(' ');
    parts[1] = turn === 'w' ? 'b' : 'w';
    parts[3] = '-';
    const swappedFen = parts.join(' ');
    try {
      const threatChess = new Chess(swappedFen);
      const threatRes = negamax(threatChess, 1, 0, -INF, INF, new SearchContext());
      const firstThreat = threatRes.pv[0];
      if (firstThreat && (firstThreat.captured || firstThreat.san.includes('+'))) {
        threatMove = {
          rank: 1,
          moveUci: firstThreat.from + firstThreat.to + (firstThreat.promotion ?? ''),
          moveSan: firstThreat.san,
          from: firstThreat.from,
          to: firstThreat.to,
          promotion: firstThreat.promotion,
          scoreCp: -threatRes.score,
          mateIn: null,
          pvSan: [firstThreat.san],
          pvUci: [firstThreat.from + firstThreat.to],
          depth: 1,
          explanation: `Opponent threatens ${firstThreat.san}.`,
        };
      }
    } catch {
      // ignore invalid swapped positions (e.g. opponent king already in check)
    }
  }

  return {
    fen,
    turn,
    depth: completedDepth,
    nodes: ctx.nodes,
    timeMs: Math.round(performance.now() - start),
    lines,
    bestMove: lines[0] ?? null,
    threatMove,
    isCheck,
    isCheckmate,
    isStalemate,
    isDraw,
    scoreCp: lines[0]?.scoreCp ?? 0,
    mateIn: lines[0]?.mateIn ?? null,
  };
}

export function classifyMove(cpLoss: number, isBest: boolean, isBook: boolean): MoveClassification {
  if (isBook) return 'book';
  if (isBest || cpLoss <= 12) return 'best';
  if (cpLoss <= 35) return 'excellent';
  if (cpLoss <= 75) return 'good';
  if (cpLoss <= 140) return 'inaccuracy';
  if (cpLoss <= 280) return 'mistake';
  return 'blunder';
}

export function reviewGameMoves(pgnOrMoves: string[], depth = 2): MoveReviewEntry[] {
  const chess = new Chess();
  const entries: MoveReviewEntry[] = [];
  const sanSoFar: string[] = [];

  for (let i = 0; i < pgnOrMoves.length; i++) {
    const moveSan = pgnOrMoves[i];
    const fenBefore = chess.fen();
    const turn = chess.turn();
    const moveNumber = Math.floor(i / 2) + 1;

    const beforeAnalysis = analyzePosition(fenBefore, depth, 1, 550);
    const evalBefore = beforeAnalysis.scoreCp;
    const bestSan = beforeAnalysis.bestMove?.moveSan ?? moveSan;

    const moveObj = chess.move(moveSan);
    if (!moveObj) break;
    sanSoFar.push(moveObj.san);
    const fenAfter = chess.fen();

    const opening = identifyOpening(sanSoFar);
    const isBook = i < 6 && opening.name !== 'Starting Position' && opening.moves.split(' ').length >= i + 1;

    const afterAnalysis = analyzePosition(fenAfter, Math.max(1, depth - 1), 1, 350);
    const evalAfter = afterAnalysis.scoreCp;

    const sideLoss = turn === 'w' ? evalBefore - evalAfter : evalAfter - evalBefore;
    const cpLoss = Math.max(0, sideLoss);
    const isBest = moveObj.san === bestSan;
    const classification = classifyMove(cpLoss, isBest, isBook);

    let explanation = '';
    if (classification === 'book') {
      explanation = `Standard theory in the ${opening.name}.`;
    } else if (classification === 'best') {
      explanation = beforeAnalysis.bestMove?.explanation ?? 'Strongest move in the position.';
    } else if (classification === 'excellent' || classification === 'good') {
      explanation = `Solid move. ${bestSan} was slightly stronger (${Math.round(cpLoss)} cp diff).`;
    } else if (classification === 'inaccuracy') {
      explanation = `Slightly imprecise (${Math.round(cpLoss)} cp). Consider ${bestSan} instead.`;
    } else if (classification === 'mistake') {
      explanation = `Mistake losing roughly ${(cpLoss / 100).toFixed(2)} pawns. Best was ${bestSan}.`;
    } else {
      explanation = `Blunder dropping ${(cpLoss / 100).toFixed(2)} pawns. ${bestSan} kept the position together.`;
    }

    entries.push({
      ply: i + 1,
      moveNumber,
      color: turn,
      san: moveObj.san,
      uci: moveObj.from + moveObj.to + (moveObj.promotion ?? ''),
      fenBefore,
      fenAfter,
      evalBefore,
      evalAfter,
      bestMoveSan: bestSan,
      cpLoss: Math.round(cpLoss),
      classification,
      explanation,
    });
  }

  return entries;
}

export function validateFenString(fen: string): { valid: boolean; error?: string } {
  try {
    const c = new Chess(fen);
    void c;
    return { valid: true };
  } catch (err) {
    return { valid: false, error: err instanceof Error ? err.message : 'Invalid FEN string' };
  }
}

export function boardMapToFen(
  boardMap: Record<string, string>,
  turn: 'w' | 'b' = 'w'
): string {
  const ranks: string[] = [];
  for (let r = 8; r >= 1; r--) {
    let empty = 0;
    let rankStr = '';
    for (const f of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      const sq = `${f}${r}` as Square;
      const p = boardMap[sq];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          rankStr += String(empty);
          empty = 0;
        }
        rankStr += p;
      }
    }
    if (empty > 0) rankStr += String(empty);
    ranks.push(rankStr);
  }
  return `${ranks.join('/')} ${turn} - - 0 1`;
}

export function fenToBoardMap(fen: string): Record<string, string> {
  const map: Record<string, string> = {};
  const placement = fen.split(' ')[0] ?? '';
  const ranks = placement.split('/');
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  for (let rIdx = 0; rIdx < 8 && rIdx < ranks.length; rIdx++) {
    const rankNum = 8 - rIdx;
    let fIdx = 0;
    for (const ch of ranks[rIdx]) {
      if (ch >= '1' && ch <= '8') {
        fIdx += parseInt(ch, 10);
      } else if (fIdx < 8) {
        map[`${files[fIdx]}${rankNum}`] = ch;
        fIdx++;
      }
    }
  }
  return map;
}
