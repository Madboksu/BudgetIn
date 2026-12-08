"use client";

import { useId, useState } from "react";
import { formatRupiah } from "@/lib/format";
import type { ApiPriceHistoryPoint } from "@/lib/schemas";

interface PriceTrendChartProps {
  readonly ingredientName: string;
  readonly history: readonly ApiPriceHistoryPoint[];
}

const shortAxisDate = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
});

function formatAxisDate(dateStr: string): string {
  const parsed = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T00:00:00` : dateStr,
  );
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return shortAxisDate.format(parsed);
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
  const gradientId = useId();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (history.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border-subtle bg-canvas px-6 text-center text-xs text-ink-muted">
        Belum ada catatan riwayat harga pada rentang waktu ini.
      </div>
    );
  }

  const width = 680;
  const height = 270;
  const padLeft = 78;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 36;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const prices = history.map((item) => item.price);
  const rawMin = Math.min(...prices);
  const rawMax = Math.max(...prices);
  const padding =
    rawMax === rawMin ? Math.max(Math.round(rawMax * 0.05), 500) : Math.max(Math.round((rawMax - rawMin) * 0.18), 200);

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

  // Pilih maksimal 6 label tanggal pada sumbu X agar tetap lega
  const maxXLabels = 6;
  const xStep = Math.max(1, Math.ceil(plotted.length / maxXLabels));
  const xLabels = plotted.filter(
    (_, index) => index % xStep === 0 || index === plotted.length - 1,
  );

  const activePoint =
    hoveredIndex !== null ? plotted[hoveredIndex] : plotted[plotted.length - 1];

  return (
    <div>
      <div className="relative overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto min-w-[500px] w-full select-none"
          role="img"
          aria-label={`Grafik tren perubahan harga ${ingredientName}`}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5B92AB" stopOpacity="0.26" />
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
                stroke="#ECE9E3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={tick.y + 4}
                textAnchor="end"
                fill="#78716C"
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

          {/* Interactive Points */}
          {plotted.map((pt, index) => {
            const isHighlighted =
              hoveredIndex === index ||
              (hoveredIndex === null && index === plotted.length - 1);

            return (
              <g
                key={`${pt.date}-${pt.fetched_at}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(index)}
                onFocus={() => setHoveredIndex(index)}
                tabIndex={0}
                aria-label={`${formatAxisDate(pt.date)}: ${formatRupiah(pt.price)}`}
              >
                <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                {isHighlighted ? (
                  <>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="8"
                      fill="#4C829B"
                      opacity="0.18"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="4.5"
                      fill="#4C829B"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </>
                ) : (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="3"
                    fill="#FFFFFF"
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
              fill="#78716C"
              fontSize="11"
              fontFamily="var(--font-sans)"
            >
              {formatAxisDate(pt.date)}
            </text>
          ))}
        </svg>
      </div>

      {/* Info titik aktif / catatan 1 tanggal */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        {activePoint ? (
          <p>
            Titik dipilih:{" "}
            <strong className="font-semibold text-ink-primary">
              {formatAxisDate(activePoint.date)}
            </strong>{" "}
            —{" "}
            <strong className="font-bold tabular-nums text-ink-primary">
              {formatRupiah(activePoint.price)}
            </strong>
          </p>
        ) : null}

        {history.length === 1 ? (
          <p className="text-[11px]">
            Baru tersedia 1 tanggal observasi; kurva otomatis tergambar seiring
            sinkronisasi harian.
          </p>
        ) : null}
      </div>
    </div>
  );
}
