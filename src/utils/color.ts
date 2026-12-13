import type {
  ColorBlindnessType,
  ContrastCheckItem,
  DashboardTheme,
  HarmonyMode,
} from '../types/theme';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9A-Fa-f]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return '#' + cleaned.toUpperCase();
  }
  return null;
}

export function isValidHex(input: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(input.trim());
}

export function hexToRgb(hex: string): RGB {
  const norm = normalizeHex(hex) ?? '#000000';
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function hexToHsl(hex: string): HSL {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function mixColors(hex1: string, hex2: string, weight = 0.5): string {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  const w = Math.max(0, Math.min(1, weight));
  return rgbToHex(
    c1.r * (1 - w) + c2.r * w,
    c1.g * (1 - w) + c2.g * w,
    c1.b * (1 - w) + c2.b * w
  );
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(fg: string, bg: string): number {
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function isDarkColor(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.25;
}

const DARK_TEXT = '#14171F';
const LIGHT_TEXT = '#FFFFFF';

/** Picks whichever of dark or white text has the higher contrast on the given background. */
export function getIdealTextOn(bgHex: string): string {
  return getContrastRatio(DARK_TEXT, bgHex) >= getContrastRatio(LIGHT_TEXT, bgHex) ? DARK_TEXT : LIGHT_TEXT;
}

export function evaluateThemeContrast(theme: DashboardTheme): ContrastCheckItem[] {
  const pairs: Array<{ id: string; label: string; fg: string; bg: string; req: number }> = [
    {
      id: 'primary-text-canvas',
      label: 'Primary text on canvas',
      fg: theme.colors.text,
      bg: theme.colors.canvas,
      req: 4.5,
    },
    {
      id: 'primary-text-card',
      label: 'Card text on card surface',
      fg: theme.colors.text,
      bg: theme.colors.card,
      req: 4.5,
    },
    {
      id: 'secondary-text-card',
      label: 'Secondary text on card',
      fg: theme.colors.textSecondary,
      bg: theme.colors.card,
      req: 4.5,
    },
    {
      id: 'muted-text-card',
      label: 'Axis & muted text on card',
      fg: theme.colors.muted,
      bg: theme.colors.card,
      req: 3.0,
    },
    {
      id: 'muted-text-canvas',
      label: 'Muted text on canvas',
      fg: theme.colors.muted,
      bg: theme.colors.canvas,
      req: 3.0,
    },
    {
      id: 'accent-on-card',
      label: 'Primary accent on card',
      fg: theme.colors.primary,
      bg: theme.colors.card,
      req: 3.0,
    },
    {
      id: 'featured-kpi-text',
      label: 'Featured KPI text on primary',
      fg: getIdealTextOn(theme.colors.primary),
      bg: theme.colors.primary,
      req: 4.5,
    },
    {
      id: 'data-series-legibility',
      label: 'Primary dataColors[0..3] on card',
      fg: theme.colors.dataColors[3] || theme.colors.dataColors[1] || theme.colors.primary,
      bg: theme.colors.card,
      req: 3.0,
    },
  ];

  return pairs.map((p) => {
    const ratio = getContrastRatio(p.fg, p.bg);
    let status: ContrastCheckItem['status'] = 'Good';
    if (ratio < p.req) {
      status = ratio >= 2.4 ? 'Needs Improvement' : 'Poor';
    }
    return {
      id: p.id,
      label: p.label,
      foreground: p.fg,
      background: p.bg,
      ratio,
      status,
      requiredRatio: p.req,
    };
  });
}

/**
 * Returns `fg` unchanged when it already meets `minRatio` against `bg`; otherwise blends it toward
 * white or near-black (whichever suits the background) in the smallest steps that reach the ratio.
 */
export function ensureContrast(fg: string, bg: string, minRatio: number): string {
  if (getContrastRatio(fg, bg) >= minRatio) return fg;
  const bgDark = isDarkColor(bg);
  const target = bgDark ? '#F8FAFC' : '#0F172A';
  for (let step = 0.1; step <= 1.0; step += 0.1) {
    const candidate = mixColors(fg, target, step);
    if (getContrastRatio(candidate, bg) >= minRatio) return candidate;
  }
  return target;
}

export function autoFixThemeContrast(theme: DashboardTheme): DashboardTheme {
  const card = theme.colors.card;
  const canvas = theme.colors.canvas;
  const bgIsDark = isDarkColor(card);

  const text = ensureContrast(theme.colors.text, card, 7.0);
  const textOnCanvas = ensureContrast(text, canvas, 6.0);
  const textSecondary = ensureContrast(theme.colors.textSecondary, card, 4.8);
  // Muted text is drawn on both cards and the canvas, so it has to clear both.
  const muted = ensureContrast(ensureContrast(theme.colors.muted, card, 3.6), canvas, 3.6);
  const primary = ensureContrast(theme.colors.primary, card, 3.2);
  const border = bgIsDark
    ? mixColors(card, '#FFFFFF', 0.14)
    : mixColors(card, '#0F172A', 0.1);
  const fixedDataColors = theme.colors.dataColors.map((c, idx) =>
    idx < 6 ? ensureContrast(c, card, 3.1) : c
  );

  return {
    ...theme,
    colors: {
      ...theme.colors,
      primary,
      text: textOnCanvas,
      textSecondary,
      muted,
      border,
      dataColors: fixedDataColors,
    },
  };
}

// Viénot / Brettel / BT.709 color vision deficiency simulation in linear sRGB
function srgbChannelToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function linearChannelToSrgb(lin: number): number {
  const clamped = Math.max(0, Math.min(1, lin));
  const s = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(s * 255);
}

const CVD_MATRICES: Record<Exclude<ColorBlindnessType, 'normal'>, [number, number, number][]> = {
  // Protanopia (L-cone deficiency)
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  // Deuteranopia (M-cone deficiency)
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  // Tritanopia (S-cone deficiency)
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  // Achromatopsia (monochrome luminance)
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};

export function simulateColorBlindness(hex: string, mode: ColorBlindnessType): string {
  if (mode === 'normal') return normalizeHex(hex) ?? hex;
  const { r, g, b } = hexToRgb(hex);
  const lr = srgbChannelToLinear(r);
  const lg = srgbChannelToLinear(g);
  const lb = srgbChannelToLinear(b);
  const m = CVD_MATRICES[mode];
  const sr = linearChannelToSrgb(m[0][0] * lr + m[0][1] * lg + m[0][2] * lb);
  const sg = linearChannelToSrgb(m[1][0] * lr + m[1][1] * lg + m[1][2] * lb);
  const sb = linearChannelToSrgb(m[2][0] * lr + m[2][1] * lg + m[2][2] * lb);
  return rgbToHex(sr, sg, sb);
}

// Perceptually weighted sRGB distance (0..765 scale)
export function getPerceptualColorDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const rMean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  const weightR = 2 + rMean / 256;
  const weightG = 4;
  const weightB = 2 + (255 - rMean) / 256;
  return Math.sqrt(weightR * dr * dr + weightG * dg * dg + weightB * db * db);
}

export function evaluateColorBlindDistinction(
  seriesHexes: string[],
  mode: ColorBlindnessType
): { distinct: boolean; minDistance: number; collidingPair: [number, number] | null } {
  const top = seriesHexes.slice(0, 4).map((hex) => simulateColorBlindness(hex, mode));
  let minDistance = Infinity;
  let collidingPair: [number, number] | null = null;
  for (let i = 0; i < top.length; i++) {
    for (let j = i + 1; j < top.length; j++) {
      const dist = getPerceptualColorDistance(top[i], top[j]);
      if (dist < minDistance) {
        minDistance = dist;
        if (dist < 75) {
          collidingPair = [i, j];
        }
      }
    }
  }
  const threshold = mode === 'achromatopsia' ? 52 : 75;
  return {
    distinct: minDistance >= threshold,
    minDistance: Math.round(minDistance === Infinity ? 0 : minDistance),
    collidingPair: minDistance < threshold ? collidingPair : null,
  };
}

export function generatePaletteByMode(
  mode: HarmonyMode,
  seedHex: string,
  baseTheme: DashboardTheme
): DashboardTheme {
  const seed = normalizeHex(seedHex) ?? '#F45D22';
  const baseHsl = hexToHsl(seed);
  const randomHue = () => Math.floor(Math.random() * 360);

  let h = baseHsl.h;
  let s = Math.max(45, Math.min(88, baseHsl.s || 75));
  let l = Math.max(38, Math.min(58, baseHsl.l || 52));
  let darkTheme = false;
  let dataColors: string[] = [];
  let themeLabel = 'Generated Theme';

  if (mode === 'random') {
    h = randomHue();
    s = 62 + Math.floor(Math.random() * 22);
    l = 40 + Math.floor(Math.random() * 12);
    const primary = hslToHex(h, s, l);
    dataColors = [
      primary,
      hslToHex(h + 25, s - 8, Math.max(30, l - 8)),
      hslToHex(h + 180, s - 12, l + 2),
      hslToHex(h + 205, s - 14, Math.max(32, l - 4)),
      hslToHex(h + 45, s - 10, l),
      hslToHex(h + 150, s - 14, l + 4),
      hslToHex(h, Math.max(24, s - 28), 68),
      hslToHex(h + 210, 26, 36),
    ];
    themeLabel = 'Random Harmony';
  } else if (mode === 'complementary') {
    const primary = hslToHex(h, s, Math.min(48, l));
    dataColors = [
      primary,
      hslToHex(h, s - 10, Math.max(26, l - 12)),
      hslToHex(h + 180, s - 8, Math.min(48, l)),
      hslToHex(h + 180, s - 14, Math.max(28, l - 10)),
      hslToHex(h, s - 16, Math.min(54, l + 8)),
      hslToHex(h + 180, s - 18, Math.min(54, l + 8)),
      hslToHex(h, Math.max(24, s - 26), 66),
      hslToHex(h + 180, 20, 44),
    ];
    themeLabel = 'Complementary';
  } else if (mode === 'analogous') {
    const primary = hslToHex(h, s, Math.min(48, l));
    dataColors = [
      primary,
      hslToHex(h + 28, s - 6, Math.max(28, l - 8)),
      hslToHex(h - 28, s - 8, Math.min(50, l + 4)),
      hslToHex(h + 52, s - 12, Math.min(48, l + 2)),
      hslToHex(h - 52, s - 14, Math.max(30, l - 6)),
      hslToHex(h + 18, s - 16, Math.min(54, l + 8)),
      hslToHex(h - 18, s - 20, 64),
      hslToHex(h, 24, 42),
    ];
    themeLabel = 'Analogous';
  } else if (mode === 'triadic') {
    const primary = hslToHex(h, s, Math.min(48, l));
    dataColors = [
      primary,
      hslToHex(h + 120, s - 10, Math.min(48, l)),
      hslToHex(h + 240, s - 10, Math.min(48, l)),
      hslToHex(h, s - 14, Math.max(26, l - 12)),
      hslToHex(h + 120, s - 16, Math.max(28, l - 10)),
      hslToHex(h + 240, s - 16, Math.max(28, l - 10)),
      hslToHex(h, s - 24, 64),
      hslToHex(h + 120, 22, 46),
    ];
    themeLabel = 'Triadic';
  } else if (mode === 'split-complementary') {
    const primary = hslToHex(h, s, Math.min(48, l));
    dataColors = [
      primary,
      hslToHex(h + 150, s - 10, Math.min(48, l)),
      hslToHex(h + 210, s - 10, Math.min(48, l)),
      hslToHex(h, s - 14, Math.max(26, l - 12)),
      hslToHex(h + 150, s - 16, Math.min(52, l + 6)),
      hslToHex(h + 210, s - 16, Math.min(52, l + 6)),
      hslToHex(h, s - 24, 64),
      hslToHex(h + 180, 22, 48),
    ];
    themeLabel = 'Split Complementary';
  } else if (mode === 'tetradic') {
    const primary = hslToHex(h, s, Math.min(48, l));
    dataColors = [
      primary,
      hslToHex(h + 90, s - 10, Math.min(48, l)),
      hslToHex(h + 180, s - 10, Math.min(48, l)),
      hslToHex(h + 270, s - 10, Math.min(48, l)),
      hslToHex(h, s - 16, Math.max(26, l - 12)),
      hslToHex(h + 90, s - 16, Math.max(28, l - 10)),
      hslToHex(h + 180, s - 22, 62),
      hslToHex(h + 270, s - 22, 62),
    ];
    themeLabel = 'Tetradic';
  } else if (mode === 'monochromatic') {
    dataColors = [
      hslToHex(h, s, Math.max(24, l - 14)),
      hslToHex(h, s, Math.min(46, l)),
      hslToHex(h, Math.max(30, s - 8), Math.min(54, l + 6)),
      hslToHex(h, Math.max(25, s - 14), Math.max(20, l - 22)),
      hslToHex(h, Math.max(22, s - 18), Math.min(58, l + 12)),
      hslToHex(h, 24, 42),
      hslToHex(h, Math.max(18, s - 24), 70),
      hslToHex(h, Math.max(16, s - 28), 80),
    ];
    themeLabel = 'Monochromatic';
  } else if (mode === 'pastel') {
    s = 56;
    l = 50;
    const primary = hslToHex(h, 62, 48);
    dataColors = [
      primary,
      hslToHex(h + 35, 58, 44),
      hslToHex(h + 140, 48, 46),
      hslToHex(h + 210, 52, 48),
      hslToHex(h + 280, 46, 50),
      hslToHex(h + 70, 48, 46),
      hslToHex(h + 175, 48, 66),
      hslToHex(h + 320, 52, 72),
    ];
    themeLabel = 'Soft Pastel';
  } else if (mode === 'dark') {
    darkTheme = true;
    s = Math.max(60, s);
    l = 58;
    const primary = hslToHex(h, s, l);
    dataColors = [
      primary,
      hslToHex(h + 32, s - 10, 64),
      hslToHex(h + 170, s - 16, 58),
      hslToHex(h + 215, s - 18, 66),
      hslToHex(h + 60, s - 12, 62),
      hslToHex(h, s - 28, 74),
      hslToHex(h + 280, s - 20, 66),
      hslToHex(h + 120, s - 24, 58),
    ];
    themeLabel = 'Midnight Dark';
  } else if (mode === 'colorblind-safe') {
    // Okabe-Ito & CVD-safe high-separation blue/vermilion/teal/magenta palette
    const blue = '#0072B2';
    const vermilion = '#D55E00';
    const bluishTeal = '#009E73';
    const reddishPurple = '#CC79A7';
    const deepIndigo = '#244A9A';
    const darkSlate = '#1E293B';
    const skyBlue = '#56B4E9';
    const warmOchre = '#C48400';

    // Rotate starting focal accent based on seed hue warmth while keeping CVD-safe pairs
    const isWarmSeed = h < 55 || h >= 315;
    dataColors = isWarmSeed
      ? [vermilion, blue, bluishTeal, reddishPurple, deepIndigo, darkSlate, skyBlue, warmOchre]
      : [blue, vermilion, bluishTeal, reddishPurple, warmOchre, darkSlate, skyBlue, deepIndigo];
    themeLabel = 'Colorblind Safe';
  } else {
    // professional
    s = Math.min(72, Math.max(48, s));
    l = 42;
    const primary = hslToHex(h, s, l);
    dataColors = [
      primary,
      hslToHex(h + 24, s - 12, 48),
      hslToHex(h + 195, 44, 42),
      hslToHex(h + 210, 32, 36),
      hslToHex(h + 36, 56, 46),
      hslToHex(h, 20, 48),
      hslToHex(h + 160, 44, 54),
      hslToHex(h, 16, 68),
    ];
    themeLabel = 'Executive Pro';
  }

  const primary = dataColors[0];
  const secondary = dataColors[1];
  const accent = dataColors[2] ?? dataColors[1];

  const background = darkTheme
    ? hslToHex(h, 16, 7)
    : mode === 'pastel'
      ? hslToHex(h, 28, 96)
      : '#F3F4F6';
  const canvas = darkTheme
    ? hslToHex(h, 16, 10)
    : mode === 'colorblind-safe'
      ? '#F4F6F9'
      : hslToHex(h, 18, 96);
  const card = darkTheme ? hslToHex(h, 15, 14) : '#FFFFFF';
  const cardSecondary = darkTheme ? hslToHex(h, 14, 18) : hslToHex(h, 20, 97);
  const text = darkTheme ? '#F8FAFC' : '#111827';
  const textSecondary = darkTheme ? '#CBD5E1' : '#4B5563';
  const muted = darkTheme ? '#94A3B8' : '#6B7280';
  const border = darkTheme ? hslToHex(h, 14, 22) : mixColors(canvas, '#111827', 0.08);

  const isColorblindMode = mode === 'colorblind-safe';

  return {
    ...baseTheme,
    name: isColorblindMode ? 'Colorblind-Safe Palette' : `${themeLabel} ${seed}`,
    colors: {
      primary,
      secondary,
      accent,
      background,
      canvas,
      card,
      cardSecondary,
      text,
      textSecondary,
      muted,
      border,
      good: isColorblindMode ? '#0072B2' : darkTheme ? '#22C55E' : '#15803D',
      neutral: darkTheme ? '#FACC15' : '#D97706',
      bad: isColorblindMode ? '#D55E00' : darkTheme ? '#F87171' : '#DC2626',
      dataColors,
    },
    chartSettings: {
      ...baseTheme.chartSettings,
      tooltipStyle: darkTheme ? 'dark' : 'light',
    },
  };
}
