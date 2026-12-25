import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Download, Search, Trash2 } from 'lucide-react';
import type { SavedGame } from '../types/chess';
import type { Translations } from '../i18n/translations';

interface HistoryViewProps {
  games: SavedGame[];
  t: Translations;
  onOpenGame: (game: SavedGame) => void;
  onDeleteGame: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  games,
  t,
  onOpenGame,
  onDeleteGame,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return games;
    return games.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.opening.toLowerCase().includes(q) ||
        g.eco.toLowerCase().includes(q) ||
        (g.white ?? '').toLowerCase().includes(q) ||
        (g.black ?? '').toLowerCase().includes(q)
    );
  }, [games, query]);

  const handleExport = (game: SavedGame) => {
    const content = game.pgn || `[Event "${game.title}"]\n[FEN "${game.fen}"]\n[Result "${game.result}"]\n\n*`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${game.title.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.history.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t.history.subtitle}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.history.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 rounded-lg text-xs bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-12 text-center max-w-md mx-auto py-12">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.history.emptyTitle}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {t.history.emptyBody}
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="text-left font-medium px-4 py-3">Game</th>
                <th className="text-left font-medium px-4 py-3">Opening</th>
                <th className="text-right font-medium px-4 py-3">Moves</th>
                <th className="text-right font-medium px-4 py-3">Date</th>
                <th className="text-right font-medium px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((game) => (
                <tr
                  key={game.id}
                  className="border-b border-slate-100 dark:border-slate-800/70 last:border-b-0 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{game.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {game.result}
                      {typeof game.blunders === 'number' && ` · ${game.blunders} blunders`}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {game.eco} · {game.opening}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                    {Math.ceil(game.movesCount / 2)} {t.history.moves}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                    {new Date(game.date).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenGame(game)}
                        className="flex items-center gap-1 py-1.5 px-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium whitespace-nowrap"
                      >
                        {t.history.openAnalysis}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport(game)}
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                        title={t.history.exportPgn}
                        aria-label={t.history.exportPgn}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGame(game.id)}
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-red-500/10 hover:text-red-600 text-slate-500"
                        title={t.history.deleteGame}
                        aria-label={t.history.deleteGame}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
