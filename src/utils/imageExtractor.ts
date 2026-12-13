import type { DashboardTheme } from '../types/theme';
import { getRelativeLuminance, hexToHsl, mixColors, rgbToHex } from './color';

interface Point3D {
  r: number;
  g: number;
  b: number;
}

function colorDistanceSq(a: Point3D, b: Point3D): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
/** Decoding is the expensive part, so very large images are refused even when the file is small. */
export const MAX_IMAGE_PIXELS = 50_000_000;
const ACCEPTED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const ACCEPTED_EXTENSION = /\.(png|jpe?g|webp)$/i;
const SAMPLE_DIMENSION = 96;
const MIN_OPAQUE_ALPHA = 120;

/** Throws a user-readable error when the file is not an acceptable raster image. */
export function assertAcceptableImageFile(file: Pick<File, 'name' | 'type' | 'size'>): void {
  const mime = file.type.toLowerCase();
  // Trust the MIME type when the browser provides one; otherwise fall back to the extension.
  const typeOk = mime ? ACCEPTED_MIME_TYPES.includes(mime) : ACCEPTED_EXTENSION.test(file.name);
  if (!typeOk) {
    throw new Error('Please upload a PNG, JPG, JPEG, or WEBP image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image must be smaller than 15 MB.');
  }
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unable to decode image data.'));
    el.src = url;
  });
}

/**
 * Extracts a palette from an image file entirely in the browser.
 * The returned `previewUrl` is an object URL; the caller must `URL.revokeObjectURL` it when done.
 */
export async function extractPaletteFromImage(
  file: File,
  colorCount: 5 | 8 | 12 = 8
): Promise<{ colors: string[]; previewUrl: string }> {
  assertAcceptableImageFile(file);

  const previewUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(previewUrl);
    if (img.naturalWidth * img.naturalHeight > MAX_IMAGE_PIXELS) {
      throw new Error('Image resolution is too large. Please use an image under 50 megapixels.');
    }

    const scale = Math.min(1, SAMPLE_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('Browser canvas context unavailable.');
    }
    ctx.drawImage(img, 0, 0, w, h);

    return { colors: extractColorsFromPixels(ctx.getImageData(0, 0, w, h).data, colorCount), previewUrl };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    throw err;
  }
}

/**
 * Clusters RGBA pixel data into `colorCount` dominant colors (k-means), most common first.
 * Pixels that are mostly transparent are ignored. Throws when no opaque pixel exists.
 */
export function extractColorsFromPixels(imgData: ArrayLike<number>, colorCount: number): string[] {
  const samples: Point3D[] = [];
  for (let i = 0; i + 3 < imgData.length; i += 4) {
    if (imgData[i + 3] < MIN_OPAQUE_ALPHA) continue;
    samples.push({ r: imgData[i], g: imgData[i + 1], b: imgData[i + 2] });
  }

  if (samples.length === 0) {
    throw new Error('No opaque pixels found in this image.');
  }
  // K-Means++ deterministic-ish initialization
  const centroids: Point3D[] = [samples[Math.floor(samples.length / 2)]];
  while (centroids.length < colorCount) {
    let farthest = samples[0];
    let bestDist = -1;
    const stride = Math.max(1, Math.floor(samples.length / 400));
    for (let i = 0; i < samples.length; i += stride) {
      const p = samples[i];
      let minDist = Infinity;
      for (const c of centroids) {
        const d = colorDistanceSq(p, c);
        if (d < minDist) minDist = d;
      }
      if (minDist > bestDist) {
        bestDist = minDist;
        farthest = p;
      }
    }
    centroids.push({ ...farthest });
  }

  const counts = new Array(colorCount).fill(0);
  for (let iter = 0; iter < 10; iter++) {
    const sums = Array.from({ length: colorCount }, () => ({ r: 0, g: 0, b: 0 }));
    counts.fill(0);

    for (const p of samples) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let k = 0; k < centroids.length; k++) {
        const d = colorDistanceSq(p, centroids[k]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = k;
        }
      }
      sums[bestIdx].r += p.r;
      sums[bestIdx].g += p.g;
      sums[bestIdx].b += p.b;
      counts[bestIdx]++;
    }

    for (let k = 0; k < centroids.length; k++) {
      if (counts[k] > 0) {
        centroids[k] = {
          r: sums[k].r / counts[k],
          g: sums[k].g / counts[k],
          b: sums[k].b / counts[k],
        };
      }
    }
  }

  const ranked = centroids
    .map((c, idx) => ({
      hex: rgbToHex(c.r, c.g, c.b),
      count: counts[idx],
    }))
    .sort((a, b) => b.count - a.count);

  // Deduplicate identical hex colors
  const uniqueColors: string[] = [];
  for (const item of ranked) {
    if (!uniqueColors.includes(item.hex)) {
      uniqueColors.push(item.hex);
    }
  }

  return uniqueColors.slice(0, colorCount);
}

export function buildThemeFromExtractedColors(
  colors: string[],
  baseTheme: DashboardTheme,
  darkMode = false
): DashboardTheme {
  if (colors.length === 0) return baseTheme;

  // Pick the most vibrant color as primary accent
  const scored = [...colors].sort((a, b) => {
    const ha = hexToHsl(a);
    const hb = hexToHsl(b);
    const scoreA = ha.s * (1 - Math.abs(ha.l - 50) / 55);
    const scoreB = hb.s * (1 - Math.abs(hb.l - 50) / 55);
    return scoreB - scoreA;
  });

  const primary = scored[0] || colors[0];
  const secondary = scored[1] || mixColors(primary, '#FFFFFF', 0.35);
  const accent = scored[2] || secondary;

  // Ensure usable, high-contrast chart palette in positions 0..5
  const chartColors = scored.filter((c) => {
    const lum = getRelativeLuminance(c);
    return darkMode ? lum > 0.12 : lum < 0.65;
  });

  const finalDataColors =
    chartColors.length >= 4
      ? chartColors.slice(0, 12)
      : [
          primary,
          secondary,
          mixColors(primary, darkMode ? '#FFFFFF' : '#0F172A', 0.25),
          mixColors(secondary, darkMode ? '#FFFFFF' : '#0F172A', 0.35),
          ...colors,
        ].slice(0, 8);

  const canvas = darkMode ? '#0F1117' : mixColors(primary, '#F5F6F8', 0.93);
  const card = darkMode ? '#181B24' : '#FFFFFF';
  const text = darkMode ? '#F8FAFC' : '#111827';
  const textSecondary = darkMode ? '#CBD5E1' : '#4B5563';
  const muted = darkMode ? '#94A3B8' : '#6B7280';
  const border = darkMode ? '#2A2F3D' : mixColors(canvas, '#111827', 0.09);

  return {
    ...baseTheme,
    name: 'Extracted Image Theme',
    colors: {
      primary,
      secondary,
      accent,
      background: darkMode ? '#090B0F' : '#F3F4F6',
      canvas,
      card,
      cardSecondary: darkMode ? '#1F2430' : mixColors(primary, '#FFFFFF', 0.92),
      text,
      textSecondary,
      muted,
      border,
      good: darkMode ? '#22C55E' : '#15803D',
      neutral: darkMode ? '#FACC15' : '#D97706',
      bad: darkMode ? '#F87171' : '#DC2626',
      dataColors: finalDataColors,
    },
    chartSettings: {
      ...baseTheme.chartSettings,
      tooltipStyle: darkMode ? 'dark' : 'light',
    },
  };
}
