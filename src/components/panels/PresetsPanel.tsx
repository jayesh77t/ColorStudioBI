import React, { useId, useMemo, useState } from 'react';
import { Dices, Eye, Heart, Search } from 'lucide-react';
import { THEME_PRESETS } from '../../data/presets';
import type { PresetCategory } from '../../types/theme';
import { useThemeStore } from '../../store/themeStore';

const CATEGORIES: PresetCategory[] = [
  'All',
  'Favorites',
  'Colorblind-Safe',
  'Professional',
  'Nature',
  'Minimal',
  'Vibrant',
  'Dark',
  'Pastel',
  'Industry',
];

const COLORBLIND_COUNT = THEME_PRESETS.filter((p) => p.category === 'Colorblind-Safe').length;

export const PresetsPanel: React.FC = () => {
  const themeName = useThemeStore((s) => s.theme.name);
  const favorites = useThemeStore((s) => s.favorites);
  const applyPreset = useThemeStore((s) => s.applyPreset);
  const setPreviewPreset = useThemeStore((s) => s.setPreviewPreset);
  const toggleFavorite = useThemeStore((s) => s.toggleFavorite);
  const searchId = useId();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PresetCategory>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return THEME_PRESETS.filter((p) => {
      if (category === 'Favorites' && !favorites.includes(p.id)) return false;
      if (category !== 'All' && category !== 'Favorites' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [category, favorites, query]);

  const handleRandomPreset = () => {
    const pool = filtered.length > 0 ? filtered : THEME_PRESETS;
    applyPreset(pool[Math.floor(Math.random() * pool.length)]);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Color Palettes ({THEME_PRESETS.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Includes {COLORBLIND_COUNT} colorblind-safe themes. Hover or focus to preview, select to apply.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRandomPreset}
          title="Apply random preset"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Dices className="h-3.5 w-3.5" aria-hidden="true" />
          Random
        </button>
      </div>

      {/* Colorblind-Safe Discovery Callout */}
      {category !== 'Colorblind-Safe' && !query && (
        <button
          type="button"
          onClick={() => setCategory('Colorblind-Safe')}
          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-left transition-colors hover:bg-sky-50"
        >
          <div className="flex min-w-0 items-center gap-2">
            <Eye className="h-4 w-4 shrink-0 text-sky-800" aria-hidden="true" />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-sky-950">
                Colorblind-Safe Palettes ({COLORBLIND_COUNT})
              </div>
              <div className="truncate text-[10.5px] text-sky-900">Okabe-Ito, Paul Tol, IBM Safe &amp; Viridis</div>
            </div>
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-sky-800">View →</span>
        </button>
      )}

      {/* Search */}
      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          Search themes
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        />
        <input
          id={searchId}
          type="search"
          value={query}
          maxLength={60}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${THEME_PRESETS.length} themes (try 'colorblind')...`}
          className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-slate-500"
        />
      </div>

      {/* Categories */}
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(cat)}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Preset List */}
      <div aria-live="polite" className="sr-only">
        {filtered.length} {filtered.length === 1 ? 'theme' : 'themes'} found
      </div>
      <ul className="space-y-2.5">
        {filtered.length === 0 ? (
          <li className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
            No matching themes found.
          </li>
        ) : (
          filtered.map((preset) => {
            const isFav = favorites.includes(preset.id);
            const isCurrent = themeName === preset.theme.name;
            const isColorblind = preset.category === 'Colorblind-Safe';
            return (
              <li
                key={preset.id}
                className={`relative rounded-xl border transition-all ${
                  isCurrent
                    ? 'border-slate-900 bg-slate-50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <button
                  type="button"
                  aria-current={isCurrent ? 'true' : undefined}
                  onMouseEnter={() => setPreviewPreset(preset)}
                  onMouseLeave={() => setPreviewPreset(null)}
                  onFocus={() => setPreviewPreset(preset)}
                  onBlur={() => setPreviewPreset(null)}
                  onClick={() => applyPreset(preset)}
                  className="block w-full cursor-pointer rounded-xl p-3 pr-11 text-left"
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10"
                      style={{ backgroundColor: preset.theme.colors.primary }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-semibold text-slate-900">{preset.name}</span>
                  </span>
                  <span className="mt-0.5 block text-[10.5px] text-slate-600">
                    {preset.category} · {preset.isDark ? 'Dark' : 'Light'}
                    {isColorblind ? ' · Protan/Deutan/Tritan Safe' : ''}
                  </span>

                  {/* Color strip */}
                  <span
                    className="mt-2.5 flex h-5 w-full overflow-hidden rounded-lg border border-black/5"
                    aria-hidden="true"
                  >
                    <span
                      className="w-6 shrink-0"
                      title={`Canvas ${preset.theme.colors.canvas}`}
                      style={{ backgroundColor: preset.theme.colors.canvas }}
                    />
                    {preset.theme.colors.dataColors.slice(0, 7).map((c, idx) => (
                      <span key={idx} className="flex-1" style={{ backgroundColor: c }} />
                    ))}
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={isFav}
                  aria-label={`Favorite ${preset.name}`}
                  title={isFav ? 'Remove favorite' : 'Add favorite'}
                  onClick={() => toggleFavorite(preset.id)}
                  className="absolute right-2.5 top-2.5 cursor-pointer rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-rose-600"
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
};
