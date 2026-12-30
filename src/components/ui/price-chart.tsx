'use client';

import React from 'react';
import { PriceSummary } from '@/lib/data/price-service';
import { formatRupiah, formatDateWIB } from '@/lib/formatters';
import { TrendingDown, TrendingUp, Minus } from 'lucide-react';

interface PriceChartProps {
  summary: PriceSummary;
}

export function PriceChart({ summary }: PriceChartProps) {
  const {
    currentPrice,
    originalPrice,
    isDiscounted,
    lowestObservedPrice,
    highestObservedPrice,
    priceChangeAmount,
    priceChangePercent,
    hasHistoricalFluctuation,
    snapshots,
  } = summary;

  if (!hasHistoricalFluctuation || snapshots.length < 2) {
    return (
      <div className="border-y border-border-subtle py-3 text-xs font-mono text-editorial-muted flex flex-wrap items-center justify-between gap-2 tabular-nums">
        <span>
          Riwayat Harga: Stabil di {formatRupiah(currentPrice)} ({snapshots.length || 1} pencatatan)
        </span>
        <span className="text-editorial-faint">sejak tercatat</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
        <div className="p-3.5 rounded-xl bg-surface border border-border-subtle">
          <span className="text-[11px] text-editorial-muted block">
            Harga terkini
          </span>
          <span className="text-base font-semibold text-editorial-title mt-1 block">
            {formatRupiah(currentPrice)}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-surface border border-border-subtle">
          <span className="text-[11px] text-editorial-muted block">
            {isDiscounted && originalPrice ? 'Harga normal' : 'Harga terendah'}
          </span>
          <span className="text-base font-semibold text-editorial-body mt-1 block">
            {isDiscounted && originalPrice
              ? formatRupiah(originalPrice)
              : formatRupiah(lowestObservedPrice)}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-surface border border-border-subtle">
          <span className="text-[11px] text-editorial-muted block">
            {isDiscounted ? 'Harga terendah' : 'Harga tertinggi'}
          </span>
          <span className="text-base font-semibold text-editorial-title mt-1 block">
            {isDiscounted
              ? formatRupiah(lowestObservedPrice)
              : formatRupiah(highestObservedPrice)}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-surface border border-border-subtle">
          <span className="text-[11px] text-editorial-muted block">
            Perubahan terakhir
          </span>
          <div className="flex items-center gap-1.5 mt-1">
            {priceChangeAmount > 0 ? (
              <>
                <TrendingUp className="w-3.5 h-3.5 text-danger shrink-0" />
                <span className="text-xs font-semibold text-danger">
                  +{formatRupiah(priceChangeAmount)} ({priceChangePercent}%)
                </span>
              </>
            ) : priceChangeAmount < 0 ? (
              <>
                <TrendingDown className="w-3.5 h-3.5 text-editorial-title shrink-0" />
                <span className="text-xs font-semibold text-editorial-title">
                  {formatRupiah(priceChangeAmount)} ({priceChangePercent}%)
                </span>
              </>
            ) : (
              <>
                <Minus className="w-3.5 h-3.5 text-editorial-faint shrink-0" />
                <span className="text-xs text-editorial-muted">Stabil (0%)</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="p-5 rounded-xl bg-surface border border-border-subtle space-y-3">
        <div className="flex items-center justify-between text-xs font-mono text-editorial-muted">
          <span>Fluktuasi Harga</span>
          <span className="text-[11px] text-editorial-faint tabular-nums">
            {snapshots.length} pencatatan
          </span>
        </div>

        <div className="relative w-full h-32 pt-2">
          <svg
            className="w-full h-full overflow-visible"
            viewBox="0 0 400 120"
            preserveAspectRatio="none"
          >
            {(() => {
              const prices = snapshots.map((s) => s.currentPrice ?? s.price);
              const minP = Math.min(...prices) * 0.95;
              const maxP = Math.max(...prices) * 1.05;
              const range = maxP - minP || 1;
              const points = snapshots.map((s, idx) => {
                const pVal = s.currentPrice ?? s.price;
                const x = (idx / (snapshots.length - 1)) * 400;
                const y = 120 - ((pVal - minP) / range) * 105;
                return { x, y, ...s };
              });

              const pathD = points.reduce(
                (acc, p, i) => (i === 0 ? `M ${p.x},${p.y}` : `${acc} L ${p.x},${p.y}`),
                '',
              );
              const areaD = `${pathD} L 400,120 L 0,120 Z`;

              return (
                <>
                  <path d={areaD} fill="rgb(var(--accent-rgb))" fillOpacity="0.06" />
                  <path
                    d={pathD}
                    fill="none"
                    stroke="rgb(var(--accent-rgb))"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                  {points.map((p, i) => (
                    <circle
                      key={i}
                      cx={p.x}
                      cy={p.y}
                      r="3"
                      fill="rgb(var(--accent-rgb))"
                      stroke="rgb(var(--bg-rgb))"
                      strokeWidth="1.5"
                    />
                  ))}
                </>
              );
            })()}
          </svg>
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono text-editorial-faint pt-2 border-t border-border-subtle tabular-nums">
          <span>Mulai: {formatDateWIB(snapshots[0]?.observedAt)}</span>
          <span>Terakhir: {formatDateWIB(snapshots[snapshots.length - 1]?.observedAt)}</span>
        </div>
      </div>
    </div>
  );
}
