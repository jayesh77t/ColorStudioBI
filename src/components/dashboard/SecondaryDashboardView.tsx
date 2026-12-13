import React, { useMemo, useState } from 'react';
import type { DashboardTheme, DeviceViewport } from '../../types/theme';
import type { SecondaryDashboardConfig } from '../../data/dashboards';
import { KpiRow } from './KpiRow';
import { OrdersTimeChart } from './OrdersTimeChart';
import { ChannelGrowthChart } from './ChannelGrowthChart';
import { RevenueDonutChart } from './RevenueDonutChart';
import { hexToRgba, mixColors } from '../../utils/color';

interface SecondaryDashboardViewProps {
  config: SecondaryDashboardConfig;
  theme: DashboardTheme;
  effectiveViewport: DeviceViewport;
}

const SecondaryDashboardViewImpl: React.FC<SecondaryDashboardViewProps> = ({
  config,
  theme,
  effectiveViewport,
}) => {
  const { colors, typography, layout, chartSettings } = theme;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const isMobile = effectiveViewport === 'mobile';
  const isTablet = effectiveViewport === 'tablet';
  const gap = isMobile ? Math.min(layout.chartGap, 12) : layout.chartGap;

  const width = 560;
  const height = 210;
  const padL = chartSettings.showAxes ? 38 : 12;
  const padR = 16;
  const padT = 22;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxY = useMemo(() => {
    const peak = Math.max(
      ...config.mainChartSeries.flatMap((d) => [d.primary, d.secondary]),
      20
    );
    return Math.ceil((peak * 1.12) / 10) * 10;
  }, [config.mainChartSeries]);

  const seriesPoints = useMemo(() => {
    return config.mainChartSeries.map((d, idx) => {
      const x = padL + (idx / Math.max(1, config.mainChartSeries.length - 1)) * plotW;
      const y1 = padT + plotH - (d.primary / maxY) * plotH;
      const y2 = padT + plotH - (d.secondary / maxY) * plotH;
      return { ...d, x, y1, y2 };
    });
  }, [config.mainChartSeries, maxY, padL, plotH, plotW]);

  const primaryLine = seriesPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y1.toFixed(1)}`)
    .join(' ');
  const secondaryLine = seriesPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y2.toFixed(1)}`)
    .join(' ');

  const secondaryColor =
    colors.dataColors[1] || mixColors(colors.primary, colors.textSecondary, 0.45);
  const activePt = hoveredIdx !== null ? seriesPoints[hoveredIdx] : seriesPoints[seriesPoints.length - 1];

  const mainChartCard = (
    <div
      className="theme-transition flex h-full flex-col justify-between"
      style={{
        backgroundColor: hexToRgba(colors.card, layout.cardOpacity),
        borderRadius: `${layout.cardRadius}px`,
        padding: `${layout.cardPadding}px`,
        border: `${layout.cardBorderWidth}px solid ${colors.border}`,
        fontFamily: typography.fontFamily,
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            className="font-semibold"
            style={{ color: colors.text, fontSize: `${typography.chartTitleSize}px` }}
          >
            {config.mainChartTitle}
          </h2>
          <p
            className="mt-0.5"
            style={{ color: colors.muted, fontSize: `${Math.max(11, typography.bodySize - 1)}px` }}
          >
            {config.mainChartSub}
          </p>
        </div>
        {chartSettings.showLegend && (
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5" style={{ color: colors.textSecondary }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors.primary }} />
              {config.mainPrimaryLabel}
            </span>
            <span className="flex items-center gap-1.5" style={{ color: colors.textSecondary }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: secondaryColor }} />
              {config.mainSecondaryLabel}
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-1 items-end">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full overflow-visible select-none"
          role="group"
          aria-label={`${config.mainChartTitle}: ${config.mainPrimaryLabel} compared with ${config.mainSecondaryLabel}`}
        >
          {[0, 0.33, 0.66, 1].map((ratio, idx) => {
            const y = padT + plotH - ratio * plotH;
            const val = Math.round(maxY * ratio);
            return (
              <g key={idx}>
                {chartSettings.gridLines && (
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    stroke={colors.border}
                    strokeDasharray={idx === 0 ? undefined : '2 3'}
                  />
                )}
                {chartSettings.showAxes && (
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fill={colors.muted}
                    fontSize={typography.axisSize}
                    className="tabular-nums"
                  >
                    {val}
                  </text>
                )}
              </g>
            );
          })}

          {seriesPoints.map((pt, i) => (
            <rect
              key={pt.label}
              x={pt.x - 10}
              y={pt.y1}
              width={20}
              height={Math.max(0, padT + plotH - pt.y1)}
              rx={Math.min(4, chartSettings.barRadius)}
              fill={colors.primary}
              fillOpacity={hoveredIdx === i ? 0.25 : 0.12}
            />
          ))}

          <path
            d={secondaryLine}
            fill="none"
            stroke={secondaryColor}
            strokeWidth={Math.max(1.5, chartSettings.lineWidth - 0.5)}
            strokeDasharray="4 4"
          />
          <path
            d={primaryLine}
            fill="none"
            stroke={colors.primary}
            strokeWidth={chartSettings.lineWidth}
          />

          {seriesPoints.map((pt, i) => (
            <g
              key={pt.label}
              className="cursor-pointer"
              role="img"
              tabIndex={0}
              aria-label={`${pt.label}: ${config.mainPrimaryLabel} ${pt.primary}, ${config.mainSecondaryLabel} ${pt.secondary}`}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(i)}
              onBlur={() => setHoveredIdx(null)}
            >
              <rect
                x={pt.x - plotW / (seriesPoints.length * 2)}
                y={padT}
                width={plotW / seriesPoints.length}
                height={plotH}
                fill="transparent"
              />
              <circle
                cx={pt.x}
                cy={pt.y1}
                r={hoveredIdx === i ? 4.5 : 2.8}
                fill={colors.card}
                stroke={colors.primary}
                strokeWidth={2}
              />
              {chartSettings.showAxes && (
                <text
                  x={pt.x}
                  y={height - 4}
                  textAnchor="middle"
                  fill={hoveredIdx === i ? colors.text : colors.muted}
                  fontWeight={hoveredIdx === i ? 600 : 400}
                  fontSize={typography.axisSize}
                >
                  {pt.label}
                </text>
              )}
            </g>
          ))}

          {activePt && (
            <g
              transform={`translate(${Math.min(width - 135, Math.max(padL, activePt.x - 62))}, 2)`}
            >
              <rect
                width={126}
                height={22}
                rx={11}
                fill={chartSettings.tooltipStyle === 'dark' ? '#18181B' : colors.card}
                stroke={colors.border}
              />
              <text
                x={63}
                y={14.5}
                textAnchor="middle"
                fill={chartSettings.tooltipStyle === 'dark' ? '#FFFFFF' : colors.text}
                fontSize={10.5}
                fontWeight={600}
                className="tabular-nums"
              >
                {activePt.label}: {activePt.primary} vs {activePt.secondary}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${gap}px` }}>
      <KpiRow kpis={config.kpis} theme={theme} effectiveViewport={effectiveViewport} />

      {isMobile ? (
        <div className="grid grid-cols-1" style={{ gap: `${gap}px` }}>
          {mainChartCard}
          <OrdersTimeChart
            headline={config.barChartTitle}
            subline={config.barChartSub}
            bars={config.barItems}
            theme={theme}
          />
          <ChannelGrowthChart
            headline={config.rankedTitle}
            subline={config.rankedSub}
            rows={config.rankedRows}
            theme={theme}
          />
          <RevenueDonutChart
            headline={config.donutTitle}
            subline={config.donutSub}
            centerValue={config.donutCenterValue}
            centerLabel={config.donutCenterLabel}
            slices={config.donutSlices}
            theme={theme}
          />
        </div>
      ) : isTablet ? (
        <div className="grid grid-cols-2 items-stretch" style={{ gap: `${gap}px` }}>
          <div className="col-span-2 h-full">{mainChartCard}</div>
          <OrdersTimeChart
            headline={config.barChartTitle}
            subline={config.barChartSub}
            bars={config.barItems}
            theme={theme}
          />
          <RevenueDonutChart
            headline={config.donutTitle}
            subline={config.donutSub}
            centerValue={config.donutCenterValue}
            centerLabel={config.donutCenterLabel}
            slices={config.donutSlices}
            theme={theme}
          />
          <div className="col-span-2 h-full">
            <ChannelGrowthChart
              headline={config.rankedTitle}
              subline={config.rankedSub}
              rows={config.rankedRows}
              theme={theme}
            />
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-12 items-stretch" style={{ gap: `${gap}px` }}>
            <div className="col-span-7 h-full">{mainChartCard}</div>
            <div className="col-span-5 h-full">
              <OrdersTimeChart
                headline={config.barChartTitle}
                subline={config.barChartSub}
                bars={config.barItems}
                theme={theme}
              />
            </div>
          </div>

          <div className="grid grid-cols-12 items-stretch" style={{ gap: `${gap}px` }}>
            <div className="col-span-7 h-full">
              <ChannelGrowthChart
                headline={config.rankedTitle}
                subline={config.rankedSub}
                rows={config.rankedRows}
                theme={theme}
              />
            </div>
            <div className="col-span-5 h-full">
              <RevenueDonutChart
                headline={config.donutTitle}
                subline={config.donutSub}
                centerValue={config.donutCenterValue}
                centerLabel={config.donutCenterLabel}
                slices={config.donutSlices}
                theme={theme}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export const SecondaryDashboardView = React.memo(SecondaryDashboardViewImpl);
