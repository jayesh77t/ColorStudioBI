import React, { useState } from 'react';
import type { DashboardTheme } from '../../types/theme';
import type { TimeOrderBar } from '../../data/dashboards';
import { hexToRgba, mixColors } from '../../utils/color';

interface OrdersTimeChartProps {
  headline: string;
  subline: string;
  bars: TimeOrderBar[];
  theme: DashboardTheme;
}

const OrdersTimeChartImpl: React.FC<OrdersTimeChartProps> = ({
  headline,
  subline,
  bars,
  theme,
}) => {
  const { colors, typography, chartSettings, layout } = theme;
  const defaultFocus = bars.find((b) => b.highlight)?.time ?? bars[0]?.time;
  const [selectedTime, setSelectedTime] = useState<string | undefined>(defaultFocus);
  const [hoveredTime, setHoveredTime] = useState<string | null>(null);

  const maxOrder = Math.max(...bars.map((b) => b.orders), 100);
  // The dataset can change (template or filter switch); ignore a selection that no longer exists.
  const validSelection = bars.some((b) => b.time === selectedTime) ? selectedTime : defaultFocus;
  const activeTime = hoveredTime ?? validSelection;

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

      <div className="relative mt-4 min-h-[196px] w-full flex-1">
        <div className="absolute inset-0 flex items-end justify-between gap-2 pt-4">
          {bars.map((bar) => {
          const isHighlighted = bar.time === activeTime;
          const heightPct = Math.max(14, (bar.orders / (maxOrder * 1.12)) * 100);
          const capColor = isHighlighted ? colors.primary : mixColors(colors.muted, colors.text, 0.3);
          const fillTop = isHighlighted
            ? hexToRgba(colors.primary, 0.42 * chartSettings.chartOpacity)
            : hexToRgba(colors.muted, 0.2 * chartSettings.chartOpacity);
          const fillBottom = hexToRgba(colors.card, 0.05);

          return (
            <button
              key={bar.time}
              type="button"
              aria-pressed={bar.time === validSelection}
              onClick={() => setSelectedTime(bar.time)}
              onMouseEnter={() => setHoveredTime(bar.time)}
              onMouseLeave={() => setHoveredTime(null)}
              onFocus={() => setHoveredTime(bar.time)}
              onBlur={() => setHoveredTime(null)}
              className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
            >
              {/* The button's accessible name is its content, so hidden labels stay available to screen readers. */}
              <span
                className={
                  chartSettings.showLabels ? 'mb-1.5 font-semibold tabular-nums transition-colors' : 'sr-only'
                }
                style={{
                  color: isHighlighted ? colors.text : colors.textSecondary,
                  fontSize: `${Math.max(10, typography.axisSize)}px`,
                }}
              >
                {bar.orders}
              </span>

              <div
                className="theme-transition relative w-full overflow-hidden"
                style={{
                  height: `${heightPct}%`,
                  borderTopLeftRadius: `${Math.min(8, chartSettings.barRadius)}px`,
                  borderTopRightRadius: `${Math.min(8, chartSettings.barRadius)}px`,
                  background: `linear-gradient(180deg, ${fillTop} 0%, ${fillBottom} 100%)`,
                  borderTop: `2.5px solid ${capColor}`,
                }}
              />


              <span
                className={chartSettings.showAxes ? 'mt-2 whitespace-nowrap tabular-nums' : 'sr-only'}
                style={{
                  color: isHighlighted ? colors.text : colors.muted,
                  fontWeight: isHighlighted ? 600 : 400,
                  fontSize: `${typography.axisSize}px`,
                }}
              >
                {bar.time}
              </span>
              <span className="sr-only"> orders</span>
            </button>
          );
        })}
        </div>
      </div>
    </div>
  );
};

export const OrdersTimeChart = React.memo(OrdersTimeChartImpl);
