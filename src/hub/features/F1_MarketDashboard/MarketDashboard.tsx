// src/hub/features/F1_MarketDashboard/MarketDashboard.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { useHubStore } from '../../HubStore';
import { CoinGeckoService } from '../../services/coinGecko.service';
import { HubCard } from '../../shared/HubCard';
import {
  HubChartFrame,
  HubTooltip,
  HUB_AXIS_STYLE,
  HUB_CHART_COLORS,
  SparklineSvg,
} from '../../shared/HubCharts';
import {
  SpotVolumeSpotlight,
  DEFAULT_SPOTLIGHT_PRESETS,
} from '../../shared/SpotVolumeSpotlight';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Globe,
  Zap,
  Search,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import DominanceChart from './components/DominanceChart';

type SortKey = 'market_cap_rank' | 'current_price' | 'price_change_percentage_24h' | 'total_volume';

const DOMINANCE_COLORS: Record<string, string> = {
  BTC: '#F7931A',
  ETH: '#627EEA',
  USDT: '#26A17B',
  BNB: '#F3BA2F',
  SOL: '#14F195',
  XRP: '#38BDF8',
  USDC: '#2775CA',
};

const MarketDashboard: React.FC = () => {
  const { market, setMarket } = useHubStore();
  const [dominanceData, setDominanceData] = useState<
    Array<{ symbol: string; percentage: number; color: string }> | null
  >(null);
  const [spotlightId, setSpotlightId] = useState<string>('bitcoin');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('market_cap_rank');

  const fetchMarketData = useCallback(async () => {
    setLoading(true);
    try {
      const [assets, globalPayload] = await Promise.all([
        CoinGeckoService.getTopMarkets(50, true),
        CoinGeckoService.getGlobalData(),
      ]);

      if (assets.length === 0) {
        setError('CoinGecko market feed is temporarily rate-limited or unavailable.');
        return;
      }

      setMarket({ topAssets: assets });
      setError(null);
      setLastUpdated(new Date().toLocaleTimeString([], { hour12: false }));

      const globalPercentages: Record<string, number> | undefined =
        globalPayload?.data?.market_cap_percentage || globalPayload?.market_cap_percentage;

      if (globalPercentages && Object.keys(globalPercentages).length > 0) {
        const topGlobal = Object.entries(globalPercentages)
          .slice(0, 4)
          .map(([sym, pct], idx) => {
            const upper = sym.toUpperCase();
            return {
              symbol: upper,
              percentage: Number(pct) || 0,
              color:
                DOMINANCE_COLORS[upper] ||
                ['#F7931A', '#627EEA', '#26A17B', '#F3BA2F'][idx] ||
                '#888888',
            };
          });
        setDominanceData(topGlobal);
      } else {
        const totalCap = assets.reduce(
          (acc: number, cur: any) => acc + (Number(cur.market_cap) || 0),
          0
        );
        if (totalCap > 0) {
          setDominanceData(
            assets.slice(0, 4).map((asset: any, i: number) => {
              const upper = String(asset.symbol || '').toUpperCase();
              return {
                symbol: upper,
                percentage: ((Number(asset.market_cap) || 0) / totalCap) * 100,
                color:
                  DOMINANCE_COLORS[upper] ||
                  ['#F7931A', '#627EEA', '#26A17B', '#F3BA2F'][i] ||
                  '#888888',
              };
            })
          );
        }
      }
    } catch (err) {
      console.error('Failed to fetch market data:', err);
      setError('Failed to fetch live CoinGecko market data.');
    } finally {
      setLoading(false);
    }
  }, [setMarket]);

  useEffect(() => {
    fetchMarketData();
    const interval = setInterval(fetchMarketData, 60000);
    return () => clearInterval(interval);
  }, [fetchMarketData]);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (market.topAssets || []).filter((asset: any) => {
      if (!q) return true;
      return (
        String(asset.name || '').toLowerCase().includes(q) ||
        String(asset.symbol || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a: any, b: any) => {
      if (sortBy === 'market_cap_rank') {
        return (Number(a.market_cap_rank) || 999) - (Number(b.market_cap_rank) || 999);
      }
      return (Number(b[sortBy]) || 0) - (Number(a[sortBy]) || 0);
    });
  }, [market.topAssets, search, sortBy]);

  const momentumSpread = useMemo(() => {
    const valid = (market.topAssets || []).filter((a: any) =>
      Number.isFinite(Number(a.price_change_percentage_24h))
    );
    const byPerf = [...valid].sort(
      (a: any, b: any) =>
        Number(b.price_change_percentage_24h) - Number(a.price_change_percentage_24h)
    );
    const top5 = byPerf.slice(0, 5);
    const bottom5 = byPerf.slice(-5).reverse();
    return [...top5, ...bottom5].map((a: any) => {
      const sym = String(a.symbol || '').toUpperCase();
      return {
        symbol: sym.length > 8 ? `${sym.slice(0, 7)}..` : sym,
        changePct: Number(Number(a.price_change_percentage_24h).toFixed(2)),
      };
    });
  }, [market.topAssets]);

  const selectedAssetObj = useMemo(
    () => (market.topAssets || []).find((a: any) => a.id === spotlightId),
    [market.topAssets, spotlightId]
  );

  return (
    <div className="space-y-8 pb-20 max-w-[1700px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-gold/10 pb-10 relative">
        <div className="absolute -bottom-px left-0 w-48 h-[2px] bg-gold shadow-[0_0_20px_rgba(255,215,0,0.6)]" />
        <div>
          <div className="flex items-center space-x-3 text-gold/60 text-[10px] font-black uppercase tracking-[0.6em] mb-3">
            <Globe className="size-3 text-gold" />
            <span>CoinGecko Global Spot Telemetry</span>
          </div>
          <h1 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">
            GLOBAL<span className="text-gold">·</span>ASSETS
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-4 bg-black/60 border border-gold/10 px-6 py-4 rounded-2xl backdrop-blur-3xl shadow-[inset_0_0_20px_rgba(255,215,0,0.05)]">
            <Zap
              className={`size-5 ${
                error ? 'text-amber-400' : loading ? 'text-gold animate-pulse' : 'text-emerald-400'
              }`}
            />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-0.5">
                Stream Status
              </span>
              <span className="text-xs font-black text-white uppercase font-mono tracking-tighter">
                {loading
                  ? 'SYNCING...'
                  : error
                    ? 'DEGRADED'
                    : `LIVE · ${lastUpdated || '—'}`}
              </span>
            </div>
          </div>

          <button
            onClick={fetchMarketData}
            disabled={loading}
            className="p-4 bg-gold text-black rounded-2xl hover:bg-yellow-400 transition-all disabled:opacity-50 active:scale-95"
            title="Refresh CoinGecko Markets"
          >
            <RefreshCw className={`size-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchMarketData}
            className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-[10px] font-black uppercase tracking-wider"
          >
            Retry
          </button>
        </div>
      )}

      {/* Visual Analytics Row: Interactive Asset Spotlight + 24H Momentum Spread */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <SpotVolumeSpotlight
            coinId={spotlightId}
            coinName={selectedAssetObj?.name}
            onSelectCoin={setSpotlightId}
            presets={DEFAULT_SPOTLIGHT_PRESETS}
            subtitle="Click any asset card below or preset pill to inspect CoinGecko Spot & Volume"
            defaultDays={7}
            height={250}
          />
        </div>

        <div className="lg:col-span-4">
          <HubChartFrame
            title="24H MOMENTUM SPREAD"
            subtitle="Top 5 gainers vs. top 5 losers in top 50"
            height={250}
            loading={loading && momentumSpread.length === 0}
            empty={momentumSpread.length === 0}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={momentumSpread}
                layout="vertical"
                margin={{ top: 4, right: 14, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} horizontal={false} />
                <XAxis type="number" {...HUB_AXIS_STYLE} unit="%" />
                <YAxis type="category" dataKey="symbol" width={68} interval={0} {...HUB_AXIS_STYLE} />
                <ReferenceLine x={0} stroke="rgba(255,255,255,0.2)" />
                <Tooltip
                  cursor={{ fill: 'rgba(255,215,0,0.05)' }}
                  content={<HubTooltip formatValue={(val) => `${Number(val).toFixed(2)}%`} />}
                />
                <Bar dataKey="changePct" name="24H Change" radius={[0, 4, 4, 0]}>
                  {momentumSpread.map((entry) => (
                    <Cell
                      key={entry.symbol}
                      fill={
                        entry.changePct >= 0 ? HUB_CHART_COLORS.emerald : HUB_CHART_COLORS.rose
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </HubChartFrame>
        </div>
      </div>

      {/* Dominance Overview */}
      {dominanceData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl"
        >
          <DominanceChart data={dominanceData} />
        </motion.div>
      )}

      {/* Filter & Sort Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gold/50 size-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter assets by name or symbol..."
            className="w-full bg-black/60 border border-gold/20 rounded-xl pl-11 pr-4 py-3 text-xs text-white font-mono outline-none focus:border-gold/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">
            Sort:
          </span>
          {(
            [
              ['market_cap_rank', 'Rank'],
              ['price_change_percentage_24h', '24h %'],
              ['total_volume', 'Volume'],
              ['current_price', 'Price'],
            ] as Array<[SortKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSortBy(key)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                sortBy === key
                  ? 'bg-gold text-black'
                  : 'bg-white/5 text-gray-400 hover:text-white border border-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Asset Grid */}
      {loading && filteredAssets.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-56 rounded-2xl bg-white/5 animate-pulse border border-white/10" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredAssets.map((asset: any, index: number) => {
            const change = Number(asset.price_change_percentage_24h);
            const hasChange = Number.isFinite(change);
            const sparkPrices: number[] = Array.isArray(asset?.sparkline_in_7d?.price)
              ? asset.sparkline_in_7d.price
              : [];
            const sparkPositive =
              sparkPrices.length >= 2
                ? sparkPrices[sparkPrices.length - 1] >= sparkPrices[0]
                : change >= 0;
            const isSelected = asset.id === spotlightId;

            return (
              <motion.div
                key={asset.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: Math.min(index * 0.02, 0.3) }}
                onClick={() => setSpotlightId(asset.id)}
                className="cursor-pointer"
              >
                <HubCard
                  className={`h-full group hover:bg-white/[0.02] ${
                    isSelected ? 'border-gold/60 bg-gold/[0.04]' : ''
                  }`}
                  resourceId="F1_MARKET"
                  dataSource="CoinGecko"
                  dataSourceUrl="https://www.coingecko.com"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        {asset.image && (
                          <img
                            src={asset.image}
                            alt={asset.name}
                            className="w-11 h-11 rounded-2xl border border-white/10"
                          />
                        )}
                        <div className="absolute -bottom-1 -right-1 size-5 bg-black border border-white/10 rounded-full flex items-center justify-center text-[8px] font-black text-gold">
                          {asset.market_cap_rank ?? '—'}
                        </div>
                      </div>
                      <div>
                        <h3 className="font-black text-base text-white group-hover:text-gold transition-colors tracking-tight">
                          {asset.name}
                        </h3>
                        <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">
                          {asset.symbol}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`flex items-center space-x-1 text-xs font-black ${
                        !hasChange
                          ? 'text-gray-500'
                          : change >= 0
                            ? 'text-emerald-500'
                            : 'text-red-500'
                      }`}
                    >
                      {hasChange && (change >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />)}
                      <span>{hasChange ? `${Math.abs(change).toFixed(2)}%` : '—'}</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="text-2xl font-black text-white tracking-tighter font-mono">
                      $
                      {Number.isFinite(Number(asset.current_price))
                        ? Number(asset.current_price).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: asset.current_price < 1 ? 6 : 2,
                          })
                        : '—'}
                    </div>

                    {sparkPrices.length >= 2 && (
                      <div>
                        <div className="text-[8px] font-mono uppercase text-gray-500 mb-1">
                          7D Hourly Trajectory
                        </div>
                        <SparklineSvg data={sparkPrices} positive={sparkPositive} height={32} />
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-3">
                      <div>
                        <div className="text-[9px] font-bold text-gray-500 uppercase mb-1">
                          Market Cap
                        </div>
                        <div className="text-xs font-black text-blue-100">
                          {Number.isFinite(Number(asset.market_cap))
                            ? `$${(asset.market_cap / 1e9).toFixed(2)}B`
                            : '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] font-bold text-gray-500 uppercase mb-1">
                          24h Volume
                        </div>
                        <div className="text-xs font-black text-blue-100">
                          {Number.isFinite(Number(asset.total_volume))
                            ? `$${(asset.total_volume / 1e6).toFixed(1)}M`
                            : '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                </HubCard>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MarketDashboard;
