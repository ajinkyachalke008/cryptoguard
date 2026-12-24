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
import {
  DexScreenerService,
  PoolOhlcvPoint,
  DexOhlcvInterval,
} from '../../services/dexScreener.service';
import { HubCard } from '../../shared/HubCard';
import { HubBadge } from '../../shared/HubBadge';
import {
  HubChartFrame,
  HubTooltip,
  HUB_AXIS_STYLE,
  HUB_CHART_COLORS,
} from '../../shared/HubCharts';
import {
  Search,
  AlertTriangle,
  Droplets,
  BarChart3,
  ExternalLink,
  ShieldCheck,
  Activity,
  Flame,
  LineChart,
} from 'lucide-react';
import { ExportButton } from '../../reports/components/ExportButton';

const QUICK_TOKENS = ['PEPE', 'SOL', 'WBTC', 'LINK', 'UNI'];

const formatCompactUsd = (val: unknown) => {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
  return `$${num.toFixed(2)}`;
};

const formatTokenPrice = (val: unknown) => {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num < 0.01) return `$${num.toPrecision(4)}`;
  return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
};

const DexAnalyzer: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'TRENDING' | 'SEARCH'>('TRENDING');
  const [results, setResults] = useState<any[]>([]);
  const [spotlightPair, setSpotlightPair] = useState<any | null>(null);
  const [spotlightInterval, setSpotlightInterval] = useState<DexOhlcvInterval>('1h');
  const [spotlightSeries, setSpotlightSeries] = useState<PoolOhlcvPoint[]>([]);
  const [spotlightLoading, setSpotlightLoading] = useState<boolean>(true);

  const loadTrending = async () => {
    setLoading(true);
    setError(null);
    setMode('TRENDING');
    try {
      const pairs = await DexScreenerService.getTrendingPairs(8);
      setResults(pairs);
      if (pairs.length > 0) {
        setSpotlightPair((prev: any) => prev || pairs[0]);
      }
    } catch (err) {
      console.error('Trending DEX load failed:', err);
      setError('Could not load trending boosted tokens from DexScreener.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrending();
  }, []);

  const handleSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? query).trim();
    if (!q) {
      loadTrending();
      return;
    }
    if (overrideQuery !== undefined) setQuery(q);
    setLoading(true);
    setError(null);
    setMode('SEARCH');
    try {
      const data = await DexScreenerService.search(q);
      const sliced = data.slice(0, 20);
      setResults(sliced);
      if (sliced.length > 0) {
        setSpotlightPair(sliced[0]);
      }
    } catch (err) {
      console.error('Search failed:', err);
      setError('DexScreener pair search failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!spotlightPair?.chainId || !spotlightPair?.pairAddress) {
      setSpotlightSeries([]);
      setSpotlightLoading(false);
      return;
    }
    let cancelled = false;
    const loadSpotlight = async () => {
      setSpotlightLoading(true);
      try {
        const limit = spotlightInterval === '15m' ? 48 : spotlightInterval === '4h' ? 42 : 24;
        const pts = await DexScreenerService.getPoolOhlcv(
          spotlightPair.chainId,
          spotlightPair.pairAddress,
          limit,
          spotlightInterval
        );
        if (!cancelled) setSpotlightSeries(pts || []);
      } catch {
        if (!cancelled) setSpotlightSeries([]);
      } finally {
        if (!cancelled) setSpotlightLoading(false);
      }
    };
    loadSpotlight();
    return () => {
      cancelled = true;
    };
  }, [spotlightPair, spotlightInterval]);

  const spotlightStats = useMemo(() => {
    if (spotlightSeries.length < 2) return null;
    const first = spotlightSeries[0].close;
    const last = spotlightSeries[spotlightSeries.length - 1].close;
    const deltaPct = first > 0 ? ((last - first) / first) * 100 : 0;
    const highs = spotlightSeries.map((p) => p.high);
    const lows = spotlightSeries.map((p) => p.low);
    return {
      current: last,
      deltaPct,
      high: Math.max(...highs),
      low: Math.min(...lows),
    };
  }, [spotlightSeries]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-gold/10 pb-8">
        <div>
          <div className="flex items-center space-x-2 text-gold/60 text-[10px] font-black uppercase tracking-[0.5em] mb-2">
            <Flame className="size-3 text-gold" />
            <span>DexScreener + GeckoTerminal On-Chain OHLCV Scanner</span>
          </div>
          <h1 className="text-4xl font-black text-white tracking-tighter uppercase">
            DEX<span className="text-gold">·</span>ANALYZER
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadTrending}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
              mode === 'TRENDING'
                ? 'bg-gold text-black'
                : 'bg-white/5 text-gray-400 hover:text-white border border-white/10'
            }`}
          >
            Live Trending
          </button>
          {QUICK_TOKENS.map((tok) => (
            <button
              key={tok}
              onClick={() => handleSearch(tok)}
              className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-white/5 text-gray-300 hover:text-gold border border-white/10 hover:border-gold/30 transition-all"
            >
              {tok}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1 group">
          <div className="absolute -inset-0.5 bg-gold/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition duration-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch();
            }}
            placeholder="Search by Token Name, Symbol or Contract Address..."
            className="relative w-full bg-black/60 border border-gold/20 rounded-2xl pl-14 pr-4 py-5 text-white outline-none focus:border-gold/50 transition-all font-mono text-sm backdrop-blur-xl"
          />
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gold/50 size-6" />
        </div>
        <button
          onClick={() => handleSearch()}
          disabled={loading}
          className="bg-gold text-black px-10 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-yellow-400 disabled:opacity-50 transition-all shadow-[0_0_20px_rgba(255,215,0,0.2)] active:scale-95"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <Activity className="size-3 animate-spin" />
              <span>SCANNING</span>
            </div>
          ) : (
            'SEARCH_TOKEN'
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-mono">
          {error}
        </div>
      )}

      {/* Full-Width Live DEX Pool Price & Volume Spotlight */}
      {spotlightPair && (
        <HubChartFrame
          title={`${spotlightPair.baseToken?.symbol || 'TOKEN'} / ${spotlightPair.quoteToken?.symbol || 'PAIR'} POOL SPOTLIGHT`}
          subtitle={`${spotlightPair.dexId} (${spotlightPair.chainId}) · Click Spotlight on any pair below · GeckoTerminal OHLCV`}
          height={250}
          loading={spotlightLoading && spotlightSeries.length === 0}
          empty={!spotlightLoading && spotlightSeries.length === 0}
          emptyLabel="Pool OHLCV not indexed on GeckoTerminal for this DEX pair"
          action={
            <div className="flex flex-wrap items-center justify-end gap-2">
              {spotlightStats && (
                <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono">
                  <span className="font-black text-white">
                    {formatTokenPrice(spotlightStats.current)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-black ${
                      spotlightStats.deltaPct >= 0
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {spotlightStats.deltaPct >= 0 ? '+' : ''}
                    {spotlightStats.deltaPct.toFixed(2)}%
                  </span>
                  <span className="text-gray-500 hidden md:inline">
                    L {formatTokenPrice(spotlightStats.low)} · H {formatTokenPrice(spotlightStats.high)}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1 border border-white/10">
                {(['15m', '1h', '4h'] as const).map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setSpotlightInterval(tf)}
                    className={`px-2 py-1 rounded text-[10px] font-black uppercase ${
                      spotlightInterval === tf
                        ? 'bg-gold text-black'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={spotlightSeries} margin={{ top: 8, right: 12, left: 6, bottom: 0 }}>
              <defs>
                <linearGradient id="dexSpotGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} vertical={false} />
              <XAxis dataKey="timeLabel" {...HUB_AXIS_STYLE} minTickGap={22} />
              <YAxis
                yAxisId="p"
                width={82}
                domain={['auto', 'auto']}
                {...HUB_AXIS_STYLE}
                tickFormatter={(v) =>
                  v < 0.01 ? `$${Number(v).toPrecision(3)}` : `$${Number(v).toLocaleString()}`
                }
              />
              <YAxis yAxisId="v" orientation="right" hide />
              <Tooltip
                content={
                  <HubTooltip
                    formatValue={(val, name) =>
                      String(name).includes('Vol')
                        ? formatCompactUsd(val)
                        : formatTokenPrice(val)
                    }
                  />
                }
              />
              <Bar
                yAxisId="v"
                dataKey="volumeUsd"
                name="Pool Volume"
                fill="rgba(56, 189, 248, 0.24)"
                radius={[3, 3, 0, 0]}
              />
              <Area
                yAxisId="p"
                type="monotone"
                dataKey="close"
                name="Pool Price"
                stroke={HUB_CHART_COLORS.gold}
                strokeWidth={2}
                fill="url(#dexSpotGrad)"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </HubChartFrame>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {results.map((pair, i) => {
          const risk = DexScreenerService.analyzeRisk(pair);
          const change24h = Number(pair?.priceChange?.h24);
          const hasChange = Number.isFinite(change24h);
          const buys = Number(pair?.txns?.h24?.buys) || 0;
          const sells = Number(pair?.txns?.h24?.sells) || 0;
          const totalTxns = buys + sells;
          const buyPct = totalTxns > 0 ? Math.round((buys / totalTxns) * 100) : 50;
          const liqUsd = Number(pair?.liquidity?.usd) || 0;
          const volUsd = Number(pair?.volume?.h24) || 0;
          const turnover = liqUsd > 0 ? volUsd / liqUsd : 0;

          const isSpotlighted =
            spotlightPair?.pairAddress === pair.pairAddress &&
            spotlightPair?.chainId === pair.chainId;

          return (
            <HubCard
              key={pair.pairAddress || i}
              className={`group overflow-hidden transition-all ${
                isSpotlighted
                  ? 'border-gold/60 bg-gold/[0.03]'
                  : 'border-gold/10 hover:border-gold/30'
              }`}
              resourceId="F4_DEX"
              dataSource="DexScreener + GeckoTerminal"
              dataSourceUrl="https://dexscreener.com"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="flex -space-x-2">
                    <div className="size-8 rounded-full bg-gold/20 border border-gold/30 flex items-center justify-center text-[10px] font-bold">
                      {pair.baseToken?.symbol?.[0] || '?'}
                    </div>
                    <div className="size-8 rounded-full bg-gray-800 border border-gold/10 flex items-center justify-center text-[10px] font-bold text-gray-500">
                      {pair.quoteToken?.symbol?.[0] || '?'}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-white uppercase">
                      {pair.baseToken?.symbol} / {pair.quoteToken?.symbol}
                    </h3>
                    <p className="text-[10px] text-gray-500 font-mono uppercase">
                      {pair.dexId} • {pair.chainId}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-mono font-bold text-white">
                    {formatTokenPrice(pair.priceUsd)}
                  </div>
                  <HubBadge variant={!hasChange ? 'gray' : change24h >= 0 ? 'green' : 'red'}>
                    {hasChange ? `${change24h >= 0 ? '+' : ''}${change24h.toFixed(2)}%` : '—'}
                  </HubBadge>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4 border-y border-gold/5 py-4">
                <div className="text-center">
                  <div className="text-[10px] text-gray-500 uppercase flex items-center justify-center gap-1 mb-1">
                    <Droplets className="size-3" /> Liquidity
                  </div>
                  <div className="text-sm font-bold text-white">
                    {formatCompactUsd(pair.liquidity?.usd)}
                  </div>
                </div>
                <div className="text-center border-x border-gold/5">
                  <div className="text-[10px] text-gray-500 uppercase flex items-center justify-center gap-1 mb-1">
                    <BarChart3 className="size-3" /> 24H Volume
                  </div>
                  <div className="text-sm font-bold text-white">
                    {formatCompactUsd(pair.volume?.h24)}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] text-gray-500 uppercase flex items-center justify-center gap-1 mb-1">
                    <AlertTriangle className="size-3" /> FDV
                  </div>
                  <div className="text-sm font-bold text-white">{formatCompactUsd(pair.fdv)}</div>
                </div>
              </div>

              {/* Buy vs Sell Order Flow Gauge + Liquidity Turnover */}
              <div className="space-y-1.5 mb-3">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-emerald-400 font-bold">
                    {buys.toLocaleString()} BUYS ({buyPct}%)
                  </span>
                  <span className="text-gray-500">
                    TURNOVER: {turnover > 0 ? `${turnover.toFixed(2)}x` : '—'}
                  </span>
                  <span className="text-rose-400 font-bold">
                    {sells.toLocaleString()} SELLS ({100 - buyPct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full overflow-hidden flex bg-white/5 border border-white/10">
                  <div
                    className="h-full bg-emerald-400 transition-all"
                    style={{ width: `${buyPct}%` }}
                  />
                  <div className="h-full bg-rose-400 flex-1 transition-all" />
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-[10px] font-bold text-gold uppercase tracking-widest flex items-center gap-1">
                  <ShieldCheck className="size-3" /> Risk Heuristics
                </h4>
                <div className="flex flex-wrap gap-2">
                  {risk.flags.map((f, idx) => (
                    <span
                      key={idx}
                      className="text-[9px] px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20 uppercase font-bold"
                    >
                      {f}
                    </span>
                  ))}
                  {risk.flags.length === 0 && (
                    <span className="text-[9px] px-2 py-0.5 rounded bg-green-500/10 text-green-400 border border-green-500/20 uppercase font-bold">
                      NO PAIR ANOMALY FLAGS
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  onClick={() => setSpotlightPair(pair)}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[10px] font-black uppercase border transition-all ${
                    isSpotlighted
                      ? 'bg-gold text-black border-gold'
                      : 'bg-white/5 text-gray-300 border-white/10 hover:text-gold hover:border-gold/30'
                  }`}
                >
                  <LineChart className="size-3.5" />
                  <span>{isSpotlighted ? 'Spotlighted' : 'Spotlight'}</span>
                </button>
                {pair.url && (
                  <a
                    href={pair.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center flex-1 py-2 bg-gold/5 hover:bg-gold/10 border border-gold/10 hover:border-gold/30 rounded-lg text-xs font-bold text-gold transition-all uppercase gap-2"
                  >
                    View on {pair.dexId} <ExternalLink className="size-3" />
                  </a>
                )}
                {pair.baseToken?.address && (
                  <ExportButton
                    label="Dossier"
                    className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-[9px] font-black text-gold hover:text-white transition-all uppercase"
                    dossier={{
                      entity: {
                        address: pair.baseToken.address,
                        chain: pair.chainId,
                        type: 'CONTRACT',
                        tags: ['DEX_TOKEN'],
                        isDeterministic: false,
                      },
                      financials: {
                        netWorth: Number(pair.liquidity?.usd) || 0,
                        assets: [],
                        history: [],
                      },
                      security: {
                        riskScore: risk.flags.length * 20,
                        riskLevel: risk.flags.length > 2 ? 'High' : 'Low',
                        isSanctioned: false,
                        maliciousFlags: risk.flags,
                        riskAnalysis: risk,
                      },
                    }}
                  />
                )}
              </div>
            </HubCard>
          );
        })}
        {results.length === 0 && !loading && (
          <div className="col-span-full py-20 text-center text-gray-600 italic">
            No matching pairs found{query ? ` for "${query}"` : ''}.
          </div>
        )}
      </div>
    </div>
  );
};

export default DexAnalyzer;
