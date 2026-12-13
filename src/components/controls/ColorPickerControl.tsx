import React, { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { hexToHsl, hexToRgb, hslToHex, normalizeHex, rgbToHex } from '../../utils/color';

interface ColorPickerControlProps {
  label: string;
  value: string;
  defaultValue?: string;
  onChange: (hex: string) => void;
  showFormats?: boolean;
}

type ColorFormat = 'HEX' | 'RGB' | 'HSL';
const NEXT_FORMAT: Record<ColorFormat, ColorFormat> = { HEX: 'RGB', RGB: 'HSL', HSL: 'HEX' };

const RGB_FIELDS = [
  { key: 'r', name: 'Red' },
  { key: 'g', name: 'Green' },
  { key: 'b', name: 'Blue' },
] as const;

const HSL_FIELDS = [
  { key: 'h', name: 'Hue', max: 360 },
  { key: 's', name: 'Saturation', max: 100 },
  { key: 'l', name: 'Lightness', max: 100 },
] as const;

const clampInt = (raw: string, max: number) => Math.max(0, Math.min(max, Math.round(Number(raw)) || 0));

export const ColorPickerControl: React.FC<ColorPickerControlProps> = ({
  label,
  value,
  defaultValue,
  onChange,
  showFormats = false,
}) => {
  const [format, setFormat] = useState<ColorFormat>('HEX');
  const [draft, setDraft] = useState(value);
  const [syncedValue, setSyncedValue] = useState(value);
  const { copied, copy } = useCopyToClipboard();

  // Keep the text field in step with external changes (presets, undo) without an effect.
  if (value !== syncedValue) {
    setSyncedValue(value);
    setDraft(value);
  }

  const rgb = hexToRgb(value);
  const hsl = hexToHsl(value);

  const commitDraft = () => {
    const norm = normalizeHex(draft);
    if (norm) onChange(norm);
    else setDraft(value);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-slate-300 shadow-xs">
            <input
              type="color"
              aria-label={`${label} color picker`}
              value={value}
              onChange={(e) => onChange(e.target.value.toUpperCase())}
              className="absolute -inset-2 h-11 w-11 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-slate-800">{label}</div>
            <div className="font-mono-code text-[11px] text-slate-600 tabular-nums">{value}</div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {showFormats && (
            <button
              type="button"
              aria-label={`${label} format: ${format}. Switch to ${NEXT_FORMAT[format]}`}
              onClick={() => setFormat((f) => NEXT_FORMAT[f])}
              className="cursor-pointer rounded-md border border-slate-300 px-1.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              {format}
            </button>
          )}
          <button
            type="button"
            title="Copy hex"
            aria-label={`Copy ${label} hex value`}
            onClick={() => void copy(value)}
            className="cursor-pointer rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          {defaultValue && defaultValue !== value && (
            <button
              type="button"
              title="Reset color"
              aria-label={`Reset ${label} to default`}
              onClick={() => onChange(defaultValue)}
              className="cursor-pointer rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {showFormats && (
        <div className="mt-2 border-t border-slate-100 pt-2">
          {format === 'HEX' && (
            <input
              type="text"
              aria-label={`${label} hex code`}
              value={draft}
              maxLength={7}
              spellCheck={false}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitDraft();
              }}
              className="font-mono-code w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-slate-500"
              placeholder="#F45D22"
            />
          )}
          {format === 'RGB' && (
            <div className="grid grid-cols-3 gap-1.5">
              {RGB_FIELDS.map(({ key, name }) => (
                <label
                  key={key}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-[11px]"
                >
                  <span className="uppercase text-slate-600" aria-hidden="true">
                    {key}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    aria-label={`${label} ${name}`}
                    value={rgb[key]}
                    onChange={(e) => {
                      const next = { ...rgb, [key]: clampInt(e.target.value, 255) };
                      onChange(rgbToHex(next.r, next.g, next.b));
                    }}
                    className="font-mono-code w-full bg-transparent text-right text-slate-800 outline-none tabular-nums"
                  />
                </label>
              ))}
            </div>
          )}
          {format === 'HSL' && (
            <div className="grid grid-cols-3 gap-1.5">
              {HSL_FIELDS.map(({ key, name, max }) => (
                <label
                  key={key}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-[11px]"
                >
                  <span className="uppercase text-slate-600" aria-hidden="true">
                    {key}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={max}
                    aria-label={`${label} ${name}`}
                    value={hsl[key]}
                    onChange={(e) => {
                      const next = { ...hsl, [key]: clampInt(e.target.value, max) };
                      onChange(hslToHex(next.h, next.s, next.l));
                    }}
                    className="font-mono-code w-full bg-transparent text-right text-slate-800 outline-none tabular-nums"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
