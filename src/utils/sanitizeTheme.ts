import type {
  CardShadowLevel,
  DashboardTheme,
  LayoutDensity,
  LegendPosition,
  SavedThemeRecord,
  TooltipStyle,
} from '../types/theme';
import { DEFAULT_THEME } from '../data/presets';
import { normalizeHex } from './color';

/**
 * Sanitizers for theme data that crosses a trust boundary: localStorage,
 * AI responses and imported JSON. Every field is validated, clamped or replaced
 * by a fallback so downstream rendering and CSS never see hostile values.
 */

export const MAX_THEME_NAME_LENGTH = 80;
export const MAX_DATA_COLORS = 12;
export const MIN_DATA_COLORS = 2;
const MAX_SAVED_THEMES = 200;
const MAX_FAVORITES = 500;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pickNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function pickEnum<T extends string | number>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function pickHex(value: unknown, fallback: string): string {
  return typeof value === 'string' ? (normalizeHex(value) ?? fallback) : fallback;
}

/**
 * Font family names end up in an inline `font-family` style. Allow only letters,
 * digits, spaces, hyphens and underscores so a crafted value can never break out
 * of the declaration.
 */
export function sanitizeFontFamily(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^[\p{L}\p{N} _-]{1,60}$/u.test(trimmed) ? trimmed : fallback;
}

export function sanitizeThemeName(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, MAX_THEME_NAME_LENGTH);
  return cleaned || fallback;
}

const COLOR_KEYS = [
  'primary',
  'secondary',
  'accent',
  'background',
  'canvas',
  'card',
  'cardSecondary',
  'text',
  'textSecondary',
  'muted',
  'border',
  'good',
  'neutral',
  'bad',
] as const;

const DENSITIES: readonly LayoutDensity[] = ['compact', 'comfortable', 'spacious'];
const SHADOWS: readonly CardShadowLevel[] = ['none', 'subtle', 'medium', 'elevated'];
const LEGENDS: readonly LegendPosition[] = ['bottom', 'top', 'right'];
const TOOLTIPS: readonly TooltipStyle[] = ['light', 'dark'];

/** Returns a fully valid DashboardTheme built from untrusted input. */
export function sanitizeTheme(raw: unknown, base: DashboardTheme = DEFAULT_THEME): DashboardTheme {
  const src = isRecord(raw) ? raw : {};
  const colors = isRecord(src.colors) ? src.colors : {};
  const typography = isRecord(src.typography) ? src.typography : {};
  const layout = isRecord(src.layout) ? src.layout : {};
  const chart = isRecord(src.chartSettings) ? src.chartSettings : {};
  const exportOpts = isRecord(src.powerBiExport) ? src.powerBiExport : {};

  const cleanColors = {} as Omit<DashboardTheme['colors'], 'dataColors'>;
  for (const key of COLOR_KEYS) {
    cleanColors[key] = pickHex(colors[key], base.colors[key]);
  }

  const dataColors = (Array.isArray(colors.dataColors) ? colors.dataColors : [])
    .map((c) => (typeof c === 'string' ? normalizeHex(c) : null))
    .filter((c): c is string => c !== null)
    .slice(0, MAX_DATA_COLORS);

  return {
    name: sanitizeThemeName(src.name, base.name),
    colors: {
      ...cleanColors,
      dataColors: dataColors.length >= MIN_DATA_COLORS ? dataColors : [...base.colors.dataColors],
    },
    typography: {
      fontFamily: sanitizeFontFamily(typography.fontFamily, base.typography.fontFamily),
      headingSize: pickNumber(typography.headingSize, 14, 48, base.typography.headingSize),
      kpiSize: pickNumber(typography.kpiSize, 14, 56, base.typography.kpiSize),
      chartTitleSize: pickNumber(typography.chartTitleSize, 9, 32, base.typography.chartTitleSize),
      bodySize: pickNumber(typography.bodySize, 9, 24, base.typography.bodySize),
      axisSize: pickNumber(typography.axisSize, 8, 20, base.typography.axisSize),
      fontWeight: pickNumber(typography.fontWeight, 300, 900, base.typography.fontWeight),
    },
    layout: {
      density: pickEnum(layout.density, DENSITIES, base.layout.density),
      columns: pickEnum(layout.columns, [3, 4] as const, base.layout.columns),
      cardRadius: pickNumber(layout.cardRadius, 0, 32, base.layout.cardRadius),
      cardPadding: pickNumber(layout.cardPadding, 6, 40, base.layout.cardPadding),
      cardShadow: pickEnum(layout.cardShadow, SHADOWS, base.layout.cardShadow),
      cardBorderWidth: pickNumber(layout.cardBorderWidth, 0, 6, base.layout.cardBorderWidth),
      cardOpacity: pickNumber(layout.cardOpacity, 0.3, 1, base.layout.cardOpacity),
      chartGap: pickNumber(layout.chartGap, 4, 40, base.layout.chartGap),
      dashboardPadding: pickNumber(layout.dashboardPadding, 4, 56, base.layout.dashboardPadding),
      featuredFirstKpi: pickBoolean(layout.featuredFirstKpi, base.layout.featuredFirstKpi),
    },
    chartSettings: {
      gridLines: pickBoolean(chart.gridLines, base.chartSettings.gridLines),
      showAxes: pickBoolean(chart.showAxes, base.chartSettings.showAxes),
      showLabels: pickBoolean(chart.showLabels, base.chartSettings.showLabels),
      showLegend: pickBoolean(chart.showLegend, base.chartSettings.showLegend),
      legendPosition: pickEnum(chart.legendPosition, LEGENDS, base.chartSettings.legendPosition),
      lineWidth: pickNumber(chart.lineWidth, 0.5, 8, base.chartSettings.lineWidth),
      barRadius: pickNumber(chart.barRadius, 0, 20, base.chartSettings.barRadius),
      chartOpacity: pickNumber(chart.chartOpacity, 0.2, 1, base.chartSettings.chartOpacity),
      tooltipStyle: pickEnum(chart.tooltipStyle, TOOLTIPS, base.chartSettings.tooltipStyle),
    },
    powerBiExport: {
      preserveTransparentOverlays: pickBoolean(
        exportOpts.preserveTransparentOverlays,
        base.powerBiExport.preserveTransparentOverlays
      ),
      applyChartBackgrounds: pickBoolean(
        exportOpts.applyChartBackgrounds,
        base.powerBiExport.applyChartBackgrounds
      ),
      applyKpiCardBackgrounds: pickBoolean(
        exportOpts.applyKpiCardBackgrounds,
        base.powerBiExport.applyKpiCardBackgrounds
      ),
      includeDropShadows: pickBoolean(
        exportOpts.includeDropShadows,
        base.powerBiExport.includeDropShadows
      ),
    },
  };
}

function pickIsoDate(value: unknown): string {
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) return value;
  return new Date(0).toISOString();
}

/** Keeps only well-formed saved theme records; drops anything else. */
export function sanitizeSavedThemes(raw: unknown): SavedThemeRecord[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: SavedThemeRecord[] = [];
  for (const item of raw.slice(0, MAX_SAVED_THEMES)) {
    if (!isRecord(item) || typeof item.id !== 'string' || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    const theme = sanitizeTheme(item.theme);
    const name = sanitizeThemeName(item.name, theme.name);
    result.push({
      id: item.id.slice(0, 80),
      name,
      theme: { ...theme, name },
      presetId: typeof item.presetId === 'string' ? item.presetId.slice(0, 80) : undefined,
      createdAt: pickIsoDate(item.createdAt),
      updatedAt: pickIsoDate(item.updatedAt),
    });
  }
  return result;
}

export function sanitizeStringList(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) return fallback;
  return [
    ...new Set(
      raw.filter((v): v is string => typeof v === 'string' && v.length > 0 && v.length <= 80)
    ),
  ].slice(0, MAX_FAVORITES);
}
