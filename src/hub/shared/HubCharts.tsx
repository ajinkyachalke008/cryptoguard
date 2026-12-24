// src/hub/shared/HubCharts.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';

export const HUB_CHART_COLORS = {
  gold: '#FFD700',
  amber: '#F59E0B',
  emerald: '#34D399',
  sky: '#38BDF8',
  rose: '#FB7185',
  purple: '#A78BFA',
  grid: 'rgba(255, 215, 0, 0.08)',
  axisText: '#6B7280',
} as const;

export const HUB_AXIS_STYLE = {
  tick: { fill: '#6B7280', fontSize: 10, fontFamily: 'monospace' },
  axisLine: { stroke: 'rgba(255, 215, 0, 0.12)' },
  tickLine: false,
} as const;

interface HubTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    dataKey?: string;
  }>;
  label?: string | number;
  formatValue?: (val: number | string, name?: string) => string;
  formatLabel?: (label: string | number) => string;
}

export const HubTooltip: React.FC<HubTooltipProps> = ({
  active,
  payload,
  label,
  formatValue,
  formatLabel,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl bg-black/95 border border-gold/30 px-3 py-2 shadow-2xl backdrop-blur-md text-[11px] font-mono">
      {label !== undefined && label !== '' && (
        <div className="text-gold font-bold uppercase tracking-wider mb-1 border-b border-gold/10 pb-1">
          {formatLabel ? formatLabel(label) : String(label)}
        </div>
      )}
      <div className="space-y-0.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-gray-300">
              <span
                className="size-2 rounded-full inline-block"
                style={{ backgroundColor: entry.color || HUB_CHART_COLORS.gold }}
              />
              <span>{entry.name || entry.dataKey}</span>
            </span>
            <span className="text-white font-bold">
              {formatValue && entry.value !== undefined
                ? formatValue(entry.value, String(entry.name || entry.dataKey || ''))
                : String(entry.value ?? '—')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface HubChartFrameProps {
  title: string;
  subtitle?: string;
  height?: number;
  loading?: boolean;
  empty?: boolean;
  emptyLabel?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const HubChartFrame: React.FC<HubChartFrameProps> = ({
  title,
  subtitle,
  height = 240,
  loading = false,
  empty = false,
  emptyLabel = 'Live Feed Unavailable',
  action,
  children,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="rounded-2xl bg-black/60 border border-gold/10 p-5 backdrop-blur-3xl">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gold">{title}</h3>
          {subtitle && (
            <p className="text-[10px] font-mono text-gray-500 mt-0.5">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div style={{ height }} className="w-full relative">
        {!mounted || loading ? (
          <div className="w-full h-full rounded-xl bg-white/[0.03] animate-pulse border border-white/5" />
        ) : empty ? (
          <div className="w-full h-full flex flex-col items-center justify-center rounded-xl border border-white/5 bg-white/[0.02] text-gray-500 text-xs font-mono">
            <AlertCircle className="size-5 mb-2 text-amber-400/70" />
            <span>{emptyLabel}</span>
          </div>
        ) : React.isValidElement(children) && typeof children.type !== 'string' ? (
          React.cloneElement(children as React.ReactElement<any>, {
            initialDimension: { width: 600, height },
          })
        ) : (
          children
        )}
      </div>
    </div>
  );
};

export const SparklineSvg: React.FC<{
  data: number[];
  positive?: boolean;
  height?: number;
}> = ({ data, positive = true, height = 36 }) => {
  if (!Array.isArray(data) || data.length < 2) {
    return <div style={{ height }} className="w-full rounded bg-white/[0.02]" />;
  }

  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const strokeColor = positive ? HUB_CHART_COLORS.emerald : HUB_CHART_COLORS.rose;

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * 100;
      const y = 26 - ((val - min) / range) * 22;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');

  return (
    <div style={{ height }} className="w-full overflow-hidden">
      <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="w-full h-full">
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    </div>
  );
};
