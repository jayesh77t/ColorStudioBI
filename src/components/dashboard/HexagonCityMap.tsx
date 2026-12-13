import React, { useMemo, useState } from 'react';
import type { DashboardTheme } from '../../types/theme';
import type { CityCustomerMetric } from '../../data/dashboards';
import { hexToRgba, mixColors } from '../../utils/color';

interface HexagonCityMapProps {
  headline: string;
  subline: string;
  cities: CityCustomerMetric[];
  theme: DashboardTheme;
}

interface HexCell {
  id: string;
  cx: number;
  cy: number;
  tier: 'high' | 'mid' | 'low';
  cityIndex: number;
}

function hexPolygonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

const HexagonCityMapImpl: React.FC<HexagonCityMapProps> = ({
  headline,
  subline,
  cities,
  theme,
}) => {
  const { colors, typography, layout, chartSettings } = theme;
  const [hoveredCity, setHoveredCity] = useState<number | null>(null);

  const hexCells = useMemo<HexCell[]>(() => {
    const cells: HexCell[] = [];
    const radius = 8.4;
    const dx = Math.sqrt(3) * (radius + 1.15);
    const dy = 1.5 * (radius + 1.15);
    const maxRing = 4;

    for (let q = -maxRing; q <= maxRing; q++) {
      const r1 = Math.max(-maxRing, -q - maxRing);
      const r2 = Math.min(maxRing, -q + maxRing);
      for (let r = r1; r <= r2; r++) {
        const s = -q - r;
        const ringDist = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
        const x = 110 + dx * (q + r / 2);
        const y = 96 + dy * r;

        let tier: HexCell['tier'] = 'low';
        let cityIndex = 2;
        if (ringDist <= 1 || (ringDist === 2 && (q + r) % 2 === 0)) {
          tier = 'high';
          cityIndex = 0;
        } else if (ringDist === 2 || (ringDist === 3 && Math.abs(q - r) <= 3)) {
          tier = 'mid';
          cityIndex = 1;
        } else {
          tier = 'low';
          cityIndex = 2;
        }

        cells.push({
          id: `${q}_${r}`,
          cx: x,
          cy: y,
          tier,
          cityIndex,
        });
      }
    }
    return cells;
  }, []);

  const tierColors = [
    colors.primary,
    colors.dataColors[1] || mixColors(colors.primary, colors.card, 0.35),
    colors.dataColors[3] || mixColors(colors.primary, colors.card, 0.68),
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

      <div className="relative my-1 flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 220 190"
          className="h-[155px] w-full max-w-[210px]"
          role="img"
          aria-label={`Customer concentration map. ${cities.map((c) => `${c.city} ${c.countLabel}`).join(', ')}.`}
        >
          {hexCells.map((cell) => {
            const fill = tierColors[cell.cityIndex];
            const dimmed = hoveredCity !== null && hoveredCity !== cell.cityIndex;
            return (
              <polygon
                key={cell.id}
                points={hexPolygonPoints(cell.cx, cell.cy, 8.2)}
                fill={fill}
                fillOpacity={
                  dimmed ? 0.22 : chartSettings.chartOpacity * (cell.cityIndex === 0 ? 1 : 0.92)
                }
                className="theme-transition cursor-pointer"
                onMouseEnter={() => setHoveredCity(cell.cityIndex)}
                onMouseLeave={() => setHoveredCity(null)}
              />
            );
          })}
        </svg>
      </div>

      <div className="space-y-1.5">
        {cities.map((city, idx) => {
          const active = hoveredCity === idx;
          return (
            <div
              key={city.city}
              onMouseEnter={() => setHoveredCity(idx)}
              onMouseLeave={() => setHoveredCity(null)}
              className="flex cursor-pointer items-center justify-between rounded px-1 py-0.5 transition-colors"
              style={{
                backgroundColor: active ? hexToRgba(colors.primary, 0.08) : 'transparent',
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: tierColors[idx] }}
                />
                <span
                  style={{
                    color: colors.textSecondary,
                    fontSize: `${Math.max(11, typography.bodySize - 1)}px`,
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {city.city}
                </span>
              </div>
              <span
                className="font-semibold tabular-nums"
                style={{
                  color: colors.text,
                  fontSize: `${Math.max(11, typography.bodySize - 1)}px`,
                }}
              >
                {city.countLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const HexagonCityMap = React.memo(HexagonCityMapImpl);
