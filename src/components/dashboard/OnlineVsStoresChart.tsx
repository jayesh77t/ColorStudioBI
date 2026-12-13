import React, { useMemo, useState } from 'react';
import type { DashboardTheme } from '../../types/theme';
import type { ChannelComparisonBucket } from '../../data/dashboards';
import { hexToRgba, mixColors } from '../../utils/color';

interface OnlineVsStoresChartProps {
  headline: string;
  subline: string;
  storesTotalLabel: string;
  onlineTotalLabel: string;
  buckets: ChannelComparisonBucket[];
  theme: DashboardTheme;
}

const OnlineVsStoresChartImpl: React.FC<OnlineVsStoresChartProps> = ({
  headline,
  subline,
  storesTotalLabel,
  onlineTotalLabel,
  buckets,
  theme,
}) => {
  const { colors, typography, layout, chartSettings } = theme;
  const [activeIndex, setActiveIndex] = useState<number>(buckets.length - 1);

  const width = 420;
  const height = 148;
  const padX = 24;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const maxVal = useMemo(() => {
    const m = Math.max(...buckets.flatMap((b) => [b.stores, b.online]), 40);
    return m * 1.12;
  }, [buckets]);

  const points = useMemo(() => {
    return buckets.map((b, i) => {
      const x = padX + (i / Math.max(1, buckets.length - 1)) * plotW;
      const yStores = padTop + plotH - (b.stores / maxVal) * plotH;
      const yOnline = padTop + plotH - (b.online / maxVal) * plotH;
      return { ...b, x, yStores, yOnline };
    });
  }, [buckets, maxVal, padX, plotH, plotW]);

  // Dense diagonal comparison hatches matching screenshot
  const diagonalHatches = useMemo(() => {
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const total = 44;
    for (let i = 0; i <= total; i++) {
      const t = (i / total) * (points.length - 1);
      const lo = Math.floor(t);
      const hi = Math.min(points.length - 1, lo + 1);
      const frac = t - lo;
      const x = points[lo].x + (points[hi].x - points[lo].x) * frac;
      const yS = points[lo].yStores + (points[hi].yStores - points[lo].yStores) * frac;
      const yO = points[lo].yOnline + (points[hi].yOnline - points[lo].yOnline) * frac;
      lines.push({ x1: x - 6, y1: yS, x2: x + 6, y2: yO });
    }
    return lines;
  }, [points]);

  const activeBucket = points[activeIndex] ?? points[points.length - 1];
  const tooltipBg = chartSettings.tooltipStyle === 'dark' ? '#18181B' : colors.card;
  const tooltipFg = chartSettings.tooltipStyle === 'dark' ? '#FFFFFF' : colors.text;

  return (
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
      <div>
        <h2
          className="font-semibold leading-snug"
          style={{ color: colors.text, fontSize: `${typography.chartTitleSize}px` }}
        >
          {headline}
        </h2>
        <p
          className="mt-0.5"
          style={{ color: colors.muted, fontSize: `${Math.max(11, typography.bodySize - 1)}px` }}
        >
          {subline}
        </p>

        <div className="mt-3 flex items-center gap-7">
          <div>
            <div style={{ color: colors.muted, fontSize: '11px' }}>Stores and partners</div>
            <div
              className="mt-0.5 text-lg font-bold tabular-nums"
              style={{ color: colors.text }}
            >
              {storesTotalLabel}
            </div>
          </div>
          <div>
            <div style={{ color: colors.muted, fontSize: '11px' }}>Online</div>
            <div
              className="mt-0.5 text-lg font-bold tabular-nums"
              style={{ color: colors.text }}
            >
              {onlineTotalLabel}
            </div>
          </div>
        </div>
      </div>

      <div className="relative mt-2 flex flex-1 items-end">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full overflow-visible select-none"
          role="group"
          aria-label="Stores and partners versus online revenue by period"
        >
          {/* Diagonal comparison hatches */}
          {diagonalHatches.map((line, i) => (
            <line
              key={i}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={mixColors(colors.muted, colors.text, 0.25)}
              strokeWidth={1}
              strokeOpacity={0.45}
            />
          ))}

          {/* Bucket endpoints */}
          {points.map((pt, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <g
                key={pt.range}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`Days ${pt.range}: stores and partners $${pt.stores}K, online $${pt.online}K`}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
              >
                <rect
                  x={pt.x - 24}
                  y={padTop}
                  width={48}
                  height={plotH}
                  fill="transparent"
                />
                <rect
                  x={pt.x - 2.5}
                  y={pt.yOnline - 2.5}
                  width={5}
                  height={5}
                  rx={1}
                  fill={isSelected ? colors.primary : colors.text}
                />
                <rect
                  x={pt.x - 2.5}
                  y={pt.yStores - 2.5}
                  width={5}
                  height={5}
                  rx={1}
                  fill={colors.textSecondary}
                />
                {chartSettings.showAxes && (
                  <text
                    x={pt.x}
                    y={height - 4}
                    textAnchor="middle"
                    fill={isSelected ? colors.text : colors.muted}
                    fontWeight={isSelected ? 600 : 400}
                    fontSize={typography.axisSize}
                    className="tabular-nums"
                  >
                    {pt.range}
                  </text>
                )}
              </g>
            );
          })}

          {/* Interactive callout matching screenshot */}
          {activeBucket && (
            <g
              transform={`translate(${Math.min(width - 134, Math.max(8, activeBucket.x - 118))}, ${Math.max(4, activeBucket.yOnline - 4)})`}
            >
              <rect
                x={0}
                y={0}
                width={124}
                height={58}
                rx={10}
                fill={tooltipBg}
                stroke={colors.border}
                strokeWidth={1}
              />
              <text x={10} y={16} fill={colors.muted} fontSize={10} className="tabular-nums">
                {activeBucket.range}
              </text>
              <text x={10} y={33} fill={tooltipFg} fontSize={10.5}>
                Stores &amp; ...
              </text>
              <text
                x={114}
                y={33}
                textAnchor="end"
                fill={tooltipFg}
                fontSize={10.5}
                fontWeight={700}
                className="tabular-nums"
              >
                ${activeBucket.stores}K
              </text>
              <text x={10} y={49} fill={tooltipFg} fontSize={10.5}>
                Online:
              </text>
              <text
                x={114}
                y={49}
                textAnchor="end"
                fill={colors.primary}
                fontSize={10.5}
                fontWeight={700}
                className="tabular-nums"
              >
                ${activeBucket.online}K
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

export const OnlineVsStoresChart = React.memo(OnlineVsStoresChartImpl);
