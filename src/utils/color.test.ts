import { describe, expect, it } from 'vitest';
import type { HarmonyMode } from '../types/theme';
import { DEFAULT_THEME } from '../data/presets';
import {
  autoFixThemeContrast,
  evaluateColorBlindDistinction,
  evaluateThemeContrast,
  generatePaletteByMode,
  getContrastRatio,
  getIdealTextOn,
  hexToHsl,
  hexToRgb,
  hexToRgba,
  hslToHex,
  isDarkColor,
  isValidHex,
  mixColors,
  normalizeHex,
  rgbToHex,
  simulateColorBlindness,
} from './color';

describe('normalizeHex', () => {
  it('expands 3-digit codes and upper-cases', () => {
    expect(normalizeHex('#abc')).toBe('#AABBCC');
  });
  it('accepts codes without a leading hash and surrounding whitespace', () => {
    expect(normalizeHex('  f45d22 ')).toBe('#F45D22');
  });
  it.each(['', '#', '#12345', '#GGGGGG', 'rgb(1,2,3)', '#1234567'])('rejects %j', (input) => {
    expect(normalizeHex(input)).toBeNull();
  });
});

describe('isValidHex', () => {
  it('only accepts full #RRGGBB codes', () => {
    expect(isValidHex('#F45D22')).toBe(true);
    expect(isValidHex('#f45d22')).toBe(true);
    expect(isValidHex('#abc')).toBe(false);
    expect(isValidHex('F45D22')).toBe(false);
  });
});

describe('rgb / hsl conversion', () => {
  it('converts hex to rgb', () => {
    expect(hexToRgb('#FF8000')).toEqual({ r: 255, g: 128, b: 0 });
  });
  it('falls back to black for invalid input', () => {
    expect(hexToRgb('nope')).toEqual({ r: 0, g: 0, b: 0 });
  });
  it('clamps and rounds rgb channels when building hex', () => {
    expect(rgbToHex(300, -5, 127.6)).toBe('#FF0080');
  });
  it('converts primary colors to hsl', () => {
    expect(hexToHsl('#FF0000')).toEqual({ h: 0, s: 100, l: 50 });
    expect(hexToHsl('#00FF00')).toEqual({ h: 120, s: 100, l: 50 });
    expect(hexToHsl('#808080')).toEqual({ h: 0, s: 0, l: 50 });
  });
  it('wraps hue values outside 0-360', () => {
    expect(hslToHex(360, 100, 50)).toBe('#FF0000');
    expect(hslToHex(-120, 100, 50)).toBe('#0000FF');
  });
  it('round-trips through hsl within rounding error', () => {
    const original = hexToRgb('#3A7BD5');
    const { h, s, l } = hexToHsl('#3A7BD5');
    const back = hexToRgb(hslToHex(h, s, l));
    expect(Math.abs(back.r - original.r)).toBeLessThanOrEqual(4);
    expect(Math.abs(back.g - original.g)).toBeLessThanOrEqual(4);
    expect(Math.abs(back.b - original.b)).toBeLessThanOrEqual(4);
  });
  it('builds rgba strings with clamped alpha', () => {
    expect(hexToRgba('#FF0000', 0.5)).toBe('rgba(255, 0, 0, 0.5)');
    expect(hexToRgba('#FF0000', 4)).toBe('rgba(255, 0, 0, 1)');
  });
});

describe('mixColors', () => {
  it('returns the endpoints at weight 0 and 1', () => {
    expect(mixColors('#000000', '#FFFFFF', 0)).toBe('#000000');
    expect(mixColors('#000000', '#FFFFFF', 1)).toBe('#FFFFFF');
  });
  it('averages at the midpoint', () => {
    expect(mixColors('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });
});

describe('contrast', () => {
  it('matches the WCAG reference values', () => {
    expect(getContrastRatio('#000000', '#FFFFFF')).toBe(21);
    expect(getContrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
    expect(getContrastRatio('#777777', '#FFFFFF')).toBe(4.48);
  });
  it('is symmetric', () => {
    expect(getContrastRatio('#123456', '#F0F0F0')).toBe(getContrastRatio('#F0F0F0', '#123456'));
  });
  it('classifies dark colors and picks readable text', () => {
    expect(isDarkColor('#0F1117')).toBe(true);
    expect(isDarkColor('#FFFFFF')).toBe(false);
    expect(getIdealTextOn('#0F1117')).toBe('#FFFFFF');
    expect(getIdealTextOn('#FFFFFF')).toBe('#14171F');
  });
});

describe('evaluateThemeContrast / autoFixThemeContrast', () => {
  it('flags low-contrast text', () => {
    const weak = {
      ...DEFAULT_THEME,
      colors: { ...DEFAULT_THEME.colors, text: '#CCCCCC', card: '#FFFFFF', canvas: '#FFFFFF' },
    };
    const item = evaluateThemeContrast(weak).find((c) => c.id === 'primary-text-card');
    expect(item?.status).not.toBe('Good');
  });

  it('repairs failing text, muted and accent colors', () => {
    const weak = {
      ...DEFAULT_THEME,
      colors: {
        ...DEFAULT_THEME.colors,
        text: '#CCCCCC',
        textSecondary: '#DDDDDD',
        muted: '#E5E5E5',
        card: '#FFFFFF',
        canvas: '#FAFAFA',
      },
    };
    const fixed = autoFixThemeContrast(weak);
    const byId = Object.fromEntries(evaluateThemeContrast(fixed).map((c) => [c.id, c]));
    expect(byId['primary-text-card'].ratio).toBeGreaterThanOrEqual(4.5);
    expect(byId['secondary-text-card'].ratio).toBeGreaterThanOrEqual(4.5);
    expect(byId['muted-text-card'].ratio).toBeGreaterThanOrEqual(3);
  });

  it('does not mutate the input theme', () => {
    const before = JSON.stringify(DEFAULT_THEME);
    autoFixThemeContrast(DEFAULT_THEME);
    expect(JSON.stringify(DEFAULT_THEME)).toBe(before);
  });
});

describe('color vision simulation', () => {
  it('returns the original color for normal vision', () => {
    expect(simulateColorBlindness('#f45d22', 'normal')).toBe('#F45D22');
  });
  it('maps colors to gray for achromatopsia', () => {
    const { r, g, b } = hexToRgb(simulateColorBlindness('#FF0000', 'achromatopsia'));
    expect(r).toBe(g);
    expect(g).toBe(b);
  });
  it('keeps neutral grays nearly unchanged for dichromacy', () => {
    const { r, g, b } = hexToRgb(simulateColorBlindness('#808080', 'deuteranopia'));
    expect(Math.abs(r - 128)).toBeLessThanOrEqual(2);
    expect(Math.abs(g - 128)).toBeLessThanOrEqual(2);
    expect(Math.abs(b - 128)).toBeLessThanOrEqual(2);
  });
  it('reports identical series colors as colliding', () => {
    const result = evaluateColorBlindDistinction(['#FF0000', '#FF0000', '#0000FF', '#00FF00'], 'deuteranopia');
    expect(result.distinct).toBe(false);
    expect(result.collidingPair).toEqual([0, 1]);
  });
  it('reports well separated series as distinct', () => {
    const result = evaluateColorBlindDistinction(['#000000', '#FFFFFF', '#0072B2', '#F0E442'], 'deuteranopia');
    expect(result.distinct).toBe(true);
    expect(result.collidingPair).toBeNull();
  });
});

describe('generatePaletteByMode', () => {
  const modes: HarmonyMode[] = [
    'random',
    'complementary',
    'analogous',
    'triadic',
    'split-complementary',
    'tetradic',
    'monochromatic',
    'pastel',
    'dark',
    'professional',
    'colorblind-safe',
  ];

  it.each(modes)('%s produces a complete, valid theme', (mode) => {
    const theme = generatePaletteByMode(mode, '#F45D22', DEFAULT_THEME);
    const { dataColors, ...single } = theme.colors;
    expect(dataColors).toHaveLength(8);
    for (const hex of [...dataColors, ...Object.values(single)]) {
      expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('uses the Okabe-Ito palette for colorblind-safe mode', () => {
    const theme = generatePaletteByMode('colorblind-safe', '#2255AA', DEFAULT_THEME);
    expect(theme.colors.dataColors).toContain('#0072B2');
    expect(theme.colors.dataColors).toContain('#D55E00');
  });

  it('produces a dark surface for dark mode', () => {
    const theme = generatePaletteByMode('dark', '#F45D22', DEFAULT_THEME);
    expect(isDarkColor(theme.colors.canvas)).toBe(true);
    expect(theme.chartSettings.tooltipStyle).toBe('dark');
  });

  it('falls back to a default seed for invalid input', () => {
    const theme = generatePaletteByMode('analogous', 'not-a-color', DEFAULT_THEME);
    expect(theme.name).toContain('#F45D22');
  });
});
