import type { DashboardTheme, PowerBiExportOptions } from '../types/theme';
import { DEFAULT_POWERBI_EXPORT as DEFAULT_EXPORT_OPTIONS } from '../data/presets';
import { isDarkColor, isValidHex, mixColors, normalizeHex } from './color';
import { MAX_DATA_COLORS, sanitizeFontFamily, sanitizeThemeName } from './sanitizeTheme';

export interface PowerBiValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface PowerBiParseResult {
  theme: DashboardTheme | null;
  errors: string[];
  warnings: string[];
}

/** Upper bound on pasted/uploaded theme JSON, applied before parsing. */
export const MAX_THEME_JSON_CHARS = 2 * 1024 * 1024;

const CHART_VISUAL_NAMES = [
  'columnChart',
  'clusteredColumnChart',
  'barChart',
  'clusteredBarChart',
  'stackedBarChart',
  'hundredPercentStackedBarChart',
  'hundredPercentStackedColumnChart',
  'lineChart',
  'areaChart',
  'stackedAreaChart',
  'lineClusteredColumnComboChart',
  'lineStackedColumnComboChart',
  'pieChart',
  'donutChart',
  'treemap',
  'funnel',
  'scatterChart',
  'waterfallChart',
  'ribbonChart',
  'gauge',
  'tableEx',
  'pivotTable',
  'slicer',
];

const OVERLAY_VISUAL_NAMES = ['textbox', 'basicShape', 'shape', 'image', 'actionButton'];
const KPI_VISUAL_NAMES = ['card', 'cardVisual', 'multiRowCard', 'kpi'];

export function themeToPowerBiObject(theme: DashboardTheme): Record<string, unknown> {
  const cleanDataColors = theme.colors.dataColors
    .map((c) => normalizeHex(c))
    .filter((c): c is string => Boolean(c));

  const fontFace = theme.typography.fontFamily;
  const radius = Math.max(0, Math.min(32, Math.round(theme.layout.cardRadius)));
  const opts: PowerBiExportOptions = {
    ...DEFAULT_EXPORT_OPTIONS,
    ...(theme.powerBiExport ?? {}),
  };

  const cardBgRule = [
    {
      show: true,
      color: { solid: { color: theme.colors.card } },
      transparency: Math.round((1 - theme.layout.cardOpacity) * 100),
    },
  ];

  const cardBorderRule = [
    {
      show: theme.layout.cardBorderWidth > 0,
      color: { solid: { color: theme.colors.border } },
      radius,
    },
  ];

  const shadowRule = [
    {
      show: opts.includeDropShadows && theme.layout.cardShadow !== 'none',
      position: 'Outer',
      color: {
        solid: {
          color: isDarkColor(theme.colors.canvas) ? '#000000' : '#CBD5E1',
        },
      },
    },
  ];

  const transparentVisualRule = {
    '*': {
      background: [{ show: false }],
      border: [{ show: false }],
      dropShadow: [{ show: false }],
    },
  };

  const chartChromeRule: Record<string, unknown> = {
    background: cardBgRule,
    border: cardBorderRule,
    ...(opts.includeDropShadows ? { dropShadow: shadowRule } : {}),
  };

  const visualStyles: Record<string, unknown> = {
    '*': {
      '*': {
        title: [
          {
            show: true,
            fontColor: { solid: { color: theme.colors.text } },
            fontFamily: fontFace,
            fontSize: Math.round(theme.typography.chartTitleSize),
          },
        ],
        categoryAxis: [
          {
            show: theme.chartSettings.showAxes,
            labelColor: { solid: { color: theme.colors.muted } },
            fontSize: Math.round(theme.typography.axisSize),
            gridlineShow: theme.chartSettings.gridLines,
          },
        ],
        valueAxis: [
          {
            show: theme.chartSettings.showAxes,
            labelColor: { solid: { color: theme.colors.muted } },
            fontSize: Math.round(theme.typography.axisSize),
            gridlineShow: theme.chartSettings.gridLines,
          },
        ],
        labels: [
          {
            show: theme.chartSettings.showLabels,
            color: { solid: { color: theme.colors.textSecondary } },
            fontSize: Math.round(theme.typography.axisSize),
          },
        ],
        legend: [
          {
            show: theme.chartSettings.showLegend,
            position:
              theme.chartSettings.legendPosition === 'top'
                ? 'Top'
                : theme.chartSettings.legendPosition === 'right'
                  ? 'Right'
                  : 'Bottom',
            labelColor: { solid: { color: theme.colors.textSecondary } },
          },
        ],
      },
    },
    page: {
      '*': {
        background: [
          {
            color: { solid: { color: theme.colors.canvas } },
            transparency: 0,
          },
        ],
      },
    },
  };

  // Scope chart background/border specifically to chart visuals (never "*" wildcard)
  if (opts.applyChartBackgrounds) {
    for (const visual of CHART_VISUAL_NAMES) {
      visualStyles[visual] = { '*': { ...chartChromeRule } };
    }
  }

  // Keep textboxes, shapes, images, and buttons transparent unless user disables protection
  if (opts.preserveTransparentOverlays) {
    for (const overlay of OVERLAY_VISUAL_NAMES) {
      visualStyles[overlay] = transparentVisualRule;
    }
  }

  // KPI / Card visuals: either apply card background or explicitly keep transparent
  for (const kpiVisual of KPI_VISUAL_NAMES) {
    if (opts.applyKpiCardBackgrounds) {
      visualStyles[kpiVisual] = {
        '*': {
          ...chartChromeRule,
          ...(kpiVisual === 'card'
            ? {
                labels: [
                  {
                    color: { solid: { color: theme.colors.text } },
                    fontSize: Math.round(theme.typography.kpiSize),
                  },
                ],
                categoryLabels: [
                  {
                    color: { solid: { color: theme.colors.textSecondary } },
                    fontSize: Math.round(theme.typography.bodySize),
                  },
                ],
              }
            : {}),
        },
      };
    } else if (opts.preserveTransparentOverlays) {
      visualStyles[kpiVisual] = transparentVisualRule;
    }
  }

  return {
    name: theme.name || 'ColorStudio BI Theme',
    dataColors: cleanDataColors.length > 0 ? cleanDataColors : [theme.colors.primary],
    background: theme.colors.card,
    foreground: theme.colors.text,
    tableAccent: theme.colors.primary,
    good: theme.colors.good,
    neutral: theme.colors.neutral,
    bad: theme.colors.bad,
    maximum: theme.colors.primary,
    center: theme.colors.secondary,
    minimum: theme.colors.dataColors[3] || mixColors(theme.colors.primary, theme.colors.card, 0.5),
    textClasses: {
      callout: {
        fontFace,
        fontSize: Math.round(theme.typography.kpiSize),
        color: theme.colors.text,
      },
      title: {
        fontFace,
        fontSize: Math.round(theme.typography.chartTitleSize),
        color: theme.colors.text,
      },
      header: {
        fontFace,
        fontSize: Math.round(theme.typography.headingSize),
        color: theme.colors.text,
      },
      label: {
        fontFace,
        fontSize: Math.round(theme.typography.axisSize),
        color: theme.colors.muted,
      },
    },
    visualStyles,
  };
}

export function themeToPowerBiJson(theme: DashboardTheme): string {
  return JSON.stringify(themeToPowerBiObject(theme), null, 2);
}

interface InspectedJson {
  validation: PowerBiValidationResult;
  /** Parsed root object; present only when validation passed. */
  obj: Record<string, unknown> | null;
}

/** Parses and validates once so callers don't pay for a second JSON.parse. */
function inspectPowerBiJson(raw: string): InspectedJson {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fail = (message: string): InspectedJson => ({
    validation: { valid: false, errors: [message], warnings },
    obj: null,
  });

  if (!raw.trim()) return fail('JSON input is empty.');
  if (raw.length > MAX_THEME_JSON_CHARS) return fail('Theme JSON exceeds the 2 MB limit.');

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return fail(err instanceof Error ? `Syntax error: ${err.message}` : 'Invalid JSON syntax.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return fail('Root value must be a JSON object.');
  }

  const obj = parsed as Record<string, unknown>;

  if (typeof obj.name !== 'string' || !obj.name.trim()) {
    warnings.push('Missing "name" string property; a default name will be used.');
  }

  if (!Array.isArray(obj.dataColors) || obj.dataColors.length === 0) {
    errors.push('Power BI themes require a non-empty "dataColors" array of hex color strings.');
  } else {
    obj.dataColors.forEach((c, idx) => {
      if (typeof c !== 'string' || !isValidHex(normalizeHex(c) ?? '')) {
        errors.push(`Invalid hex color in dataColors[${idx}]: "${String(c)}".`);
      }
    });
  }

  const hexKeys = ['background', 'foreground', 'tableAccent', 'good', 'neutral', 'bad'];
  for (const key of hexKeys) {
    if (obj[key] !== undefined) {
      if (typeof obj[key] !== 'string' || !normalizeHex(obj[key] as string)) {
        errors.push(`Property "${key}" must be a valid hex color (e.g., #FFFFFF).`);
      }
    }
  }

  const valid = errors.length === 0;
  return { validation: { valid, errors, warnings }, obj: valid ? obj : null };
}

export function validatePowerBiJson(raw: string): PowerBiValidationResult {
  return inspectPowerBiJson(raw).validation;
}

function readSolidColor(entry: unknown): string | null {
  if (!entry || typeof entry !== 'object') return null;
  const solid = (entry as Record<string, unknown>).solid;
  if (!solid || typeof solid !== 'object') return null;
  const color = (solid as Record<string, unknown>).color;
  return typeof color === 'string' ? normalizeHex(color) : null;
}

/** Converts a Power BI theme JSON document into a ColorStudio theme. Never throws. */
export function parsePowerBiJson(raw: string, baseTheme: DashboardTheme): PowerBiParseResult {
  try {
    return parseInspectedTheme(raw, baseTheme);
  } catch {
    return {
      theme: null,
      errors: ['The theme JSON has an unexpected structure and could not be read.'],
      warnings: [],
    };
  }
}

function parseInspectedTheme(raw: string, baseTheme: DashboardTheme): PowerBiParseResult {
  const { validation, obj } = inspectPowerBiJson(raw);
  if (!obj) {
    return { theme: null, errors: validation.errors, warnings: validation.warnings };
  }

  const warnings = [...validation.warnings];

  const dataColors = (obj.dataColors as string[])
    .map((c) => normalizeHex(c))
    .filter((c): c is string => Boolean(c))
    .slice(0, MAX_DATA_COLORS);

  const primary =
    normalizeHex(String(obj.tableAccent ?? '')) || dataColors[0] || baseTheme.colors.primary;
  const secondary = dataColors[1] || mixColors(primary, '#FFFFFF', 0.35);
  const accent = dataColors[2] || secondary;

  const cardBg = normalizeHex(String(obj.background ?? '')) || baseTheme.colors.card;
  const textFg = normalizeHex(String(obj.foreground ?? '')) || baseTheme.colors.text;
  const dark = isDarkColor(cardBg);

  let canvas = dark ? mixColors(cardBg, '#000000', 0.25) : mixColors(cardBg, '#E2E8F0', 0.35);
  let border = dark ? mixColors(cardBg, '#FFFFFF', 0.14) : mixColors(cardBg, '#0F172A', 0.1);
  let cardRadius = baseTheme.layout.cardRadius;
  let fontFamily = baseTheme.typography.fontFamily;
  let kpiSize = baseTheme.typography.kpiSize;
  let chartTitleSize = baseTheme.typography.chartTitleSize;
  let headingSize = baseTheme.typography.headingSize;
  let axisSize = baseTheme.typography.axisSize;
  let showAxes = baseTheme.chartSettings.showAxes;
  let gridLines = baseTheme.chartSettings.gridLines;
  let showLabels = baseTheme.chartSettings.showLabels;
  let showLegend = baseTheme.chartSettings.showLegend;

  const powerBiExport: PowerBiExportOptions = {
    ...DEFAULT_EXPORT_OPTIONS,
    ...(baseTheme.powerBiExport ?? {}),
  };

  const textClasses = obj.textClasses as Record<string, Record<string, unknown>> | undefined;
  if (textClasses && typeof textClasses === 'object') {
    if (typeof textClasses.title?.fontFace === 'string') {
      fontFamily = sanitizeFontFamily(textClasses.title.fontFace, fontFamily);
    }
    if (typeof textClasses.callout?.fontSize === 'number') {
      kpiSize = Math.max(18, Math.min(44, textClasses.callout.fontSize));
    }
    if (typeof textClasses.title?.fontSize === 'number') {
      chartTitleSize = Math.max(12, Math.min(24, textClasses.title.fontSize));
    }
    if (typeof textClasses.header?.fontSize === 'number') {
      headingSize = Math.max(16, Math.min(34, textClasses.header.fontSize));
    }
    if (typeof textClasses.label?.fontSize === 'number') {
      axisSize = Math.max(9, Math.min(16, textClasses.label.fontSize));
    }
  }

  const visualStyles = obj.visualStyles as
    | Record<string, Record<string, Record<string, unknown[]>>>
    | undefined;
  if (visualStyles && typeof visualStyles === 'object') {
    const pageBg = readSolidColor(
      (visualStyles.page?.['*']?.background?.[0] as Record<string, unknown> | undefined)?.color
    );
    if (pageBg) canvas = pageBg;

    const globalStyle = visualStyles['*']?.['*'];
    if (globalStyle) {
      const axisEntry = globalStyle.categoryAxis?.[0] as Record<string, unknown> | undefined;
      if (axisEntry) {
        if (typeof axisEntry.show === 'boolean') showAxes = axisEntry.show;
        if (typeof axisEntry.gridlineShow === 'boolean') gridLines = axisEntry.gridlineShow;
      }
      const labelsEntry = globalStyle.labels?.[0] as Record<string, unknown> | undefined;
      if (labelsEntry && typeof labelsEntry.show === 'boolean') {
        showLabels = labelsEntry.show;
      }
      const legendEntry = globalStyle.legend?.[0] as Record<string, unknown> | undefined;
      if (legendEntry && typeof legendEntry.show === 'boolean') {
        showLegend = legendEntry.show;
      }
    }

    const colStyle = visualStyles.columnChart?.['*'] ?? globalStyle;
    if (colStyle) {
      const bgEntry = colStyle.background?.[0] as Record<string, unknown> | undefined;
      if (bgEntry && typeof bgEntry.show === 'boolean') {
        powerBiExport.applyChartBackgrounds = bgEntry.show;
      }
      const borderEntry = colStyle.border?.[0] as Record<string, unknown> | undefined;
      if (borderEntry) {
        const bColor = readSolidColor(borderEntry.color);
        if (bColor) border = bColor;
        if (typeof borderEntry.radius === 'number') {
          cardRadius = Math.max(0, Math.min(28, borderEntry.radius));
        }
      }
      const shadowEntry = colStyle.dropShadow?.[0] as Record<string, unknown> | undefined;
      if (shadowEntry && typeof shadowEntry.show === 'boolean') {
        powerBiExport.includeDropShadows = shadowEntry.show;
      }
    }

    const kpiBg = visualStyles.card?.['*']?.background?.[0] as Record<string, unknown> | undefined;
    if (kpiBg && typeof kpiBg.show === 'boolean') {
      powerBiExport.applyKpiCardBackgrounds = kpiBg.show;
    }

    const textboxBg = visualStyles.textbox?.['*']?.background?.[0] as
      | Record<string, unknown>
      | undefined;
    if (textboxBg && typeof textboxBg.show === 'boolean') {
      powerBiExport.preserveTransparentOverlays = !textboxBg.show;
    }
  }

  const nextTheme: DashboardTheme = {
    ...baseTheme,
    name: sanitizeThemeName(obj.name, baseTheme.name),
    colors: {
      ...baseTheme.colors,
      primary,
      secondary,
      accent,
      background: dark ? mixColors(canvas, '#000000', 0.25) : '#F3F4F6',
      canvas,
      card: cardBg,
      cardSecondary: dark ? mixColors(cardBg, '#FFFFFF', 0.05) : mixColors(cardBg, canvas, 0.4),
      text: textFg,
      textSecondary: mixColors(textFg, cardBg, 0.32),
      muted: mixColors(textFg, cardBg, 0.52),
      border,
      good: normalizeHex(String(obj.good ?? '')) || (dark ? '#22C55E' : '#15803D'),
      neutral: normalizeHex(String(obj.neutral ?? '')) || (dark ? '#FACC15' : '#D97706'),
      bad: normalizeHex(String(obj.bad ?? '')) || (dark ? '#F87171' : '#DC2626'),
      dataColors:
        dataColors.length >= 4
          ? dataColors
          : [
              primary,
              secondary,
              mixColors(primary, '#0F172A', 0.25),
              mixColors(secondary, '#0F172A', 0.35),
              ...dataColors,
            ].slice(0, 8),
    },
    typography: {
      ...baseTheme.typography,
      fontFamily,
      headingSize,
      kpiSize,
      chartTitleSize,
      axisSize,
    },
    layout: {
      ...baseTheme.layout,
      cardRadius,
    },
    chartSettings: {
      ...baseTheme.chartSettings,
      showAxes,
      gridLines,
      showLabels,
      showLegend,
      tooltipStyle: dark ? 'dark' : 'light',
    },
    powerBiExport,
  };

  return {
    theme: nextTheme,
    errors: [],
    warnings,
  };
}
