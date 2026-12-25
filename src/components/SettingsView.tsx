import React, { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import type { AppSettings, Language } from '../types/chess';
import type { Translations } from '../i18n/translations';

interface SettingsViewProps {
  settings: AppSettings;
  t: Translations;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onReset: () => void;
  onClearHistory: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  t,
  onUpdate,
  onReset,
  onClearHistory,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const ToggleRow: React.FC<{
    label: string;
    description?: string;
    checked: boolean;
    onChange: (value: boolean) => void;
  }> = ({ label, description, checked, onChange }) => (
    <div className="py-3.5 flex items-center justify-between gap-4 border-b border-slate-200/70 dark:border-slate-800/70 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{label}</p>
        {description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${
          checked ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.settings.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t.settings.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151A22] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t.settings.resetBtn}
        </button>
      </div>

      <div className="mt-6 flex flex-col gap-5">
        {/* Appearance & Language */}
        <section className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 border-b border-slate-200 dark:border-slate-800">
            {t.settings.appearanceGroup}
          </h2>
          <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
            <div className="py-3.5 flex items-center justify-between gap-4">
              <span className="text-sm font-medium">{t.settings.theme}</span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0D1015] rounded-lg">
                {(['dark', 'light'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdate({ theme: mode })}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      settings.theme === mode
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {mode === 'dark' ? t.settings.dark : t.settings.light}
                  </button>
                ))}
              </div>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-4">
              <span className="text-sm font-medium">{t.settings.language}</span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0D1015] rounded-lg">
                {(
                  [
                    { code: 'en', label: 'English' },
                    { code: 'uz', label: 'O‘zbek' },
                    { code: 'ru', label: 'Русский' },
                  ] as Array<{ code: Language; label: string }>
                ).map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onUpdate({ language: lang.code })}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      settings.language === lang.code
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-4">
              <span className="text-sm font-medium">{t.settings.playerColor}</span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0D1015] rounded-lg">
                <button
                  type="button"
                  onClick={() => onUpdate({ playerColor: 'w' })}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    settings.playerColor === 'w'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {t.floating.white}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ playerColor: 'b' })}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    settings.playerColor === 'b'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {t.floating.black}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Floating overlay */}
        <section className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 border-b border-slate-200 dark:border-slate-800">
            {t.settings.overlayGroup}
          </h2>
          <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label htmlFor="bubble-size" className="text-sm font-medium">
                {t.settings.bubbleSize}
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="bubble-size"
                  type="range"
                  min={44}
                  max={72}
                  step={2}
                  value={settings.bubbleSize}
                  onChange={(e) => onUpdate({ bubbleSize: Number(e.target.value) })}
                  className="w-40 accent-blue-600"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums text-slate-500">
                  {settings.bubbleSize}px
                </span>
              </div>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label htmlFor="bubble-opacity" className="text-sm font-medium">
                {t.settings.bubbleOpacity}
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="bubble-opacity"
                  type="range"
                  min={0.5}
                  max={1}
                  step={0.02}
                  value={settings.bubbleOpacity}
                  onChange={(e) => onUpdate({ bubbleOpacity: Number(e.target.value) })}
                  className="w-40 accent-blue-600"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums text-slate-500">
                  {Math.round(settings.bubbleOpacity * 100)}%
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Detection & Engine */}
        <section className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 border-b border-slate-200 dark:border-slate-800">
            {t.settings.engineGroup}
          </h2>
          <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label htmlFor="conf-thresh" className="text-sm font-medium">
                {t.settings.confidenceThreshold}
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="conf-thresh"
                  type="range"
                  min={40}
                  max={92}
                  step={2}
                  value={settings.confidenceThreshold}
                  onChange={(e) => onUpdate({ confidenceThreshold: Number(e.target.value) })}
                  className="w-40 accent-blue-600"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums text-slate-500">
                  {settings.confidenceThreshold}%
                </span>
              </div>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label htmlFor="engine-depth" className="text-sm font-medium">
                {t.settings.stockfishDepth}
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="engine-depth"
                  type="range"
                  min={4}
                  max={18}
                  step={1}
                  value={settings.engineDepth}
                  onChange={(e) => onUpdate({ engineDepth: Number(e.target.value) })}
                  className="w-40 accent-blue-600"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums text-slate-500">
                  d{settings.engineDepth}
                </span>
              </div>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4">
              <span className="text-sm font-medium">{t.settings.multiPv}</span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0D1015] rounded-lg">
                {[1, 2, 3].map((pv) => (
                  <button
                    key={pv}
                    type="button"
                    onClick={() => onUpdate({ multiPv: pv })}
                    className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                      settings.multiPv === pv
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {pv}
                  </button>
                ))}
              </div>
            </div>
            <ToggleRow
              label={t.settings.showArrows}
              checked={settings.showArrows}
              onChange={(v) => onUpdate({ showArrows: v })}
            />
            <ToggleRow
              label={t.settings.showThreatArrow}
              checked={settings.showThreatArrow}
              onChange={(v) => onUpdate({ showThreatArrow: v })}
            />
            <ToggleRow
              label={t.settings.showCoordinates}
              checked={settings.showCoordinates}
              onChange={(v) => onUpdate({ showCoordinates: v })}
            />
          </div>
        </section>

        {/* Feedback */}
        <section className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 border-b border-slate-200 dark:border-slate-800">
            {t.settings.feedbackGroup}
          </h2>
          <ToggleRow
            label={t.settings.soundFeedback}
            checked={settings.soundEnabled}
            onChange={(v) => onUpdate({ soundEnabled: v })}
          />
          <ToggleRow
            label={t.settings.vibrationFeedback}
            checked={settings.vibrationEnabled}
            onChange={(v) => onUpdate({ vibrationEnabled: v })}
          />
        </section>

        {/* Privacy */}
        <section className="rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 border-b border-slate-200 dark:border-slate-800">
            {t.settings.privacyGroup}
          </h2>
          <ToggleRow
            label={t.settings.localOnlyPrivacy}
            description={t.settings.localOnlyDesc}
            checked={settings.localOnlyPrivacy}
            onChange={(v) => onUpdate({ localOnlyPrivacy: v })}
          />
          <div className="pt-4 flex items-center justify-between gap-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All game history and settings stay in browser local storage.
            </p>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-1.5 py-2 px-3 rounded-lg border border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-medium whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.settings.clearHistoryBtn}
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="py-1.5 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-medium"
                >
                  Confirm
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
