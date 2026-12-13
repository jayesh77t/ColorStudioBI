import React, { useId, useState } from 'react';
import { Bookmark, Check, Copy, RefreshCw, Sparkles } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import type { HarmonyMode } from '../../types/theme';
import { useThemeStore } from '../../store/themeStore';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { generatePaletteByMode, normalizeHex } from '../../utils/color';

const HARMONY_MODES: ReadonlyArray<{ id: HarmonyMode; label: string; desc: string }> = [
  { id: 'colorblind-safe', label: 'Colorblind Safe (CVD)', desc: 'Okabe-Ito blue, vermilion & teal separation' },
  { id: 'random', label: 'Random Harmony', desc: 'Balanced automatic palette' },
  { id: 'complementary', label: 'Complementary', desc: 'Opposite hue contrast' },
  { id: 'analogous', label: 'Analogous', desc: 'Adjacent smooth hues' },
  { id: 'triadic', label: 'Triadic', desc: '120° balanced triangle' },
  { id: 'split-complementary', label: 'Split Complementary', desc: 'Soft opposing triad' },
  { id: 'tetradic', label: 'Tetradic', desc: '4-point color rectangle' },
  { id: 'monochromatic', label: 'Monochromatic', desc: 'Single-hue shade ramp' },
  { id: 'pastel', label: 'Soft Pastel', desc: 'Airy low-saturation tones' },
  { id: 'dark', label: 'Dark Mode', desc: 'Obsidian canvas & bright marks' },
  { id: 'professional', label: 'Executive Pro', desc: 'Restrained corporate palette' },
];

export const PaletteGeneratorPanel: React.FC = () => {
  const { theme, commitTheme, saveCurrentTheme, showToast } = useThemeStore(
    useShallow((s) => ({
      theme: s.theme,
      commitTheme: s.commitTheme,
      saveCurrentTheme: s.saveCurrentTheme,
      showToast: s.showToast,
    }))
  );
  const seedTextId = useId();
  const [seedColor, setSeedColor] = useState(theme.colors.primary);
  const [selectedMode, setSelectedMode] = useState<HarmonyMode>('analogous');
  const { copied, copy } = useCopyToClipboard(1500);

  const handleGenerate = (mode = selectedMode) => {
    setSelectedMode(mode);
    commitTheme(generatePaletteByMode(mode, seedColor, theme), true);
    showToast(`Generated ${mode} palette`, 'success');
  };

  const handleCopyPalette = async () => {
    if (await copy(theme.colors.dataColors.join(', '))) showToast('Copied palette hex codes', 'success');
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">Palette Generator</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Start with one seed color and generate full harmonious dashboard themes.
        </p>
      </div>

      {/* Seed Color */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <label htmlFor={seedTextId} className="text-xs font-semibold text-slate-700">
          Seed Color
        </label>
        <div className="mt-2 flex items-center gap-2">
          <label className="relative h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-slate-300">
            <input
              type="color"
              aria-label="Seed color picker"
              value={seedColor}
              onChange={(e) => setSeedColor(e.target.value.toUpperCase())}
              className="absolute -inset-2 h-12 w-12 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <input
            id={seedTextId}
            type="text"
            value={seedColor}
            maxLength={7}
            spellCheck={false}
            onChange={(e) => setSeedColor(e.target.value)}
            onBlur={() => setSeedColor(normalizeHex(seedColor) ?? theme.colors.primary)}
            className="font-mono-code min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-500"
          />
          <button
            type="button"
            onClick={() => handleGenerate(selectedMode)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Generate
          </button>
        </div>
      </div>

      {/* Active Data Colors Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">Current Palette</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleCopyPalette}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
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
              onClick={() => saveCurrentTheme()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <Bookmark className="h-3 w-3" aria-hidden="true" />
              Save
            </button>
          </div>
        </div>
        <ul
          aria-label="Current chart data colors"
          className="mt-2.5 flex h-7 overflow-hidden rounded-lg border border-black/5"
        >
          {theme.colors.dataColors.map((hex, i) => (
            <li key={`${i}-${hex}`} title={hex} aria-label={hex} className="flex-1" style={{ backgroundColor: hex }} />
          ))}
        </ul>
      </div>

      {/* Harmony Rules */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-slate-700">Harmony Rules</div>
        {HARMONY_MODES.map((m) => {
          const active = selectedMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleGenerate(m.id)}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left transition-all ${
                active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <span>
                <span className="block text-xs font-semibold text-slate-900">{m.label}</span>
                <span className="block text-[11px] text-slate-600">{m.desc}</span>
              </span>
              <Sparkles className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
