import React, { useState } from 'react';
import type { DashboardTheme } from '../../types/theme';
import type { ChannelGrowthRow } from '../../data/dashboards';
import { hexToRgba, mixColors } from '../../utils/color';

interface ChannelGrowthChartProps {
  headline: string;
  subline: string;
  rows: ChannelGrowthRow[];
  theme: DashboardTheme;
}

const ChannelGrowthChartImpl: React.FC<ChannelGrowthChartProps> = ({
  headline,
  subline,
  rows,
  theme,
}) => {
  const { colors, typography, layout, chartSettings } = theme;
  const [hoveredRank, setHoveredRank] = useState<number | null>(null);

  const barColors = [
    colors.primary,
    colors.dataColors[1] || mixColors(colors.primary, colors.card, 0.25),
    colors.dataColors[2] || mixColors(colors.primary, colors.card, 0.45),
    colors.dataColors[3] || mixColors(colors.primary, colors.card, 0.65),
  ];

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

      <div className="mt-4 flex flex-1 flex-col justify-center space-y-3.5">
        {rows.map((row, idx) => {
          const isHovered = hoveredRank === row.rank;
          const barColor = barColors[idx % barColors.length];
          return (
            <div
              key={row.channel}
              onMouseEnter={() => setHoveredRank(row.rank)}
              onMouseLeave={() => setHoveredRank(null)}
              className="flex items-center gap-3 rounded-md px-1 py-0.5 transition-colors"
              style={{
                backgroundColor: isHovered ? hexToRgba(colors.primary, 0.05) : 'transparent',
              }}
            >
              <span
                className="w-3 shrink-0 text-xs font-medium tabular-nums"
                style={{ color: colors.muted }}
              >
                {row.rank}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="truncate font-semibold"
                    style={{
                      color: colors.text,
                      fontSize: `${Math.max(12, typography.bodySize - 0.5)}px`,
                    }}
                  >
                    {row.channel}
                  </span>
                  <span
                    className="shrink-0 font-semibold tabular-nums"
                    style={{
                      color: colors.text,
                      fontSize: `${Math.max(12, typography.bodySize - 0.5)}px`,
                    }}
                  >
                    {row.revenueLabel}
                  </span>
                </div>

                <div
                  className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: hexToRgba(colors.muted, 0.14) }}
                >
                  <div
                    className="theme-transition h-full rounded-full"
                    style={{
                      width: `${row.progressPct}%`,
                      backgroundColor: barColor,
                      opacity: chartSettings.chartOpacity,
                    }}
                  />
                </div>
              </div>

              <span
                className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums"
                style={{ color: row.positive ? colors.good : colors.bad }}
              >
                {row.growth}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ChannelGrowthChart = React.memo(ChannelGrowthChartImpl);
