import React, { useMemo, useState } from 'react';
import type { DashboardTheme } from '../../types/theme';
import type { RevenueShareSlice } from '../../data/dashboards';
import { hexToRgba, mixColors } from '../../utils/color';

interface RevenueDonutChartProps {
  headline: string;
  subline: string;
  centerValue: string;
  centerLabel?: string;
  slices: RevenueShareSlice[];
  theme: DashboardTheme;
}

const RevenueDonutChartImpl: React.FC<RevenueDonutChartProps> = ({
  headline,
  subline,
  centerValue,
  centerLabel = 'Total',
  slices,
  theme,
}) => {
  const { colors, typography, layout, chartSettings } = theme;
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);

  const sliceColors = useMemo(
    () => [
      colors.primary,
      colors.dataColors[1] || mixColors(colors.primary, colors.card, 0.28),
      colors.dataColors[2] || mixColors(colors.primary, colors.card, 0.52),
      colors.dataColors[3] || mixColors(colors.primary, colors.card, 0.74),
    ],
    [colors]
  );

  // Radial segmented tick donut matching screenshot
  const totalTicks = 72;
  const ticks = useMemo(() => {
    const cumulative: number[] = [];
    let acc = 0;
    slices.forEach((s) => {
      acc += s.pct;
      cumulative.push(acc);
    });

    const list: Array<{
      idx: number;
      sliceIdx: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }> = [];

    for (let i = 0; i < totalTicks; i++) {
      const pctPos = ((i + 0.5) / totalTicks) * 100;
      let sliceIdx = slices.length - 1;
      for (let s = 0; s < cumulative.length; s++) {
        if (pctPos <= cumulative[s]) {
          sliceIdx = s;
          break;
        }
      }
      const angle = ((i / totalTicks) * 360 - 90) * (Math.PI / 180);
      const rInner = 46;
      const rOuter = 66;
      const cx = 85;
      const cy = 85;
      list.push({
        idx: i,
        sliceIdx,
        x1: cx + rInner * Math.cos(angle),
        y1: cy + rInner * Math.sin(angle),
        x2: cx + rOuter * Math.cos(angle),
        y2: cy + rOuter * Math.sin(angle),
      });
    }
    return list;
  }, [slices]);

  const activeSliceObj = hoveredSlice !== null ? slices[hoveredSlice] : null;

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
      </div>

      <div className="relative my-2 flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 170 170"
          className="h-[148px] w-[148px] select-none"
          role="img"
          aria-label={`Revenue share, total ${centerValue}. ${slices.map((s) => `${s.label} ${s.pct}%`).join(', ')}.`}
        >
          {ticks.map((t) => {
            const isDimmed = hoveredSlice !== null && hoveredSlice !== t.sliceIdx;
            const isActive = hoveredSlice === t.sliceIdx;
            return (
              <line
                key={t.idx}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={sliceColors[t.sliceIdx % sliceColors.length]}
                strokeWidth={isActive ? 2.6 : 2}
                strokeLinecap="round"
                strokeOpacity={isDimmed ? 0.24 : chartSettings.chartOpacity}
                className="theme-transition cursor-pointer"
                onMouseEnter={() => setHoveredSlice(t.sliceIdx)}
                onMouseLeave={() => setHoveredSlice(null)}
              />
            );
          })}

          <text
            x={85}
            y={82}
            textAnchor="middle"
            fill={colors.text}
            fontSize={18}
            fontWeight={700}
            className="tabular-nums"
          >
            {activeSliceObj ? `${activeSliceObj.pct}%` : centerValue}
          </text>
          <text
            x={85}
            y={98}
            textAnchor="middle"
            fill={colors.muted}
            fontSize={10.5}
          >
            {activeSliceObj ? activeSliceObj.label : centerLabel}
          </text>
        </svg>
      </div>

      {chartSettings.showLegend && (
        <div className="grid grid-cols-4 gap-1 text-center">
          {slices.map((s, idx) => {
            const active = hoveredSlice === idx;
            return (
              <div
                key={s.label}
                onMouseEnter={() => setHoveredSlice(idx)}
                onMouseLeave={() => setHoveredSlice(null)}
                className="cursor-pointer rounded px-1 py-1 transition-colors"
                style={{
                  backgroundColor: active ? hexToRgba(colors.primary, 0.08) : 'transparent',
                }}
              >
                <div
                  className="text-sm font-bold tabular-nums leading-tight"
                  style={{ color: colors.text }}
                >
                  {s.pct}%
                </div>
                <div className="mt-0.5 flex items-center justify-center gap-1">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: sliceColors[idx % sliceColors.length] }}
                  />
                  <span
                    className="truncate text-[10.5px]"
                    style={{ color: colors.muted }}
                  >
                    {s.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const RevenueDonutChart = React.memo(RevenueDonutChartImpl);
