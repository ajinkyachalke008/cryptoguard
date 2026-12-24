// src/hub/features/F11_ChainAnalysis/ChainAnalysis.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BlockchainService, ChainStats } from '../../services/blockchain.service';
import {
  MempoolService,
  MinedBlockSummary,
  MiningPoolStat,
} from '../../services/mempool.service';
import { HubCard } from '../../shared/HubCard';
import { HubBadge } from '../../shared/HubBadge';
import {
  HubChartFrame,
  HubTooltip,
  HUB_AXIS_STYLE,
  HUB_CHART_COLORS,
} from '../../shared/HubCharts';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Activity, Cpu, Search, Globe, ExternalLink, Box } from 'lucide-react';
import GasTracker from './components/GasTracker';
import ChainSparkline from './components/ChainSparkline';

const TARGET_L1_CHAINS = ['bitcoin', 'ethereum', 'litecoin', 'dogecoin', 'bitcoin-cash', 'dash'];

const ChainAnalysis: React.FC = () => {
  const [chains, setChains] = useState<ChainStats[]>([]);
  const [recentBlocks, setRecentBlocks] = useState<MinedBlockSummary[]>([]);
  const [miningPools, setMiningPools] = useState<MiningPoolStat[]>([]);
  const [tpsHistory, setTpsHistory] = useState<Record<string, number[]>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  const fetchChains = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, blocksRes, poolsRes] = await Promise.all([
        Promise.all(TARGET_L1_CHAINS.map((t) => BlockchainService.getChainStats(t))),
        MempoolService.getRecentBlocks(12).catch(() => []),
        MempoolService.getMiningPools(6).catch(() => []),
      ]);

      setChains(statsRes);
      setRecentBlocks(blocksRes);
      setMiningPools(poolsRes);

      setTpsHistory((prev) => {
        const next = { ...prev };
        for (const item of statsRes) {
          if (item.status !== 'UNAVAILABLE' && item.tps > 0) {
            const existing = next[item.slug] || [];
            next[item.slug] = [...existing, item.tps].slice(-20);
          }
        }
        return next;
      });
    } catch (error) {
      console.error('Failed to load chains:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChains();
    const interval = setInterval(fetchChains, 45000);
    return () => clearInterval(interval);
  }, [fetchChains]);

  const filteredChains = chains.filter((c) =>
    c.chain.toLowerCase().includes(filter.toLowerCase())
  );

  const l1TpsComparison = useMemo(
    () =>
      chains
        .filter((c) => c.status !== 'UNAVAILABLE')
        .map((c) => ({
          chain: c.chain,
          tps24h: Number(c.tps.toFixed(2)),
          mempoolTps: Number(c.mempoolTps.toFixed(2)),
        })),
    [chains]
  );

  const blockSpotlightSeries = useMemo(
    () =>
      [...recentBlocks].reverse().map((blk) => ({
        heightLabel: `#${blk.height}`,
        medianFee: Number(blk.medianFee.toFixed(2)),
        txCount: blk.txCount,
      })),
    [recentBlocks]
  );

  return (
    <div className="space-y-10 pb-20 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-gold/10 pb-10 relative mb-10">
        <div className="absolute -bottom-px left-0 w-48 h-[2px] bg-gold shadow-[0_0_20px_rgba(255,215,0,0.6)]" />
        <div>
          <div className="flex items-center space-x-3 text-gold/60 text-[10px] font-black uppercase tracking-[0.6em] mb-3">
            <Globe className="size-3 text-gold" />
            <span>Multi-Chain L1 &amp; RPC Infrastructure Telemetry</span>
          </div>
          <h1 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">
            CHAIN<span className="text-gold">·</span>ANALYSIS
          </h1>
        </div>

        <div className="flex items-center space-x-4">
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gold/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition duration-500" />
            <input
              type="text"
              placeholder="Filter L1 Network..."
              className="relative bg-black/60 border border-gold/20 rounded-2xl px-12 py-4 text-[10px] text-white outline-none focus:border-gold/50 transition-all font-black uppercase tracking-[0.2em] w-72 backdrop-blur-3xl"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gold/50 size-5" />
          </div>
          <button
            onClick={fetchChains}
            className="p-4 bg-gold text-black rounded-2xl hover:bg-yellow-400 transition-all shadow-[0_0_20px_rgba(255,215,0,0.2)] active:scale-95 group"
            title="Refresh L1 Stats & Gas"
          >
            <Activity
              className={`size-5 ${loading ? 'animate-spin' : 'group-hover:rotate-12'} transition-transform`}
            />
          </button>
        </div>
      </div>

      {/* Global Live Fee & Congestion Matrix */}
      <GasTracker />

      {/* Bitcoin Block Fee & Congestion Spotlight */}
      <HubChartFrame
        title="BITCOIN BLOCK FEE & TX THROUGHPUT SPOTLIGHT"
        subtitle="Last 12 mined blocks: median fee (sat/vB) vs. settled TX count · Mempool.space"
        height={230}
        loading={loading && blockSpotlightSeries.length === 0}
        empty={blockSpotlightSeries.length === 0}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={blockSpotlightSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="btcBlockFeeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0.35} />
                <stop offset="95%" stopColor={HUB_CHART_COLORS.gold} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} vertical={false} />
            <XAxis dataKey="heightLabel" {...HUB_AXIS_STYLE} />
            <YAxis yAxisId="fee" domain={[0, 'auto']} {...HUB_AXIS_STYLE} unit=" s/vB" />
            <YAxis yAxisId="tx" orientation="right" hide />
            <Tooltip
              content={
                <HubTooltip
                  formatValue={(val, name) =>
                    String(name).includes('Fee') ? `${val} sat/vB` : `${Number(val).toLocaleString()} TXs`
                  }
                />
              }
            />
            <Bar
              yAxisId="tx"
              dataKey="txCount"
              name="Settled TXs"
              fill="rgba(56, 189, 248, 0.24)"
              radius={[3, 3, 0, 0]}
            />
            <Area
              yAxisId="fee"
              type="monotone"
              dataKey="medianFee"
              name="Median Fee"
              stroke={HUB_CHART_COLORS.gold}
              strokeWidth={2}
              fill="url(#btcBlockFeeGrad)"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </HubChartFrame>

      {/* Live Mined BTC Blocks Strip */}
      {recentBlocks.length > 0 && (
        <HubCard
          title="RECENT BITCOIN MINED BLOCKS"
          icon={<Box className="text-gold size-4" />}
          dataSource="Mempool.space"
          dataSourceUrl="https://mempool.space/blocks"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {recentBlocks.slice(0, 8).map((blk) => {
              const capacityPct = Math.min(100, Math.round((blk.txCount / 4000) * 100));
              return (
                <a
                  key={blk.height}
                  href={`https://mempool.space/block/${blk.height}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl bg-white/5 border border-gold/15 hover:border-gold/50 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="text-xs font-black text-gold font-mono group-hover:underline">
                      #{blk.height.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-bold text-white truncate mt-1">
                      {blk.poolName}
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${capacityPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-gray-400">
                      <span>{blk.txCount.toLocaleString()} TX</span>
                      <span>~{blk.medianFee.toFixed(1)} s/vB</span>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </HubCard>
      )}

      {/* L1 Throughput & Mining Pool Dominance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <HubChartFrame
          title="L1 THROUGHPUT: 24H TPS VS. MEMPOOL TPS"
          subtitle="Live Blockchair L1 settlement vs. queued pressure"
          height={240}
          loading={loading && l1TpsComparison.length === 0}
          empty={l1TpsComparison.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={l1TpsComparison} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} vertical={false} />
              <XAxis dataKey="chain" {...HUB_AXIS_STYLE} />
              <YAxis {...HUB_AXIS_STYLE} />
              <Tooltip cursor={{ fill: 'rgba(255,215,0,0.05)' }} content={<HubTooltip />} />
              <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace' }} />
              <Bar dataKey="tps24h" name="24h Avg TPS" fill={HUB_CHART_COLORS.emerald} radius={[4, 4, 0, 0]} />
              <Bar dataKey="mempoolTps" name="Mempool TPS" fill={HUB_CHART_COLORS.gold} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </HubChartFrame>

        <HubChartFrame
          title="BITCOIN MINING POOL SHARE (1W)"
          subtitle="Top mining pools by share of blocks mined · Mempool.space"
          height={240}
          loading={loading && miningPools.length === 0}
          empty={miningPools.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={miningPools}
              layout="vertical"
              margin={{ top: 4, right: 14, left: 16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} horizontal={false} />
              <XAxis type="number" {...HUB_AXIS_STYLE} unit="%" />
              <YAxis type="category" dataKey="name" width={88} {...HUB_AXIS_STYLE} />
              <Tooltip
                cursor={{ fill: 'rgba(255,215,0,0.05)' }}
                content={<HubTooltip formatValue={(val) => `${val}%`} />}
              />
              <Bar dataKey="sharePct" name="Hash Share" fill={HUB_CHART_COLORS.amber} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </HubChartFrame>
      </div>

      {/* Blockchair Live L1 Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredChains.map((chain, idx) => {
            const samples = tpsHistory[chain.slug] || [];
            const sparklinePoints =
              samples.length >= 2
                ? samples
                : chain.tps > 0
                  ? [chain.tps, chain.tps]
                  : [0, 0];

            const badgeVariant =
              chain.status === 'OPTIMAL'
                ? 'green'
                : chain.status === 'UNAVAILABLE'
                  ? 'red'
                  : 'gold';

            return (
              <motion.div
                key={chain.slug}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <HubCard
                  className="h-full group hover:border-gold/30 transition-all overflow-hidden bg-black/40"
                  resourceId="F11_CHAIN"
                  dataSource="Blockchair L1 Stats"
                  dataSourceUrl={`https://blockchair.com/${chain.slug}`}
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-4">
                      <div
                        className={`size-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center font-black text-lg ${
                          chain.status === 'UNAVAILABLE'
                            ? 'text-red-400'
                            : chain.healthScore > 80
                              ? 'text-emerald-400'
                              : 'text-gold'
                        }`}
                      >
                        {chain.chain.slice(0, 1)}
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-white tracking-tighter uppercase">
                          {chain.chain}
                        </h3>
                        <div className="text-[8px] font-black text-gray-500 uppercase tracking-[0.2em]">
                          {chain.status === 'UNAVAILABLE'
                            ? 'FEED RATE-LIMITED'
                            : `BLOCK #${chain.bestBlockHeight.toLocaleString()}`}
                        </div>
                      </div>
                    </div>
                    <HubBadge variant={badgeVariant}>{chain.status}</HubBadge>
                  </div>

                  <div className="space-y-6">
                    <div className="relative p-4 rounded-2xl bg-white/5 border border-white/5 overflow-hidden">
                      <div className="flex justify-between items-end mb-3">
                        <div>
                          <div className="text-[9px] font-bold text-gray-500 uppercase mb-1 flex items-center gap-1">
                            <Zap className="size-2.5 text-gold" /> LIVE_24H_TPS
                          </div>
                          <div className="text-3xl font-black text-white font-mono tracking-tighter">
                            {chain.status === 'UNAVAILABLE'
                              ? '—'
                              : chain.tps.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[9px] font-bold text-gray-500 uppercase mb-1">
                            24H Transactions
                          </div>
                          <div className="text-sm font-black text-blue-400 font-mono">
                            {chain.transactions24h > 0
                              ? chain.transactions24h.toLocaleString()
                              : '—'}
                          </div>
                        </div>
                      </div>
                      <ChainSparkline
                        data={sparklinePoints}
                        color={chain.healthScore > 80 ? '#34d399' : '#fbbf24'}
                      />
                      <div className="mt-1 text-[8px] font-mono text-gray-500 uppercase text-right">
                        {samples.length > 1
                          ? `${samples.length} live samples`
                          : 'Polling baseline'}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <div className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1">
                          <Activity className="size-2 text-blue-400" /> MEDIAN_FEE_USD
                        </div>
                        <div className="text-sm font-black text-white font-mono tracking-tighter">
                          {chain.gasPriceUsd === null
                            ? '—'
                            : chain.gasPriceUsd < 0.01
                              ? '<$0.01'
                              : `$${chain.gasPriceUsd.toFixed(3)}`}
                        </div>
                      </div>
                      <div className="space-y-1 text-right">
                        <div className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center justify-end gap-1">
                          MARKET_CAP <Globe className="size-2 text-gold" />
                        </div>
                        <div className="text-sm font-black text-white font-mono tracking-tighter">
                          {chain.marketCap > 0 ? `$${(chain.marketCap / 1e9).toFixed(1)}B` : '—'}
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-[9px] text-gray-400 font-black uppercase tracking-tighter">
                        <Cpu className="size-3" />
                        <span>
                          {chain.mempoolTransactions > 0
                            ? `MEMPOOL: ${chain.mempoolTransactions.toLocaleString()}`
                            : chain.difficulty > 0
                              ? `DIFF: ${(chain.difficulty / 1e12).toFixed(1)}T`
                              : 'POS_CONSENSUS'}
                        </span>
                      </div>
                      <a
                        href={`https://blockchair.com/${chain.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center space-x-1 text-[8px] font-black text-gold hover:text-white transition-colors uppercase tracking-widest"
                      >
                        <span>Explorer</span>
                        <ExternalLink className="size-3" />
                      </a>
                    </div>
                  </div>
                </HubCard>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ChainAnalysis;
