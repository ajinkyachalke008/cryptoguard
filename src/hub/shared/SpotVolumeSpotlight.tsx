// src/hub/shared/SpotVolumeSpotlight.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { CoinGeckoService } from '../services/coinGecko.service';
import {
  HubChartFrame,
  HubTooltip,
  HUB_AXIS_STYLE,
  HUB_CHART_COLORS,
} from './HubCharts';

export interface SpotlightPreset {
  id: string;
  symbol: string;
  name: string;
}

export const DEFAULT_SPOTLIGHT_PRESETS: SpotlightPreset[] = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB' },
];

interface SpotlightPoint {
  dateLabel: string;
  price: number;
  volumeBn: number;
}

interface SpotVolumeSpotlightProps {
  coinId: string;
  coinName?: string;
  onSelectCoin?: (coinId: string) => void;
  presets?: SpotlightPreset[];
  defaultDays?: 1 | 7 | 30 | 90;
  height?: number;
  subtitle?: string;
}

const formatSpotPrice = (v: number) => {
  if (!Number.isFinite(v)) return '—';
  if (v < 0.01) return `$${v.toPrecision(4)}`;
  if (v < 1) return `$${v.toFixed(4)}`;
  return `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const SpotVolumeSpotlight: React.FC<SpotVolumeSpotlightProps> = ({
  coinId,
  coinName,
  onSelectCoin,
  presets,
  defaultDays = 7,
  height = 250,
  subtitle,
}) => {
  const [days, setDays] = useState<1 | 7 | 30 | 90>(defaultDays);
  const [series, setSeries] = useState<SpotlightPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    const loadChart = async () => {
      setLoading(true);
      try {
        const res = await CoinGeckoService.getChart(coinId, days);
        const prices: Array<[number, number]> = Array.isArray(res?.prices) ? res.prices : [];
        const volumes: Array<[number, number]> = Array.isArray(res?.total_volumes)
          ? res.total_volumes
          : [];
        if (cancelled) return;

        const step = Math.max(1, Math.floor(prices.length / 64));
        const mapped: SpotlightPoint[] = [];
        for (let i = 0; i < prices.length; i += step) {
          const [ts, price] = prices[i];
          const vol = volumes[i]?.[1] || 0;
          const d = new Date(ts);
          const dateLabel =
            days === 1
              ? `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
              : `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}h`;
          mapped.push({
            dateLabel,
            price: Number(price) || 0,
            volumeBn: Number((vol / 1e9).toFixed(2)),
          });
        }
        setSeries(mapped);
      } catch {
        if (!cancelled) setSeries([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadChart();
    return () => {
      cancelled = true;
    };
  }, [coinId, days]);

  const stats = useMemo(() => {
    if (series.length < 2) return null;
    const first = series[0].price;
    const last = series[series.length - 1].price;
    const deltaPct = first > 0 ? ((last - first) / first) * 100 : 0;
    const prices = series.map((s) => s.price);
    return {
      current: last,
      deltaPct,
      high: Math.max(...prices),
      low: Math.min(...prices),
    };
  }, [series]);

  const resolvedTitle = `${(coinName || coinId).toUpperCase()} SPOT & VOLUME SPOTLIGHT`;
  const gradId = `spotGrad-${coinId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <HubChartFrame
      title={resolvedTitle}
      subtitle={
        subtitle || `Live CoinGecko ${days === 1 ? '24H' : `${days}D`} spot USD & volume bars`
      }
      height={height}
      loading={loading && series.length === 0}
      empty={series.length === 0}
      emptyLabel="Spot spotlight temporarily rate-limited"
      action={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {stats && (
            <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono">
              <span className="font-black text-white">{formatSpotPrice(stats.current)}</span>
              <span
                className={`px-2 py-0.5 rounded font-black ${
                  stats.deltaPct >= 0
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                }`}
              >
                {stats.deltaPct >= 0 ? '+' : ''}
                {stats.deltaPct.toFixed(2)}%
              </span>
              <span className="text-gray-500 hidden md:inline">
                L {formatSpotPrice(stats.low)} · H {formatSpotPrice(stats.high)}
              </span>
            </div>
          )}

          {presets && presets.length > 0 && onSelectCoin && (
            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1 border border-white/10">
              {presets.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onSelectCoin(p.id)}
                  className={`px-2 py-1 rounded text-[10px] font-black uppercase transition-colors ${
                    coinId === p.id ? 'bg-gold/25 text-gold' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {p.symbol}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1 border border-white/10">
            {([
              [1, '24H'],
              [7, '7D'],
              [30, '30D'],
              [90, '90D'],
            ] as const).map(([d, label]) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-2 py-1 rounded text-[10px] font-black uppercase transition-colors ${
                  days === d ? 'bg-gold text-black' : 'text-gray-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0.35} />
              <stop offset="95%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} vertical={false} />
          <XAxis dataKey="dateLabel" {...HUB_AXIS_STYLE} minTickGap={30} />
          <YAxis
            yAxisId="price"
            width={74}
            domain={['auto', 'auto']}
            {...HUB_AXIS_STYLE}
            tickFormatter={(v) =>
              v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : v < 1 ? `$${Number(v).toPrecision(3)}` : `$${v}`
            }
          />
          <YAxis yAxisId="vol" orientation="right" hide />
          <Tooltip
            content={
              <HubTooltip
                formatValue={(val, name) =>
                  String(name).includes('Vol')
                    ? `$${Number(val).toFixed(2)}B`
                    : formatSpotPrice(Number(val))
                }
              />
            }
          />
          <Bar
            yAxisId="vol"
            dataKey="volumeBn"
            name="24h Volume"
            fill="rgba(56, 189, 248, 0.22)"
            radius={[3, 3, 0, 0]}
          />
          <Area
            yAxisId="price"
            type="monotone"
            dataKey="price"
            name="Spot USD"
            stroke={HUB_CHART_COLORS.gold}
            strokeWidth={2}
            fill={`url(#${gradId})`}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </HubChartFrame>
  );
};
