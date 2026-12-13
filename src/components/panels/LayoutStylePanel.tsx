import React, { useId } from 'react';
import { RotateCcw } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { DEFAULT_CHART_SETTINGS, DEFAULT_LAYOUT } from '../../data/presets';
import { POWERBI_EXPORT_OPTIONS } from '../../data/uiOptions';
import type {
  CardShadowLevel,
  DashboardTheme,
  LayoutDensity,
  LegendPosition,
  TooltipStyle,
} from '../../types/theme';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SliderField } from '../ui/SliderField';

type Layout = DashboardTheme['layout'];
type ChartSettings = DashboardTheme['chartSettings'];

const DENSITY_OPTIONS: Array<{ value: LayoutDensity; label: string }> = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'spacious', label: 'Spacious' },
];
const COLUMN_OPTIONS = [
  { value: 4 as const, label: '4-Col' },
  { value: 3 as const, label: '3-Col' },
];
const TOOLTIP_OPTIONS: Array<{ value: TooltipStyle; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

type LayoutSliderKey = 'cardRadius' | 'cardBorderWidth' | 'cardPadding' | 'chartGap' | 'dashboardPadding';
const GEOMETRY_SLIDERS: ReadonlyArray<{ key: LayoutSliderKey; label: string; min: number; max: number; step: number }> = [
  { key: 'cardRadius', label: 'Corner Radius', min: 0, max: 24, step: 1 },
  { key: 'cardBorderWidth', label: 'Border Width', min: 0, max: 3, step: 1 },
  { key: 'cardPadding', label: 'Card Padding', min: 10, max: 28, step: 1 },
  { key: 'chartGap', label: 'Chart Spacing', min: 8, max: 28, step: 2 },
  { key: 'dashboardPadding', label: 'Canvas Padding', min: 12, max: 36, step: 2 },
];

type ToggleKey = 'gridLines' | 'showAxes' | 'showLabels' | 'showLegend';
const CHART_TOGGLES: ReadonlyArray<{ key: ToggleKey; label: string }> = [
  { key: 'gridLines', label: 'Show Grid Lines' },
  { key: 'showAxes', label: 'Show Axis Labels' },
  { key: 'showLabels', label: 'Show Data Labels' },
  { key: 'showLegend', label: 'Show Chart Legends' },
];

const percent = (value: number) => `${Math.round(value * 100)}%`;

export const LayoutStylePanel: React.FC = () => {
  const layout = useThemeStore((s) => s.theme.layout);
  const chartSettings = useThemeStore((s) => s.theme.chartSettings);
  const powerBiExport = useThemeStore((s) => s.theme.powerBiExport);
  const patchTheme = useThemeStore((s) => s.patchTheme);
  const showToast = useThemeStore((s) => s.showToast);
  const shadowId = useId();
  const legendId = useId();

  const updateLayout = <K extends keyof Layout>(key: K, value: Layout[K]) => {
    patchTheme((prev) => {
      prev.layout[key] = value;
      return prev;
    }, true);
  };

  const updateChart = <K extends keyof ChartSettings>(key: K, value: ChartSettings[K]) => {
    patchTheme((prev) => {
      prev.chartSettings[key] = value;
      return prev;
    }, true);
  };

  const handleResetLayout = () => {
    patchTheme((prev) => {
      prev.layout = { ...DEFAULT_LAYOUT };
      prev.chartSettings = {
        ...DEFAULT_CHART_SETTINGS,
        tooltipStyle: prev.chartSettings.tooltipStyle,
      };
      return prev;
    }, true);
    showToast('Layout and chart styles reset', 'info');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">Global &amp; Charts</h2>
          <p className="mt-0.5 text-xs text-slate-600">Adjust card geometry, grid spacing, and chart styling.</p>
        </div>
        <button
          type="button"
          onClick={handleResetLayout}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Density & KPI columns */}
      <div className="space-y-3">
        <div>
          <div className="mb-1.5 text-xs font-semibold text-slate-700">Layout Density</div>
          <SegmentedControl
            label="Layout density"
            options={DENSITY_OPTIONS}
            value={layout.density}
            onChange={(value) => updateLayout('density', value)}
            buttonClassName="py-1.5 text-[11px]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="mb-1 text-[11px] font-semibold text-slate-700">KPI Columns</div>
            <SegmentedControl
              label="KPI columns"
              options={COLUMN_OPTIONS}
              value={layout.columns}
              onChange={(value) => updateLayout('columns', value)}
              buttonClassName="py-1 text-xs"
            />
          </div>

          <div>
            <label htmlFor={shadowId} className="mb-1 block text-[11px] font-semibold text-slate-700">
              Card Shadow
            </label>
            <select
              id={shadowId}
              value={layout.cardShadow}
              onChange={(e) => updateLayout('cardShadow', e.target.value as CardShadowLevel)}
              className="w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none"
            >
              <option value="none">None</option>
              <option value="subtle">Subtle</option>
              <option value="medium">Medium</option>
              <option value="elevated">Elevated</option>
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5">
          <span className="text-xs font-medium text-slate-800">Accent-fill first KPI card</span>
          <input
            type="checkbox"
            checked={layout.featuredFirstKpi}
            onChange={(e) => updateLayout('featuredFirstKpi', e.target.checked)}
            className="h-4 w-4 cursor-pointer accent-slate-900"
          />
        </label>
      </div>

      {/* Card & Spacing Sliders */}
      <div className="space-y-3 border-t border-slate-200 pt-4">
        <div className="text-xs font-semibold text-slate-700">Card &amp; Grid Geometry</div>
        {GEOMETRY_SLIDERS.map((slider) => (
          <SliderField
            key={slider.key}
            label={slider.label}
            value={layout[slider.key]}
            min={slider.min}
            max={slider.max}
            step={slider.step}
            unit="px"
            onChange={(value) => updateLayout(slider.key, value)}
          />
        ))}
        <SliderField
          label="Card Opacity"
          value={layout.cardOpacity}
          min={0.5}
          max={1}
          step={0.05}
          format={percent}
          onChange={(value) => updateLayout('cardOpacity', value)}
        />
      </div>

      {/* Chart Styling */}
      <div className="space-y-3 border-t border-slate-200 pt-4">
        <div className="text-xs font-semibold text-slate-700">Chart Styling</div>

        <SliderField
          label="Line Thickness"
          value={chartSettings.lineWidth}
          min={1}
          max={5}
          step={0.25}
          unit="px"
          onChange={(value) => updateChart('lineWidth', value)}
        />
        <SliderField
          label="Bar Corner Radius"
          value={chartSettings.barRadius}
          min={0}
          max={14}
          unit="px"
          onChange={(value) => updateChart('barRadius', value)}
        />
        <SliderField
          label="Series Opacity"
          value={chartSettings.chartOpacity}
          min={0.4}
          max={1}
          step={0.05}
          format={percent}
          onChange={(value) => updateChart('chartOpacity', value)}
        />

        <div className="space-y-1.5">
          {CHART_TOGGLES.map((toggle) => (
            <label
              key={toggle.key}
              className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <span className="text-xs font-medium text-slate-800">{toggle.label}</span>
              <input
                type="checkbox"
                checked={chartSettings[toggle.key]}
                onChange={(e) => updateChart(toggle.key, e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-slate-900"
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="mb-1 text-[11px] font-semibold text-slate-700">Tooltip Theme</div>
            <SegmentedControl
              label="Tooltip theme"
              options={TOOLTIP_OPTIONS}
              value={chartSettings.tooltipStyle}
              onChange={(value) => updateChart('tooltipStyle', value)}
              buttonClassName="py-1 text-xs"
            />
          </div>

          <div>
            <label htmlFor={legendId} className="mb-1 block text-[11px] font-semibold text-slate-700">
              Legend Position
            </label>
            <select
              id={legendId}
              value={chartSettings.legendPosition}
              onChange={(e) => updateChart('legendPosition', e.target.value as LegendPosition)}
              className="w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none"
            >
              <option value="bottom">Bottom</option>
              <option value="top">Top</option>
              <option value="right">Right</option>
            </select>
          </div>
        </div>
      </div>

      {/* Power BI Desktop JSON Export Options */}
      <fieldset className="space-y-2 border-t border-slate-200 pt-4">
        <legend className="sr-only">Power BI JSON export options</legend>
        <div>
          <div className="text-xs font-semibold text-slate-700">Power BI JSON Export Options</div>
          <p className="mt-0.5 text-[11px] text-slate-600">
            Control which background &amp; border rules are exported into Power BI Desktop.
          </p>
        </div>

        {POWERBI_EXPORT_OPTIONS.map((item) => (
          <label
            key={item.key}
            className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2"
          >
            <span className="text-xs font-medium text-slate-800">{item.label}</span>
            <input
              type="checkbox"
              checked={powerBiExport[item.key]}
              onChange={(e) =>
                patchTheme((prev) => {
                  prev.powerBiExport[item.key] = e.target.checked;
                  return prev;
                }, true)
              }
              className="h-4 w-4 cursor-pointer accent-slate-900"
            />
          </label>
        ))}
      </fieldset>
    </div>
  );
};
