export const SAVED_THEMES_KEY = 'colorstudio_saved_themes_v1';
export const FAVORITES_KEY = 'colorstudio_favorite_presets_v1';
export const ACTIVE_THEME_KEY = 'colorstudio_active_theme_v1';

const PERSIST_DEBOUNCE_MS = 250;

export function readStorage(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

/** Returns false when the value could not be stored (quota exceeded, storage disabled). */
export function writeStorage(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage unavailable; nothing to remove.
  }
}

const pending = new Map<string, unknown>();
let timer: ReturnType<typeof setTimeout> | null = null;

/** Writes everything queued by `persistDebounced` immediately. */
export function flushPendingWrites(): void {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  for (const [key, value] of pending) {
    writeStorage(key, value);
  }
  pending.clear();
}

/**
 * Queues a write and coalesces rapid updates (slider drags, color pickers) so the
 * theme is serialized once per pause instead of once per input event.
 */
export function persistDebounced(key: string, value: unknown): void {
  pending.set(key, value);
  if (timer !== null) clearTimeout(timer);
  timer = setTimeout(flushPendingWrites, PERSIST_DEBOUNCE_MS);
}

/** Drops queued writes without storing them. */
export function cancelPendingWrites(): void {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  pending.clear();
}

if (typeof window !== 'undefined') {
  // Make sure the last edit survives a tab close or navigation.
  window.addEventListener('pagehide', flushPendingWrites);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPendingWrites();
  });
}
