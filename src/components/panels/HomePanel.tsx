import React from 'react';
import {
  ChevronRight,
  Dices,
  ImagePlus,
  Palette,
  Sliders,
  Sparkles,
  SwatchBook,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useThemeStore } from '../../store/themeStore';
import { THEME_PRESETS } from '../../data/presets';
import { DASHBOARD_MODES } from '../../data/uiOptions';
import { generatePaletteByMode } from '../../utils/color';
import type { SidebarTab } from '../../types/theme';

export const HomePanel: React.FC = () => {
  const {
    theme,
    commitTheme,
    setActiveTab,
    dashboardMode,
    setDashboardMode,
    showToast,
  } = useThemeStore(
    useShallow((s) => ({
      theme: s.theme,
      commitTheme: s.commitTheme,
      setActiveTab: s.setActiveTab,
      dashboardMode: s.dashboardMode,
      setDashboardMode: s.setDashboardMode,
      showToast: s.showToast,
    }))
  );

  const handleQuickRandom = () => {
    const next = generatePaletteByMode('random', theme.colors.primary, theme);
    commitTheme(next, true);
    showToast('Generated random harmony palette', 'success');
  };

  const quickActions: Array<{
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      title: 'Generate with AI',
      subtitle: 'Describe a brand or mood',
      icon: <Sparkles className="h-5 w-5 text-slate-700" aria-hidden="true" />,
      onClick: () => setActiveTab('ai'),
    },
    {
      title: 'Color Palettes',
      subtitle: `${THEME_PRESETS.length} curated & colorblind-safe themes`,
      icon: <Palette className="h-5 w-5 text-slate-700" aria-hidden="true" />,
      onClick: () => setActiveTab('palettes'),
    },
    {
      title: 'Random Palette',
      subtitle: 'Instant harmony shuffle',
      icon: <Dices className="h-5 w-5 text-slate-700" aria-hidden="true" />,
      onClick: handleQuickRandom,
    },
    {
      title: 'Image Picker',
      subtitle: 'Extract colors from logo/photo',
      icon: <ImagePlus className="h-5 w-5 text-slate-700" aria-hidden="true" />,
      onClick: () => setActiveTab('image'),
    },
    {
      title: 'Harmony Generator',
      subtitle: 'Complementary, triadic, colorblind-safe',
      icon: <SwatchBook className="h-5 w-5 text-slate-700" aria-hidden="true" />,
      onClick: () => setActiveTab('generator'),
    },
    {
      title: 'Customize Colors',
      subtitle: 'Edit roles & 12 data colors',
      icon: <Sliders className="h-5 w-5 text-slate-700" aria-hidden="true" />,
      onClick: () => setActiveTab('colors'),
    },
  ];

  const shortcutLinks: Array<{ tab: SidebarTab; label: string }> = [
    { tab: 'accessibility', label: 'Colorblind & Contrast' },
    { tab: 'json', label: 'JSON Editor' },
    { tab: 'saved', label: 'Saved Themes' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">Home</h2>
        <p className="mt-0.5 text-xs text-slate-600">Quick access to all theme options</p>
      </div>

      <div className="space-y-2.5">
        {quickActions.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={item.onClick}
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left shadow-2xs transition-all hover:border-slate-300 hover:shadow-xs"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                {item.icon}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900">{item.title}</div>
                <div className="truncate text-[11px] text-slate-600">{item.subtitle}</div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className="border-t border-slate-200 pt-4">
        <div className="text-xs font-semibold text-slate-700">Dashboard Preview Template</div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {DASHBOARD_MODES.map((m) => {
            const active = dashboardMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDashboardMode(m.id)}
                className={`cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-200 pt-3">
        <div className="flex flex-wrap gap-1.5">
          {shortcutLinks.map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => setActiveTab(item.tab)}
              className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
