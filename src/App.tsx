import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useThemeStore } from './store/themeStore';
import { TopToolbar } from './components/workspace/TopToolbar';
import { LeftIconRail } from './components/workspace/LeftIconRail';
import { DashboardCanvas } from './components/dashboard/DashboardCanvas';
import { ToastHost } from './components/ui/ToastHost';

// Modals are only needed on demand, so keep them out of the initial bundle.
const ImportModal = lazy(() =>
  import('./components/modals/ImportModal').then((m) => ({ default: m.ImportModal }))
);
const ExportModal = lazy(() =>
  import('./components/modals/ExportModal').then((m) => ({ default: m.ExportModal }))
);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  );
}

export default function App() {
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const closeImport = useCallback(() => setImportOpen(false), []);
  const closeExport = useCallback(() => setExportOpen(false), []);
  const openImport = useCallback(() => setImportOpen(true), []);
  const openExport = useCallback(() => setExportOpen(true), []);

  // Global shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y redo, Escape leaves full screen.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // A dialog owns the keyboard while it is open.
      if (document.querySelector('[aria-modal="true"]')) return;

      const { fullScreen, setFullScreen, undo, redo } = useThemeStore.getState();
      if (event.key === 'Escape' && fullScreen) {
        setFullScreen(false);
        return;
      }
      if (isEditableTarget(event.target)) return;

      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;
      const key = event.key.toLowerCase();
      if (key === 'z' && event.shiftKey) {
        event.preventDefault();
        redo();
      } else if (key === 'z') {
        event.preventDefault();
        undo();
      } else if (key === 'y') {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-slate-100 text-slate-900">
      <a href="#main-content" className="skip-link">
        Skip to dashboard preview
      </a>
      <TopToolbar onOpenImport={openImport} onOpenExport={openExport} />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <LeftIconRail />
        <DashboardCanvas />
      </div>

      <Suspense fallback={null}>
        {importOpen && <ImportModal onClose={closeImport} />}
        {exportOpen && <ExportModal onClose={closeExport} />}
      </Suspense>

      <ToastHost />
    </div>
  );
}
