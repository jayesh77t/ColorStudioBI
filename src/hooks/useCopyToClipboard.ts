import { useCallback, useEffect, useRef, useState } from 'react';
import { useThemeStore } from '../store/themeStore';

/**
 * Copies text to the clipboard and exposes a short-lived `copied` flag for UI feedback.
 * Reports failures (insecure context, denied permission) instead of swallowing them.
 */
export function useCopyToClipboard(resetMs = 1400) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    []
  );

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        if (timer.current !== null) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), resetMs);
        return true;
      } catch {
        useThemeStore.getState().showToast('Copy failed. Clipboard access is unavailable.', 'error');
        return false;
      }
    },
    [resetMs]
  );

  return { copied, copy };
}
