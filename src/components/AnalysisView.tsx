import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  FlipVertical2,
  FolderOpen,
  RotateCcw,
  Save,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';
import { Chess } from 'chess.js';
import type {
  AnalysisResult,
  AppSettings,
  EngineLine,
  MoveClassification,
  MoveReviewEntry,
  OpeningInfo,
  PlayerColor,
} from '../types/chess';
import type { Translations } from '../i18n/translations';
import { ChessBoardView, type BoardArrow } from './ChessBoardView';
import { formatScore } from '../engine/chessEngine';
import { SAMPLE_GAMES } from '../chess/openings';

interface AnalysisViewProps {
  fen: string;
  history: string[];
  currentPly: number;
  lastMove: { from: string; to: string } | null;
  analysis: AnalysisResult | null;
  engineName: string;
  isAnalyzing: boolean;
  isReviewing: boolean;
  reviewEntries: MoveReviewEntry[];
  opening: OpeningInfo;
  settings: AppSettings;
  t: Translations;
  onMove: (from: string, to: string, promotion?: string) => void;
  onPlaySan: (san: string) => void;
  onJumpToPly: (ply: number) => void;
  onUndo: () => void;
  onReset: () => void;
  onFlip: () => void;
  onApplyFen: (fen: string) => boolean;
  onImportPgn: (pgn: string, title?: string) => boolean;
  onRunReview: () => void;
  onSaveGame: (title?: string) => void;
  onSelectColorPrompt: () => void;
}

const CLASS_STYLES: Record<MoveClassification, { label: string; color: string }> = {
  book: { label: 'Book', color: 'text-slate-500 dark:text-slate-400' },
  best: { label: 'Best', color: 'text-emerald-600 dark:text-emerald-400' },
  excellent: { label: 'Excellent', color: 'text-emerald-600/80 dark:text-emerald-400/80' },
  good: { label: 'Good', color: 'text-blue-600 dark:text-blue-400' },
  inaccuracy: { label: 'Inaccuracy', color: 'text-amber-600 dark:text-amber-400' },
  mistake: { label: 'Mistake', color: 'text-orange-600 dark:text-orange-400' },
  blunder: { label: 'Blunder', color: 'text-red-600 dark:text-red-400' },
};

export const AnalysisView: React.FC<AnalysisViewProps> = ({
  fen,
  history,
  currentPly,
  lastMove,
  analysis,
  engineName,
  isAnalyzing,
  isReviewing,
  reviewEntries,
  opening,
  settings,
  t,
  onMove,
  onPlaySan,
  onJumpToPly,
  onUndo,
  onReset,
  onFlip,
  onApplyFen,
  onImportPgn,
  onRunReview,
  onSaveGame,
  onSelectColorPrompt,
}) => {
  const [fenDraft, setFenDraft] = useState(fen);
  const [fenError, setFenError] = useState<string | null>(null);
  const [pgnOpen, setPgnOpen] = useState(false);
  const [pgnText, setPgnText] = useState('');
  const [pgnError, setPgnError] = useState<string | null>(null);
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [copiedFen, setCopiedFen] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setFenDraft(fen);
  }, [fen]);

  const chessStatus = useMemo(() => {
    try {
      const c = new Chess(fen);
      if (c.isCheckmate()) return t.analysis.checkmate;
      if (c.isStalemate()) return t.analysis.stalemate;
      if (c.isDraw()) return t.analysis.draw;
      const base = c.turn() === 'w' ? t.analysis.turnWhite : t.analysis.turnBlack;
      return c.isCheck() ? `${base} · ${t.analysis.check}` : base;
    } catch {
      return '';
    }
  }, [fen, t]);

  const arrows: BoardArrow[] = useMemo(() => {
    if (!settings.showArrows || !analysis) return [];
    const list: BoardArrow[] = [];
    if (analysis.bestMove) {
      list.push({ from: analysis.bestMove.from, to: analysis.bestMove.to, color: 'best' });
    }
    if (analysis.lines[1] && settings.multiPv >= 2) {
      list.push({ from: analysis.lines[1].from, to: analysis.lines[1].to, color: 'alt' });
    }
    if (settings.showThreatArrow && analysis.threatMove) {
      list.push({ from: analysis.threatMove.from, to: analysis.threatMove.to, color: 'threat' });
    }
    return list;
  }, [analysis, settings.showArrows, settings.showThreatArrow, settings.multiPv]);

  const movePairs = useMemo(() => {
    const pairs: Array<{ num: number; white: { san: string; ply: number }; black?: { san: string; ply: number } }> = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: { san: history[i], ply: i + 1 },
        black: history[i + 1] ? { san: history[i + 1], ply: i + 2 } : undefined,
      });
    }
    return pairs;
  }, [history]);

  const reviewByPly = useMemo(() => {
    const map = new Map<number, MoveReviewEntry>();
    for (const entry of reviewEntries) {
      map.set(entry.ply, entry);
    }
    return map;
  }, [reviewEntries]);

  const reviewCounts = useMemo(() => {
    let blunders = 0;
    let mistakes = 0;
    let inaccuracies = 0;
    for (const e of reviewEntries) {
      if (e.classification === 'blunder') blunders++;
      else if (e.classification === 'mistake') mistakes++;
      else if (e.classification === 'inaccuracy') inaccuracies++;
    }
    return { blunders, mistakes, inaccuracies };
  }, [reviewEntries]);

  const activeReview = reviewByPly.get(currentPly);

  const handleApplyFen = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onApplyFen(fenDraft.trim());
    setFenError(ok ? null : 'Invalid FEN string');
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onImportPgn(pgnText.trim());
    if (ok) {
      setPgnOpen(false);
      setPgnText('');
      setPgnError(null);
    } else {
      setPgnError('Could not parse PGN notation. Check headers and move legality.');
    }
  };

  const handlePgnFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      setPgnText(content);
      const ok = onImportPgn(content, file.name.replace(/\.pgn$/i, ''));
      if (ok) {
        setPgnOpen(false);
        setPgnError(null);
      } else {
        setPgnError('Could not parse the selected PGN file.');
      }
    };
    reader.readAsText(file);
  };

  const handleCopyFen = async () => {
    try {
      await navigator.clipboard.writeText(fen);
      setCopiedFen(true);
      setTimeout(() => setCopiedFen(false), 1400);
    } catch {
      // ignore
    }
  };

  const renderLineRow = (line: EngineLine) => (
    <button
      key={line.rank}
      type="button"
      onClick={() => onPlaySan(line.moveSan)}
      className="w-full text-left py-2.5 px-3 flex items-start justify-between gap-3 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 transition-colors border-b border-slate-200/70 dark:border-slate-800/70 last:border-b-0"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-mono font-semibold tabular-nums ${
              line.rank === 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'
            }`}
          >
            {line.moveSan}
          </span>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
            {line.pvSan.slice(1, 6).join(' ')}
          </span>
        </div>
        {line.rank === 1 && (
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {line.explanation}
          </p>
        )}
      </div>
      <span
        className={`shrink-0 text-xs font-mono font-semibold tabular-nums ${
          line.scoreCp >= 0 ? 'text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'
        }`}
      >
        {formatScore(line.scoreCp, line.mateIn)}
      </span>
    </button>
  );

  const playerSideLabel = (c: PlayerColor) => (c === 'w' ? t.floating.white : t.floating.black);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Compact page header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.analysis.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t.analysis.practiceBanner}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span className="font-mono">{engineName}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onSelectColorPrompt}
            className="text-slate-700 dark:text-slate-200 hover:underline font-medium whitespace-nowrap"
          >
            {t.floating.playingAs}: {playerSideLabel(settings.playerColor)}
          </button>
        </div>
      </div>

      {/* Main 2-column analysis layout */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Board + Controls */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="w-full max-w-[600px] mx-auto lg:mx-0">
            <ChessBoardView
              fen={fen}
              orientation={settings.playerColor}
              showCoordinates={settings.showCoordinates}
              lastMove={lastMove}
              arrows={arrows}
              interactive
              onMove={onMove}
              evalScoreCp={analysis?.scoreCp ?? 0}
              evalMateIn={analysis?.mateIn ?? null}
              showEvalBar
            />

            {/* Status & navigation bar under board */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <span>{chessStatus}</span>
                {opening.name !== 'Starting Position' && (
                  <>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {opening.eco} {opening.name}
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onJumpToPly(Math.max(0, currentPly - 1))}
                  disabled={currentPly <= 0}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                  aria-label="Previous move"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToPly(Math.min(history.length, currentPly + 1))}
                  disabled={currentPly >= history.length}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                  aria-label="Next move"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Action toolbar */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onFlip}
                className="flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151A22] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <FlipVertical2 className="w-3.5 h-3.5" />
                {t.analysis.flipBoard}
              </button>
              <button
                type="button"
                onClick={onUndo}
                disabled={history.length === 0}
                className="flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151A22] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
                {t.analysis.undoMove}
              </button>
              <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151A22] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.analysis.resetBoard}
              </button>
              <button
                type="button"
                onClick={() => setPgnOpen(true)}
                className="flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151A22] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                {t.analysis.importPgn}
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSamplesOpen((v) => !v)}
                  className="flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151A22] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  {t.analysis.loadSample}
                </button>
                {samplesOpen && (
                  <div className="absolute left-0 mt-1.5 w-64 rounded-xl bg-white dark:bg-[#171C24] border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-20">
                    {SAMPLE_GAMES.map((game) => (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => {
                          onImportPgn(game.pgn, game.title);
                          setSamplesOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                          {game.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {game.subtitle}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onRunReview}
                disabled={history.length === 0 || isReviewing}
                className="flex items-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isReviewing ? t.analysis.reviewing : t.analysis.reviewGame}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveGame();
                  setSavedFeedback(true);
                  setTimeout(() => setSavedFeedback(false), 1600);
                }}
                className="flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151A22] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                {savedFeedback ? 'Saved' : t.analysis.saveGame}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Engine output, Move history, FEN */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Engine evaluation & Multi-PV lines */}
          <section className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.analysis.bestMove}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {t.analysis.depth} {analysis?.depth ?? settings.engineDepth}
                  {' · '}
                  {analysis ? `${analysis.nodes.toLocaleString()} ${t.analysis.nodes.toLowerCase()}` : '—'}
                  {' · '}
                  {analysis ? `${analysis.timeMs} ms` : '—'}
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {analysis ? formatScore(analysis.scoreCp, analysis.mateIn) : '0.00'}
                </span>
                {isAnalyzing && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Calculating...</p>
                )}
              </div>
            </div>

            {analysis && analysis.lines.length > 0 ? (
              <div>{analysis.lines.map(renderLineRow)}</div>
            ) : (
              <div className="px-4 py-5 text-xs text-slate-500 dark:text-slate-400">
                {analysis?.isCheckmate
                  ? t.analysis.checkmate
                  : analysis?.isStalemate
                  ? t.analysis.stalemate
                  : t.analysis.noMovesYet}
              </div>
            )}

            {analysis?.threatMove && settings.showThreatArrow && (
              <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 text-xs text-red-600 dark:text-red-400 font-mono">
                Threat: {analysis.threatMove.moveSan}
              </div>
            )}
          </section>

          {/* Game Review summary (shown after running review) */}
          {reviewEntries.length > 0 && (
            <section className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.analysis.reviewGame}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {t.analysis.accuracyNote} {Math.max(1, settings.engineDepth - 1)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-3 text-center">
                <div>
                  <p className="text-xl font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                    {reviewCounts.inaccuracies}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.analysis.inaccuracies}</p>
                </div>
                <div>
                  <p className="text-xl font-mono font-semibold tabular-nums text-orange-600 dark:text-orange-400">
                    {reviewCounts.mistakes}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.analysis.mistakes}</p>
                </div>
                <div>
                  <p className="text-xl font-mono font-semibold tabular-nums text-red-600 dark:text-red-400">
                    {reviewCounts.blunders}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.analysis.blunders}</p>
                </div>
              </div>
              {activeReview && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                  <span className={`font-semibold ${CLASS_STYLES[activeReview.classification].color}`}>
                    {activeReview.san} · {CLASS_STYLES[activeReview.classification].label}
                  </span>
                  <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeReview.explanation}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Move History */}
          <section className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.analysis.moveHistory}
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {history.length} plies
              </span>
            </div>

            {movePairs.length === 0 ? (
              <p className="px-4 py-6 text-xs text-slate-500 dark:text-slate-400">
                {t.analysis.noMovesYet}
              </p>
            ) : (
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-xs font-mono tabular-nums">
                  <tbody>
                    {movePairs.map((pair) => {
                      const wRev = reviewByPly.get(pair.white.ply);
                      const bRev = pair.black ? reviewByPly.get(pair.black.ply) : undefined;
                      return (
                        <tr
                          key={pair.num}
                          className="border-b border-slate-100 dark:border-slate-800/60 last:border-b-0"
                        >
                          <td className="w-10 px-3 py-1.5 text-slate-400">{pair.num}.</td>
                          <td className="px-1 py-1">
                            <button
                              type="button"
                              onClick={() => onJumpToPly(pair.white.ply)}
                              className={`w-full text-left px-2 py-1 rounded-md transition-colors flex items-center justify-between gap-2 ${
                                currentPly === pair.white.ply
                                  ? 'bg-blue-600 text-white'
                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              <span>{pair.white.san}</span>
                              {wRev && currentPly !== pair.white.ply && (
                                <span className={`text-[10px] ${CLASS_STYLES[wRev.classification].color}`}>
                                  {CLASS_STYLES[wRev.classification].label}
                                </span>
                              )}
                            </button>
                          </td>
                          <td className="px-1 py-1">
                            {pair.black && (
                              <button
                                type="button"
                                onClick={() => onJumpToPly(pair.black!.ply)}
                                className={`w-full text-left px-2 py-1 rounded-md transition-colors flex items-center justify-between gap-2 ${
                                  currentPly === pair.black.ply
                                    ? 'bg-blue-600 text-white'
                                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                <span>{pair.black.san}</span>
                                {bRev && currentPly !== pair.black.ply && (
                                  <span className={`text-[10px] ${CLASS_STYLES[bRev.classification].color}`}>
                                    {CLASS_STYLES[bRev.classification].label}
                                  </span>
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* FEN Input / Copy */}
          <section className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="fen-input"
                className="text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                {t.analysis.fenLabel}
              </label>
              <button
                type="button"
                onClick={handleCopyFen}
                className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedFen ? 'Copied' : 'Copy'}
              </button>
            </div>
            <form onSubmit={handleApplyFen} className="flex items-center gap-2">
              <input
                id="fen-input"
                type="text"
                value={fenDraft}
                onChange={(e) => setFenDraft(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-[#0D1015] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <button
                type="submit"
                className="py-2 px-3 rounded-lg bg-slate-900 dark:bg-slate-200 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                {t.analysis.applyFen}
              </button>
            </form>
            {fenError && <p className="mt-1.5 text-xs text-red-500">{fenError}</p>}
          </section>
        </div>
      </div>

      {/* PGN Import Modal */}
      {pgnOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 shadow-2xl p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.analysis.pgnModalTitle}
            </h2>
            <form onSubmit={handleImportSubmit} className="mt-4 flex flex-col gap-3">
              <textarea
                rows={7}
                value={pgnText}
                onChange={(e) => setPgnText(e.target.value)}
                placeholder={t.analysis.pgnPlaceholder}
                className="w-full p-3 rounded-lg font-mono text-xs bg-slate-50 dark:bg-[#0D1015] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              {pgnError && <p className="text-xs text-red-500">{pgnError}</p>}
              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pgn,text/plain"
                    onChange={handlePgnFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Upload .pgn file
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPgnOpen(false);
                      setPgnError(null);
                    }}
                    className="py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {t.analysis.cancel}
                  </button>
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                  >
                    {t.analysis.importBtn}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
