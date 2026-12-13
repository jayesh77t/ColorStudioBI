import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, THEME_PRESETS } from '../data/presets';
import {
  MAX_THEME_JSON_CHARS,
  parsePowerBiJson,
  themeToPowerBiJson,
  themeToPowerBiObject,
  validatePowerBiJson,
} from './powerbiJson';

const minimal = (extra: Record<string, unknown> = {}) =>
  JSON.stringify({ name: 'Mini', dataColors: ['#112233', '#445566'], ...extra });

describe('themeToPowerBiObject', () => {
  it('emits the core Power BI theme properties', () => {
    const out = themeToPowerBiObject(DEFAULT_THEME) as Record<string, unknown>;
    expect(out.name).toBe(DEFAULT_THEME.name);
    expect(out.dataColors).toEqual(DEFAULT_THEME.colors.dataColors);
    expect(out.background).toBe(DEFAULT_THEME.colors.card);
    expect(out.foreground).toBe(DEFAULT_THEME.colors.text);
    expect(out.tableAccent).toBe(DEFAULT_THEME.colors.primary);
    expect(out).toHaveProperty('textClasses');
    expect(out).toHaveProperty('visualStyles');
  });

  it('scopes chart backgrounds to chart visuals only when enabled', () => {
    const off = themeToPowerBiObject(DEFAULT_THEME).visualStyles as Record<string, unknown>;
    expect(off).not.toHaveProperty('columnChart');

    const on = themeToPowerBiObject({
      ...DEFAULT_THEME,
      powerBiExport: { ...DEFAULT_THEME.powerBiExport, applyChartBackgrounds: true },
    }).visualStyles as Record<string, Record<string, Record<string, unknown>>>;
    expect(on.columnChart['*']).toHaveProperty('background');
    expect(on['*']['*']).not.toHaveProperty('background');
  });

  it('keeps textboxes and shapes transparent unless disabled', () => {
    const styles = themeToPowerBiObject(DEFAULT_THEME).visualStyles as Record<string, unknown>;
    expect(styles).toHaveProperty('textbox');
    const disabled = themeToPowerBiObject({
      ...DEFAULT_THEME,
      powerBiExport: { ...DEFAULT_THEME.powerBiExport, preserveTransparentOverlays: false },
    }).visualStyles as Record<string, unknown>;
    expect(disabled).not.toHaveProperty('textbox');
  });
});

describe('validatePowerBiJson', () => {
  it('accepts every built-in preset export', () => {
    for (const preset of THEME_PRESETS) {
      const result = validatePowerBiJson(themeToPowerBiJson(preset.theme));
      expect(result.errors, preset.id).toEqual([]);
      expect(result.valid, preset.id).toBe(true);
    }
  });

  it('rejects empty, malformed and non-object input', () => {
    expect(validatePowerBiJson('   ').valid).toBe(false);
    expect(validatePowerBiJson('{oops').errors[0]).toMatch(/^Syntax error/);
    expect(validatePowerBiJson('[1,2]').errors).toEqual(['Root value must be a JSON object.']);
    expect(validatePowerBiJson('null').valid).toBe(false);
  });

  it('requires a non-empty dataColors array of valid colors', () => {
    expect(validatePowerBiJson('{}').errors[0]).toMatch(/dataColors/);
    expect(validatePowerBiJson(JSON.stringify({ dataColors: [] })).valid).toBe(false);
    const bad = validatePowerBiJson(JSON.stringify({ dataColors: ['#112233', 'nope', 7] }));
    expect(bad.errors).toHaveLength(2);
  });

  it('validates optional hex properties', () => {
    const result = validatePowerBiJson(minimal({ background: 'white' }));
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/background/);
  });

  it('warns about a missing name instead of failing', () => {
    const result = validatePowerBiJson(JSON.stringify({ dataColors: ['#112233'] }));
    expect(result.valid).toBe(true);
    expect(result.warnings[0]).toMatch(/name/);
  });

  it('rejects oversized input before parsing', () => {
    const result = validatePowerBiJson(' '.repeat(MAX_THEME_JSON_CHARS + 1) + '{}');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/2 MB/);
  });
});

describe('parsePowerBiJson', () => {
  it('round-trips an exported theme', () => {
    const source = THEME_PRESETS.find((p) => p.category === 'Dark')!.theme;
    const parsed = parsePowerBiJson(themeToPowerBiJson(source), DEFAULT_THEME);
    expect(parsed.errors).toEqual([]);
    expect(parsed.theme).not.toBeNull();
    expect(parsed.theme!.colors.dataColors).toEqual(source.colors.dataColors);
    expect(parsed.theme!.colors.card).toBe(source.colors.card);
    expect(parsed.theme!.colors.text).toBe(source.colors.text);
    expect(parsed.theme!.chartSettings.tooltipStyle).toBe('dark');
  });

  it('returns errors and no theme for invalid input', () => {
    const parsed = parsePowerBiJson('{"dataColors": "x"}', DEFAULT_THEME);
    expect(parsed.theme).toBeNull();
    expect(parsed.errors.length).toBeGreaterThan(0);
  });

  it('pads short palettes up to a usable chart palette', () => {
    const parsed = parsePowerBiJson(minimal(), DEFAULT_THEME);
    expect(parsed.theme!.colors.dataColors.length).toBeGreaterThanOrEqual(4);
  });

  it('clamps imported font sizes and radius', () => {
    const parsed = parsePowerBiJson(
      minimal({
        textClasses: { callout: { fontSize: 500 }, title: { fontSize: 1 }, label: { fontSize: 99 } },
        visualStyles: { '*': { '*': {} }, columnChart: { '*': { border: [{ radius: 9999 }] } } },
      }),
      DEFAULT_THEME
    );
    expect(parsed.theme!.typography.kpiSize).toBe(44);
    expect(parsed.theme!.typography.chartTitleSize).toBe(12);
    expect(parsed.theme!.typography.axisSize).toBe(16);
    expect(parsed.theme!.layout.cardRadius).toBe(28);
  });

  it('rejects unsafe font names and long theme names', () => {
    const parsed = parsePowerBiJson(
      minimal({
        name: 'N'.repeat(300),
        textClasses: { title: { fontFace: 'Arial; background:url(//evil)' } },
      }),
      DEFAULT_THEME
    );
    expect(parsed.theme!.typography.fontFamily).toBe(DEFAULT_THEME.typography.fontFamily);
    expect(parsed.theme!.name).toHaveLength(80);
  });

  it('does not throw on structurally odd documents', () => {
    const odd = minimal({
      textClasses: 'x',
      visualStyles: { '*': 5, page: null, card: [], columnChart: 'str', textbox: { '*': { background: 'x' } } },
    });
    expect(() => parsePowerBiJson(odd, DEFAULT_THEME)).not.toThrow();
  });

  it('is not affected by prototype pollution payloads', () => {
    const parsed = parsePowerBiJson(
      '{"dataColors":["#112233","#445566"],"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}',
      DEFAULT_THEME
    );
    expect(parsed.theme).not.toBeNull();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
