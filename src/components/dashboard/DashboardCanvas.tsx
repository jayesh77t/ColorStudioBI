import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Minimize2 } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useThemeStore } from '../../store/themeStore';
import {
  getRevenueDashboardData,
  SECONDARY_DASHBOARDS,
  type ChannelFilterOption,
  type TimeframeOption,
} from '../../data/dashboards';
import type { DeviceViewport } from '../../types/theme';
import { KpiRow } from './KpiRow';
import { RevenueDailyChart } from './RevenueDailyChart';
import { OrdersTimeChart } from './OrdersTimeChart';
import { HexagonCityMap } from './HexagonCityMap';
import { OnlineVsStoresChart } from './OnlineVsStoresChart';
import { ChannelGrowthChart } from './ChannelGrowthChart';
import { RevenueDonutChart } from './RevenueDonutChart';
import { SecondaryDashboardView } from './SecondaryDashboardView';
import { ensureContrast, hexToRgba, isDarkColor, mixColors } from '../../utils/color';

const CHANNELS: ChannelFilterOption[] = ['All', 'Web store', 'Retail', 'Mobile app', 'Partners'];
const TIMEFRAMES: TimeframeOption[] = ['Month', 'Week', 'Day'];

const VIEWPORT_WIDTHS: Record<DeviceViewport, number> = {
  mobile: 430,
  tablet: 820,
  desktop: 1240,
};

export const DashboardCanvas: React.FC = () => {
  const { theme, previewPreset, dashboardMode, viewport, zoom, fullScreen, setFullScreen } =
    useThemeStore(
      useShallow((s) => ({
        theme: s.theme,
        previewPreset: s.previewPreset,
        dashboardMode: s.dashboardMode,
        viewport: s.viewport,
        zoom: s.zoom,
        fullScreen: s.fullScreen,
        setFullScreen: s.setFullScreen,
      }))
    );

  const containerRef = useRef<HTMLElement>(null);
  const exitButtonRef = useRef<HTMLButtonElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(VIEWPORT_WIDTHS.desktop);
  const [timeframe, setTimeframe] = useState<TimeframeOption>('Month');
  const [channel, setChannel] = useState<ChannelFilterOption>('All');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => setContainerWidth(el.clientWidth);
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Full screen behaves like a modal view: move focus in, give it back on exit.
  useEffect(() => {
    if (!fullScreen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    exitButtonRef.current?.focus();
    return () => previouslyFocused?.focus?.();
  }, [fullScreen]);

  const activeTheme = previewPreset ? previewPreset.theme : theme;
  const { colors, typography, layout } = activeTheme;

  const availableFrameWidth = Math.min(containerWidth || VIEWPORT_WIDTHS.desktop, VIEWPORT_WIDTHS[viewport]);

  const effectiveViewport: DeviceViewport =
    viewport === 'mobile' || availableFrameWidth < 540
      ? 'mobile'
      : viewport === 'tablet' || availableFrameWidth < 940
        ? 'tablet'
        : 'desktop';

  const isMobile = effectiveViewport === 'mobile';
  const isTablet = effectiveViewport === 'tablet';

  // The generator is pure; recompute only when the filters change, not on every theme tweak.
  const revenueData = useMemo(() => getRevenueDashboardData(timeframe, channel), [timeframe, channel]);
  const secondaryConfig = dashboardMode !== 'revenue' ? SECONDARY_DASHBOARDS[dashboardMode] : null;

  const eyebrow = secondaryConfig ? secondaryConfig.eyebrow : revenueData.eyebrow;
  const title = secondaryConfig ? secondaryConfig.title : revenueData.title;
  const updatedLabel = secondaryConfig ? secondaryConfig.updatedLabel : revenueData.updatedLabel;

  const densityMultiplier = layout.density === 'compact' ? 0.8 : layout.density === 'spacious' ? 1.2 : 1;
  const rawPadding = Math.round(layout.dashboardPadding * densityMultiplier);
  const effectivePadding = isMobile ? Math.min(rawPadding, 16) : rawPadding;
  const chartGap = isMobile ? Math.min(layout.chartGap, 12) : layout.chartGap;

  const darkCanvas = isDarkColor(colors.canvas);

  // Small accent text needs 4.5:1; the raw accent color is often a mid-tone that falls short.
  const eyebrowColor = ensureContrast(colors.primary, colors.canvas, 4.5);
  const timeframeTrack = mixColors(colors.canvas, colors.muted, 0.12);
  const timeframeInactiveText = ensureContrast(colors.textSecondary, timeframeTrack, 4.5);

  // Each chart is built once and arranged by the layout below.
  const charts = {
    daily: (
      <RevenueDailyChart
        headline={revenueData.dailyHeadline}
        subline={revenueData.dailySubline}
        data={revenueData.dailySeries}
        theme={activeTheme}
      />
    ),
    orders: (
      <OrdersTimeChart
        headline={revenueData.ordersHeadline}
        subline={revenueData.ordersSubline}
        bars={revenueData.ordersByTime}
        theme={activeTheme}
      />
    ),
    cities: (
      <HexagonCityMap
        headline={revenueData.cityHeadline}
        subline={revenueData.citySubline}
        cities={revenueData.cities}
        theme={activeTheme}
      />
    ),
    comparison: (
      <OnlineVsStoresChart
        headline={revenueData.comparisonHeadline}
        subline={revenueData.comparisonSubline}
        storesTotalLabel={revenueData.storesTotalLabel}
        onlineTotalLabel={revenueData.onlineTotalLabel}
        buckets={revenueData.comparisonBuckets}
        theme={activeTheme}
      />
    ),
    growth: (
      <ChannelGrowthChart
        headline={revenueData.growthHeadline}
        subline={revenueData.growthSubline}
        rows={revenueData.channelGrowth}
        theme={activeTheme}
      />
    ),
    share: (
      <RevenueDonutChart
        headline={revenueData.shareHeadline}
        subline={revenueData.shareSubline}
        centerValue={revenueData.shareTotalLabel}
        slices={revenueData.shareSlices}
        theme={activeTheme}
      />
    ),
  };

  const gapStyle = { gap: `${chartGap}px` };

  const revenueLayout = isMobile ? (
    // Mobile: single column
    <div className="grid grid-cols-1" style={gapStyle}>
      {charts.daily}
      {charts.orders}
      {charts.cities}
      {charts.comparison}
      {charts.growth}
      {charts.share}
    </div>
  ) : isTablet ? (
    // Tablet: wide charts span 2 columns, compact charts pair up
    <div className="grid grid-cols-2 items-stretch" style={gapStyle}>
      <div className="col-span-2">{charts.daily}</div>
      {charts.orders}
      {charts.cities}
      <div className="col-span-2">{charts.comparison}</div>
      {charts.growth}
      {charts.share}
    </div>
  ) : (
    // Desktop: 6/3/3 and 5/4/3 grids
    <>
      <div className="grid grid-cols-12 items-stretch" style={gapStyle}>
        <div className="col-span-6 h-full">{charts.daily}</div>
        <div className="col-span-3 h-full">{charts.orders}</div>
        <div className="col-span-3 h-full">{charts.cities}</div>
      </div>
      <div className="grid grid-cols-12 items-stretch" style={gapStyle}>
        <div className="col-span-5 h-full">{charts.comparison}</div>
        <div className="col-span-4 h-full">{charts.growth}</div>
        <div className="col-span-3 h-full">{charts.share}</div>
      </div>
    </>
  );

  return (
    <main
      id="main-content"
      ref={containerRef}
      tabIndex={-1}
      aria-label="Dashboard preview"
      className={`theme-transition relative flex-1 overflow-auto studio-scroll ${
        fullScreen ? 'fixed inset-0 z-50' : ''
      }`}
      style={{
        backgroundColor: colors.background,
        padding: fullScreen ? '24px' : isMobile ? '10px' : '16px',
      }}
    >
      {fullScreen && (
        <button
          type="button"
          ref={exitButtonRef}
          onClick={() => setFullScreen(false)}
          className="fixed right-6 top-5 z-50 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white/95 px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-lg backdrop-blur hover:bg-white"
        >
          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          Exit preview
        </button>
      )}

      {previewPreset && (
        <div
          role="status"
          className="mx-auto mb-2.5 flex max-w-[1240px] items-center justify-between rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs text-white shadow-sm"
        >
          <span>
            Live preview: <strong>{previewPreset.name}</strong> — select it to apply
          </span>
        </div>
      )}

      <div className="mx-auto flex justify-center">
        <div
          className="theme-transition w-full origin-top"
          style={{
            maxWidth: `${VIEWPORT_WIDTHS[viewport]}px`,
            transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
            marginBottom: zoom > 100 ? `${(zoom - 100) * 6}px` : undefined,
          }}
        >
          <div
            className="theme-transition w-full"
            style={{
              backgroundColor: colors.canvas,
              borderRadius: `${Math.max(12, layout.cardRadius + 4)}px`,
              padding: `${effectivePadding}px`,
              border: `1px solid ${colors.border}`,
              boxShadow: darkCanvas
                ? '0 14px 36px rgba(0, 0, 0, 0.45)'
                : '0 8px 28px rgba(15, 23, 42, 0.06)',
              fontFamily: typography.fontFamily,
            }}
          >
            {/* Dashboard Canvas Header */}
            <div
              className={`mb-4 flex ${
                isMobile ? 'flex-col items-start gap-2.5' : 'flex-wrap items-end justify-between gap-4'
              }`}
            >
              <div>
                <div className="text-[11px] font-semibold tracking-wider" style={{ color: eyebrowColor }}>
                  {eyebrow}
                </div>
                <h1
                  className="mt-0.5 font-bold tracking-tight"
                  style={{
                    color: colors.text,
                    fontSize: `${isMobile ? Math.min(typography.headingSize, 22) : typography.headingSize}px`,
                    fontWeight: typography.fontWeight,
                  }}
                >
                  {title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isMobile && (
                  <span className="text-xs whitespace-nowrap" style={{ color: colors.muted }}>
                    {updatedLabel}
                  </span>
                )}

                {dashboardMode === 'revenue' && (
                  <>
                    {/* Timeframe segmented control */}
                    <div
                      role="group"
                      aria-label="Timeframe"
                      className="inline-flex items-center rounded-lg p-0.5"
                      style={{
                        backgroundColor: hexToRgba(colors.muted, 0.12),
                        border: `1px solid ${colors.border}`,
                      }}
                    >
                      {TIMEFRAMES.map((tf) => {
                        const active = timeframe === tf;
                        return (
                          <button
                            key={tf}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setTimeframe(tf)}
                            className="cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors"
                            style={{
                              backgroundColor: active ? colors.card : 'transparent',
                              color: active ? colors.text : timeframeInactiveText,
                              boxShadow: active ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                            }}
                          >
                            {tf}
                          </button>
                        );
                      })}
                    </div>

                    {/* Channel selector dropdown */}
                    <div className="relative">
                      <select
                        aria-label="Filter revenue by channel"
                        value={channel}
                        onChange={(e) => setChannel(e.target.value as ChannelFilterOption)}
                        className="cursor-pointer appearance-none rounded-lg py-1.5 pl-3 pr-7 text-xs font-medium outline-none"
                        style={{
                          backgroundColor: colors.card,
                          color: colors.text,
                          border: `1px solid ${colors.border}`,
                        }}
                      >
                        {CHANNELS.map((ch) => (
                          <option key={ch} value={ch}>
                            Channel: {ch}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                        style={{ color: colors.muted }}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            {dashboardMode === 'revenue' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: `${chartGap}px` }}>
                <KpiRow kpis={revenueData.kpis} theme={activeTheme} effectiveViewport={effectiveViewport} />
                {revenueLayout}
              </div>
            ) : (
              secondaryConfig && (
                <SecondaryDashboardView
                  config={secondaryConfig}
                  theme={activeTheme}
                  effectiveViewport={effectiveViewport}
                />
              )
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
