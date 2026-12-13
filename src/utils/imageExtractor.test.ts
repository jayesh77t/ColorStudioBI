import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME } from '../data/presets';
import { getRelativeLuminance } from './color';
import {
  MAX_IMAGE_BYTES,
  assertAcceptableImageFile,
  buildThemeFromExtractedColors,
  extractColorsFromPixels,
} from './imageExtractor';

/** Builds RGBA pixel data from [r, g, b, a, repeat] runs. */
function pixels(...runs: Array<[number, number, number, number, number]>): Uint8ClampedArray {
  const data: number[] = [];
  for (const [r, g, b, a, count] of runs) {
    for (let i = 0; i < count; i++) data.push(r, g, b, a);
  }
  return new Uint8ClampedArray(data);
}

describe('extractColorsFromPixels', () => {
  it('finds the dominant colors and ranks the most common first', () => {
    const data = pixels([255, 0, 0, 255, 300], [0, 0, 255, 255, 120], [0, 255, 0, 255, 40]);
    const colors = extractColorsFromPixels(data, 3);
    expect(colors).toEqual(['#FF0000', '#0000FF', '#00FF00']);
  });

  it('ignores transparent pixels', () => {
    const data = pixels([255, 0, 0, 0, 500], [10, 20, 30, 255, 50]);
    expect(extractColorsFromPixels(data, 2)).toEqual(['#0A141E']);
  });

  it('throws when nothing is opaque', () => {
    expect(() => extractColorsFromPixels(pixels([1, 2, 3, 0, 100]), 5)).toThrow('No opaque pixels');
    expect(() => extractColorsFromPixels(new Uint8ClampedArray(0), 5)).toThrow('No opaque pixels');
  });

  it('never returns more colors than requested, and none duplicated', () => {
    const data = pixels([10, 10, 10, 255, 200]);
    const colors = extractColorsFromPixels(data, 8);
    expect(colors).toEqual(['#0A0A0A']);

    const many = new Uint8ClampedArray(4 * 2000);
    for (let i = 0; i < 2000; i++) {
      many.set([(i * 37) % 256, (i * 91) % 256, (i * 53) % 256, 255], i * 4);
    }
    const result = extractColorsFromPixels(many, 5);
    expect(result.length).toBeLessThanOrEqual(5);
    expect(new Set(result).size).toBe(result.length);
  });

  it('is deterministic', () => {
    const data = pixels([200, 30, 30, 255, 100], [30, 200, 30, 255, 80], [30, 30, 200, 255, 60]);
    expect(extractColorsFromPixels(data, 3)).toEqual(extractColorsFromPixels(data, 3));
  });
});

describe('assertAcceptableImageFile', () => {
  const file = (name: string, type: string, size = 1000) => ({ name, type, size });

  it.each([
    ['logo.png', 'image/png'],
    ['photo.JPG', 'image/jpeg'],
    ['pic.webp', 'image/webp'],
  ])('accepts %s', (name, type) => {
    expect(() => assertAcceptableImageFile(file(name, type))).not.toThrow();
  });

  it('falls back to the extension when the browser gives no MIME type', () => {
    expect(() => assertAcceptableImageFile(file('logo.png', ''))).not.toThrow();
    expect(() => assertAcceptableImageFile(file('logo.exe', ''))).toThrow('PNG, JPG');
  });

  it('rejects other types even if the extension looks right', () => {
    expect(() => assertAcceptableImageFile(file('evil.png', 'image/svg+xml'))).toThrow('PNG, JPG');
    expect(() => assertAcceptableImageFile(file('doc.png', 'text/html'))).toThrow('PNG, JPG');
  });

  it('rejects files over the size limit', () => {
    expect(() => assertAcceptableImageFile(file('big.png', 'image/png', MAX_IMAGE_BYTES + 1))).toThrow('15 MB');
    expect(() => assertAcceptableImageFile(file('ok.png', 'image/png', MAX_IMAGE_BYTES))).not.toThrow();
  });
});

describe('buildThemeFromExtractedColors', () => {
  const brand = ['#E4572E', '#17BEBB', '#FFC914', '#2E282A', '#76B041'];

  it('returns the base theme unchanged when there are no colors', () => {
    expect(buildThemeFromExtractedColors([], DEFAULT_THEME)).toBe(DEFAULT_THEME);
  });

  it('builds a valid light theme from a palette', () => {
    const theme = buildThemeFromExtractedColors(brand, DEFAULT_THEME, false);
    expect(theme.name).toBe('Extracted Image Theme');
    expect(theme.colors.card).toBe('#FFFFFF');
    expect(getRelativeLuminance(theme.colors.canvas)).toBeGreaterThan(0.5);
    expect(theme.colors.dataColors.length).toBeGreaterThanOrEqual(4);
    for (const hex of [theme.colors.primary, theme.colors.secondary, theme.colors.canvas, theme.colors.border]) {
      expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('builds a dark theme with a dark canvas and dark tooltip', () => {
    const theme = buildThemeFromExtractedColors(brand, DEFAULT_THEME, true);
    expect(getRelativeLuminance(theme.colors.canvas)).toBeLessThan(0.1);
    expect(theme.chartSettings.tooltipStyle).toBe('dark');
  });

  it('keeps unrelated base settings', () => {
    const theme = buildThemeFromExtractedColors(brand, DEFAULT_THEME);
    expect(theme.typography).toEqual(DEFAULT_THEME.typography);
    expect(theme.layout).toEqual(DEFAULT_THEME.layout);
  });

  it('copes with a single-color palette', () => {
    const theme = buildThemeFromExtractedColors(['#336699'], DEFAULT_THEME);
    expect(theme.colors.dataColors.length).toBeGreaterThanOrEqual(4);
    expect(theme.colors.primary).toBe('#336699');
  });
});
