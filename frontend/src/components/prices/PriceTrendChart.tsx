"use client";

import { useId, useState } from "react";
import { useLocale } from "@/components/preferences";
import { formatRupiah } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { ApiPriceHistoryPoint } from "@/lib/schemas";

interface PriceTrendChartProps {
  readonly ingredientName: string;
  readonly history: readonly ApiPriceHistoryPoint[];
}

const shortAxisDateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  id: new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
  }),
  en: new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
  }),
};

function formatAxisDate(dateStr: string, locale: Locale): string {
  const parsed = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T00:00:00` : dateStr,
  );
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return shortAxisDateFormatters[locale].format(parsed);
}

function buildSmoothPath(
  points: readonly { x: number; y: number }[],
): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function PriceTrendChart({
  ingredientName,
  history,
}: PriceTrendChartProps) {
  const { locale, t } = useLocale();
  const gradientId = useId();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (history.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border-subtle bg-canvas px-6 text-center text-xs text-ink-muted">
        {t("prices.chartEmpty")}
      </div>
    );
  }

  const width = 680;
  const height = 270;
  const padLeft = 78;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 36;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const prices = history.map((item) => item.price);
  const rawMin = Math.min(...prices);
  const rawMax = Math.max(...prices);
  const peakIndex = prices.indexOf(rawMax);
  const lowIndex = prices.indexOf(rawMin);
  const showPeakLowMarkers = history.length >= 2 && rawMax > rawMin;

  const padding =
    rawMax === rawMin
      ? Math.max(Math.round(rawMax * 0.05), 500)
      : Math.max(Math.round((rawMax - rawMin) * 0.2), 200);

  const minVal = Math.max(0, Math.floor((rawMin - padding) / 100) * 100);
  const maxVal = Math.ceil((rawMax + padding) / 100) * 100;
  const range = Math.max(maxVal - minVal, 1);

  const yTickCount = 4;
  const yTicks = Array.from({ length: yTickCount + 1 }, (_, i) => {
    const ratio = i / yTickCount;
    const value = Math.round((maxVal - ratio * range) / 100) * 100;
    const y = padTop + ratio * plotHeight;
    return { value, y };
  });

  const plotted = history.map((point, index) => {
    const x =
      history.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (index / (history.length - 1)) * plotWidth;
    const y = padTop + ((maxVal - point.price) / range) * plotHeight;
    return { ...point, x, y };
  });

  const linePath = buildSmoothPath(plotted);
  const baselineY = padTop + plotHeight;
  const areaPath =
    plotted.length >= 2
      ? `${linePath} L ${plotted[plotted.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${plotted[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : "";

  const maxXLabels = 6;
  const xStep = Math.max(1, Math.ceil(plotted.length / maxXLabels));
  const xLabels = plotted.filter(
    (_, index) => index % xStep === 0 || index === plotted.length - 1,
  );

  const activeIndex = hoveredIndex !== null ? hoveredIndex : plotted.length - 1;
  const activePoint = plotted[activeIndex];

  return (
    <div>
      <div className="relative overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto min-w-[500px] w-full select-none"
          role="img"
          aria-label={t("prices.chartAria", { name: ingredientName })}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5B92AB" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#5B92AB" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines & Y-axis labels */}
          {yTicks.map((tick) => (
            <g key={tick.y}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="var(--border-subtle)"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={tick.y + 4}
                textAnchor="end"
                fill="var(--ink-muted)"
                fontSize="11"
                fontFamily="var(--font-sans)"
              >
                {formatRupiah(tick.value)}
              </text>
            </g>
          ))}

          {/* Single-point reference dashed line */}
          {plotted.length === 1 ? (
            <line
              x1={padLeft}
              y1={plotted[0].y}
              x2={width - padRight}
              y2={plotted[0].y}
              stroke="#5B92AB"
              strokeWidth="2"
              strokeDasharray="6 6"
              opacity="0.7"
            />
          ) : null}

          {/* Gradient Area & Smooth Curve */}
          {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}
          {plotted.length >= 2 ? (
            <path
              d={linePath}
              fill="none"
              stroke="#4C829B"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {/* Interactive Points (with Peak & Low highlights) */}
          {plotted.map((pt, index) => {
            const isHighlighted = activeIndex === index;
            const isPeak = showPeakLowMarkers && index === peakIndex;
            const isLow = showPeakLowMarkers && index === lowIndex;
            const pointColor = isPeak
              ? "#DC2626"
              : isLow
                ? "#15803D"
                : "#4C829B";

            return (
              <g
                key={`${pt.date}-${pt.fetched_at}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(index)}
                onFocus={() => setHoveredIndex(index)}
                tabIndex={0}
                aria-label={`${formatAxisDate(pt.date, locale)}: ${formatRupiah(pt.price)}`}
              >
                <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                {isHighlighted || isPeak || isLow ? (
                  <>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHighlighted ? "8" : "6.5"}
                      fill={pointColor}
                      opacity="0.18"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHighlighted ? "4.5" : "3.75"}
                      fill={pointColor}
                      stroke="var(--surface-card)"
                      strokeWidth="2"
                    />
                  </>
                ) : (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="3"
                    fill="var(--surface-card)"
                    stroke="#4C829B"
                    strokeWidth="2"
                  />
                )}
              </g>
            );
          })}

          {/* X-axis Date Labels */}
          {xLabels.map((pt) => (
            <text
              key={`x-${pt.date}`}
              x={pt.x}
              y={height - 10}
              textAnchor="middle"
              fill="var(--ink-muted)"
              fontSize="11"
              fontFamily="var(--font-sans)"
            >
              {formatAxisDate(pt.date, locale)}
            </text>
          ))}
        </svg>
      </div>

      {/* Info titik aktif + legenda Peak/Low */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        {activePoint ? (
          <p className="flex flex-wrap items-center gap-1.5">
            <span>{t("prices.chartSelectedPoint")}</span>
            <strong className="font-semibold text-ink-primary">
              {formatAxisDate(activePoint.date, locale)}
            </strong>
            <span>—</span>
            <strong className="font-bold tabular-nums text-ink-primary">
              {formatRupiah(activePoint.price)}
            </strong>
            {showPeakLowMarkers && activeIndex === peakIndex ? (
              <span className="rounded-full bg-status-up-bg px-2 py-0.5 text-[10px] font-bold text-status-up-ink">
                {t("prices.statsPeakBadge")}
              </span>
            ) : null}
            {showPeakLowMarkers && activeIndex === lowIndex ? (
              <span className="rounded-full bg-status-down-bg px-2 py-0.5 text-[10px] font-bold text-status-down-ink">
                {t("prices.statsLowBadge")}
              </span>
            ) : null}
          </p>
        ) : null}

        {history.length === 1 ? (
          <p className="text-[11px]">{t("prices.chartSinglePointNote")}</p>
        ) : showPeakLowMarkers ? (
          <div className="flex items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-600" />
              {t("prices.statsPeakBadge")}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              {t("prices.statsLowBadge")}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
