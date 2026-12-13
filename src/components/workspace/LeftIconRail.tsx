import React, { Suspense, lazy } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  Home,
  ImagePlus,
  Info,
  Palette,
  Sliders,
  Sparkles,
  SwatchBook,
  Type,
  Wand2,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useThemeStore } from '../../store/themeStore';
import type { SidebarTab } from '../../types/theme';
import { HomePanel } from '../panels/HomePanel';

// The home panel renders on first paint; every other panel loads on demand.
const lazyPanel = <K extends string>(loader: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));

const PANELS: Record<SidebarTab, React.ComponentType> = {
  home: HomePanel,
  ai: lazyPanel(() => import('../panels/AiGeneratorPanel'), 'AiGeneratorPanel'),
  colors: lazyPanel(() => import('../panels/ColorsPanel'), 'ColorsPanel'),
  palettes: lazyPanel(() => import('../panels/PresetsPanel'), 'PresetsPanel'),
  generator: lazyPanel(() => import('../panels/PaletteGeneratorPanel'), 'PaletteGeneratorPanel'),
  image: lazyPanel(() => import('../panels/ImageExtractorPanel'), 'ImageExtractorPanel'),
  typography: lazyPanel(() => import('../panels/TypographyPanel'), 'TypographyPanel'),
  layout: lazyPanel(() => import('../panels/LayoutStylePanel'), 'LayoutStylePanel'),
  accessibility: lazyPanel(() => import('../panels/AccessibilityPanel'), 'AccessibilityPanel'),
  saved: lazyPanel(() => import('../panels/SavedThemesPanel'), 'SavedThemesPanel'),
  json: lazyPanel(() => import('../panels/JsonEditorPanel'), 'JsonEditorPanel'),
  about: lazyPanel(() => import('../panels/AboutPrivacyPanel'), 'AboutPrivacyPanel'),
};

const RAIL_ITEMS: ReadonlyArray<{ id: SidebarTab; label: string; title: string; icon: React.ReactNode }> = [
  { id: 'home', label: 'Home', title: 'Home', icon: <Home className="h-4 w-4" aria-hidden="true" /> },
  { id: 'ai', label: 'AI', title: 'AI theme prompt', icon: <Sparkles className="h-4 w-4" aria-hidden="true" /> },
  { id: 'colors', label: 'Colors', title: 'Colors', icon: <Palette className="h-4 w-4" aria-hidden="true" /> },
  { id: 'palettes', label: 'Palettes', title: 'Color palettes', icon: <SwatchBook className="h-4 w-4" aria-hidden="true" /> },
  { id: 'generator', label: 'Generate', title: 'Generate palette', icon: <Wand2 className="h-4 w-4" aria-hidden="true" /> },
  { id: 'image', label: 'Image', title: 'Image color picker', icon: <ImagePlus className="h-4 w-4" aria-hidden="true" /> },
  { id: 'typography', label: 'Font', title: 'Font and typography', icon: <Type className="h-4 w-4" aria-hidden="true" /> },
  { id: 'layout', label: 'Global', title: 'Global layout and chart styles', icon: <Sliders className="h-4 w-4" aria-hidden="true" /> },
  { id: 'accessibility', label: 'Access', title: 'Access: contrast and colorblindness', icon: <Eye className="h-4 w-4" aria-hidden="true" /> },
  { id: 'saved', label: 'Saved', title: 'Saved themes', icon: <Bookmark className="h-4 w-4" aria-hidden="true" /> },
  { id: 'json', label: 'JSON', title: 'Power BI JSON editor', icon: <Code2 className="h-4 w-4" aria-hidden="true" /> },
  { id: 'about', label: 'Privacy', title: 'About and privacy', icon: <Info className="h-4 w-4" aria-hidden="true" /> },
];

const DRAWER_ID = 'tool-drawer';

const PanelFallback: React.FC = () => (
  <div role="status" className="space-y-3" aria-label="Loading panel">
    <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
    <div className="h-3 w-48 animate-pulse rounded bg-slate-200" />
    <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
    <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
  </div>
);

export const LeftIconRail: React.FC = () => {
  const { activeTab, drawerOpen, setActiveTab, setDrawerOpen } = useThemeStore(
    useShallow((s) => ({
      activeTab: s.activeTab,
      drawerOpen: s.drawerOpen,
      setActiveTab: s.setActiveTab,
      setDrawerOpen: s.setDrawerOpen,
    }))
  );

  const ActivePanel = PANELS[activeTab];
  const activeItem = RAIL_ITEMS.find((item) => item.id === activeTab);

  return (
    <aside className="flex shrink-0 border-r border-slate-200 bg-white">
      {/* Narrow Icon Rail */}
      <nav
        aria-label="Theme Studio Tools"
        className="studio-scroll flex w-[68px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-slate-200 bg-white px-1.5 py-2.5"
      >
        {RAIL_ITEMS.map((item) => {
          const active = activeTab === item.id && drawerOpen;
          return (
            <button
              key={item.id}
              type="button"
              title={item.title}
              aria-label={item.title}
              aria-current={active ? 'true' : undefined}
              aria-controls={DRAWER_ID}
              onClick={() => setActiveTab(item.id)}
              className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors ${
                active
                  ? 'border border-slate-300 bg-slate-100 text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item.icon}
              <span className="truncate" aria-hidden="true">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Collapsible Tool Drawer */}
      {drawerOpen ? (
        <section
          id={DRAWER_ID}
          aria-label={`${activeItem?.title ?? 'Tool'} panel`}
          className="relative flex w-[280px] shrink-0 flex-col bg-slate-50/95 backdrop-blur sm:w-[304px] max-md:fixed max-md:bottom-0 max-md:left-[68px] max-md:top-14 max-md:z-30 max-md:border-r max-md:border-slate-200 max-md:shadow-xl"
        >
          <button
            type="button"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            aria-expanded="true"
            aria-controls={DRAWER_ID}
            onClick={() => setDrawerOpen(false)}
            className="absolute -right-3 top-4 z-10 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 shadow-xs hover:text-slate-900"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <div className="studio-scroll h-full overflow-y-auto p-4">
            <Suspense fallback={<PanelFallback />}>
              <ActivePanel />
            </Suspense>
          </div>
        </section>
      ) : (
        <div className="relative flex w-0 items-start">
          <button
            type="button"
            title="Expand sidebar"
            aria-label="Expand sidebar"
            aria-expanded="false"
            aria-controls={DRAWER_ID}
            onClick={() => setDrawerOpen(true)}
            className="absolute left-2 top-4 z-10 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 shadow-sm hover:text-slate-900"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
};
