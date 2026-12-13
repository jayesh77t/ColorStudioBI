import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME, THEME_PRESETS } from '../data/presets';
import { ACTIVE_THEME_KEY, FAVORITES_KEY, SAVED_THEMES_KEY, flushPendingWrites } from './persistence';
import { HISTORY_COALESCE_MS, useThemeStore } from './themeStore';

const initial = useThemeStore.getState();

function resetStore() {
  useThemeStore.setState({
    ...initial,
    theme: structuredClone(DEFAULT_THEME),
    past: [],
    future: [],
    savedThemes: [],
    favorites: [],
    toast: null,
  });
}

/** Advances the fake clock far enough that the next edit starts a new undo step. */
const nextEditWindow = () => vi.advanceTimersByTime(HISTORY_COALESCE_MS + 1);

const setPrimary = (hex: string) =>
  useThemeStore.getState().patchTheme((t) => {
    t.colors.primary = hex;
    return t;
  });

describe('themeStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-06-01T12:00:00Z'));
    localStorage.clear();
    resetStore();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  describe('history', () => {
    it('records separate edits as separate undo steps', () => {
      setPrimary('#111111');
      nextEditWindow();
      setPrimary('#222222');
      expect(useThemeStore.getState().past).toHaveLength(2);

      useThemeStore.getState().undo();
      expect(useThemeStore.getState().theme.colors.primary).toBe('#111111');
      useThemeStore.getState().undo();
      expect(useThemeStore.getState().theme.colors.primary).toBe(DEFAULT_THEME.colors.primary);
    });

    it('merges a burst of rapid edits (slider drag) into one undo step', () => {
      setPrimary('#111111');
      for (let i = 0; i < 40; i++) {
        vi.advanceTimersByTime(16);
        setPrimary(`#${(0x222200 + i).toString(16)}`);
      }
      expect(useThemeStore.getState().past).toHaveLength(1);

      useThemeStore.getState().undo();
      expect(useThemeStore.getState().theme.colors.primary).toBe(DEFAULT_THEME.colors.primary);
    });

    it('redo restores an undone edit and a new edit clears redo', () => {
      setPrimary('#111111');
      useThemeStore.getState().undo();
      expect(useThemeStore.getState().future).toHaveLength(1);

      useThemeStore.getState().redo();
      expect(useThemeStore.getState().theme.colors.primary).toBe('#111111');

      useThemeStore.getState().undo();
      nextEditWindow();
      setPrimary('#333333');
      expect(useThemeStore.getState().future).toHaveLength(0);
    });

    it('does not record history when asked not to (live typing)', () => {
      useThemeStore.getState().patchTheme((t) => {
        t.name = 'Typing';
        return t;
      }, false);
      expect(useThemeStore.getState().past).toHaveLength(0);
      expect(useThemeStore.getState().theme.name).toBe('Typing');
    });

    it('caps history at 50 entries', () => {
      for (let i = 0; i < 70; i++) {
        nextEditWindow();
        setPrimary(`#${(0x100000 + i).toString(16)}`);
      }
      expect(useThemeStore.getState().past).toHaveLength(50);
    });

    it('undo/redo are no-ops on empty stacks', () => {
      const before = useThemeStore.getState().theme;
      useThemeStore.getState().undo();
      useThemeStore.getState().redo();
      expect(useThemeStore.getState().theme).toBe(before);
    });

    it('never mutates earlier history entries', () => {
      setPrimary('#111111');
      const snapshot = useThemeStore.getState().past[0];
      const copy = structuredClone(snapshot);
      nextEditWindow();
      setPrimary('#222222');
      expect(snapshot).toEqual(copy);
    });
  });

  describe('persistence', () => {
    it('debounces writes of the active theme', () => {
      setPrimary('#111111');
      setPrimary('#222222');
      expect(localStorage.getItem(ACTIVE_THEME_KEY)).toBeNull();

      flushPendingWrites();
      expect(JSON.parse(localStorage.getItem(ACTIVE_THEME_KEY)!).colors.primary).toBe('#222222');
    });

    it('writes automatically after the debounce delay', () => {
      setPrimary('#111111');
      vi.advanceTimersByTime(300);
      expect(JSON.parse(localStorage.getItem(ACTIVE_THEME_KEY)!).colors.primary).toBe('#111111');
    });

    it('persists undo results', () => {
      setPrimary('#111111');
      flushPendingWrites();
      useThemeStore.getState().undo();
      flushPendingWrites();
      expect(JSON.parse(localStorage.getItem(ACTIVE_THEME_KEY)!).colors.primary).toBe(
        DEFAULT_THEME.colors.primary
      );
    });
  });

  describe('saved themes', () => {
    it('saves, renames, duplicates, loads and deletes', () => {
      const store = useThemeStore.getState();
      setPrimary('#123456');
      const record = store.saveCurrentTheme('  My Brand  ');
      expect(record.name).toBe('My Brand');
      expect(useThemeStore.getState().savedThemes).toHaveLength(1);
      expect(JSON.parse(localStorage.getItem(SAVED_THEMES_KEY)!)).toHaveLength(1);

      store.renameSavedTheme(record.id, 'Renamed');
      expect(useThemeStore.getState().savedThemes[0].name).toBe('Renamed');
      expect(useThemeStore.getState().savedThemes[0].theme.name).toBe('Renamed');

      store.duplicateSavedTheme(record.id);
      const [copy, original] = useThemeStore.getState().savedThemes;
      expect(copy.name).toBe('Renamed (Copy)');
      expect(copy.id).not.toBe(original.id);

      nextEditWindow();
      setPrimary('#ABCDEF');
      nextEditWindow();
      store.loadSavedTheme(record.id);
      expect(useThemeStore.getState().theme.colors.primary).toBe('#123456');

      store.deleteSavedTheme(record.id);
      expect(useThemeStore.getState().savedThemes.map((t) => t.id)).toEqual([copy.id]);
    });

    it('ignores blank rename requests', () => {
      const record = useThemeStore.getState().saveCurrentTheme('Keep');
      useThemeStore.getState().renameSavedTheme(record.id, '   ');
      expect(useThemeStore.getState().savedThemes[0].name).toBe('Keep');
    });

    it('does not share state with the live theme', () => {
      const record = useThemeStore.getState().saveCurrentTheme('Snap');
      nextEditWindow();
      setPrimary('#999999');
      expect(useThemeStore.getState().savedThemes.find((t) => t.id === record.id)!.theme.colors.primary).toBe(
        DEFAULT_THEME.colors.primary
      );
    });

    it('reports storage failures instead of failing silently', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError');
      });
      useThemeStore.getState().saveCurrentTheme('Too big');
      expect(useThemeStore.getState().toast?.type).toBe('error');
    });
  });

  describe('favorites, presets and reset', () => {
    it('toggles favorites and persists them', () => {
      useThemeStore.getState().toggleFavorite('coral-orange');
      expect(useThemeStore.getState().favorites).toEqual(['coral-orange']);
      expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual(['coral-orange']);
      useThemeStore.getState().toggleFavorite('coral-orange');
      expect(useThemeStore.getState().favorites).toEqual([]);
    });

    it('applies a preset and clears any hover preview', () => {
      const preset = THEME_PRESETS[5];
      useThemeStore.getState().setPreviewPreset(preset);
      useThemeStore.getState().applyPreset(preset);
      expect(useThemeStore.getState().theme).toEqual(preset.theme);
      expect(useThemeStore.getState().previewPreset).toBeNull();
    });

    it('clearLocalData wipes storage and does not re-persist pending writes', () => {
      setPrimary('#111111');
      useThemeStore.getState().saveCurrentTheme('x');
      useThemeStore.getState().clearLocalData();
      vi.advanceTimersByTime(1000);
      expect(localStorage.getItem(ACTIVE_THEME_KEY)).toBeNull();
      expect(localStorage.getItem(SAVED_THEMES_KEY)).toBeNull();
      expect(useThemeStore.getState().theme).toEqual(DEFAULT_THEME);
      expect(useThemeStore.getState().past).toHaveLength(0);
    });
  });

  describe('view state', () => {
    it('clamps zoom between 60 and 130', () => {
      useThemeStore.getState().setZoom(10);
      expect(useThemeStore.getState().zoom).toBe(60);
      useThemeStore.getState().setZoom(500);
      expect(useThemeStore.getState().zoom).toBe(130);
    });

    it('opens the drawer when selecting a tab', () => {
      useThemeStore.getState().setDrawerOpen(false);
      useThemeStore.getState().setActiveTab('colors');
      expect(useThemeStore.getState().drawerOpen).toBe(true);
      expect(useThemeStore.getState().activeTab).toBe('colors');
    });
  });

  describe('toasts', () => {
    it('expires after the display time', () => {
      useThemeStore.getState().showToast('Hello', 'success');
      expect(useThemeStore.getState().toast?.message).toBe('Hello');
      vi.advanceTimersByTime(3300);
      expect(useThemeStore.getState().toast).toBeNull();
    });

    it('a newer toast is not dismissed by the timer of an older one', () => {
      useThemeStore.getState().showToast('First');
      vi.advanceTimersByTime(3000);
      useThemeStore.getState().showToast('Second');
      vi.advanceTimersByTime(1000);
      expect(useThemeStore.getState().toast?.message).toBe('Second');
    });

    it('keeps errors visible longer than other toasts', () => {
      useThemeStore.getState().showToast('Bad', 'error');
      vi.advanceTimersByTime(4000);
      expect(useThemeStore.getState().toast?.message).toBe('Bad');
      vi.advanceTimersByTime(2500);
      expect(useThemeStore.getState().toast).toBeNull();
    });
  });
});
