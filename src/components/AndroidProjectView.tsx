import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode, Folder, Info } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface AndroidProjectViewProps {
  t: Translations;
}

interface AndroidFileItem {
  path: string;
  size: number;
}

export const AndroidProjectView: React.FC<AndroidProjectViewProps> = ({ t }) => {
  const [files, setFiles] = useState<AndroidFileItem[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingFile, setLoadingFile] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/android-files')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load project file list');
        return res.json();
      })
      .then((data: { files: AndroidFileItem[] }) => {
        if (!active) return;
        setFiles(data.files);
        const preferred =
          data.files.find((f) => f.path === 'README.md')?.path ??
          data.files[0]?.path ??
          '';
        setSelectedPath(preferred);
        setLoadingList(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load Android files');
        setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedPath) return;
    let active = true;
    setLoadingFile(true);
    fetch(`/api/android-file?path=${encodeURIComponent(selectedPath)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load file content');
        return res.json();
      })
      .then((data: { path: string; content: string }) => {
        if (!active) return;
        setContent(data.content);
        setLoadingFile(false);
      })
      .catch(() => {
        if (!active) return;
        setContent('// Unable to load file content');
        setLoadingFile(false);
      });
    return () => {
      active = false;
    };
  }, [selectedPath]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.android.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            {t.android.subtitle}
          </p>
        </div>
        <a
          href="/api/download-android-zip"
          className="inline-flex items-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          {t.android.downloadBtn}
        </a>
      </div>

      {/* Honest external binary notice */}
      <div className="mt-5 rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
        <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {t.android.buildChecklistTitle}
          </p>
          <p className="mt-1">{t.android.honestyNote}</p>
          <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            Required external assets for full device build: jniLibs/arm64-v8a/libstockfish.so · assets/models/chess_piece_classifier.onnx · OpenCV Android SDK
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Project browser */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-4 rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Folder className="w-3.5 h-3.5 text-slate-500" />
              {t.android.filesLabel}
            </span>
            <span className="font-mono tabular-nums text-slate-500">{files.length}</span>
          </div>
          <div className="max-h-[560px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
            {loadingList ? (
              <p className="p-4 text-xs text-slate-500">Loading project tree...</p>
            ) : (
              files.map((file) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors ${
                    selectedPath === file.path
                      ? 'bg-blue-600/12 text-blue-600 dark:text-blue-400 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span className="font-mono truncate flex items-center gap-2">
                    <FileCode className="w-3.5 h-3.5 shrink-0 opacity-65" />
                    {file.path}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-slate-400 shrink-0">
                    {(file.size / 1024).toFixed(1)}k
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        <section className="lg:col-span-8 rounded-xl bg-white dark:bg-[#151A22] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <span className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate">
              {selectedPath || '—'}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!content}
              className="flex items-center gap-1.5 py-1 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? t.android.copied : t.android.copyCode}
            </button>
          </div>
          <div className="max-h-[560px] overflow-auto bg-[#0D1015] text-slate-200 p-4">
            {loadingFile ? (
              <p className="text-xs font-mono text-slate-400">Loading file...</p>
            ) : (
              <pre className="text-xs font-mono leading-relaxed whitespace-pre">
                <code>{content}</code>
              </pre>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
