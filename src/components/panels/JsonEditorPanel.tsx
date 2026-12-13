import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, Download, RotateCcw, Sparkles } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { downloadTextFile, sanitizeFilename } from '../../utils/download';
import {
  MAX_THEME_JSON_CHARS,
  parsePowerBiJson,
  themeToPowerBiJson,
  validatePowerBiJson,
} from '../../utils/powerbiJson';

const APPLY_DELAY_MS = 250;
const MAX_GUTTER_LINES = 2000;

export const JsonEditorPanel: React.FC = () => {
  const theme = useThemeStore((s) => s.theme);
  const resetTheme = useThemeStore((s) => s.resetTheme);
  const showToast = useThemeStore((s) => s.showToast);
  const [code, setCode] = useState(() => themeToPowerBiJson(theme));
  const [isDirty, setIsDirty] = useState(false);
  const { copied, copy } = useCopyToClipboard();

  const gutterRef = useRef<HTMLDivElement>(null);
  const pendingCode = useRef<string | null>(null);
  const applyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mirror theme changes made elsewhere (presets, undo) unless the user is mid-edit.
  // Done during render instead of in an effect to avoid a second, redundant render pass.
  const [syncedTheme, setSyncedTheme] = useState(theme);
  if (theme !== syncedTheme) {
    setSyncedTheme(theme);
    if (!isDirty) setCode(themeToPowerBiJson(theme));
  }

  const validation = useMemo(() => validatePowerBiJson(code), [code]);

  /** Applies the latest pending edit to the live theme (without adding an undo step). */
  const applyPending = useCallback(() => {
    if (applyTimer.current !== null) {
      clearTimeout(applyTimer.current);
      applyTimer.current = null;
    }
    const next = pendingCode.current;
    pendingCode.current = null;
    if (next === null) return;
    const { theme: current, commitTheme } = useThemeStore.getState();
    const parsed = parsePowerBiJson(next, current);
    if (parsed.theme) commitTheme(parsed.theme, false);
  }, []);

  // Make sure an edit isn't lost if the panel closes before the timer fires.
  useEffect(() => applyPending, [applyPending]);

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    setIsDirty(true);
    pendingCode.current = nextCode;
    if (applyTimer.current !== null) clearTimeout(applyTimer.current);
    applyTimer.current = setTimeout(applyPending, APPLY_DELAY_MS);
  };

  const handleFormat = () => {
    try {
      setCode(JSON.stringify(JSON.parse(code), null, 2));
      setIsDirty(false);
      showToast('Formatted JSON', 'info');
    } catch {
      showToast('Fix JSON syntax errors before formatting', 'error');
    }
  };

  const handleCopy = async () => {
    if (await copy(code)) showToast('Copied Power BI JSON to clipboard', 'success');
  };

  const handleDownload = () => {
    if (!validation.valid) {
      showToast('Fix JSON errors before downloading', 'error');
      return;
    }
    downloadTextFile(`${sanitizeFilename(theme.name)}.json`, code);
    showToast('Downloaded Power BI theme JSON', 'success');
  };

  const lineCount = Math.min(code.split('\n').length, MAX_GUTTER_LINES);

  return (
    <div className="flex h-full flex-col space-y-3">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">Power BI JSON Editor</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Two-way synchronized schema. Edits update the live dashboard as you type.
        </p>
      </div>

      {/* Action Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleFormat}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Format
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          {copied ? (
            <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
          ) : (
            <Copy className="h-3 w-3" aria-hidden="true" />
          )}
          Copy
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
        >
          <Download className="h-3 w-3" aria-hidden="true" />
          Download
        </button>
        <button
          type="button"
          onClick={() => {
            pendingCode.current = null;
            setIsDirty(false);
            resetTheme();
          }}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Validation Status */}
      <div
        role="status"
        className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] ${
          validation.valid
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-red-200 bg-red-50 text-red-800'
        }`}
      >
        {validation.valid ? (
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
        ) : (
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-700" aria-hidden="true" />
        )}
        <div>{validation.valid ? 'Valid Power BI Desktop theme JSON' : validation.errors[0]}</div>
      </div>

      {/* Code Editor with line gutter */}
      <div className="relative flex min-h-[340px] flex-1 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="font-mono-code select-none overflow-hidden border-r border-slate-800 bg-slate-900/70 px-2 py-3 text-right text-[11px] leading-5 text-slate-400 tabular-nums"
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          aria-label="Power BI Theme JSON Editor"
          aria-invalid={!validation.valid}
          spellCheck={false}
          wrap="off"
          maxLength={MAX_THEME_JSON_CHARS}
          value={code}
          onChange={(e) => handleCodeChange(e.target.value)}
          onScroll={(e) => {
            if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onBlur={() => {
            applyPending();
            // Leaving the editor discards unparsable text and re-syncs with the live theme.
            const current = useThemeStore.getState().theme;
            setSyncedTheme(current);
            setCode(themeToPowerBiJson(current));
            setIsDirty(false);
          }}
          className="font-mono-code studio-scroll h-full min-h-[340px] w-full resize-none bg-transparent p-3 text-[11px] leading-5 text-emerald-200 outline-none"
        />
      </div>
    </div>
  );
};
