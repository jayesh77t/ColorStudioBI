import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2, Upload, Wand2 } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { buildThemeFromExtractedColors, extractPaletteFromImage } from '../../utils/imageExtractor';
import { FileDropZone } from '../ui/FileDropZone';
import { SegmentedControl } from '../ui/SegmentedControl';

type ColorCount = 5 | 8 | 12;

const COUNT_OPTIONS = ([5, 8, 12] as const).map((value) => ({ value, label: String(value) }));
const MODE_OPTIONS = [
  { value: false, label: 'Light' },
  { value: true, label: 'Dark' },
];

export const ImageExtractorPanel: React.FC = () => {
  const theme = useThemeStore((s) => s.theme);
  const commitTheme = useThemeStore((s) => s.commitTheme);
  const showToast = useThemeStore((s) => s.showToast);
  const fileRef = useRef<HTMLInputElement>(null);
  /** Increments per extraction so a slow, older result can't overwrite a newer one. */
  const requestId = useRef(0);

  const [colorCount, setColorCount] = useState<ColorCount>(8);
  const [darkMode, setDarkMode] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);

  // Release the object URL when it is replaced or the panel closes.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const processFile = async (file: File, count: ColorCount) => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await extractPaletteFromImage(file, count);
      if (id !== requestId.current) {
        URL.revokeObjectURL(result.previewUrl);
        return;
      }
      setPreviewUrl(result.previewUrl);
      setExtracted(result.colors);
      setLastFile(file);
      commitTheme(buildThemeFromExtractedColors(result.colors, theme, darkMode), true);
      showToast(`Extracted ${result.colors.length} colors locally`, 'success');
    } catch (err) {
      if (id === requestId.current) {
        setError(err instanceof Error ? err.message : 'Unable to extract colors.');
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  const handleCountChange = (count: ColorCount) => {
    setColorCount(count);
    if (lastFile) void processFile(lastFile, count);
  };

  const applyExtracted = (colors = extracted, dark = darkMode) => {
    if (colors.length === 0) return;
    commitTheme(buildThemeFromExtractedColors(colors, theme, dark), true);
  };

  const updateSwatches = (next: string[]) => {
    setExtracted(next);
    applyExtracted(next, darkMode);
  };

  const moveColor = (from: number, to: number) => {
    if (to < 0 || to >= extracted.length) return;
    const copy = [...extracted];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    updateSwatches(copy);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">Image Picker</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Extract dominant brand colors locally in your browser. No image is ever uploaded.
        </p>
      </div>

      {/* Color count & polarity */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="mb-1 text-[11px] font-semibold text-slate-700">Extract colors</div>
          <SegmentedControl
            label="Number of colors to extract"
            options={COUNT_OPTIONS}
            value={colorCount}
            onChange={handleCountChange}
            buttonClassName="py-1 text-xs"
          />
        </div>

        <div>
          <div className="mb-1 text-[11px] font-semibold text-slate-700">Theme mode</div>
          <SegmentedControl
            label="Generated theme mode"
            options={MODE_OPTIONS}
            value={darkMode}
            onChange={(dark) => {
              setDarkMode(dark);
              if (extracted.length > 0) applyExtracted(extracted, dark);
            }}
            buttonClassName="py-1 text-xs"
          />
        </div>
      </div>

      {/* Dropzone */}
      <FileDropZone
        accept="image/png,image/jpeg,image/webp"
        onFile={(file) => void processFile(file, colorCount)}
        disabled={loading}
        inputRef={fileRef}
        className="rounded-xl border-2 border-dashed border-slate-300 bg-white text-center transition-colors hover:border-slate-400 hover:bg-slate-50"
      >
        <span className="flex flex-col items-center px-4 py-6">
          {loading ? (
            <Loader2 className="h-7 w-7 animate-spin text-slate-600" aria-hidden="true" />
          ) : (
            <ImagePlus className="h-7 w-7 text-slate-600" aria-hidden="true" />
          )}
          <span className="mt-2 text-xs font-semibold text-slate-800">
            {loading ? 'Extracting palette...' : 'Drop an image or click to browse'}
          </span>
          <span className="mt-0.5 text-[11px] text-slate-600">PNG, JPG, JPEG, or WEBP</span>
        </span>
      </FileDropZone>

      <div aria-live="polite">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            {error}
          </div>
        )}
      </div>

      {previewUrl && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <img
            src={previewUrl}
            alt="Uploaded reference for palette extraction"
            className="h-32 w-full object-cover"
          />
          <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2">
            <span className="truncate text-[11px] text-slate-600">{lastFile?.name || 'Image loaded'}</span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate-800 hover:underline"
            >
              <Upload className="h-3 w-3" aria-hidden="true" />
              Replace
            </button>
          </div>
        </div>
      )}

      {extracted.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Extracted Swatches ({extracted.length})</span>
            <button
              type="button"
              onClick={() => applyExtracted()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
            >
              <Wand2 className="h-3 w-3" aria-hidden="true" />
              Apply Theme
            </button>
          </div>

          <ul className="space-y-1.5">
            {extracted.map((hex, idx) => (
              <li
                key={`${idx}-${hex}`}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5"
              >
                <label className="relative h-6 w-6 shrink-0 cursor-pointer overflow-hidden rounded-md border border-slate-300">
                  <input
                    type="color"
                    aria-label={`Swatch ${idx + 1} color`}
                    value={hex}
                    onChange={(e) => {
                      const next = [...extracted];
                      next[idx] = e.target.value.toUpperCase();
                      updateSwatches(next);
                    }}
                    className="absolute -inset-2 h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
                <span className="font-mono-code flex-1 text-xs text-slate-800">{hex}</span>
                <button
                  type="button"
                  disabled={idx === 0}
                  aria-label={`Move swatch ${idx + 1} up`}
                  onClick={() => moveColor(idx, idx - 1)}
                  className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowUp className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === extracted.length - 1}
                  aria-label={`Move swatch ${idx + 1} down`}
                  onClick={() => moveColor(idx, idx + 1)}
                  className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowDown className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={extracted.length <= 2}
                  aria-label={`Remove swatch ${idx + 1}`}
                  onClick={() => updateSwatches(extracted.filter((_, i) => i !== idx))}
                  className="cursor-pointer rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
