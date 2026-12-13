export type LayoutDensity = 'compact' | 'comfortable' | 'spacious';
export type TooltipStyle = 'light' | 'dark';
export type LegendPosition = 'bottom' | 'top' | 'right';
export type CardShadowLevel = 'none' | 'subtle' | 'medium' | 'elevated';

export type DashboardMode = 'revenue' | 'sales' | 'finance' | 'hr' | 'marketing';
export type DeviceViewport = 'desktop' | 'tablet' | 'mobile';

export type SidebarTab =
  | 'home'
  | 'ai'
  | 'colors'
  | 'palettes'
  | 'generator'
  | 'image'
  | 'typography'
  | 'layout'
  | 'accessibility'
  | 'saved'
  | 'json'
  | 'about';

export type PresetCategory =
  | 'All'
  | 'Favorites'
  | 'Colorblind-Safe'
  | 'Professional'
  | 'Nature'
  | 'Minimal'
  | 'Vibrant'
  | 'Dark'
  | 'Pastel'
  | 'Industry';

export type HarmonyMode =
  | 'random'
  | 'complementary'
  | 'analogous'
  | 'triadic'
  | 'split-complementary'
  | 'tetradic'
  | 'monochromatic'
  | 'pastel'
  | 'dark'
  | 'professional'
  | 'colorblind-safe';

export type ColorBlindnessType =
  | 'normal'
  | 'deuteranopia'
  | 'protanopia'
  | 'tritanopia'
  | 'achromatopsia';

export interface PowerBiExportOptions {
  preserveTransparentOverlays: boolean;
  applyChartBackgrounds: boolean;
  applyKpiCardBackgrounds: boolean;
  includeDropShadows: boolean;
}

export interface DashboardTheme {
  name: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    canvas: string;
    card: string;
    cardSecondary: string;
    text: string;
    textSecondary: string;
    muted: string;
    border: string;
    good: string;
    neutral: string;
    bad: string;
    dataColors: string[];
  };
  typography: {
    fontFamily: string;
    headingSize: number;
    kpiSize: number;
    chartTitleSize: number;
    bodySize: number;
    axisSize: number;
    fontWeight: number;
  };
  layout: {
    density: LayoutDensity;
    columns: 3 | 4;
    cardRadius: number;
    cardPadding: number;
    cardShadow: CardShadowLevel;
    cardBorderWidth: number;
    cardOpacity: number;
    chartGap: number;
    dashboardPadding: number;
    featuredFirstKpi: boolean;
  };
  chartSettings: {
    gridLines: boolean;
    showAxes: boolean;
    showLabels: boolean;
    showLegend: boolean;
    legendPosition: LegendPosition;
    lineWidth: number;
    barRadius: number;
    chartOpacity: number;
    tooltipStyle: TooltipStyle;
  };
  powerBiExport: PowerBiExportOptions;
}

export interface ThemePreset {
  id: string;
  name: string;
  category: Exclude<PresetCategory, 'All' | 'Favorites'>;
  description: string;
  isDark?: boolean;
  theme: DashboardTheme;
}

export interface SavedThemeRecord {
  id: string;
  name: string;
  theme: DashboardTheme;
  presetId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContrastCheckItem {
  id: string;
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  status: 'Good' | 'Needs Improvement' | 'Poor';
  requiredRatio: number;
}
