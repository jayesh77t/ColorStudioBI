import React from 'react';
import {
  Bookmark,
  Code2,
  Download,
  Maximize2,
  Minus,
  Monitor,
  Plus,
  Redo2,
  RotateCcw,
  Smartphone,
  Tablet,
  Undo2,
  Upload,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useThemeStore } from '../../store/themeStore';
import { DASHBOARD_MODES } from '../../data/uiOptions';
import { MAX_THEME_NAME_LENGTH } from '../../utils/sanitizeTheme';
import type { DashboardMode, DeviceViewport } from '../../types/theme';
import { SegmentedControl, type SegmentedOption } from '../ui/SegmentedControl';

interface TopToolbarProps {
  onOpenImport: () => void;
  onOpenExport: () => void;
}

const VIEWPORTS: ReadonlyArray<SegmentedOption<DeviceViewport>> = [
  {
    value: 'desktop',
    ariaLabel: 'Desktop preview',
    label: (
      <>
        <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden lg:inline">Desktop</span>
      </>
    ),
  },
  {
    value: 'tablet',
    ariaLabel: 'Tablet preview',
    label: (
      <>
        <Tablet className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden lg:inline">Tablet</span>
      </>
    ),
  },
  {
    value: 'mobile',
    ariaLabel: 'Mobile preview',
    label: (
      <>
        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden lg:inline">Mobile</span>
      </>
    ),
  },
];

const ICON_BUTTON =
  'cursor-pointer rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40';
const OUTLINE_BUTTON =
  'cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50';

export const TopToolbar: React.FC<TopToolbarProps> = ({ onOpenImport, onOpenExport }) => {
  const {
    themeName,
    canUndo,
    canRedo,
    viewport,
    zoom,
    dashboardMode,
    patchTheme,
    undo,
    redo,
    resetTheme,
    setViewport,
    setZoom,
    setFullScreen,
    setDashboardMode,
    saveCurrentTheme,
    setActiveTab,
  } = useThemeStore(
    useShallow((s) => ({
      themeName: s.theme.name,
      canUndo: s.past.length > 0,
      canRedo: s.future.length > 0,
      viewport: s.viewport,
      zoom: s.zoom,
      dashboardMode: s.dashboardMode,
      patchTheme: s.patchTheme,
      undo: s.undo,
      redo: s.redo,
      resetTheme: s.resetTheme,
      setViewport: s.setViewport,
      setZoom: s.setZoom,
      setFullScreen: s.setFullScreen,
      setDashboardMode: s.setDashboardMode,
      saveCurrentTheme: s.saveCurrentTheme,
      setActiveTab: s.setActiveTab,
    }))
  );

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4">
      {/* Left: Brand + Editable Theme Name + History */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex shrink-0 items-center gap-2">
          <div
            className="grid h-7 w-7 grid-cols-3 gap-[2px] rounded-md bg-slate-900 p-1.5"
            aria-hidden="true"
          >
            <span className="rounded-[1px] bg-white" />
            <span className="rounded-[1px] bg-white" />
            <span className="rounded-[1px] bg-white/40" />
            <span className="rounded-[1px] bg-white" />
            <span className="rounded-[1px] bg-white/40" />
            <span className="rounded-[1px] bg-white" />
            <span className="rounded-[1px] bg-white/40" />
            <span className="rounded-[1px] bg-white" />
            <span className="rounded-[1px] bg-white" />
          </div>
          <span className="font-display hidden text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap sm:inline">
            ColorStudio BI
          </span>
        </div>

        <span className="hidden text-slate-400 sm:inline" aria-hidden="true">
          /
        </span>

        <input
          type="text"
          aria-label="Theme name"
          value={themeName}
          maxLength={MAX_THEME_NAME_LENGTH}
          onChange={(e) =>
            patchTheme((prev) => {
              prev.name = e.target.value;
              return prev;
            }, false)
          }
          className="min-w-0 max-w-[180px] truncate rounded-lg border border-transparent bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none hover:border-slate-300 focus:border-slate-500 focus:bg-white"
        />

        <div className="hidden items-center gap-0.5 md:flex">
          <button
            type="button"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={undo}
            className={ICON_BUTTON}
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={redo}
            className={ICON_BUTTON}
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Reset to default theme"
            aria-label="Reset to default theme"
            onClick={resetTheme}
            className={ICON_BUTTON}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Center: Viewport Switcher & Dashboard Template */}
      <div className="hidden items-center gap-2 md:flex">
        <SegmentedControl
          label="Preview device"
          options={VIEWPORTS}
          value={viewport}
          onChange={setViewport}
          buttonClassName="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs whitespace-nowrap"
        />

        <select
          aria-label="Dashboard preview template"
          value={dashboardMode}
          onChange={(e) => setDashboardMode(e.target.value as DashboardMode)}
          className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none hover:border-slate-400"
        >
          {DASHBOARD_MODES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label} View
            </option>
          ))}
        </select>

        <div
          role="group"
          aria-label="Preview zoom"
          className="hidden items-center gap-1 rounded-lg border border-slate-300 bg-white px-1.5 py-1 xl:flex"
        >
          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            disabled={zoom <= 60}
            onClick={() => setZoom(zoom - 10)}
            className="cursor-pointer rounded p-0.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span
            className="font-mono-code w-9 text-center text-[11px] font-semibold text-slate-700 tabular-nums"
            aria-live="polite"
          >
            {zoom}%
          </span>
          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            disabled={zoom >= 130}
            onClick={() => setZoom(zoom + 10)}
            className="cursor-pointer rounded p-0.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          title="Full-screen preview"
          aria-label="Full-screen preview"
          onClick={() => setFullScreen(true)}
          className="cursor-pointer rounded-lg bg-slate-900 p-2 text-white hover:bg-slate-800"
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Right: Save, Import, JSON, Export */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => saveCurrentTheme()}
          className={`hidden sm:inline-flex ${OUTLINE_BUTTON}`}
        >
          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          Save
        </button>

        <button
          type="button"
          onClick={onOpenImport}
          aria-label="Import theme"
          className={`inline-flex ${OUTLINE_BUTTON}`}
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Import</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('json')}
          className={`hidden md:inline-flex ${OUTLINE_BUTTON}`}
        >
          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          JSON
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shadow-xs hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export
        </button>
      </div>
    </header>
  );
};
