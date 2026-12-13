import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, ShieldAlert, Sparkles } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useThemeStore } from '../../store/themeStore';
import { THEME_PRESETS } from '../../data/presets';
import type { ColorBlindnessType } from '../../types/theme';
import {
  autoFixThemeContrast,
  evaluateColorBlindDistinction,
  evaluateThemeContrast,
  simulateColorBlindness,
} from '../../utils/color';

const CVD_MODES: Array<{ id: ColorBlindnessType; label: string; note: string }> = [
  { id: 'normal', label: 'Normal', note: 'Original dashboard colors' },
  { id: 'deuteranopia', label: 'Deuteranopia', note: 'Green-weak (~5% of males)' },
  { id: 'protanopia', label: 'Protanopia', note: 'Red-weak (~1% of males)' },
  { id: 'tritanopia', label: 'Tritanopia', note: 'Blue-yellow deficiency' },
  { id: 'achromatopsia', label: 'Monochrome', note: 'Total color / grayscale print' },
];

export const AccessibilityPanel: React.FC = () => {
  const { theme, commitTheme, applyPreset, setPreviewPreset, showToast } = useThemeStore(
    useShallow((s) => ({
      theme: s.theme,
      commitTheme: s.commitTheme,
      applyPreset: s.applyPreset,
      setPreviewPreset: s.setPreviewPreset,
      showToast: s.showToast,
    }))
  );
  const [cvdMode, setCvdMode] = useState<ColorBlindnessType>('deuteranopia');

  const checks = useMemo(() => evaluateThemeContrast(theme), [theme]);
  const hasIssues = checks.some((c) => c.status !== 'Good');

  const colorblindPresets = useMemo(
    () => THEME_PRESETS.filter((p) => p.category === 'Colorblind-Safe'),
    []
  );

  const simulatedSeries = useMemo(
    () => theme.colors.dataColors.slice(0, 6).map((c) => simulateColorBlindness(c, cvdMode)),
    [cvdMode, theme.colors.dataColors]
  );

  const simulatedGood = useMemo(
    () => simulateColorBlindness(theme.colors.good, cvdMode),
    [cvdMode, theme.colors.good]
  );
  const simulatedBad = useMemo(
    () => simulateColorBlindness(theme.colors.bad, cvdMode),
    [cvdMode, theme.colors.bad]
  );

  const distinction = useMemo(
    () => evaluateColorBlindDistinction(theme.colors.dataColors, cvdMode),
    [cvdMode, theme.colors.dataColors]
  );

  const handleAutoFix = () => {
    const fixed = autoFixThemeContrast(theme);
    commitTheme(fixed, true);
    showToast('Contrast adjusted to meet WCAG targets', 'success');
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">
          Accessibility &amp; Colorblindness
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Apply colorblind-safe palettes, simulate color vision deficiencies, and audit WCAG contrast.
        </p>
      </div>

      {/* Colorblind-Safe Palettes Quick Switcher */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-sky-700" />
            <span className="text-xs font-semibold text-slate-900">Colorblind-Safe Palettes</span>
          </div>
          <span className="text-[10.5px] font-medium text-slate-600">
            {colorblindPresets.length} verified
          </span>
        </div>
        <p className="mt-1 text-[11px] text-slate-600">
          Designed for Deuteranopia, Protanopia &amp; Tritanopia with blue/vermilion KPI deltas.
        </p>

        <div
          className="mt-2.5 space-y-1.5"
          onMouseLeave={() => setPreviewPreset(null)}
        >
          {colorblindPresets.map((preset) => {
            const isCurrent = theme.name === preset.theme.name;
            return (
              <button
                key={preset.id}
                type="button"
                aria-current={isCurrent ? 'true' : undefined}
                onMouseEnter={() => setPreviewPreset(preset)}
                onMouseLeave={() => setPreviewPreset(null)}
                onFocus={() => setPreviewPreset(preset)}
                onBlur={() => setPreviewPreset(null)}
                onClick={() => applyPreset(preset)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                  isCurrent
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-[11.5px] font-semibold text-slate-900">
                    {preset.name}
                  </div>
                  <div className="text-[10px] text-slate-600">
                    {preset.isDark ? 'Dark CVD-safe' : 'Light CVD-safe'}
                  </div>
                </div>
                <div className="flex h-4 w-24 shrink-0 overflow-hidden rounded border border-black/10" aria-hidden="true">
                  {preset.theme.colors.dataColors.slice(0, 5).map((hex, idx) => (
                    <div key={idx} className="flex-1" style={{ backgroundColor: hex }} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Vision Simulator */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="text-xs font-semibold text-slate-900">Color Vision Simulator</div>
        <p className="mt-0.5 text-[11px] text-slate-600">
          Preview how your current chart series and positive/negative deltas appear under CVD.
        </p>

        <div role="group" aria-label="Color vision type" className="mt-2.5 grid grid-cols-2 gap-1.5">
          {CVD_MODES.map((m) => {
            const active = cvdMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCvdMode(m.id)}
                className={`cursor-pointer rounded-lg px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between text-[10.5px] text-slate-600">
            <span>Top 6 data series ({CVD_MODES.find((m) => m.id === cvdMode)?.note})</span>
          </div>
          <div
            role="img"
            aria-label={`Simulated series colors: ${simulatedSeries.join(', ')}`}
            className="flex h-6 overflow-hidden rounded-lg border border-black/10"
          >
            {simulatedSeries.map((hex, i) => (
              <div
                key={`${i}-${hex}`}
                title={`Series ${i + 1}: ${hex}`}
                className="flex-1"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          {/* Good vs Bad indicator comparison */}
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]">
            <span className="text-slate-600">KPI Delta Pair:</span>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                <span
                  className="h-3 w-3 rounded border border-black/10"
                  style={{ backgroundColor: simulatedGood }}
                />
                Good
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                <span
                  className="h-3 w-3 rounded border border-black/10"
                  style={{ backgroundColor: simulatedBad }}
                />
                Bad
              </span>
            </div>
          </div>

          {cvdMode !== 'normal' && (
            <div
              role="status"
              className={`flex items-start gap-1.5 rounded-lg px-2.5 py-2 text-[11px] ${
                distinction.distinct
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-amber-50 text-amber-900'
              }`}
            >
              {distinction.distinct ? (
                <>
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>Top 4 chart series remain distinct under {cvdMode}.</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>
                    Series {(distinction.collidingPair?.[0] ?? 0) + 1} &amp;{' '}
                    {(distinction.collidingPair?.[1] ?? 1) + 1} look similar under {cvdMode}. Try a
                    Colorblind-Safe palette above.
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* WCAG Contrast Audit */}
      {hasIssues && (
        <button
          type="button"
          onClick={handleAutoFix}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Sparkles className="h-4 w-4" />
          Improve Contrast Automatically
        </button>
      )}

      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-slate-700">WCAG Contrast Checks</div>
        {checks.map((item) => {
          const isGood = item.status === 'Good';
          const isWarn = item.status === 'Needs Improvement';
          return (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-slate-900">{item.label}</div>
                <span
                  className={`font-mono-code shrink-0 text-xs font-bold tabular-nums ${
                    isGood
                      ? 'text-emerald-700'
                      : isWarn
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }`}
                >
                  {item.ratio}:1
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-4 w-4 rounded border border-black/15"
                    aria-hidden="true"
                    style={{ backgroundColor: item.foreground }}
                  />
                  <span className="text-[11px] text-slate-600">on</span>
                  <span
                    className="h-4 w-4 rounded border border-black/15"
                    aria-hidden="true"
                    style={{ backgroundColor: item.background }}
                  />
                  <span className="font-mono-code ml-1 text-[10.5px] text-slate-600">
                    <span className="sr-only">
                      {item.foreground} on {item.background},{' '}
                    </span>
                    min {item.requiredRatio}:1
                  </span>
                </div>

                <div className="flex items-center gap-1 text-[11px] font-semibold">
                  {isGood ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      <span className="text-emerald-700">Good</span>
                    </>
                  ) : isWarn ? (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                      <span className="text-amber-700">Needs Improvement</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-3.5 w-3.5 text-red-700" />
                      <span className="text-red-700">Poor</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
