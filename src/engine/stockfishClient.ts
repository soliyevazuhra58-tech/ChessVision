import { Chess, type Move } from 'chess.js';
import type { AnalysisResult, EngineLine, MoveReviewEntry, PlayerColor } from '../types/chess';
import { analyzePosition, buildExplanation, classifyMove } from './chessEngine';
import { identifyOpening } from '../chess/openings';

type InfoCallback = (partial: AnalysisResult) => void;

interface PendingSearch {
  fen: string;
  targetDepth: number;
  multiPv: number;
  startTime: number;
  linesMap: Map<number, EngineLine>;
  nodes: number;
  onProgress?: InfoCallback;
  resolve: (result: AnalysisResult) => void;
}

const WORKER_URL = '/stockfish/stockfish-19-lite-single.js';

function uciToMoves(fen: string, uciList: string[]): { sanList: string[]; firstMove: Move | null; fenAfterFirst: string } {
  const sanList: string[] = [];
  let firstMove: Move | null = null;
  let fenAfterFirst = fen;
  try {
    const chess = new Chess(fen);
    for (let i = 0; i < uciList.length; i++) {
      const uci = uciList[i];
      if (!uci || uci.length < 4) break;
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      const promotion = uci.length >= 5 ? (uci[4] as 'q' | 'r' | 'b' | 'n') : undefined;
      const mv = chess.move({ from, to, promotion });
      if (!mv) break;
      if (i === 0) {
        firstMove = mv;
        fenAfterFirst = chess.fen();
      }
      sanList.push(mv.san);
    }
  } catch {
    // ignore invalid continuation
  }
  return { sanList, firstMove, fenAfterFirst };
}

class StockfishClient {
  private worker: Worker | null = null;
  private ready = false;
  private failed = false;
  private initPromise: Promise<boolean> | null = null;
  private activeSearch: PendingSearch | null = null;
  private engineName = 'Stockfish 19 WASM';
  private activeMultiPv = 0;

  get isStockfishActive(): boolean {
    return this.ready && !this.failed;
  }

  get name(): string {
    return this.isStockfishActive ? this.engineName : 'Local Fallback Engine';
  }

  async init(): Promise<boolean> {
    if (this.ready) return true;
    if (this.failed) return false;
    if (this.initPromise) return this.initPromise;

    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      this.failed = true;
      return false;
    }

    this.initPromise = new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (!ok) {
          this.failed = true;
          this.terminate();
        }
        resolve(ok);
      };

      const timeout = window.setTimeout(() => finish(false), 12000);

      try {
        const worker = new Worker(WORKER_URL);
        this.worker = worker;

        worker.onerror = () => {
          window.clearTimeout(timeout);
          finish(false);
        };

        worker.onmessage = (event: MessageEvent<string>) => {
          const line = typeof event.data === 'string' ? event.data.trim() : '';
          if (!line) return;

          if (!settled) {
            if (line.startsWith('id name ')) {
              this.engineName = line.slice(8).trim() || 'Stockfish 19 WASM';
            } else if (line === 'uciok') {
              worker.postMessage('isready');
            } else if (line === 'readyok') {
              this.ready = true;
              window.clearTimeout(timeout);
              finish(true);
            }
            return;
          }

          this.handleEngineLine(line);
        };

        worker.postMessage('uci');
      } catch {
        window.clearTimeout(timeout);
        finish(false);
      }
    });

    return this.initPromise;
  }

  private handleEngineLine(raw: string) {
    const search = this.activeSearch;
    if (!search) return;

    if (raw.startsWith('info ') && raw.includes(' pv ')) {
      const tokens = raw.split(/\s+/);
      const getVal = (key: string): string | null => {
        const idx = tokens.indexOf(key);
        return idx !== -1 && idx + 1 < tokens.length ? tokens[idx + 1] : null;
      };

      const depth = parseInt(getVal('depth') ?? '0', 10);
      const multiPv = parseInt(getVal('multipv') ?? '1', 10);
      const nodes = parseInt(getVal('nodes') ?? '0', 10);
      if (nodes > search.nodes) search.nodes = nodes;

      const pvIdx = tokens.indexOf('pv');
      if (pvIdx === -1 || pvIdx + 1 >= tokens.length) return;
      const pvUci = tokens.slice(pvIdx + 1);
      if (pvUci.length === 0) return;

      const chessTurn: PlayerColor = search.fen.split(' ')[1] === 'b' ? 'b' : 'w';
      const scoreIdx = tokens.indexOf('score');
      let scoreCp = 0;
      let mateIn: number | null = null;
      if (scoreIdx !== -1 && scoreIdx + 2 < tokens.length) {
        const kind = tokens[scoreIdx + 1];
        const val = parseInt(tokens[scoreIdx + 2], 10);
        // Stockfish reports score from side-to-move perspective; convert to White perspective
        const sign = chessTurn === 'w' ? 1 : -1;
        if (kind === 'mate' && !Number.isNaN(val)) {
          mateIn = val * sign;
          scoreCp = mateIn > 0 ? 9900 : -9900;
        } else if (kind === 'cp' && !Number.isNaN(val)) {
          scoreCp = val * sign;
        }
      }

      const { sanList, firstMove, fenAfterFirst } = uciToMoves(search.fen, pvUci.slice(0, 8));
      const firstUci = pvUci[0];
      const explanation = firstMove
        ? buildExplanation(firstMove, fenAfterFirst, scoreCp, mateIn)
        : `Recommended move ${firstUci}.`;

      search.linesMap.set(multiPv, {
        rank: multiPv,
        moveUci: firstUci,
        moveSan: sanList[0] ?? firstUci,
        from: firstUci.slice(0, 2),
        to: firstUci.slice(2, 4),
        promotion: firstUci.length >= 5 ? firstUci[4] : undefined,
        scoreCp,
        mateIn,
        pvSan: sanList.length > 0 ? sanList : pvUci.slice(0, 6),
        pvUci: pvUci.slice(0, 8),
        depth,
        explanation,
      });

      if (search.onProgress) {
        search.onProgress(this.buildSnapshot(search, depth));
      }
      return;
    }

    if (raw.startsWith('bestmove ')) {
      const done = search;
      this.activeSearch = null;
      const finalDepth =
        done.linesMap.get(1)?.depth ?? done.targetDepth;
      done.resolve(this.buildSnapshot(done, finalDepth));
    }
  }

  private buildSnapshot(search: PendingSearch, depth: number): AnalysisResult {
    const chess = new Chess(search.fen);
    const lines = Array.from(search.linesMap.values())
      .sort((a, b) => a.rank - b.rank)
      .slice(0, search.multiPv);

    return {
      fen: search.fen,
      turn: chess.turn(),
      depth,
      nodes: search.nodes,
      timeMs: Math.round(performance.now() - search.startTime),
      lines,
      bestMove: lines[0] ?? null,
      threatMove: null,
      isCheck: chess.isCheck(),
      isCheckmate: chess.isCheckmate(),
      isStalemate: chess.isStalemate(),
      isDraw: chess.isDraw(),
      scoreCp: lines[0]?.scoreCp ?? 0,
      mateIn: lines[0]?.mateIn ?? null,
    };
  }

  stop(): void {
    if (this.activeSearch) {
      const pending = this.activeSearch;
      this.activeSearch = null;
      this.worker?.postMessage('stop');
      const finalDepth = pending.linesMap.get(1)?.depth ?? 0;
      pending.resolve(this.buildSnapshot(pending, finalDepth));
    }
  }

  async analyze(
    fen: string,
    depth = 10,
    multiPv = 3,
    onProgress?: InfoCallback
  ): Promise<{ result: AnalysisResult; engineName: string; isStockfish: boolean }> {
    const chess = new Chess(fen);
    if (chess.isCheckmate() || chess.isStalemate() || chess.isDraw()) {
      const terminalScore = chess.isCheckmate() ? (chess.turn() === 'w' ? -9900 : 9900) : 0;
      return {
        result: {
          fen,
          turn: chess.turn(),
          depth: 0,
          nodes: 0,
          timeMs: 0,
          lines: [],
          bestMove: null,
          threatMove: null,
          isCheck: chess.isCheck(),
          isCheckmate: chess.isCheckmate(),
          isStalemate: chess.isStalemate(),
          isDraw: chess.isDraw(),
          scoreCp: terminalScore,
          mateIn: chess.isCheckmate() ? 0 : null,
        },
        engineName: this.name,
        isStockfish: this.isStockfishActive,
      };
    }

    const ok = await this.init();
    if (!ok || !this.worker) {
      const fallback = analyzePosition(fen, Math.min(3, Math.max(1, Math.round(depth / 4))), multiPv, 1200);
      return { result: fallback, engineName: 'Local Fallback Engine', isStockfish: false };
    }

    // Cancel previous active search cleanly
    this.stop();

    const safeDepth = Math.max(1, Math.min(18, depth));
    const safeMultiPv = Math.max(1, Math.min(5, multiPv));

    const result = await new Promise<AnalysisResult>((resolve) => {
      this.activeSearch = {
        fen,
        targetDepth: safeDepth,
        multiPv: safeMultiPv,
        startTime: performance.now(),
        linesMap: new Map(),
        nodes: 0,
        onProgress,
        resolve,
      };

      if (this.activeMultiPv !== safeMultiPv) {
        this.worker!.postMessage(`setoption name MultiPV value ${safeMultiPv}`);
        this.activeMultiPv = safeMultiPv;
      }
      this.worker!.postMessage(`position fen ${fen}`);
      this.worker!.postMessage(`go depth ${safeDepth}`);
    });

    return { result, engineName: this.engineName, isStockfish: true };
  }

  async reviewGame(movesSan: string[], depth = 8): Promise<MoveReviewEntry[]> {
    const ok = await this.init();
    const chess = new Chess();
    const entries: MoveReviewEntry[] = [];
    const sanSoFar: string[] = [];

    for (let i = 0; i < movesSan.length; i++) {
      const moveSan = movesSan[i];
      const fenBefore = chess.fen();
      const turn = chess.turn();
      const moveNumber = Math.floor(i / 2) + 1;

      const before = ok
        ? (await this.analyze(fenBefore, depth, 1)).result
        : analyzePosition(fenBefore, 2, 1, 500);
      const evalBefore = before.scoreCp;
      const bestSan = before.bestMove?.moveSan ?? moveSan;

      const moveObj = chess.move(moveSan);
      if (!moveObj) break;
      sanSoFar.push(moveObj.san);
      const fenAfter = chess.fen();

      const opening = identifyOpening(sanSoFar);
      const isBook = i < 6 && opening.name !== 'Starting Position' && opening.moves.split(' ').length >= i + 1;

      const after = ok
        ? (await this.analyze(fenAfter, Math.max(6, depth - 1), 1)).result
        : analyzePosition(fenAfter, 1, 1, 350);
      const evalAfter = after.scoreCp;

      const sideLoss = turn === 'w' ? evalBefore - evalAfter : evalAfter - evalBefore;
      const cpLoss = Math.max(0, sideLoss);
      const isBest = moveObj.san === bestSan;
      const classification = classifyMove(cpLoss, isBest, isBook);

      let explanation = '';
      if (classification === 'book') {
        explanation = `Standard theory in the ${opening.name}.`;
      } else if (classification === 'best') {
        explanation = before.bestMove?.explanation ?? 'Strongest move in the position.';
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

  terminate(): void {
    this.stop();
    if (this.worker) {
      try {
        this.worker.postMessage('quit');
        this.worker.terminate();
      } catch {
        // ignore
      }
      this.worker = null;
    }
    this.ready = false;
    this.initPromise = null;
  }
}

export const stockfishClient = new StockfishClient();
