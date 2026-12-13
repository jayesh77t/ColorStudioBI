import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME } from '../data/presets';
import {
  sanitizeFontFamily,
  sanitizeSavedThemes,
  sanitizeStringList,
  sanitizeTheme,
  sanitizeThemeName,
} from './sanitizeTheme';

describe('sanitizeTheme', () => {
  it('returns an equivalent theme for valid input', () => {
    expect(sanitizeTheme(structuredClone(DEFAULT_THEME))).toEqual(DEFAULT_THEME);
  });

  it.each([null, undefined, 42, 'text', [], true])('falls back to defaults for %j', (input) => {
    expect(sanitizeTheme(input)).toEqual(DEFAULT_THEME);
  });

  it('replaces invalid colors and keeps valid ones', () => {
    const theme = sanitizeTheme({
      colors: { primary: '#abc', secondary: 'javascript:alert(1)', text: 12 },
    });
    expect(theme.colors.primary).toBe('#AABBCC');
    expect(theme.colors.secondary).toBe(DEFAULT_THEME.colors.secondary);
    expect(theme.colors.text).toBe(DEFAULT_THEME.colors.text);
  });

  it('filters data colors, caps them at 12 and falls back when too few remain', () => {
    const many = Array.from({ length: 20 }, (_, i) => `#${(i + 10).toString(16).padStart(2, '0')}0000`);
    expect(sanitizeTheme({ colors: { dataColors: ['#111111', 'zzz', 5, '#222222', ...many] } }).colors.dataColors).toHaveLength(12);
    expect(sanitizeTheme({ colors: { dataColors: ['#111111', 'zzz'] } }).colors.dataColors).toEqual(
      DEFAULT_THEME.colors.dataColors
    );
  });

  it('clamps numeric settings into safe ranges', () => {
    const theme = sanitizeTheme({
      typography: { headingSize: 9999, kpiSize: -5, axisSize: Number.NaN },
      layout: { cardRadius: 1e9, cardOpacity: -1, chartGap: Infinity },
      chartSettings: { lineWidth: 100, chartOpacity: 0 },
    });
    expect(theme.typography.headingSize).toBe(48);
    expect(theme.typography.kpiSize).toBe(14);
    expect(theme.typography.axisSize).toBe(DEFAULT_THEME.typography.axisSize);
    expect(theme.layout.cardRadius).toBe(32);
    expect(theme.layout.cardOpacity).toBe(0.3);
    expect(theme.layout.chartGap).toBe(DEFAULT_THEME.layout.chartGap);
    expect(theme.chartSettings.lineWidth).toBe(8);
    expect(theme.chartSettings.chartOpacity).toBe(0.2);
  });

  it('rejects unknown enum values', () => {
    const theme = sanitizeTheme({
      layout: { density: 'huge', columns: 7, cardShadow: 'glow' },
      chartSettings: { legendPosition: 'left', tooltipStyle: 'neon' },
    });
    expect(theme.layout.density).toBe(DEFAULT_THEME.layout.density);
    expect(theme.layout.columns).toBe(DEFAULT_THEME.layout.columns);
    expect(theme.layout.cardShadow).toBe(DEFAULT_THEME.layout.cardShadow);
    expect(theme.chartSettings.legendPosition).toBe(DEFAULT_THEME.chartSettings.legendPosition);
    expect(theme.chartSettings.tooltipStyle).toBe(DEFAULT_THEME.chartSettings.tooltipStyle);
  });

  it('ignores unknown properties', () => {
    const theme = sanitizeTheme({ ...structuredClone(DEFAULT_THEME), __proto__: { polluted: true }, extra: 1 });
    expect(theme).not.toHaveProperty('extra');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('sanitizeFontFamily', () => {
  it('accepts normal font names', () => {
    expect(sanitizeFontFamily('Segoe UI', 'Arial')).toBe('Segoe UI');
    expect(sanitizeFontFamily('  DIN-Pro_2  ', 'Arial')).toBe('DIN-Pro_2');
  });
  it.each(['Arial; background:url(x)', 'a"b', "x'y", 'a{b}', '', 'x'.repeat(61), 'url(//evil)'])(
    'rejects %j',
    (value) => {
      expect(sanitizeFontFamily(value, 'Arial')).toBe('Arial');
    }
  );
  it('rejects non-strings', () => {
    expect(sanitizeFontFamily(5, 'Arial')).toBe('Arial');
  });
});

describe('sanitizeThemeName', () => {
  it('trims, strips control characters and caps the length', () => {
    expect(sanitizeThemeName('  My\u0000 Theme\n ', 'x')).toBe('My Theme');
    expect(sanitizeThemeName('a'.repeat(200), 'x')).toHaveLength(80);
  });
  it('falls back when empty or not a string', () => {
    expect(sanitizeThemeName('   ', 'Fallback')).toBe('Fallback');
    expect(sanitizeThemeName(null, 'Fallback')).toBe('Fallback');
  });
});

describe('sanitizeSavedThemes', () => {
  const record = (id: string) => ({
    id,
    name: `Theme ${id}`,
    theme: structuredClone(DEFAULT_THEME),
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-02T00:00:00.000Z',
  });

  it('keeps valid records', () => {
    const result = sanitizeSavedThemes([record('a'), record('b')]);
    expect(result.map((r) => r.id)).toEqual(['a', 'b']);
    expect(result[0].theme.name).toBe('Theme a');
  });
  it('drops malformed entries and duplicate ids', () => {
    const result = sanitizeSavedThemes([record('a'), record('a'), null, 'x', { id: 5 }, { name: 'no id' }]);
    expect(result).toHaveLength(1);
  });
  it('repairs corrupt theme data and dates inside records', () => {
    const [item] = sanitizeSavedThemes([{ ...record('a'), theme: { colors: { primary: 'zzz' } }, createdAt: 'nope' }]);
    expect(item.theme.colors.primary).toBe(DEFAULT_THEME.colors.primary);
    expect(Number.isNaN(Date.parse(item.createdAt))).toBe(false);
  });
  it('returns an empty list for non-arrays', () => {
    expect(sanitizeSavedThemes({})).toEqual([]);
    expect(sanitizeSavedThemes(undefined)).toEqual([]);
  });
});

describe('sanitizeStringList', () => {
  it('keeps unique non-empty strings', () => {
    expect(sanitizeStringList(['a', 'a', '', 5, 'b'], [])).toEqual(['a', 'b']);
  });
  it('returns the fallback for non-arrays', () => {
    expect(sanitizeStringList('nope', ['x'])).toEqual(['x']);
  });
});
