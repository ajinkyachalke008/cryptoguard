// src/hub/features/F0_CommandCenter/components/MempoolTelemetryCharts.tsx
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  ReferenceLine,
} from 'recharts';
import { MempoolService, MempoolFeeBucket } from '../../../services/mempool.service';
import { AlternativeMeService } from '../../../services/alternativeMe.service';
import {
  HubChartFrame,
  HubTooltip,
  HUB_AXIS_STYLE,
  HUB_CHART_COLORS,
} from '../../../shared/HubCharts';

interface FngPoint {
  dateLabel: string;
  value: number;
  classification: string;
}

export const MempoolTelemetryCharts: React.FC = () => {
  const [histogram, setHistogram] = useState<MempoolFeeBucket[]>([]);
  const [fngHistory, setFngHistory] = useState<FngPoint[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTelemetry = useCallback(async () => {
    const [histRes, fngRes] = await Promise.allSettled([
      MempoolService.getMempoolHistogram(),
      AlternativeMeService.getFearGreed(30),
    ]);

    if (histRes.status === 'fulfilled') {
      setHistogram(histRes.value);
    }

    if (fngRes.status === 'fulfilled' && Array.isArray(fngRes.value)) {
      const sorted = [...fngRes.value]
        .sort((a: any, b: any) => Number(a.timestamp) - Number(b.timestamp))
        .map((item: any) => ({
          dateLabel: new Date(Number(item.timestamp) * 1000).toISOString().slice(5, 10),
          value: Number(item.value) || 0,
          classification: String(item.value_classification || ''),
        }));
      setFngHistory(sorted);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadTelemetry();
    const interval = setInterval(loadTelemetry, 60000);
    return () => clearInterval(interval);
  }, [loadTelemetry]);

  const totalQueuedMb = useMemo(
    () => histogram.reduce((acc, b) => acc + b.vbytesMb, 0),
    [histogram]
  );

  const feeColor = (minSatVb: number) => {
    if (minSatVb >= 50) return HUB_CHART_COLORS.rose;
    if (minSatVb >= 25) return HUB_CHART_COLORS.amber;
    if (minSatVb >= 10) return HUB_CHART_COLORS.gold;
    if (minSatVb >= 5) return HUB_CHART_COLORS.sky;
    return HUB_CHART_COLORS.emerald;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <HubChartFrame
        title="BTC MEMPOOL FEE-RATE QUEUE DEPTH"
        subtitle="Live unconfirmed vBytes (MB) by sat/vB band · Mempool.space"
        height={220}
        loading={loading && histogram.length === 0}
        empty={histogram.length === 0}
        emptyLabel="Mempool histogram unavailable"
        action={
          totalQueuedMb > 0 ? (
            <span className="text-[10px] font-mono font-bold text-gold px-2.5 py-1 rounded-lg bg-gold/10 border border-gold/20">
              {totalQueuedMb.toFixed(1)} MB QUEUED
            </span>
          ) : null
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={histogram} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} vertical={false} />
            <XAxis dataKey="range" {...HUB_AXIS_STYLE} />
            <YAxis {...HUB_AXIS_STYLE} unit=" MB" />
            <Tooltip
              cursor={{ fill: 'rgba(255, 215, 0, 0.06)' }}
              content={
                <HubTooltip
                  formatValue={(val) => `${Number(val).toFixed(2)} MB`}
                />
              }
            />
            <Bar dataKey="vbytesMb" name="Queued vSize" radius={[6, 6, 0, 0]}>
              {histogram.map((entry) => (
                <Cell key={entry.range} fill={feeColor(entry.minSatVb)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </HubChartFrame>

      <HubChartFrame
        title="30-DAY CRYPTO FEAR & GREED INDEX"
        subtitle="Daily historical sentiment score (0–100) · Alternative.me"
        height={220}
        loading={loading && fngHistory.length === 0}
        empty={fngHistory.length === 0}
        emptyLabel="Fear & Greed feed unavailable"
        action={
          fngHistory.length > 0 ? (
            <span className="text-[10px] font-mono font-bold text-emerald-400 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              NOW: {fngHistory[fngHistory.length - 1].value} ·{' '}
              {fngHistory[fngHistory.length - 1].classification}
            </span>
          ) : null
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={fngHistory} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="fngAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0.35} />
                <stop offset="95%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} vertical={false} />
            <XAxis dataKey="dateLabel" {...HUB_AXIS_STYLE} minTickGap={24} />
            <YAxis domain={[0, 100]} {...HUB_AXIS_STYLE} />
            <Tooltip
              content={
                <HubTooltip
                  formatValue={(val) => `${val} / 100`}
                  formatLabel={(lbl) => `UTC Date ${lbl}`}
                />
              }
            />
            <ReferenceLine y={25} stroke={HUB_CHART_COLORS.rose} strokeDasharray="4 4" strokeOpacity={0.6} />
            <ReferenceLine y={75} stroke={HUB_CHART_COLORS.emerald} strokeDasharray="4 4" strokeOpacity={0.6} />
            <Area
              type="monotone"
              dataKey="value"
              name="Sentiment"
              stroke={HUB_CHART_COLORS.gold}
              strokeWidth={2}
              fill="url(#fngAreaGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </HubChartFrame>
    </div>
  );
};
