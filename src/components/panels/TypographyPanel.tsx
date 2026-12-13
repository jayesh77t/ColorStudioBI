import React, { useId } from 'react';
import { RotateCcw } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { DEFAULT_TYPOGRAPHY } from '../../data/presets';
import { FONT_OPTIONS } from '../../data/uiOptions';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SliderField } from '../ui/SliderField';
import type { DashboardTheme } from '../../types/theme';

type Typography = DashboardTheme['typography'];
type SizeKey = Exclude<keyof Typography, 'fontFamily' | 'fontWeight'>;

const WEIGHT_OPTIONS = [
  { label: 'Medium', value: 500 },
  { label: 'SemiBold', value: 600 },
  { label: 'Bold', value: 700 },
];

const SIZE_FIELDS: ReadonlyArray<{ key: SizeKey; label: string; min: number; max: number }> = [
  { key: 'headingSize', label: 'Dashboard Title', min: 18, max: 32 },
  { key: 'kpiSize', label: 'KPI Value Size', min: 20, max: 40 },
  { key: 'chartTitleSize', label: 'Chart Title Size', min: 12, max: 20 },
  { key: 'bodySize', label: 'Body & Label Size', min: 11, max: 16 },
  { key: 'axisSize', label: 'Axis Tick Size', min: 9, max: 14 },
];

export const TypographyPanel: React.FC = () => {
  const typography = useThemeStore((s) => s.theme.typography);
  const patchTheme = useThemeStore((s) => s.patchTheme);
  const fontSelectId = useId();

  const updateTypo = <K extends keyof Typography>(key: K, value: Typography[K]) => {
    patchTheme((prev) => {
      prev.typography[key] = value;
      return prev;
    }, true);
  };

  // A theme imported from elsewhere may use a font that isn't in the list; keep it selectable.
  const fontOptions = FONT_OPTIONS.includes(typography.fontFamily)
    ? FONT_OPTIONS
    : [typography.fontFamily, ...FONT_OPTIONS];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">Typography</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Configure dashboard font family, hierarchy sizes, and weights.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            patchTheme((prev) => {
              prev.typography = { ...DEFAULT_TYPOGRAPHY };
              return prev;
            }, true)
          }
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Font Family */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor={fontSelectId}>
          Font Family
        </label>
        <select
          id={fontSelectId}
          value={typography.fontFamily}
          onChange={(e) => updateTypo('fontFamily', e.target.value)}
          className="w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-slate-500"
        >
          {fontOptions.map((font) => (
            <option key={font} value={font}>
              {font}
            </option>
          ))}
        </select>
      </div>

      {/* Font Weight */}
      <div>
        <div className="mb-1.5 text-xs font-semibold text-slate-700">Heading Weight</div>
        <SegmentedControl
          label="Heading weight"
          options={WEIGHT_OPTIONS}
          value={typography.fontWeight}
          onChange={(weight) => updateTypo('fontWeight', weight)}
        />
      </div>

      {/* Sliders */}
      <div className="space-y-3.5 border-t border-slate-200 pt-4">
        {SIZE_FIELDS.map((field) => (
          <SliderField
            key={field.key}
            label={field.label}
            value={typography[field.key]}
            min={field.min}
            max={field.max}
            unit="px"
            onChange={(value) => updateTypo(field.key, value)}
          />
        ))}
      </div>
    </div>
  );
};
