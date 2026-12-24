import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { APIHealthChecker, EndpointCheckMeta } from '../../services/apiHealthChecker';
import { HubCard } from '../../shared/HubCard';
import { HubBadge } from '../../shared/HubBadge';
import {
  HubChartFrame,
  HubTooltip,
  HUB_AXIS_STYLE,
  HUB_CHART_COLORS,
} from '../../shared/HubCharts';
import { Server, Zap } from 'lucide-react';

const APIHealthPanel: React.FC = () => {
  const [healthData, setHealthData] = useState<Record<string, EndpointCheckMeta>>({});
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  const runChecks = async () => {
    setLoading(true);
    try {
      const results = await APIHealthChecker.checkAll();
      setHealthData(results);
      setLastChecked(new Date().toLocaleTimeString([], { hour12: false }));
    } catch (error) {
      console.error('Health check failed:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runChecks();
    const interval = setInterval(runChecks, 60000);
    return () => clearInterval(interval);
  }, []);

  const entries = Object.entries(healthData);
  const totalCount = entries.length;
  const upCount = entries.filter(([, d]) => d.status === 'UP').length;
  const degradedCount = entries.filter(([, d]) => d.status === 'DEGRADED').length;
  const downCount = entries.filter(([, d]) => d.status === 'DOWN').length;
  const avgLatency =
    totalCount > 0
      ? Math.round(entries.reduce((acc, [, d]) => acc + (d.latencyMs || 0), 0) / totalCount)
      : 0;
  const healthPct = totalCount > 0 ? ((upCount / totalCount) * 100).toFixed(1) : '—';
  const allHealthy = totalCount > 0 && upCount === totalCount;

  const latencyChartData = useMemo(
    () =>
      [...entries]
        .map(([name, meta]) => ({
          name,
          latencyMs: meta.latencyMs || 0,
          status: meta.status,
        }))
        .sort((a, b) => b.latencyMs - a.latencyMs),
    [entries]
  );

  const barColor = (status: string, ms: number) => {
    if (status === 'DOWN') return HUB_CHART_COLORS.rose;
    if (status === 'DEGRADED' || ms >= 1500) return HUB_CHART_COLORS.amber;
    if (ms >= 500) return HUB_CHART_COLORS.gold;
    return HUB_CHART_COLORS.emerald;
  };

  return (
    <div className="space-y-6 max-w-[1700px] mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-gold/10 pb-10 relative mb-10">
        <div className="absolute -bottom-px left-0 w-48 h-[2px] bg-gold shadow-[0_0_20px_rgba(255,215,0,0.6)]" />
        <div>
          <div className="flex items-center space-x-3 text-gold/60 text-[10px] font-black uppercase tracking-[0.6em] mb-3">
            <Server className="size-3 text-gold" />
            <span>Live Endpoint Probe Telemetry</span>
          </div>
          <h1 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">
            API<span className="text-gold">·</span>HEALTH
          </h1>
        </div>
        <button
          onClick={runChecks}
          disabled={loading}
          className="px-8 py-3 bg-gold text-black rounded-xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-yellow-400 transition-all disabled:opacity-50 shadow-[0_0_20px_rgba(255,215,0,0.2)] active:scale-95"
        >
          {loading ? 'PROBING_NODES...' : 'REFRESH_INTEGRATION_PULSE'}
        </button>
      </div>

      <HubCard title="Live System Diagnostics" className="bg-gold/5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-2">
          <div className="flex items-center space-x-4">
            <div
              className={`size-12 rounded-full flex items-center justify-center ${
                allHealthy
                  ? 'bg-green-500/10 text-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)]'
                  : 'bg-amber-500/10 text-amber-400'
              }`}
            >
              <Zap className="size-6" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">
                {loading && totalCount === 0
                  ? 'Probing Live Hub Integrations...'
                  : allHealthy
                    ? 'All Active Feeds Operational'
                    : `${upCount} UP · ${degradedCount} DEGRADED · ${downCount} DOWN`}
              </div>
              <div className="text-xs text-gray-400 font-mono">
                {totalCount > 0
                  ? `${upCount}/${totalCount} public endpoints responding OK · Avg latency ${avgLatency}ms${lastChecked ? ` · Synced ${lastChecked}` : ''}`
                  : 'Awaiting initial HTTP probes...'}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-gold uppercase tracking-widest">
              Live Reachability
            </div>
            <div className="text-2xl font-black text-white font-mono">
              {healthPct === '—' ? '—' : `${healthPct}%`}
            </div>
          </div>
        </div>

        {totalCount > 0 && (
          <div className="mt-4 h-2 w-full rounded-full overflow-hidden flex bg-white/5 border border-white/10">
            {upCount > 0 && (
              <div
                className="bg-emerald-400 h-full"
                style={{ width: `${(upCount / totalCount) * 100}%` }}
                title={`UP: ${upCount}`}
              />
            )}
            {degradedCount > 0 && (
              <div
                className="bg-amber-400 h-full"
                style={{ width: `${(degradedCount / totalCount) * 100}%` }}
                title={`DEGRADED: ${degradedCount}`}
              />
            )}
            {downCount > 0 && (
              <div
                className="bg-rose-500 h-full"
                style={{ width: `${(downCount / totalCount) * 100}%` }}
                title={`DOWN: ${downCount}`}
              />
            )}
          </div>
        )}
      </HubCard>

      <HubChartFrame
        title="LIVE ENDPOINT LATENCY PROFILE"
        subtitle="Response latency (ms) across all probed REST & JSON-RPC nodes"
        height={240}
        loading={loading && latencyChartData.length === 0}
        empty={latencyChartData.length === 0}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={latencyChartData} margin={{ top: 8, right: 12, left: -12, bottom: 24 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="name"
              {...HUB_AXIS_STYLE}
              interval={0}
              angle={-25}
              textAnchor="end"
              height={48}
            />
            <YAxis {...HUB_AXIS_STYLE} unit="ms" />
            <Tooltip
              cursor={{ fill: 'rgba(255,215,0,0.05)' }}
              content={<HubTooltip formatValue={(val) => `${val} ms`} />}
            />
            <Bar dataKey="latencyMs" name="Latency" radius={[4, 4, 0, 0]}>
              {latencyChartData.map((entry) => (
                <Cell key={entry.name} fill={barColor(entry.status, entry.latencyMs)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </HubChartFrame>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {entries.map(([name, data]) => (
          <HubCard key={name} glow={false} className="border-gold/10" resourceId="F8_HEALTH">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Server
                  className={`size-4 ${
                    data.status === 'UP'
                      ? 'text-green-500'
                      : data.status === 'DEGRADED'
                        ? 'text-amber-400'
                        : 'text-red-500'
                  }`}
                />
                <span className="font-bold text-white text-sm uppercase">{name}</span>
              </div>
              <HubBadge
                variant={
                  data.status === 'UP' ? 'green' : data.status === 'DEGRADED' ? 'gold' : 'red'
                }
              >
                {data.status}
              </HubBadge>
            </div>

            <div className="text-[10px] font-mono text-gray-500 mb-4 truncate">
              {data.category} · {data.endpoint}
            </div>

            <div className="flex justify-between items-end">
              <div>
                <div className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">
                  Latency
                </div>
                <div className="text-lg font-mono font-bold text-white">{data.latencyMs}ms</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">
                  HTTP
                </div>
                <div
                  className={`text-xs font-mono ${
                    data.httpCode >= 200 && data.httpCode < 300
                      ? 'text-green-400'
                      : 'text-orange-400'
                  }`}
                >
                  {data.httpCode || 'ERR'}
                </div>
              </div>
            </div>
          </HubCard>
        ))}
      </div>
    </div>
  );
};

export default APIHealthPanel;
