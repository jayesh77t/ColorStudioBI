import React, { useMemo, useState } from 'react';
import type { DashboardTheme } from '../../types/theme';
import type { DailyRevenuePoint } from '../../data/dashboards';
import { getIdealTextOn, hexToRgba } from '../../utils/color';

interface RevenueDailyChartProps {
  headline: string;
  subline: string;
  data: DailyRevenuePoint[];
  theme: DashboardTheme;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

const RevenueDailyChartImpl: React.FC<RevenueDailyChartProps> = ({
  headline,
  subline,
  data,
  theme,
}) => {
  const { colors, typography, chartSettings, layout } = theme;
  const [selectedDay, setSelectedDay] = useState<number>(13);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [rangeStart, setRangeStart] = useState<number>(10);
  const [rangeEnd, setRangeEnd] = useState<number>(16);

  const width = 540;
  const height = 215;
  const padLeft = chartSettings.showAxes ? 40 : 12;
  const padRight = 14;
  const padTop = 26;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = useMemo(() => {
    const peak = Math.max(...data.map((d) => d.revenue), 20);
    return Math.ceil(peak / 10) * 10 || 30;
  }, [data]);

  const points = useMemo(() => {
    return data.map((d, idx) => {
      const x = padLeft + (idx / Math.max(1, data.length - 1)) * plotW;
      const y = padTop + plotH - (d.revenue / maxVal) * plotH;
      return { ...d, x, y };
    });
  }, [data, maxVal, padLeft, plotH, plotW]);

  // Dense vertical stems matching screenshot aesthetic
  const denseStems = useMemo(() => {
    const stems: Array<{ x: number; y: number; inRange: boolean }> = [];
    if (points.length < 2) return stems;
    const totalStems = 88;
    for (let i = 0; i <= totalStems; i++) {
      const t = (i / totalStems) * (points.length - 1);
      const lo = Math.floor(t);
      const hi = Math.min(points.length - 1, lo + 1);
      const frac = t - lo;
      const x = points[lo].x + (points[hi].x - points[lo].x) * frac;
      const y = points[lo].y + (points[hi].y - points[lo].y) * frac;
      const dayVal = 1 + (i / totalStems) * (points.length - 1);
      stems.push({ x, y, inRange: dayVal >= rangeStart && dayVal <= rangeEnd });
    }
    return stems;
  }, [points, rangeEnd, rangeStart]);

  const smoothPath = useMemo(() => buildSmoothPath(points), [points]);
  const activeDay = hoveredDay ?? selectedDay;
  const activePoint = points.find((p) => p.day === activeDay) ?? points[12] ?? points[0];
  const tickDays = [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 30];
  const yTicks = [0, Math.round(maxVal / 3), Math.round((maxVal * 2) / 3), maxVal];

  const tooltipBg =
    chartSettings.tooltipStyle === 'dark' ? '#18181B' : colors.card;
  const tooltipFg =
    chartSettings.tooltipStyle === 'dark' ? '#FFFFFF' : colors.text;

  const sliderLeftPct = ((rangeStart - 1) / 29) * 100;
  const sliderWidthPct = Math.max(8, ((rangeEnd - rangeStart) / 29) * 100);

  const lastDay = points[points.length - 1]?.day ?? 30;
  const selectedPoint = points.find((p) => p.day === selectedDay) ?? activePoint;

  const selectDay = (day: number) => {
    setSelectedDay(day);
    const start = Math.max(1, day - 3);
    setRangeStart(start);
    setRangeEnd(Math.min(lastDay, start + 6));
  };

  // Keyboard support for the chart, following the ARIA slider pattern.
  const handleKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    const steps: Record<string, number> = {
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowLeft: -1,
      ArrowDown: -1,
      PageUp: 7,
      PageDown: -7,
    };
    let next: number;
    if (event.key in steps) next = selectedDay + steps[event.key];
    else if (event.key === 'Home') next = 1;
    else if (event.key === 'End') next = lastDay;
    else return;
    event.preventDefault();
    selectDay(Math.min(lastDay, Math.max(1, next)));
  };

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

      <div className="relative mt-2 flex w-full flex-1 flex-col justify-end">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full overflow-visible select-none"
          role="slider"
          tabIndex={0}
          aria-label="Daily revenue. Use arrow keys to move between days."
          aria-valuemin={1}
          aria-valuemax={lastDay}
          aria-valuenow={selectedDay}
          aria-valuetext={
            selectedPoint ? `Day ${selectedPoint.label}: revenue $${selectedPoint.revenue.toFixed(1)}K` : undefined
          }
          onKeyDown={handleKeyDown}
        >
          {/* Grid lines & Y-axis */}
          {yTicks.map((tick) => {
            const y = padTop + plotH - (tick / maxVal) * plotH;
            return (
              <g key={tick}>
                {chartSettings.gridLines && (
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke={colors.border}
                    strokeWidth={1}
                    strokeDasharray={tick === 0 ? undefined : '2 3'}
                  />
                )}
                {chartSettings.showAxes && (
                  <text
                    x={padLeft - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fill={colors.muted}
                    fontSize={typography.axisSize}
                    className="tabular-nums"
                  >
                    ${tick}K
                  </text>
                )}
              </g>
            );
          })}

          {/* Vertical drop-stems under spline */}
          {denseStems.map((stem, idx) => (
            <line
              key={idx}
              x1={stem.x}
              y1={stem.y}
              x2={stem.x}
              y2={padTop + plotH}
              stroke={colors.primary}
              strokeWidth={1.15}
              strokeOpacity={
                stem.inRange
                  ? 0.42 * chartSettings.chartOpacity
                  : 0.2 * chartSettings.chartOpacity
              }
            />
          ))}

          {/* Spline stroke */}
          <path
            d={smoothPath}
            fill="none"
            stroke={colors.primary}
            strokeWidth={chartSettings.lineWidth}
            strokeLinecap="round"
            strokeOpacity={chartSettings.chartOpacity}
          />

          {/* Interactive day hit targets */}
          {points.map((pt) => (
            <rect
              key={pt.day}
              x={pt.x - plotW / 60}
              y={padTop}
              width={plotW / 30}
              height={plotH}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoveredDay(pt.day)}
              onMouseLeave={() => setHoveredDay(null)}
              onClick={() => selectDay(pt.day)}
            />
          ))}

          {/* Active indicator dot */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                y1={activePoint.y}
                x2={activePoint.x}
                y2={padTop + plotH}
                stroke={colors.primary}
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r={4.8}
                fill={colors.card}
                stroke={colors.primary}
                strokeWidth={2.5}
              />
              {/* Floating value pill matching screenshot */}
              <g
                transform={`translate(${Math.min(width - 118, Math.max(padLeft + 4, activePoint.x + 10))}, ${Math.max(4, activePoint.y - 26)})`}
              >
                <rect
                  x={0}
                  y={0}
                  width={108}
                  height={24}
                  rx={12}
                  fill={tooltipBg}
                  stroke={colors.border}
                  strokeWidth={1}
                />
                <text
                  x={54}
                  y={15.5}
                  textAnchor="middle"
                  fill={tooltipFg}
                  fontSize={11}
                  fontWeight={600}
                  className="tabular-nums"
                >
                  Revenue ${activePoint.revenue.toFixed(1)}K
                </text>
              </g>
            </g>
          )}

          {/* X-axis labels */}
          {chartSettings.showAxes &&
            points
              .filter((p) => tickDays.includes(p.day))
              .map((p) => (
                <text
                  key={p.day}
                  x={p.x}
                  y={height - 4}
                  textAnchor="middle"
                  fill={p.day === activeDay ? colors.text : colors.muted}
                  fontWeight={p.day === activeDay ? 600 : 400}
                  fontSize={typography.axisSize}
                  className="tabular-nums"
                >
                  {p.label}
                </text>
              ))}
        </svg>

        {/* Interactive day-range brush track matching screenshot */}
        <div
          className="relative mt-1 h-2.5 w-full rounded-full"
          style={{
            marginLeft: `${(padLeft / width) * 100}%`,
            width: `${(plotW / width) * 100}%`,
            backgroundColor: hexToRgba(colors.primary, 0.16),
          }}
        >
          <button
            type="button"
            title="Shift highlighted day window"
            aria-label="Shift highlighted day window"
            onClick={() => {
              const nextStart = rangeStart >= 22 ? 1 : rangeStart + 3;
              setRangeStart(nextStart);
              setRangeEnd(Math.min(30, nextStart + 6));
              setSelectedDay(Math.min(30, nextStart + 3));
            }}
            className="absolute top-0 bottom-0 cursor-pointer rounded-full border transition-all"
            style={{
              left: `${sliderLeftPct}%`,
              width: `${sliderWidthPct}%`,
              backgroundColor: colors.card,
              borderColor: colors.textSecondary,
              boxShadow: `0 0 0 1px ${hexToRgba(getIdealTextOn(colors.card), 0.15)}`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export const RevenueDailyChart = React.memo(RevenueDailyChartImpl);
