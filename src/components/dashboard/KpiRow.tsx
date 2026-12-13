import React from 'react';
import type { DashboardTheme, DeviceViewport } from '../../types/theme';
import type { KpiMetric } from '../../data/dashboards';
import { ensureContrast, getIdealTextOn, hexToRgba, mixColors } from '../../utils/color';

interface KpiRowProps {
  kpis: KpiMetric[];
  theme: DashboardTheme;
  effectiveViewport: DeviceViewport;
}

const KpiRowImpl: React.FC<KpiRowProps> = ({ kpis, theme, effectiveViewport }) => {
  const { colors, layout, typography } = theme;
  const isMobile = effectiveViewport === 'mobile';
  const isTablet = effectiveViewport === 'tablet';

  const colsClass = isMobile || isTablet
    ? 'grid-cols-2'
    : layout.columns === 3
      ? 'grid-cols-3'
      : 'grid-cols-4';

  const getShadow = () => {
    switch (layout.cardShadow) {
      case 'none':
        return 'none';
      case 'subtle':
        return '0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03)';
      case 'medium':
        return '0 4px 12px rgba(15, 23, 42, 0.08)';
      case 'elevated':
        return '0 10px 25px -5px rgba(15, 23, 42, 0.12)';
    }
  };

  const kpiFontSize = isMobile ? Math.min(typography.kpiSize, 22) : typography.kpiSize;
  const cardGap = isMobile ? Math.min(layout.chartGap, 10) : layout.chartGap;
  const cardPadY = isMobile ? 12 : Math.max(12, layout.cardPadding - 2);
  const cardPadX = isMobile ? 13 : layout.cardPadding;

  return (
    <div className={`grid ${colsClass}`} style={{ gap: `${cardGap}px` }}>
      {kpis.map((kpi, idx) => {
        const isFeatured = idx === 0 && layout.featuredFirstKpi;
        const cardBg = isFeatured
          ? colors.primary
          : hexToRgba(colors.card, layout.cardOpacity);
        const primaryText = isFeatured ? getIdealTextOn(colors.primary) : colors.text;
        // Translucent text over the accent fill loses contrast, so the featured card keeps solid ink.
        const secondaryText = isFeatured ? primaryText : colors.textSecondary;
        const mutedText = isFeatured ? primaryText : colors.muted;
        const borderColor = isFeatured ? colors.primary : colors.border;

        // The chip tints toward the opposite of the text color, which keeps its text above 4.5:1.
        const statusColor = kpi.deltaPositive ? colors.good : colors.bad;
        const statusTint = mixColors(colors.card, statusColor, 0.12);
        const deltaBg = isFeatured
          ? hexToRgba(primaryText === '#FFFFFF' ? '#000000' : '#FFFFFF', 0.2)
          : statusTint;
        // Tinted chips shrink the contrast of the status color, so darken or lighten it as needed.
        const deltaText = isFeatured ? primaryText : ensureContrast(statusColor, statusTint, 4.5);

        return (
          <div
            key={kpi.id}
            className="theme-transition flex h-full items-end justify-between gap-2.5 hover:-translate-y-0.5"
            style={{
              backgroundColor: cardBg,
              borderRadius: `${layout.cardRadius}px`,
              padding: `${cardPadY}px ${cardPadX}px`,
              border: `${layout.cardBorderWidth}px solid ${borderColor}`,
              boxShadow: getShadow(),
              fontFamily: typography.fontFamily,
            }}
          >
            <div className="min-w-0 flex-1">
              <div
                className="truncate font-medium"
                style={{
                  color: secondaryText,
                  fontSize: `${Math.max(11, typography.bodySize - 1)}px`,
                }}
              >
                {kpi.label}
              </div>
              <div
                className="mt-1 font-bold tracking-tight tabular-nums leading-none"
                style={{
                  color: primaryText,
                  fontSize: `${kpiFontSize}px`,
                }}
              >
                {kpi.value}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                <span
                  className="inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums"
                  style={{
                    backgroundColor: deltaBg,
                    color: deltaText,
                  }}
                >
                  {kpi.delta}
                </span>
                <span className="truncate text-[10.5px]" style={{ color: mutedText }}>
                  vs last month
                </span>
              </div>
            </div>

            {/* Hide mini sparklines on Mobile so 2x2 KPI cards stay clean and legible */}
            {!isMobile && (
              <div className="flex h-11 shrink-0 items-end gap-[3px]" aria-hidden="true">
                {kpi.sparkBars.map((val, barIdx) => {
                  const isLast = barIdx === kpi.sparkBars.length - 1;
                  const barColor = isFeatured
                    ? isLast
                      ? primaryText
                      : hexToRgba(primaryText, 0.34)
                    : isLast
                      ? colors.primary
                      : mixColors(colors.primary, colors.card, 0.72);
                  return (
                    <div
                      key={barIdx}
                      className="theme-transition w-[4px] rounded-t-[2px]"
                      style={{
                        height: `${Math.max(16, val)}%`,
                        backgroundColor: barColor,
                        opacity: isLast ? 1 : 0.85,
                      }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const KpiRow = React.memo(KpiRowImpl);
