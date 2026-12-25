import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Download } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  type AnalysisResult,
  type AppSettings,
  type AppView,
  type AssistantState,
  type DetectionResult,
  type MoveReviewEntry,
  type PlayerColor,
  type SavedGame,
} from './types/chess';
import { TRANSLATIONS } from './i18n/translations';
import { formatScore } from './engine/chessEngine';
import { stockfishClient } from './engine/stockfishClient';
import { identifyOpening, SAMPLE_GAMES } from './chess/openings';
import { playFeedbackSound, triggerHaptic } from './utils/sound';
import { AnalysisView } from './components/AnalysisView';
import { VisionView } from './components/VisionView';
import { HistoryView } from './components/HistoryView';
import { AndroidProjectView } from './components/AndroidProjectView';
import { SettingsView } from './components/SettingsView';
import { FloatingBubble } from './components/FloatingBubble';
import { ColorSelectionModal } from './components/ColorSelectionModal';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const SETTINGS_KEY = 'chessvision_settings_v1';
const HISTORY_KEY = 'chessvision_history_v1';

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    // Upgrade legacy alpha-beta depths (<4) to Stockfish default depth
    if (typeof parsed.engineDepth !== 'number' || parsed.engineDepth < 4) {
      parsed.engineDepth = DEFAULT_SETTINGS.engineDepth;
    }
    return parsed;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadHistory(): SavedGame[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) {
      // Seed one classic reference game so History is immediately useful
      const opera = SAMPLE_GAMES[0];
      return [
        {
          id: 'seed-opera-1858',
          title: opera.title,
          date: new Date('2026-12-20T12:00:00Z').toISOString(),
          pgn: opera.pgn,
          fen: START_FEN,
          opening: 'Philidor Defense',
          eco: 'C41',
          movesCount: 33,
          playerColor: 'w',
          result: '1-0',
          white: 'Paul Morphy',
          black: 'Duke Karl / Count Isouard',
        },
      ];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [savedGames, setSavedGames] = useState<SavedGame[]>(loadHistory);
  const [view, setView] = useState<AppView>('analysis');
  const [assistantState, setAssistantState] = useState<AssistantState>('IDLE');
  const [colorModalOpen, setColorModalOpen] = useState(false);
  const [lastConfidence, setLastConfidence] = useState<number | null>(null);

  // Chess game timeline state
  const [startFen, setStartFen] = useState<string>(START_FEN);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [fenTimeline, setFenTimeline] = useState<string[]>([START_FEN]);
  const [moveCoords, setMoveCoords] = useState<Array<{ from: string; to: string }>>([]);
  const [currentPly, setCurrentPly] = useState<number>(0);
  const [gameTitle, setGameTitle] = useState<string>('Practice Session');

  // Engine & review state
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [engineName, setEngineName] = useState<string>('Stockfish 19 WASM');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewEntries, setReviewEntries] = useState<MoveReviewEntry[]>([]);

  const searchSeqRef = useRef<number>(0);

  const t = TRANSLATIONS[settings.language];
  const currentFen = fenTimeline[currentPly] ?? START_FEN;
  const lastMove = currentPly > 0 ? moveCoords[currentPly - 1] ?? null : null;

  const opening = useMemo(
    () => identifyOpening(moveHistory.slice(0, currentPly)),
    [moveHistory, currentPly]
  );

  // Sync Tailwind v4 dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(savedGames));
    } catch {
      // ignore quota errors
    }
  }, [savedGames]);

  // Run real Stockfish 19 WASM worker whenever FEN/depth/multiPv changes
  useEffect(() => {
    if (assistantState === 'STOPPED') {
      stockfishClient.stop();
      setIsAnalyzing(false);
      return;
    }

    const seq = ++searchSeqRef.current;
    setIsAnalyzing(true);

    stockfishClient
      .analyze(currentFen, settings.engineDepth, settings.multiPv, (partial) => {
        if (searchSeqRef.current !== seq) return;
        setAnalysis(partial);
      })
      .then(({ result, engineName: activeName }) => {
        if (searchSeqRef.current !== seq) return;
        setAnalysis(result);
        setEngineName(activeName);
        setIsAnalyzing(false);
      })
      .catch(() => {
        if (searchSeqRef.current !== seq) return;
        setIsAnalyzing(false);
      });

    return () => {
      stockfishClient.stop();
    };
  }, [currentFen, settings.engineDepth, settings.multiPv, assistantState]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const rebuildFromMoves = useCallback((initialFen: string, sans: string[]) => {
    const chess = new Chess(initialFen);
    const fens: string[] = [chess.fen()];
    const coords: Array<{ from: string; to: string }> = [];
    const validSans: string[] = [];

    for (const san of sans) {
      const m = chess.move(san);
      if (!m) break;
      validSans.push(m.san);
      fens.push(chess.fen());
      coords.push({ from: m.from, to: m.to });
    }

    setStartFen(initialFen);
    setMoveHistory(validSans);
    setFenTimeline(fens);
    setMoveCoords(coords);
    setCurrentPly(validSans.length);
  }, []);

  const handleMove = useCallback(
    (from: string, to: string, promotion?: string) => {
      try {
        const chess = new Chess(currentFen);
        const move = chess.move({ from, to, promotion: promotion as 'q' | 'r' | 'b' | 'n' | undefined });
        if (!move) return;

        const baseSans = moveHistory.slice(0, currentPly);
        const baseFens = fenTimeline.slice(0, currentPly + 1);
        const baseCoords = moveCoords.slice(0, currentPly);

        setMoveHistory([...baseSans, move.san]);
        setFenTimeline([...baseFens, chess.fen()]);
        setMoveCoords([...baseCoords, { from: move.from, to: move.to }]);
        setCurrentPly(currentPly + 1);
        setReviewEntries([]);

        if (chess.isCheck()) {
          playFeedbackSound('check', settings.soundEnabled);
          triggerHaptic(settings.vibrationEnabled, [20, 30, 20]);
        } else if (move.flags.includes('k') || move.flags.includes('q')) {
          playFeedbackSound('castle', settings.soundEnabled);
          triggerHaptic(settings.vibrationEnabled, 18);
        } else if (move.captured) {
          playFeedbackSound('capture', settings.soundEnabled);
          triggerHaptic(settings.vibrationEnabled, 22);
        } else {
          playFeedbackSound('move', settings.soundEnabled);
          triggerHaptic(settings.vibrationEnabled, 12);
        }
      } catch {
        // ignore illegal move attempts
      }
    },
    [currentFen, moveHistory, fenTimeline, moveCoords, currentPly, settings.soundEnabled, settings.vibrationEnabled]
  );

  const handlePlaySan = useCallback(
    (san: string) => {
      try {
        const chess = new Chess(currentFen);
        const move = chess.move(san);
        if (!move) return;
        handleMove(move.from, move.to, move.promotion);
      } catch {
        // ignore
      }
    },
    [currentFen, handleMove]
  );

  const handleUndo = useCallback(() => {
    if (currentPly <= 0) return;
    setCurrentPly((p) => p - 1);
    playFeedbackSound('click', settings.soundEnabled);
  }, [currentPly, settings.soundEnabled]);

  const handleResetBoard = useCallback(() => {
    setStartFen(START_FEN);
    setMoveHistory([]);
    setFenTimeline([START_FEN]);
    setMoveCoords([]);
    setCurrentPly(0);
    setReviewEntries([]);
    setGameTitle('Practice Session');
    setAssistantState('READY');
    playFeedbackSound('click', settings.soundEnabled);
  }, [settings.soundEnabled]);

  const handleApplyFen = useCallback((fen: string): boolean => {
    try {
      const chess = new Chess(fen);
      const cleanFen = chess.fen();
      setStartFen(cleanFen);
      setMoveHistory([]);
      setFenTimeline([cleanFen]);
      setMoveCoords([]);
      setCurrentPly(0);
      setReviewEntries([]);
      setAssistantState('ANALYZING');
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleImportPgn = useCallback(
    (pgn: string, title?: string): boolean => {
      try {
        const chess = new Chess();
        chess.loadPgn(pgn);
        const sans = chess.history();
        const headers = chess.getHeaders();
        const baseFen = headers.FEN || START_FEN;
        rebuildFromMoves(baseFen, sans);
        setReviewEntries([]);
        const computedTitle =
          title ||
          (headers.White && headers.Black
            ? `${headers.White} vs ${headers.Black}`
            : headers.Event || 'Imported PGN');
        setGameTitle(computedTitle);
        setAssistantState('ANALYZING');
        playFeedbackSound('found', settings.soundEnabled);
        return true;
      } catch {
        return false;
      }
    },
    [rebuildFromMoves, settings.soundEnabled]
  );

  const handleRunReview = useCallback(() => {
    if (moveHistory.length === 0) return;
    setIsReviewing(true);
    setAssistantState('ANALYZING');
    const reviewDepth = Math.min(10, Math.max(6, settings.engineDepth - 2));
    stockfishClient
      .reviewGame(moveHistory, reviewDepth)
      .then((entries) => {
        setReviewEntries(entries);
        playFeedbackSound('found', settings.soundEnabled);
      })
      .finally(() => {
        setIsReviewing(false);
      });
  }, [moveHistory, settings.engineDepth, settings.soundEnabled]);

  const handleSaveGame = useCallback(
    (titleOverride?: string) => {
      const chess = new Chess(startFen);
      for (const san of moveHistory) {
        chess.move(san);
      }
      const res = chess.isCheckmate()
        ? chess.turn() === 'w'
          ? '0-1'
          : '1-0'
        : chess.isDraw() || chess.isStalemate()
        ? '1/2-1/2'
        : '*';
      const openingInfo = identifyOpening(moveHistory);
      const blunders = reviewEntries.filter((e) => e.classification === 'blunder').length;
      const mistakes = reviewEntries.filter((e) => e.classification === 'mistake').length;

      const entry: SavedGame = {
        id: `game-${Date.now()}`,
        title: titleOverride || gameTitle || openingInfo.name,
        date: new Date().toISOString(),
        pgn: chess.pgn(),
        fen: currentFen,
        opening: openingInfo.name,
        eco: openingInfo.eco,
        movesCount: moveHistory.length,
        playerColor: settings.playerColor,
        result: res,
        blunders: reviewEntries.length > 0 ? blunders : undefined,
        mistakes: reviewEntries.length > 0 ? mistakes : undefined,
      };
      setSavedGames((prev) => [entry, ...prev]);
      playFeedbackSound('click', settings.soundEnabled);
    },
    [startFen, moveHistory, currentFen, gameTitle, settings.playerColor, settings.soundEnabled, reviewEntries]
  );

  const handleDetectionResult = useCallback(
    (result: DetectionResult) => {
      setLastConfidence(result.confidence);
      if (result.detected) {
        setAssistantState('BOARD_FOUND');
        playFeedbackSound('found', settings.soundEnabled);
        triggerHaptic(settings.vibrationEnabled, [15, 25, 15]);
        window.setTimeout(() => {
          setAssistantState('COLOR_SELECTION');
          setColorModalOpen(true);
        }, 420);
      } else {
        setAssistantState('BOARD_NOT_FOUND');
        playFeedbackSound('notFound', settings.soundEnabled);
      }
    },
    [settings.soundEnabled, settings.vibrationEnabled]
  );

  const handleFloatingStart = useCallback(() => {
    setView('vision');
    setAssistantState('SCANNING');
    playFeedbackSound('click', settings.soundEnabled);
  }, [settings.soundEnabled]);

  const handleFloatingStop = useCallback(() => {
    searchSeqRef.current++;
    stockfishClient.stop();
    setIsAnalyzing(false);
    setIsReviewing(false);
    setAssistantState('STOPPED');
    playFeedbackSound('click', settings.soundEnabled);
  }, [settings.soundEnabled]);

  const handleSelectColor = useCallback(
    (color: PlayerColor) => {
      updateSettings({ playerColor: color });
      setColorModalOpen(false);
      setAssistantState('READY');
      playFeedbackSound('click', settings.soundEnabled);
    },
    [updateSettings]
  );

  const handleOpenSavedGame = useCallback(
    (game: SavedGame) => {
      if (game.pgn && game.pgn.trim().length > 0) {
        const ok = handleImportPgn(game.pgn, game.title);
        if (!ok) handleApplyFen(game.fen);
      } else {
        handleApplyFen(game.fen);
      }
      updateSettings({ playerColor: game.playerColor });
      setView('analysis');
    },
    [handleImportPgn, handleApplyFen, updateSettings]
  );

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'analysis', label: t.nav.analysis },
    { id: 'vision', label: t.nav.vision },
    { id: 'history', label: t.nav.history },
    { id: 'android', label: t.nav.android },
    { id: 'settings', label: t.nav.settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0D1015] text-[#111827] dark:text-[#F1F5F9] transition-colors duration-150">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 border-b border-slate-200/80 dark:border-slate-800/80 bg-[#F7F8FA]/90 dark:bg-[#0D1015]/90 backdrop-blur-md">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => setView('analysis')}
          className="text-base font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          ChessVision AI
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                view === item.id
                  ? 'border-blue-600 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <a
          href="/api/download-android-zip"
          className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          {t.nav.downloadZip}
        </a>
      </header>

      {/* Mobile navigation strip */}
      <nav className="md:hidden flex items-center gap-1 px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 overflow-x-auto bg-[#F7F8FA] dark:bg-[#0D1015]">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setView(item.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              view === item.id
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Main view */}
      <main className="flex-1 pb-16">
        {view === 'analysis' && (
          <AnalysisView
            fen={currentFen}
            history={moveHistory}
            currentPly={currentPly}
            lastMove={lastMove}
            analysis={analysis}
            engineName={engineName}
            isAnalyzing={isAnalyzing}
            isReviewing={isReviewing}
            reviewEntries={reviewEntries}
            opening={opening}
            settings={settings}
            t={t}
            onMove={handleMove}
            onPlaySan={handlePlaySan}
            onJumpToPly={setCurrentPly}
            onUndo={handleUndo}
            onReset={handleResetBoard}
            onFlip={() => updateSettings({ playerColor: settings.playerColor === 'w' ? 'b' : 'w' })}
            onApplyFen={handleApplyFen}
            onImportPgn={handleImportPgn}
            onRunReview={handleRunReview}
            onSaveGame={handleSaveGame}
            onSelectColorPrompt={() => setColorModalOpen(true)}
          />
        )}

        {view === 'vision' && (
          <VisionView
            settings={settings}
            t={t}
            onDetectionResult={handleDetectionResult}
            onOpenInAnalysis={(fen) => {
              handleApplyFen(fen);
              setView('analysis');
            }}
            onStartScan={() => setAssistantState('SCANNING')}
            onStopScan={() => setAssistantState('STOPPED')}
          />
        )}

        {view === 'history' && (
          <HistoryView
            games={savedGames}
            t={t}
            onOpenGame={handleOpenSavedGame}
            onDeleteGame={(id) => setSavedGames((prev) => prev.filter((g) => g.id !== id))}
          />
        )}

        {view === 'android' && <AndroidProjectView t={t} />}

        {view === 'settings' && (
          <SettingsView
            settings={settings}
            t={t}
            onUpdate={updateSettings}
            onReset={resetSettings}
            onClearHistory={() => setSavedGames([])}
          />
        )}
      </main>

      {/* Draggable Floating Assistant Overlay */}
      <FloatingBubble
        state={assistantState}
        settings={settings}
        t={t}
        bestMoveLabel={analysis?.bestMove?.moveSan ?? null}
        evalLabel={analysis ? formatScore(analysis.scoreCp, analysis.mateIn) : null}
        confidence={lastConfidence}
        onStart={handleFloatingStart}
        onStop={handleFloatingStop}
        onOpenSettings={() => setView('settings')}
        onSelectColor={handleSelectColor}
      />

      {/* Side Selection Dialog */}
      <ColorSelectionModal
        open={colorModalOpen}
        t={t}
        onSelect={handleSelectColor}
        onClose={() => setColorModalOpen(false)}
      />
    </div>
  );
}
