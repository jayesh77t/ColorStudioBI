import { create } from 'zustand';
import type {
  DashboardMode,
  DashboardTheme,
  DeviceViewport,
  SavedThemeRecord,
  SidebarTab,
  ThemePreset,
} from '../types/theme';
import { DEFAULT_THEME } from '../data/presets';
import {
  sanitizeSavedThemes,
  sanitizeStringList,
  sanitizeTheme,
  sanitizeThemeName,
} from '../utils/sanitizeTheme';
import {
  ACTIVE_THEME_KEY,
  FAVORITES_KEY,
  SAVED_THEMES_KEY,
  cancelPendingWrites,
  persistDebounced,
  readStorage,
  removeStorage,
  writeStorage,
} from './persistence';

const MAX_HISTORY = 50;
/**
 * Edits that arrive less than this many milliseconds after the previous one are
 * merged into a single undo step. A color-picker or slider drag fires dozens of
 * events per second and would otherwise flush the whole history in moments.
 */
export const HISTORY_COALESCE_MS = 500;
const TOAST_DURATION_MS = 3200;
const ERROR_TOAST_DURATION_MS = 6000;
const DEFAULT_FAVORITES = ['coral-orange', 'berry-magenta', 'deep-navy', 'dark-berry'];

export interface ToastNotice {
  id: number;
  message: string;
  type: 'info' | 'success' | 'error';
}

export interface ThemeStoreState {
  theme: DashboardTheme;
  past: DashboardTheme[];
  future: DashboardTheme[];
  activeTab: SidebarTab;
  drawerOpen: boolean;
  dashboardMode: DashboardMode;
  viewport: DeviceViewport;
  zoom: number;
  fullScreen: boolean;
  previewPreset: ThemePreset | null;
  savedThemes: SavedThemeRecord[];
  favorites: string[];
  toast: ToastNotice | null;
  setActiveTab: (tab: SidebarTab) => void;
  setDrawerOpen: (open: boolean) => void;
  setDashboardMode: (mode: DashboardMode) => void;
  setViewport: (viewport: DeviceViewport) => void;
  setZoom: (zoom: number) => void;
  setFullScreen: (fullScreen: boolean) => void;
  setPreviewPreset: (preset: ThemePreset | null) => void;
  commitTheme: (next: DashboardTheme, recordHistory?: boolean) => void;
  patchTheme: (updater: (prev: DashboardTheme) => DashboardTheme, recordHistory?: boolean) => void;
  applyPreset: (preset: ThemePreset) => void;
  resetTheme: () => void;
  undo: () => void;
  redo: () => void;
  saveCurrentTheme: (customName?: string) => SavedThemeRecord;
  renameSavedTheme: (id: string, name: string) => void;
  duplicateSavedTheme: (id: string) => void;
  deleteSavedTheme: (id: string) => void;
  loadSavedTheme: (id: string) => void;
  toggleFavorite: (presetId: string) => void;
  clearLocalData: () => void;
  showToast: (message: string, type?: ToastNotice['type']) => void;
  clearToast: () => void;
}

function createId(): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2, 12);
  return `theme_${random}`;
}

function loadInitialTheme(): DashboardTheme {
  const stored = readStorage(ACTIVE_THEME_KEY);
  return stored === undefined ? structuredClone(DEFAULT_THEME) : sanitizeTheme(stored);
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
let toastCounter = 0;

export const useThemeStore = create<ThemeStoreState>((set, get) => {
  /** Timestamp of the most recent edit, used to merge rapid edits into one undo step. */
  let lastEditAt = 0;

  /** Stores the list; on failure shows an error toast and returns false so callers skip their success toast. */
  const persistSaved = (records: SavedThemeRecord[]): boolean => {
    const stored = writeStorage(SAVED_THEMES_KEY, records);
    if (!stored) {
      get().showToast('Browser storage is full or unavailable. Changes were not saved.', 'error');
    }
    return stored;
  };

  return {
    theme: loadInitialTheme(),
    past: [],
    future: [],
    activeTab: 'home',
    drawerOpen: true,
    dashboardMode: 'revenue',
    viewport: 'desktop',
    zoom: 100,
    fullScreen: false,
    previewPreset: null,
    savedThemes: sanitizeSavedThemes(readStorage(SAVED_THEMES_KEY)),
    favorites: sanitizeStringList(readStorage(FAVORITES_KEY), DEFAULT_FAVORITES),
    toast: null,

    setActiveTab: (activeTab) => set({ activeTab, drawerOpen: true }),
    setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
    setDashboardMode: (dashboardMode) => set({ dashboardMode }),
    setViewport: (viewport) => set({ viewport }),
    setZoom: (zoom) => set({ zoom: Math.max(60, Math.min(130, Math.round(zoom))) }),
    setFullScreen: (fullScreen) => set({ fullScreen }),
    setPreviewPreset: (previewPreset) => set({ previewPreset }),

    commitTheme: (next, recordHistory = true) => {
      const { theme, past } = get();
      // Clone once at the boundary. State objects are treated as immutable afterwards,
      // so history can hold references instead of deep copies.
      const cloned = structuredClone(next);
      persistDebounced(ACTIVE_THEME_KEY, cloned);

      const now = Date.now();
      const isBurst = past.length > 0 && now - lastEditAt < HISTORY_COALESCE_MS;
      lastEditAt = now;

      if (!recordHistory || isBurst) {
        set(recordHistory ? { theme: cloned, future: [] } : { theme: cloned });
        return;
      }
      set({
        theme: cloned,
        past: [...past, theme].slice(-MAX_HISTORY),
        future: [],
      });
    },

    patchTheme: (updater, recordHistory = true) => {
      get().commitTheme(updater(structuredClone(get().theme)), recordHistory);
    },

    applyPreset: (preset) => {
      get().commitTheme(preset.theme, true);
      set({ previewPreset: null });
      get().showToast(`Applied "${preset.name}"`, 'success');
    },

    resetTheme: () => {
      get().commitTheme(DEFAULT_THEME, true);
      get().showToast('Theme reset to Coral Orange default', 'info');
    },

    undo: () => {
      const { past, theme, future } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1];
      lastEditAt = 0;
      persistDebounced(ACTIVE_THEME_KEY, previous);
      set({
        theme: previous,
        past: past.slice(0, -1),
        future: [theme, ...future].slice(0, MAX_HISTORY),
      });
    },

    redo: () => {
      const { past, theme, future } = get();
      if (future.length === 0) return;
      const [next, ...rest] = future;
      lastEditAt = 0;
      persistDebounced(ACTIVE_THEME_KEY, next);
      set({
        theme: next,
        past: [...past, theme].slice(-MAX_HISTORY),
        future: rest,
      });
    },

    saveCurrentTheme: (customName) => {
      const { theme, savedThemes } = get();
      const now = new Date().toISOString();
      const name = sanitizeThemeName(customName ?? theme.name, 'Untitled Theme');
      const record: SavedThemeRecord = {
        id: createId(),
        name,
        theme: { ...structuredClone(theme), name },
        createdAt: now,
        updatedAt: now,
      };
      const next = [record, ...savedThemes];
      const stored = persistSaved(next);
      set({ savedThemes: next });
      if (stored) get().showToast(`Saved "${name}" locally`, 'success');
      return record;
    },

    renameSavedTheme: (id, name) => {
      const clean = sanitizeThemeName(name, '');
      if (!clean) return;
      const next = get().savedThemes.map((item) =>
        item.id === id
          ? {
              ...item,
              name: clean,
              theme: { ...item.theme, name: clean },
              updatedAt: new Date().toISOString(),
            }
          : item
      );
      persistSaved(next);
      set({ savedThemes: next });
    },

    duplicateSavedTheme: (id) => {
      const target = get().savedThemes.find((t) => t.id === id);
      if (!target) return;
      const now = new Date().toISOString();
      const name = sanitizeThemeName(`${target.name} (Copy)`, 'Untitled Theme (Copy)');
      const copy: SavedThemeRecord = {
        ...structuredClone(target),
        id: createId(),
        name,
        theme: { ...structuredClone(target.theme), name },
        createdAt: now,
        updatedAt: now,
      };
      const next = [copy, ...get().savedThemes];
      const stored = persistSaved(next);
      set({ savedThemes: next });
      if (stored) get().showToast(`Duplicated "${target.name}"`, 'success');
    },

    deleteSavedTheme: (id) => {
      const next = get().savedThemes.filter((t) => t.id !== id);
      const stored = persistSaved(next);
      set({ savedThemes: next });
      if (stored) get().showToast('Saved theme deleted', 'info');
    },

    loadSavedTheme: (id) => {
      const target = get().savedThemes.find((t) => t.id === id);
      if (!target) return;
      get().commitTheme(sanitizeTheme(target.theme), true);
      get().showToast(`Loaded "${target.name}"`, 'success');
    },

    toggleFavorite: (presetId) => {
      const { favorites } = get();
      const next = favorites.includes(presetId)
        ? favorites.filter((f) => f !== presetId)
        : [...favorites, presetId];
      writeStorage(FAVORITES_KEY, next);
      set({ favorites: next });
    },

    clearLocalData: () => {
      cancelPendingWrites();
      removeStorage(SAVED_THEMES_KEY);
      removeStorage(FAVORITES_KEY);
      removeStorage(ACTIVE_THEME_KEY);
      lastEditAt = 0;
      set({
        savedThemes: [],
        favorites: [],
        theme: structuredClone(DEFAULT_THEME),
        past: [],
        future: [],
      });
      get().showToast('Cleared all local saved themes and preferences', 'info');
    },

    showToast: (message, type = 'info') => {
      const id = ++toastCounter;
      if (toastTimer !== null) clearTimeout(toastTimer);
      set({ toast: { id, message, type } });
      toastTimer = setTimeout(
        () => {
          if (get().toast?.id === id) set({ toast: null });
          toastTimer = null;
        },
        type === 'error' ? ERROR_TOAST_DURATION_MS : TOAST_DURATION_MS
      );
    },

    clearToast: () => {
      if (toastTimer !== null) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      set({ toast: null });
    },
  };
});
