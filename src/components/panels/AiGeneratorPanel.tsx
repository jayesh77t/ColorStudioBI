import React, { useEffect, useId, useRef, useState } from 'react';
import { Loader2, Sparkles, Wand2 } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useThemeStore } from '../../store/themeStore';
import { sanitizeTheme } from '../../utils/sanitizeTheme';
import { SegmentedControl } from '../ui/SegmentedControl';

const MAX_PROMPT_LENGTH = 600;
/** Slightly longer than the server's model timeout so the server's error message wins. */
const REQUEST_TIMEOUT_MS = 30_000;

const SUGGESTIONS = [
  'Colorblind-safe executive finance report using Okabe-Ito blue, vermilion, and teal',
  'Nordic fintech executive dashboard with slate blue and mint',
  'Warm terracotta retail analytics with cream canvas',
  'Midnight obsidian SaaS console with electric cyan accents',
  'Sage botanical healthcare report with soft neutral cards',
  'Bold editorial coral and deep charcoal ecommerce theme',
];

type Mode = 'auto' | 'light' | 'dark';
const MODE_OPTIONS: Array<{ value: Mode; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

async function readJsonSafely(res: Response): Promise<Record<string, unknown>> {
  try {
    const data: unknown = await res.json();
    return typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const AiGeneratorPanel: React.FC = () => {
  const { theme, commitTheme, showToast } = useThemeStore(
    useShallow((s) => ({ theme: s.theme, commitTheme: s.commitTheme, showToast: s.showToast }))
  );
  const promptId = useId();
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<Mode>('auto');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  // Cancel any in-flight request when the panel is closed.
  useEffect(
    () => () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    },
    []
  );

  const handleGenerate = async (customPrompt?: string) => {
    const activePrompt = (customPrompt ?? prompt).trim();
    if (!activePrompt) {
      setError('Enter a theme description first.');
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/generate-theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: activePrompt, mode }),
        signal: controller.signal,
      });

      const data = await readJsonSafely(res);
      if (!res.ok) {
        const message = typeof data.error === 'string' ? data.error : null;
        throw new Error(message ?? `The theme service is unavailable (HTTP ${res.status}).`);
      }

      // Never trust the response shape; sanitize it like any other external theme.
      const name = typeof data.name === 'string' ? data.name : 'AI Custom Theme';
      const next = sanitizeTheme(
        {
          ...theme,
          name,
          colors: data.colors,
          chartSettings: { ...theme.chartSettings, tooltipStyle: data.isDark === true ? 'dark' : 'light' },
        },
        theme
      );
      commitTheme(next, true);
      showToast(`Applied AI theme "${next.name}"`, 'success');
    } catch (err) {
      if (controller.signal.aborted && controllerRef.current !== controller) return; // superseded or closed
      setError(
        controller.signal.aborted
          ? 'The request took too long. Please try again.'
          : err instanceof Error
            ? err.message
            : 'Unable to generate theme.'
      );
    } finally {
      clearTimeout(timeout);
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setLoading(false);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">AI Theme Prompt</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Describe your brand, industry, or aesthetic to generate a full Power BI theme.
        </p>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700" htmlFor={promptId}>
          Theme description
        </label>
        <textarea
          id={promptId}
          rows={4}
          value={prompt}
          maxLength={MAX_PROMPT_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
          aria-describedby={`${promptId}-count`}
          placeholder="e.g., Modern SaaS revenue dashboard with coral orange accent and soft warm gray background..."
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800 outline-none focus:border-slate-500"
        />
        <div id={`${promptId}-count`} className="text-right text-[11px] text-slate-600 tabular-nums">
          {prompt.length}/{MAX_PROMPT_LENGTH}
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-xs font-semibold text-slate-700">Surface polarity</div>
        <SegmentedControl label="Surface polarity" options={MODE_OPTIONS} value={mode} onChange={setMode} />
      </div>

      <div aria-live="polite">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            {error}
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={loading}
        aria-busy={loading}
        onClick={() => void handleGenerate()}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Generating palette...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Generate Theme
          </>
        )}
      </button>

      <div className="border-t border-slate-200 pt-3">
        <div className="mb-2 text-xs font-semibold text-slate-700">Try a prompt</div>
        <div className="space-y-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={loading}
              onClick={() => {
                setPrompt(s);
                void handleGenerate(s);
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-[11px] text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Wand2 className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
              <span className="line-clamp-2">{s}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
