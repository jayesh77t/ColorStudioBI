import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { DEFAULT_THEME } from '../../data/presets';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { MAX_DATA_COLORS, MIN_DATA_COLORS } from '../../utils/sanitizeTheme';
import { ColorPickerControl } from '../controls/ColorPickerControl';
import { normalizeHex } from '../../utils/color';
import type { DashboardTheme } from '../../types/theme';

type SingleColorKey = Exclude<keyof DashboardTheme['colors'], 'dataColors'>;

interface ColorGroup {
  title: string;
  fields: ReadonlyArray<{ key: SingleColorKey; label: string; showFormats?: boolean }>;
}

const COLOR_GROUPS: readonly ColorGroup[] = [
  {
    title: 'Accents',
    fields: [
      { key: 'primary', label: 'Primary Accent', showFormats: true },
      { key: 'secondary', label: 'Secondary Accent', showFormats: true },
      { key: 'accent', label: 'Highlight Accent' },
    ],
  },
  {
    title: 'Backgrounds & Surfaces',
    fields: [
      { key: 'background', label: 'Outer Workspace' },
      { key: 'canvas', label: 'Dashboard Canvas' },
      { key: 'card', label: 'Card Surface' },
      { key: 'cardSecondary', label: 'Secondary Card' },
    ],
  },
  {
    title: 'Text & Borders',
    fields: [
      { key: 'text', label: 'Primary & Heading Text' },
      { key: 'textSecondary', label: 'Secondary Text' },
      { key: 'muted', label: 'Muted & Axis Text' },
      { key: 'border', label: 'Card & Divider Border' },
    ],
  },
  {
    title: 'Semantic Status (Good / Neutral / Bad)',
    fields: [
      { key: 'good', label: 'Positive / Good' },
      { key: 'neutral', label: 'Neutral' },
      { key: 'bad', label: 'Negative / Bad' },
    ],
  },
];

const ROW_BUTTON = 'cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30';

export const ColorsPanel: React.FC = () => {
  const colors = useThemeStore((s) => s.theme.colors);
  const patchTheme = useThemeStore((s) => s.patchTheme);
  const showToast = useThemeStore((s) => s.showToast);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const { copied, copy } = useCopyToClipboard(1200);

  const updateColor = (key: SingleColorKey, value: string) => {
    patchTheme((prev) => {
      prev.colors[key] = value;
      return prev;
    }, true);
  };

  const updateDataColor = (idx: number, value: string) => {
    patchTheme((prev) => {
      const next = [...prev.colors.dataColors];
      next[idx] = value;
      prev.colors.dataColors = next;
      if (idx === 0) prev.colors.primary = value;
      return prev;
    }, true);
  };

  const addDataColor = () => {
    if (colors.dataColors.length >= MAX_DATA_COLORS) return;
    patchTheme((prev) => {
      prev.colors.dataColors = [...prev.colors.dataColors, '#64748B'];
      return prev;
    }, true);
  };

  const removeDataColor = (idx: number) => {
    if (colors.dataColors.length <= MIN_DATA_COLORS) {
      showToast(`Keep at least ${MIN_DATA_COLORS} data colors`, 'error');
      return;
    }
    patchTheme((prev) => {
      prev.colors.dataColors = prev.colors.dataColors.filter((_, i) => i !== idx);
      return prev;
    }, true);
  };

  const moveDataColor = (from: number, to: number) => {
    if (to < 0 || to >= colors.dataColors.length || from === to) return;
    patchTheme((prev) => {
      const arr = [...prev.colors.dataColors];
      const [item] = arr.splice(from, 1);
      arr.splice(to, 0, item);
      prev.colors.dataColors = arr;
      return prev;
    }, true);
  };

  const copyHex = async (hex: string, idx: number) => {
    if (await copy(hex)) setCopiedIdx(idx);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">Colors</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Customize surface roles, typography ink, and up to {MAX_DATA_COLORS} chart data colors.
        </p>
      </div>

      {COLOR_GROUPS.map((group, groupIdx) => (
        <section
          key={group.title}
          aria-label={group.title}
          className={`space-y-2 ${groupIdx > 0 ? 'border-t border-slate-200 pt-4' : ''}`}
        >
          <div className="text-xs font-semibold text-slate-700">{group.title}</div>
          {group.fields.map((field) => (
            <ColorPickerControl
              key={field.key}
              label={field.label}
              value={colors[field.key]}
              defaultValue={DEFAULT_THEME.colors[field.key]}
              onChange={(v) => updateColor(field.key, v)}
              showFormats={field.showFormats}
            />
          ))}
        </section>
      ))}

      {/* Chart data colors */}
      <section aria-label="Chart data colors" className="space-y-2.5 border-t border-slate-200 pt-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">
            Chart Data Colors ({colors.dataColors.length}/{MAX_DATA_COLORS})
          </span>
          {colors.dataColors.length < MAX_DATA_COLORS && (
            <button
              type="button"
              onClick={addDataColor}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              Add
            </button>
          )}
        </div>

        <ul className="space-y-1.5">
          {colors.dataColors.map((hex, idx) => (
            <li key={`${idx}-${hex}`}>
              {/* Drag-and-drop is a mouse shortcut; the move up/down buttons are the keyboard path. */}
              <div
                role="presentation"
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null) moveDataColor(dragIdx, idx);
                  setDragIdx(null);
                }}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5"
              >
              <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-slate-500" aria-hidden="true" />
              <label className="relative h-6 w-6 shrink-0 cursor-pointer overflow-hidden rounded-md border border-slate-300">
                <input
                  type="color"
                  aria-label={`Data color ${idx + 1} picker`}
                  value={hex}
                  onChange={(e) => updateDataColor(idx, e.target.value.toUpperCase())}
                  className="absolute -inset-2 h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
              <input
                type="text"
                aria-label={`Data color ${idx + 1} hex code`}
                defaultValue={hex}
                maxLength={7}
                spellCheck={false}
                onBlur={(e) => {
                  const norm = normalizeHex(e.target.value);
                  if (norm) updateDataColor(idx, norm);
                  else e.target.value = hex;
                }}
                className="font-mono-code min-w-0 flex-1 bg-transparent text-xs text-slate-800 outline-none"
              />
              <button
                type="button"
                title="Move up"
                aria-label={`Move data color ${idx + 1} up`}
                disabled={idx === 0}
                onClick={() => moveDataColor(idx, idx - 1)}
                className={ROW_BUTTON}
              >
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                title="Move down"
                aria-label={`Move data color ${idx + 1} down`}
                disabled={idx === colors.dataColors.length - 1}
                onClick={() => moveDataColor(idx, idx + 1)}
                className={ROW_BUTTON}
              >
                <ArrowDown className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                title="Copy hex"
                aria-label={`Copy data color ${idx + 1} hex value`}
                onClick={() => void copyHex(hex, idx)}
                className={ROW_BUTTON}
              >
                {copied && copiedIdx === idx ? (
                  <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                title="Remove color"
                aria-label={`Remove data color ${idx + 1}`}
                onClick={() => removeDataColor(idx)}
                className="cursor-pointer rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
              </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
