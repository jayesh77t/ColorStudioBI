import { DEFAULT_THEME } from '../data/presets';
import { cancelPendingWrites } from '../store/persistence';
import { useThemeStore } from '../store/themeStore';

const initialState = useThemeStore.getState();

/** Puts the shared Zustand store back into a clean state between tests. */
export function resetThemeStore(): void {
  cancelPendingWrites();
  useThemeStore.setState({
    ...initialState,
    theme: structuredClone(DEFAULT_THEME),
    past: [],
    future: [],
    savedThemes: [],
    favorites: [],
    toast: null,
    previewPreset: null,
    activeTab: 'home',
    drawerOpen: true,
    fullScreen: false,
  });
}
