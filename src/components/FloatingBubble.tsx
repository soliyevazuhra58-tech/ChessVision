import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Crown,
  Pause,
  Play,
  ScanLine,
  Settings,
  Square,
  X,
} from 'lucide-react';
import type { AppSettings, AssistantState, PlayerColor } from '../types/chess';
import type { Translations } from '../i18n/translations';

interface FloatingBubbleProps {
  state: AssistantState;
  settings: AppSettings;
  t: Translations;
  bestMoveLabel?: string | null;
  evalLabel?: string | null;
  confidence?: number | null;
  onStart: () => void;
  onStop: () => void;
  onOpenSettings: () => void;
  onSelectColor: (color: PlayerColor) => void;
}

const STATE_STYLES: Record<AssistantState, { accent: string; text: string; bg: string }> = {
  IDLE: { accent: 'border-slate-400/50', text: 'text-slate-600 dark:text-slate-300', bg: 'bg-slate-500/15' },
  SCANNING: { accent: 'border-blue-500/70', text: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/15' },
  BOARD_FOUND: { accent: 'border-emerald-500/80', text: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/15' },
  BOARD_NOT_FOUND: { accent: 'border-amber-500/80', text: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/15' },
  COLOR_SELECTION: { accent: 'border-blue-500/80', text: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/15' },
  READY: { accent: 'border-emerald-500/80', text: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/15' },
  ANALYZING: { accent: 'border-emerald-500/80', text: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/15' },
  STOPPED: { accent: 'border-slate-500/50', text: 'text-slate-600 dark:text-slate-400', bg: 'bg-slate-500/15' },
  ERROR: { accent: 'border-red-500/80', text: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/15' },
};

export const FloatingBubble: React.FC<FloatingBubbleProps> = ({
  state,
  settings,
  t,
  bestMoveLabel,
  evalLabel,
  confidence,
  onStart,
  onStop,
  onOpenSettings,
  onSelectColor,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 82) : 24,
    y: typeof window !== 'undefined' ? Math.max(88, window.innerHeight - 130) : 400,
  }));

  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const offsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleResize = () => {
      setPos((prev) => ({
        x: Math.min(Math.max(12, prev.x), Math.max(12, window.innerWidth - settings.bubbleSize - 12)),
        y: Math.min(Math.max(72, prev.y), Math.max(72, window.innerHeight - settings.bubbleSize - 12)),
      }));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [settings.bubbleSize]);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    draggingRef.current = true;
    movedRef.current = false;
    offsetRef.current = {
      x: e.clientX - pos.x,
      y: e.clientY - pos.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    const nextX = e.clientX - offsetRef.current.x;
    const nextY = e.clientY - offsetRef.current.y;
    if (Math.hypot(nextX - pos.x, nextY - pos.y) > 4) {
      movedRef.current = true;
    }
    const clampedX = Math.min(Math.max(12, nextX), window.innerWidth - settings.bubbleSize - 12);
    const clampedY = Math.min(Math.max(72, nextY), window.innerHeight - settings.bubbleSize - 12);
    setPos({ x: clampedX, y: clampedY });
  };

  const onPointerUp = () => {
    draggingRef.current = false;
    if (!movedRef.current) {
      setExpanded((v) => !v);
    }
  };

  const styleMeta = STATE_STYLES[state];
  const isRightHalf = typeof window !== 'undefined' ? pos.x > window.innerWidth / 2 : true;
  const isLowerHalf = typeof window !== 'undefined' ? pos.y > window.innerHeight / 2 : true;

  const renderStateIcon = () => {
    switch (state) {
      case 'SCANNING':
        return <ScanLine className="w-5 h-5" />;
      case 'ANALYZING':
        return <Activity className="w-5 h-5" />;
      case 'BOARD_FOUND':
      case 'READY':
        return <CheckCircle2 className="w-5 h-5" />;
      case 'BOARD_NOT_FOUND':
      case 'ERROR':
        return <AlertCircle className="w-5 h-5" />;
      case 'STOPPED':
        return <Pause className="w-5 h-5" />;
      default:
        return <Crown className="w-5 h-5" />;
    }
  };

  return (
    <div
      className="fixed z-40 pointer-events-none"
      style={{
        left: 0,
        top: 0,
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
    >
      {/* Active scan ring (only when actively scanning) */}
      {(state === 'SCANNING' || state === 'ANALYZING') && (
        <div
          className="absolute inset-0 rounded-full border border-emerald-500/70 bubble-ring pointer-events-none"
          style={{ width: settings.bubbleSize, height: settings.bubbleSize }}
        />
      )}

      {/* Draggable glassmorphic floating button */}
      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        aria-label={expanded ? t.floating.collapse : t.floating.expand}
        title={t.floating.dragHint}
        style={{
          width: settings.bubbleSize,
          height: settings.bubbleSize,
          opacity: settings.bubbleOpacity,
        }}
        className={`pointer-events-auto relative flex items-center justify-center rounded-full backdrop-blur-xl bg-white/80 dark:bg-[#171C24]/85 border ${styleMeta.accent} shadow-lg hover:scale-105 active:scale-95 transition-transform duration-150 cursor-grab active:cursor-grabbing ${styleMeta.text}`}
      >
        {renderStateIcon()}
      </button>

      {/* Expandable compact floating panel */}
      {expanded && (
        <div
          className={`pointer-events-auto absolute w-64 rounded-xl backdrop-blur-xl bg-white/92 dark:bg-[#151A22]/94 border border-slate-200 dark:border-slate-700/80 shadow-2xl p-3.5 text-slate-900 dark:text-slate-100 ${
            isRightHalf ? 'right-0' : 'left-0'
          } ${isLowerHalf ? 'bottom-full mb-3' : 'top-full mt-3'}`}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.floating.status}
              </p>
              <p className={`text-xs font-mono font-semibold truncate ${styleMeta.text}`}>
                {t.states[state]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={t.floating.collapse}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Context readout */}
          {(bestMoveLabel || typeof confidence === 'number') && (
            <div className="py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums">
              {bestMoveLabel ? (
                <span>
                  Best: <strong className="text-emerald-600 dark:text-emerald-400">{bestMoveLabel}</strong>
                </span>
              ) : (
                <span className="text-slate-500">Ready</span>
              )}
              {evalLabel && <span className="text-slate-600 dark:text-slate-300">{evalLabel}</span>}
              {!evalLabel && typeof confidence === 'number' && (
                <span className="text-slate-600 dark:text-slate-300">{confidence}%</span>
              )}
            </div>
          )}

          {/* Side switcher */}
          <div className="py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">{t.floating.playingAs}</span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
              <button
                type="button"
                onClick={() => onSelectColor('w')}
                className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                  settings.playerColor === 'w'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t.floating.white}
              </button>
              <button
                type="button"
                onClick={() => onSelectColor('b')}
                className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                  settings.playerColor === 'b'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t.floating.black}
              </button>
            </div>
          </div>

          {/* Primary floating panel actions: START, STOP, SETTINGS */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onStart}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              {t.floating.start}
            </button>
            <button
              type="button"
              onClick={onStop}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5" />
              {t.floating.stop}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              setExpanded(false);
            }}
            className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
            {t.floating.settings}
          </button>

          <p className="mt-2.5 text-[11px] text-center text-slate-500 dark:text-slate-400">
            {t.floating.practiceNote}
          </p>
        </div>
      )}
    </div>
  );
};
