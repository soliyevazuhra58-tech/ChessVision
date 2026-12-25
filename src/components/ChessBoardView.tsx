import React, { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { PlayerColor } from '../types/chess';
import { ChessPieceSvg } from './ChessPieces';
import { fenToBoardMap } from '../engine/chessEngine';

export interface BoardArrow {
  from: string;
  to: string;
  color: 'best' | 'alt' | 'threat';
}

interface ChessBoardViewProps {
  fen: string;
  orientation: PlayerColor;
  showCoordinates?: boolean;
  lastMove?: { from: string; to: string } | null;
  arrows?: BoardArrow[];
  interactive?: boolean;
  onMove?: (from: string, to: string, promotion?: string) => void;
  editorMode?: boolean;
  onSquareClickEditor?: (square: string) => void;
  evalScoreCp?: number;
  evalMateIn?: number | null;
  showEvalBar?: boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1];

export const ChessBoardView: React.FC<ChessBoardViewProps> = ({
  fen,
  orientation,
  showCoordinates = true,
  lastMove = null,
  arrows = [],
  interactive = true,
  onMove,
  editorMode = false,
  onSquareClickEditor,
  evalScoreCp = 0,
  evalMateIn = null,
  showEvalBar = false,
}) => {
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: string; to: string; color: PlayerColor } | null>(null);

  const boardMap = useMemo(() => fenToBoardMap(fen), [fen]);

  const chessInstance = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return null;
    }
  }, [fen]);

  const checkedKingSquare = useMemo(() => {
    if (!chessInstance || !chessInstance.isCheck()) return null;
    const turn = chessInstance.turn();
    const targetCode = turn === 'w' ? 'K' : 'k';
    for (const [sq, piece] of Object.entries(boardMap)) {
      if (piece === targetCode) return sq;
    }
    return null;
  }, [chessInstance, boardMap]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare || !chessInstance || editorMode || !interactive) return new Set<string>();
    const moves = chessInstance.moves({ square: selectedSquare as Square, verbose: true });
    return new Set(moves.map((m) => m.to));
  }, [selectedSquare, chessInstance, editorMode, interactive]);

  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();
  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();

  const tryMove = (from: string, to: string) => {
    if (!chessInstance || !onMove) return;
    const moves = chessInstance.moves({ square: from as Square, verbose: true });
    const matching = moves.filter((m) => m.to === to);
    if (matching.length === 0) return;
    const isPromotion = matching.some((m) => Boolean(m.promotion));
    if (isPromotion) {
      setPendingPromotion({ from, to, color: chessInstance.turn() });
      return;
    }
    onMove(from, to);
    setSelectedSquare(null);
  };

  const handleSquareClick = (sq: string) => {
    if (editorMode) {
      onSquareClickEditor?.(sq);
      return;
    }
    if (!interactive || !chessInstance) return;

    if (selectedSquare && selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare && legalTargets.has(sq)) {
      tryMove(selectedSquare, sq);
      return;
    }

    const piece = boardMap[sq];
    if (piece) {
      const pieceColor = piece === piece.toUpperCase() ? 'w' : 'b';
      if (pieceColor === chessInstance.turn()) {
        setSelectedSquare(sq);
        return;
      }
    }
    setSelectedSquare(null);
  };

  // Arrow coordinates (0..800 viewBox)
  const squareToCenter = (sq: string) => {
    const fileIdx = FILES.indexOf(sq[0]);
    const rankNum = parseInt(sq[1], 10);
    const col = orientation === 'w' ? fileIdx : 7 - fileIdx;
    const row = orientation === 'w' ? 8 - rankNum : rankNum - 1;
    return { x: col * 100 + 50, y: row * 100 + 50 };
  };

  // Eval bar White fill % (from White's perspective, inverted visually if orientation === 'b')
  const whitePercent = useMemo(() => {
    if (evalMateIn !== null) {
      return evalMateIn > 0 ? 100 : evalMateIn < 0 ? 0 : evalScoreCp >= 0 ? 100 : 0;
    }
    const clamped = Math.max(-900, Math.min(900, evalScoreCp));
    const sigmoid = 1 / (1 + Math.exp(-clamped / 260));
    return Math.round(sigmoid * 100);
  }, [evalScoreCp, evalMateIn]);

  const evalLabel = useMemo(() => {
    if (evalMateIn !== null) {
      if (evalMateIn === 0) return '#';
      return `M${Math.abs(evalMateIn)}`;
    }
    return `${(Math.abs(evalScoreCp) / 100).toFixed(1)}`;
  }, [evalScoreCp, evalMateIn]);

  const whiteBarAtBottom = orientation === 'w';
  const topBarWhite = !whiteBarAtBottom;

  return (
    <div className="flex items-stretch gap-2.5 select-none w-full">
      {showEvalBar && (
        <div
          className="relative w-7 shrink-0 rounded-md overflow-hidden border border-slate-300 dark:border-slate-700 bg-[#1B2028] flex flex-col justify-between"
          aria-label={`Position evaluation ${evalScoreCp >= 0 ? '+' : ''}${(evalScoreCp / 100).toFixed(2)}`}
        >
          {/* Animated White portion */}
          <div
            className="absolute inset-x-0 bg-[#F1F5F9] transition-transform duration-300 ease-out"
            style={{
              height: '100%',
              transformOrigin: topBarWhite ? 'top' : 'bottom',
              transform: `scaleY(${whitePercent / 100})`,
            }}
          />
          <span
            className={`relative z-10 text-[10px] font-mono font-semibold tabular-nums text-center pt-1.5 leading-none ${
              (topBarWhite && whitePercent > 15) || (!topBarWhite && whitePercent > 85)
                ? 'text-slate-900'
                : 'text-slate-100'
            }`}
          >
            {whitePercent < 50 ? evalLabel : ''}
          </span>
          <span
            className={`relative z-10 text-[10px] font-mono font-semibold tabular-nums text-center pb-1.5 leading-none ${
              (whiteBarAtBottom && whitePercent > 15) || (!whiteBarAtBottom && whitePercent > 85)
                ? 'text-slate-900'
                : 'text-slate-100'
            }`}
          >
            {whitePercent >= 50 ? evalLabel : ''}
          </span>
        </div>
      )}

      {/* Board wrapper */}
      <div className="relative flex-1 aspect-square rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700/80 shadow-sm">
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
          {displayRanks.map((rank, rIdx) =>
            displayFiles.map((file, cIdx) => {
              const sq = `${file}${rank}`;
              const fileIdx = FILES.indexOf(file);
              const isLight = (fileIdx + rank) % 2 === 1;
              const piece = boardMap[sq];
              const isSelected = selectedSquare === sq;
              const isLastFrom = lastMove?.from === sq;
              const isLastTo = lastMove?.to === sq;
              const isTarget = legalTargets.has(sq);
              const isCheckKing = checkedKingSquare === sq;

              // Subtle slate-stone aesthetic matching minimalist dark/light theme
              let bgClass = isLight
                ? 'bg-[#DDE3EC] dark:bg-[#C6CFD9]'
                : 'bg-[#5E7087] dark:bg-[#49586B]';

              if (isLastFrom || isLastTo) {
                bgClass = isLight
                  ? 'bg-[#A7D7C5] dark:bg-[#82C0AA]'
                  : 'bg-[#46826D] dark:bg-[#3A6D5B]';
              }
              if (isSelected) {
                bgClass = isLight ? 'bg-[#93C5FD]' : 'bg-[#3B82F6]';
              }
              if (isCheckKing) {
                bgClass = 'bg-[#DC2626]';
              }

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  draggable={Boolean(piece) && interactive && !editorMode}
                  onDragStart={() => {
                    if (piece && interactive && !editorMode) {
                      setDragFrom(sq);
                      setSelectedSquare(sq);
                    }
                  }}
                  onDragOver={(e) => {
                    if (interactive && !editorMode) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragFrom && dragFrom !== sq) {
                      tryMove(dragFrom, sq);
                    }
                    setDragFrom(null);
                  }}
                  className={`relative w-full h-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 transition-colors duration-100 ${bgClass}`}
                  aria-label={`${sq}${piece ? ` ${piece}` : ''}`}
                >
                  {/* Coordinates */}
                  {showCoordinates && cIdx === 0 && (
                    <span
                      className={`absolute top-0.5 left-1 text-[10px] font-mono font-semibold leading-none pointer-events-none ${
                        isLight ? 'text-[#475569]' : 'text-[#E2E8F0]/90'
                      }`}
                    >
                      {rank}
                    </span>
                  )}
                  {showCoordinates && rIdx === 7 && (
                    <span
                      className={`absolute bottom-0.5 right-1 text-[10px] font-mono font-semibold leading-none pointer-events-none ${
                        isLight ? 'text-[#475569]' : 'text-[#E2E8F0]/90'
                      }`}
                    >
                      {file}
                    </span>
                  )}

                  {/* Legal move indicator */}
                  {isTarget && !piece && (
                    <span className="w-[26%] h-[26%] rounded-full bg-slate-900/25 pointer-events-none" />
                  )}
                  {isTarget && piece && (
                    <span className="absolute inset-[6%] rounded-full border-[3.5px] border-slate-900/35 pointer-events-none" />
                  )}

                  {/* Piece */}
                  {piece && (
                    <div className="w-[84%] h-[84%] transition-transform duration-150">
                      <ChessPieceSvg code={piece} />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Visual directional move arrows */}
        {arrows.length > 0 && (
          <svg
            viewBox="0 0 800 800"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <marker id="arrow-best" markerWidth="4.2" markerHeight="4.2" refX="2.5" refY="2.1" orient="auto">
                <polygon points="0 0, 4.2 2.1, 0 4.2" fill="#10B981" fillOpacity="0.92" />
              </marker>
              <marker id="arrow-alt" markerWidth="3.8" markerHeight="3.8" refX="2.4" refY="1.9" orient="auto">
                <polygon points="0 0, 3.8 1.9, 0 3.8" fill="#3B82F6" fillOpacity="0.7" />
              </marker>
              <marker id="arrow-threat" markerWidth="3.8" markerHeight="3.8" refX="2.4" refY="1.9" orient="auto">
                <polygon points="0 0, 3.8 1.9, 0 3.8" fill="#EF4444" fillOpacity="0.82" />
              </marker>
            </defs>
            {arrows.map((arrow, idx) => {
              const p1 = squareToCenter(arrow.from);
              const p2 = squareToCenter(arrow.to);
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const len = Math.hypot(dx, dy);
              if (len < 1) return null;
              const ux = dx / len;
              const uy = dy / len;
              const startOffset = 22;
              const endOffset = 26;
              const x1 = p1.x + ux * startOffset;
              const y1 = p1.y + uy * startOffset;
              const x2 = p2.x - ux * endOffset;
              const y2 = p2.y - uy * endOffset;

              const strokeColor =
                arrow.color === 'best' ? '#10B981' : arrow.color === 'threat' ? '#EF4444' : '#3B82F6';
              const opacity = arrow.color === 'best' ? 0.88 : arrow.color === 'threat' ? 0.78 : 0.56;
              const width = arrow.color === 'best' ? 14 : 10;

              return (
                <line
                  key={`${arrow.from}-${arrow.to}-${idx}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={strokeColor}
                  strokeWidth={width}
                  strokeLinecap="round"
                  strokeOpacity={opacity}
                  markerEnd={`url(#arrow-${arrow.color})`}
                />
              );
            })}
          </svg>
        )}

        {/* Promotion modal overlay */}
        {pendingPromotion && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center z-20 p-4">
            <div className="bg-white dark:bg-[#171C24] border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-xl flex flex-col items-center gap-3">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Choose promotion piece</p>
              <div className="flex items-center gap-2">
                {(['q', 'r', 'b', 'n'] as const).map((p) => {
                  const code = pendingPromotion.color === 'w' ? p.toUpperCase() : p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        onMove?.(pendingPromotion.from, pendingPromotion.to, p);
                        setPendingPromotion(null);
                        setSelectedSquare(null);
                      }}
                      className="w-14 h-14 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 transition-colors"
                    >
                      <ChessPieceSvg code={code} />
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setPendingPromotion(null)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
