import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { DeFiLlamaService, ProtocolTvlPoint } from '../../services/defiLlama.service';
import { HubCard } from '../../shared/HubCard';
import { HubBadge } from '../../shared/HubBadge';
import {
  HubChartFrame,
  HubTooltip,
  HUB_AXIS_STYLE,
  HUB_CHART_COLORS,
} from '../../shared/HubCharts';
import { Trophy, Layers, Activity, Search, ExternalLink, AlertTriangle } from 'lucide-react';

interface DefiSummary {
  totalCount: number;
  totalTvl: number;
  topSector: { name: string; share: number };
  topChain: { name: string; share: number };
  categories: string[];
}

interface HistTvlPoint {
  dateLabel: string;
  tvlBn: number;
}

interface ChainTvlBar {
  name: string;
  tvlBn: number;
}

interface SectorSlice {
  name: string;
  tvlBn: number;
  share: number;
}

const SECTOR_COLORS = [
  HUB_CHART_COLORS.gold,
  HUB_CHART_COLORS.sky,
  HUB_CHART_COLORS.emerald,
  HUB_CHART_COLORS.purple,
  HUB_CHART_COLORS.amber,
  HUB_CHART_COLORS.rose,
];

function summarizeRawProtocols(list: any[]): {
  summary: DefiSummary;
  topChains: ChainTvlBar[];
  topSectors: SectorSlice[];
} {
  if (list.length === 0) {
    return {
      summary: {
        totalCount: 0,
        totalTvl: 0,
        topSector: { name: '—', share: 0 },
        topChain: { name: '—', share: 0 },
        categories: ['ALL'],
      },
      topChains: [],
      topSectors: [],
    };
  }
  const sectorMap = new Map<string, number>();
  const chainMap = new Map<string, number>();
  let totalTvl = 0;
  let totalChainTvl = 0;

  for (const p of list) {
    const tvl = Number(p?.tvl) || 0;
    totalTvl += tvl;
    const cat = String(p?.category || 'Other');
    sectorMap.set(cat, (sectorMap.get(cat) || 0) + tvl);

    const chainTvls = p?.chainTvls;
    if (chainTvls && typeof chainTvls === 'object') {
      for (const [chainName, chainVal] of Object.entries(chainTvls)) {
        if (chainName.includes('-') || chainName === 'borrowed' || chainName === 'staking') {
          continue;
        }
        const val = Number(chainVal) || 0;
        if (val > 0) {
          chainMap.set(chainName, (chainMap.get(chainName) || 0) + val);
          totalChainTvl += val;
        }
      }
    }
  }

  const sortedSectors = Array.from(sectorMap.entries()).sort((a, b) => b[1] - a[1]);
  const sortedChains = Array.from(chainMap.entries()).sort((a, b) => b[1] - a[1]);
  const topSec = sortedSectors[0];
  const topCh = sortedChains[0];

  return {
    summary: {
      totalCount: list.length,
      totalTvl,
      topSector: topSec
        ? { name: topSec[0].toUpperCase(), share: totalTvl > 0 ? (topSec[1] / totalTvl) * 100 : 0 }
        : { name: '—', share: 0 },
      topChain: topCh
        ? {
            name: topCh[0].toUpperCase(),
            share: totalChainTvl > 0 ? (topCh[1] / totalChainTvl) * 100 : 0,
          }
        : { name: '—', share: 0 },
      categories: ['ALL', ...sortedSectors.slice(0, 6).map(([name]) => name)],
    },
    topChains: sortedChains.slice(0, 10).map(([name, val]) => ({
      name,
      tvlBn: Number((val / 1e9).toFixed(2)),
    })),
    topSectors: sortedSectors.slice(0, 6).map(([name, val]) => ({
      name,
      tvlBn: Number((val / 1e9).toFixed(2)),
      share: totalTvl > 0 ? Number(((val / totalTvl) * 100).toFixed(1)) : 0,
    })),
  };
}

const DefiExplorer: React.FC = () => {
  const [protocols, setProtocols] = useState<any[]>([]);
  const [summary, setSummary] = useState<DefiSummary>({
    totalCount: 0,
    totalTvl: 0,
    topSector: { name: '—', share: 0 },
    topChain: { name: '—', share: 0 },
    categories: ['ALL'],
  });
  const [histTvl90d, setHistTvl90d] = useState<HistTvlPoint[]>([]);
  const [topChains, setTopChains] = useState<ChainTvlBar[]>([]);
  const [topSectors, setTopSectors] = useState<SectorSlice[]>([]);
  const [spotlightSlug, setSpotlightSlug] = useState<string>('');
  const [spotlightDays, setSpotlightDays] = useState<30 | 90 | 365>(90);
  const [protoHistory, setProtoHistory] = useState<ProtocolTvlPoint[]>([]);
  const [protoLoading, setProtoLoading] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const fetchData = useCallback(async () => {
    try {
      const proxyRes = await fetch('/api/hub/defi');
      if (proxyRes.ok) {
        const json = await proxyRes.json();
        if (Array.isArray(json?.protocols) && json?.summary) {
          setProtocols(json.protocols);
          setSummary(json.summary);
          setHistTvl90d(Array.isArray(json.histTvl90d) ? json.histTvl90d : []);
          setTopChains(Array.isArray(json.topChains) ? json.topChains : []);
          setTopSectors(Array.isArray(json.topSectors) ? json.topSectors : []);
          setSpotlightSlug((prev) => prev || json.protocols[0]?.slug || '');
          setError(null);
          return;
        }
      }

      const raw = await DeFiLlamaService.getProtocols();
      const sorted = (Array.isArray(raw) ? raw : [])
        .filter((p) => Number(p?.tvl) > 0 && p?.category !== 'CEX')
        .sort((a, b) => (Number(b.tvl) || 0) - (Number(a.tvl) || 0));
      const agg = summarizeRawProtocols(sorted);
      setSummary(agg.summary);
      setTopChains(agg.topChains);
      setTopSectors(agg.topSectors);
      setProtocols(sorted.slice(0, 120));
      setSpotlightSlug((prev) => prev || sorted[0]?.slug || '');
      setError(null);
    } catch (err) {
      console.error('Failed to fetch protocols:', err);
      setError('Failed to load live DeFiLlama protocol directory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 300000);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    if (!spotlightSlug) return;
    let cancelled = false;
    const loadProto = async () => {
      setProtoLoading(true);
      try {
        const hist = await DeFiLlamaService.getProtocolTvlHistory(spotlightSlug, spotlightDays);
        if (!cancelled) setProtoHistory(hist);
      } catch {
        if (!cancelled) setProtoHistory([]);
      } finally {
        if (!cancelled) setProtoLoading(false);
      }
    };
    loadProto();
    return () => {
      cancelled = true;
    };
  }, [spotlightSlug, spotlightDays]);

  const spotlightProto = useMemo(
    () => protocols.find((p) => p.slug === spotlightSlug) || protocols[0],
    [protocols, spotlightSlug]
  );

  const protoStats = useMemo(() => {
    if (protoHistory.length < 2) return null;
    const first = protoHistory[0].tvlBn;
    const last = protoHistory[protoHistory.length - 1].tvlBn;
    const deltaPct = first > 0 ? ((last - first) / first) * 100 : 0;
    return { currentBn: last, deltaPct };
  }, [protoHistory]);

  const visibleProtocols = useMemo(() => {
    const q = search.trim().toLowerCase();
    return protocols
      .filter((p) => {
        if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
        if (!q) return true;
        return (
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.symbol || '').toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 50);
  }, [protocols, search, selectedCategory]);

  const formatTvl = (tvl: number) => {
    if (!Number.isFinite(tvl) || tvl <= 0) return '$0';
    if (tvl >= 1e9) return `$${(tvl / 1e9).toFixed(2)}B`;
    if (tvl >= 1e6) return `$${(tvl / 1e6).toFixed(1)}M`;
    return `$${tvl.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  };

  return (
    <div className="space-y-6 max-w-[1700px] mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-gold/10 pb-10 relative mb-10">
        <div className="absolute -bottom-px left-0 w-48 h-[2px] bg-gold shadow-[0_0_20px_rgba(255,215,0,0.6)]" />
        <div>
          <div className="flex items-center space-x-3 text-gold/60 text-[10px] font-black uppercase tracking-[0.6em] mb-3">
            <Layers className="size-3 text-gold" />
            <span>DeFiLlama Live Protocol Directory</span>
          </div>
          <h1 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">
            DEFI<span className="text-gold">·</span>EXPLORER
          </h1>
        </div>
        <div className="max-w-md text-right">
          <div className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1">
            Live Aggregate TVL
          </div>
          <div className="text-3xl font-black text-gold font-mono">
            {summary.totalTvl > 0 ? formatTvl(summary.totalTvl) : '—'}
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-mono">
          <AlertTriangle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <HubCard
          title="Tracked Protocols"
          className="bg-gradient-to-br from-gold/10 to-transparent border-gold/30"
          resourceId="F3_DEFI"
          dataSource="DefiLlama API"
          dataSourceUrl="https://defillama.com"
        >
          <div className="flex items-center space-x-3 mb-2">
            <Trophy className="text-gold size-5" />
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Active TVL Protocols
            </span>
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {summary.totalCount > 0 ? summary.totalCount.toLocaleString() : '—'}
          </div>
        </HubCard>

        <HubCard
          title="Sector Leader"
          className="bg-gradient-to-br from-blue-500/10 to-transparent border-blue-500/30"
          resourceId="F3_DEFI"
          dataSource="DefiLlama API"
          dataSourceUrl="https://defillama.com"
        >
          <div className="flex items-center space-x-3 mb-2">
            <Layers className="text-blue-400 size-5" />
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Largest Sector by TVL
            </span>
          </div>
          <div className="text-2xl font-black text-white">
            {summary.topSector.name}
            {summary.topSector.share > 0 && (
              <span className="text-blue-400 ml-2 text-base font-mono">
                ({summary.topSector.share.toFixed(1)}%)
              </span>
            )}
          </div>
        </HubCard>

        <HubCard
          title="Chain Dominance"
          className="bg-gradient-to-br from-green-500/10 to-transparent border-green-500/30"
          resourceId="F3_DEFI"
          dataSource="DefiLlama API"
          dataSourceUrl="https://defillama.com"
        >
          <div className="flex items-center space-x-3 mb-2">
            <Activity className="text-green-400 size-5" />
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Top TVL Network Share
            </span>
          </div>
          <div className="text-2xl font-black text-white">
            {summary.topChain.name}
            {summary.topChain.share > 0 && (
              <span className="text-green-400 ml-2 text-base font-mono">
                ({summary.topChain.share.toFixed(1)}%)
              </span>
            )}
          </div>
        </HubCard>
      </div>

      {/* Interactive Protocol TVL Spotlight */}
      <HubChartFrame
        title={`${(spotlightProto?.name || spotlightSlug || 'PROTOCOL').toUpperCase()} TVL SPOTLIGHT`}
        subtitle="Click any protocol row below to inspect its historical locked liquidity · DeFiLlama"
        height={240}
        loading={protoLoading && protoHistory.length === 0}
        empty={!protoLoading && protoHistory.length === 0}
        action={
          <div className="flex items-center gap-2">
            {protoStats && (
              <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono">
                <span className="font-black text-white">${protoStats.currentBn.toFixed(2)}B</span>
                <span
                  className={`px-2 py-0.5 rounded font-black ${
                    protoStats.deltaPct >= 0
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                  }`}
                >
                  {protoStats.deltaPct >= 0 ? '+' : ''}
                  {protoStats.deltaPct.toFixed(1)}%
                </span>
              </div>
            )}
            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1 border border-white/10">
              {([
                [30, '30D'],
                [90, '90D'],
                [365, '1Y'],
              ] as const).map(([d, label]) => (
                <button
                  key={d}
                  onClick={() => setSpotlightDays(d)}
                  className={`px-2 py-1 rounded text-[10px] font-black uppercase ${
                    spotlightDays === d ? 'bg-gold text-black' : 'text-gray-400 hover:text-white'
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
          <AreaChart data={protoHistory} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="protoTvlGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0.35} />
                <stop offset="95%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} vertical={false} />
            <XAxis dataKey="dateLabel" {...HUB_AXIS_STYLE} minTickGap={24} />
            <YAxis domain={['auto', 'auto']} {...HUB_AXIS_STYLE} unit="B" />
            <Tooltip content={<HubTooltip formatValue={(val) => `$${val}B`} />} />
            <Area
              type="monotone"
              dataKey="tvlBn"
              name="Protocol TVL"
              stroke={HUB_CHART_COLORS.gold}
              strokeWidth={2}
              fill="url(#protoTvlGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </HubChartFrame>

      {/* Live DeFi Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <HubChartFrame
            title="90-DAY GLOBAL DEFI TVL"
            subtitle="Historical total locked value ($B) · DeFiLlama"
            height={230}
            loading={loading && histTvl90d.length === 0}
            empty={histTvl90d.length === 0}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={histTvl90d} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="llamaTvlGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={HUB_CHART_COLORS.emerald} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={HUB_CHART_COLORS.emerald} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} vertical={false} />
                <XAxis dataKey="dateLabel" {...HUB_AXIS_STYLE} minTickGap={24} />
                <YAxis {...HUB_AXIS_STYLE} unit="B" />
                <Tooltip content={<HubTooltip formatValue={(val) => `$${val}B`} />} />
                <Area
                  type="monotone"
                  dataKey="tvlBn"
                  name="Global TVL"
                  stroke={HUB_CHART_COLORS.emerald}
                  strokeWidth={2}
                  fill="url(#llamaTvlGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </HubChartFrame>
        </div>

        <div className="lg:col-span-4">
          <HubChartFrame
            title="TOP 10 CHAINS BY TVL"
            subtitle="Aggregate locked value ($B) per chain"
            height={230}
            loading={loading && topChains.length === 0}
            empty={topChains.length === 0}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topChains}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} horizontal={false} />
                <XAxis type="number" {...HUB_AXIS_STYLE} unit="B" />
                <YAxis type="category" dataKey="name" width={72} {...HUB_AXIS_STYLE} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,215,0,0.05)' }}
                  content={<HubTooltip formatValue={(val) => `$${val}B`} />}
                />
                <Bar dataKey="tvlBn" name="Chain TVL" fill={HUB_CHART_COLORS.sky} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </HubChartFrame>
        </div>

        <div className="lg:col-span-3">
          <HubChartFrame
            title="SECTOR SHARE"
            subtitle="Click slice to filter protocols"
            height={230}
            loading={loading && topSectors.length === 0}
            empty={topSectors.length === 0}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={<HubTooltip formatValue={(val) => `$${val}B`} />} />
                <Pie
                  data={topSectors}
                  dataKey="tvlBn"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={2}
                  onClick={(entry) => {
                    const name = entry?.name ? String(entry.name) : '';
                    if (name) {
                      setSelectedCategory((prev) => (prev === name ? 'ALL' : name));
                    }
                  }}
                >
                  {topSectors.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={SECTOR_COLORS[idx % SECTOR_COLORS.length]}
                      className="cursor-pointer outline-none"
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </HubChartFrame>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gold/50 size-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search protocols or categories..."
            className="w-full bg-black/60 border border-gold/20 rounded-xl pl-11 pr-4 py-3 text-xs text-white font-mono outline-none focus:border-gold/50"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {summary.categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                selectedCategory === cat
                  ? 'bg-gold text-black'
                  : 'bg-white/5 text-gray-400 hover:text-white border border-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-black/40 border border-gold/10 rounded-xl overflow-x-auto backdrop-blur-md">
        <table className="w-full text-left text-sm">
          <thead className="bg-gold/5 border-b border-gold/10 text-[10px] font-bold uppercase tracking-widest text-gray-500">
            <tr>
              <th className="px-6 py-4">Protocol (Click row to Spotlight)</th>
              <th className="px-6 py-4 text-right">TVL</th>
              <th className="px-6 py-4 text-right">1D Change</th>
              <th className="px-6 py-4 text-right">Category</th>
              <th className="px-6 py-4 text-right">Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold/5">
            {visibleProtocols.map((p) => {
              const change1d =
                p.change_1d === null || p.change_1d === undefined ? NaN : Number(p.change_1d);
              const hasChange = Number.isFinite(change1d);
              const isSelected = p.slug === spotlightSlug;
              return (
                <tr
                  key={p.id || p.slug}
                  onClick={() => setSpotlightSlug(p.slug)}
                  className={`hover:bg-gold/5 transition-colors group cursor-pointer ${
                    isSelected ? 'bg-gold/10' : ''
                  }`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      {p.logo && (
                        <img
                          src={p.logo}
                          alt={p.name}
                          className="size-6 rounded-full border border-gold/20"
                        />
                      )}
                      <div>
                        <div className="font-bold text-white group-hover:text-gold transition-colors">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-gray-500 uppercase">
                          {p.chains?.slice(0, 3).join(' · ') || p.slug}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right font-mono font-bold text-white">
                    {formatTvl(Number(p.tvl))}
                  </td>
                  <td
                    className={`px-6 py-4 text-right font-mono ${
                      !hasChange
                        ? 'text-gray-500'
                        : change1d >= 0
                          ? 'text-green-400'
                          : 'text-red-400'
                    }`}
                  >
                    {hasChange ? `${change1d >= 0 ? '+' : ''}${change1d.toFixed(2)}%` : '—'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <HubBadge variant="gray">{p.category || 'Other'}</HubBadge>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <a
                      href={`https://defillama.com/protocol/${p.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-gold/60 hover:text-gold transition-colors"
                    >
                      Inspect <ExternalLink className="size-3" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {loading && (
          <div className="p-20 text-center text-gold animate-pulse uppercase tracking-widest font-bold">
            Fetching Live Protocol Data...
          </div>
        )}
        {!loading && visibleProtocols.length === 0 && (
          <div className="p-16 text-center text-gray-500 text-xs uppercase tracking-widest">
            No matching protocols found
          </div>
        )}
      </div>
    </div>
  );
};

export default DefiExplorer;
