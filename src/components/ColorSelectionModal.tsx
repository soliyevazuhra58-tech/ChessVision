import React from 'react';
import { X } from 'lucide-react';
import type { PlayerColor } from '../types/chess';
import type { Translations } from '../i18n/translations';
import { ChessPieceSvg } from './ChessPieces';

interface ColorSelectionModalProps {
  open: boolean;
  t: Translations;
  onSelect: (color: PlayerColor) => void;
  onClose: () => void;
}

export const ColorSelectionModal: React.FC<ColorSelectionModalProps> = ({
  open,
  t,
  onSelect,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="color-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 shadow-2xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="color-modal-title"
              className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {t.colorModal.question}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t.colorModal.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onSelect('w')}
            className="group flex flex-col items-center justify-center gap-3 p-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1C222D] hover:border-emerald-500 hover:bg-emerald-500/5 transition-colors"
          >
            <div className="w-16 h-16 transition-transform duration-150 group-hover:scale-105">
              <ChessPieceSvg code="K" />
            </div>
            <span className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.colorModal.whiteOption}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelect('b')}
            className="group flex flex-col items-center justify-center gap-3 p-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1C222D] hover:border-emerald-500 hover:bg-emerald-500/5 transition-colors"
          >
            <div className="w-16 h-16 transition-transform duration-150 group-hover:scale-105">
              <ChessPieceSvg code="k" />
            </div>
            <span className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.colorModal.blackOption}
            </span>
          </button>
        </div>

        <p className="mt-5 text-xs text-center text-slate-500 dark:text-slate-400">
          {t.colorModal.rememberNote}
        </p>
      </div>
    </div>
  );
};
