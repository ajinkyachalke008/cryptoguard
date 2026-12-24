// src/hub/features/F0_CommandCenter/components/ThreatFeed.tsx
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { MempoolService, EnrichedMempoolTx } from '../../../services/mempool.service';
import { HubCard } from '../../../shared/HubCard';
import {
  Activity,
  ShieldAlert,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Pause,
  Play,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

type RiskFilter = 'ALL' | 'ELEVATED' | 'MEDIUM' | 'LOW';
type SortBy = 'RISK' | 'VALUE' | 'FEE';

interface ThreatFeedProps {
  btcPrice?: number;
}

const ThreatFeed: React.FC<ThreatFeedProps> = ({ btcPrice }) => {
  const [threats, setThreats] = useState<EnrichedMempoolTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<RiskFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortBy>('RISK');
  const [paused, setPaused] = useState(false);
  const [expandedTx, setExpandedTx] = useState<string | null>(null);
  const [copiedTx, setCopiedTx] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);

  const fetchThreats = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const enriched = await MempoolService.getEnrichedRecentTransactions(10);
      setThreats(enriched);
      setErrorMsg(null);
      setLastSynced(new Date());
    } catch (error) {
      console.error('Threat feed fetch failed:', error);
      setErrorMsg('Mempool.space live feed temporarily unavailable.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchThreats();
  }, [fetchThreats]);

  useEffect(() => {
    if (paused) return;
    const interval = setInterval(() => fetchThreats(), 20000);
    return () => clearInterval(interval);
  }, [paused, fetchThreats]);

  const counts = useMemo(() => {
    let critical = 0;
    let high = 0;
    let medium = 0;
    let low = 0;
    let totalSats = 0;
    let feeRateSum = 0;
    const flagMap = new Map<string, number>();

    for (const tx of threats) {
      if (tx.risk.level === 'CRITICAL') critical++;
      else if (tx.risk.level === 'HIGH') high++;
      else if (tx.risk.level === 'MEDIUM') medium++;
      else low++;
      totalSats += tx.value;
      feeRateSum += tx.feeRateSatVb;
      for (const flag of tx.risk.flags) {
        flagMap.set(flag, (flagMap.get(flag) || 0) + 1);
      }
    }

    const topFlags = Array.from(flagMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return {
      critical,
      high,
      medium,
      low,
      totalBtc: totalSats / 1e8,
      avgFeeRate: threats.length > 0 ? feeRateSum / threats.length : 0,
      topFlags,
    };
  }, [threats]);

  const visibleThreats = useMemo(() => {
    const filtered = threats.filter((tx) => {
      if (filter === 'ELEVATED') return tx.risk.level === 'CRITICAL' || tx.risk.level === 'HIGH';
      if (filter === 'MEDIUM') return tx.risk.level === 'MEDIUM';
      if (filter === 'LOW') return tx.risk.level === 'LOW';
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'RISK') return b.risk.score - a.risk.score || b.value - a.value;
      if (sortBy === 'VALUE') return b.value - a.value;
      return b.feeRateSatVb - a.feeRateSatVb;
    });
  }, [threats, filter, sortBy]);

  const handleCopy = (e: React.MouseEvent, txid: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(txid);
    setCopiedTx(txid);
    setTimeout(() => setCopiedTx(null), 1500);
  };

  const formatAddress = (addr: string) => {
    if (!addr || addr.length <= 16) return addr;
    return `${addr.slice(0, 8)}...${addr.slice(-6)}`;
  };

  return (
    <HubCard
      title="AML THREAT FEED"
      className="h-full bg-red-950/5 border-red-500/10"
      icon={<ShieldAlert className="text-red-500 size-4" />}
      resourceId="MEMPOOL_FEED"
      dataSource="Mempool.space"
      dataSourceUrl="https://mempool.space"
    >
      <div className="space-y-3 h-[680px] flex flex-col">
        {/* Top Status & Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className={`size-2 rounded-full ${paused ? 'bg-gray-500' : 'bg-emerald-500 animate-pulse'}`} />
            <span className="text-[10px] font-black text-white uppercase tracking-wider">
              {paused ? 'PAUSED' : 'LIVE MEMPOOL STREAM'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] bg-red-500/15 text-red-400 px-2 py-0.5 rounded border border-red-500/30 font-bold">
              {counts.critical} CRIT
            </span>
            <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded border border-orange-500/30 font-bold">
              {counts.high} HIGH
            </span>
            <span className="text-[10px] bg-blue-500/15 text-blue-400 px-2 py-0.5 rounded border border-blue-500/30 font-bold">
              {counts.medium} MED
            </span>
            <button
              onClick={() => setPaused((p) => !p)}
              title={paused ? 'Resume auto-refresh' : 'Pause auto-refresh'}
              className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-300 hover:text-gold hover:border-gold/30 transition-colors"
            >
              {paused ? <Play className="size-3" /> : <Pause className="size-3" />}
            </button>
            <button
              onClick={() => fetchThreats(true)}
              disabled={refreshing}
              title="Refresh now"
              className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-300 hover:text-gold hover:border-gold/30 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`size-3 ${refreshing ? 'animate-spin text-gold' : ''}`} />
            </button>
          </div>
        </div>

        {/* Summary Telemetry Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-xl bg-black/50 border border-gold/10">
            <div className="text-[9px] font-bold text-gray-500 uppercase">Active Batch</div>
            <div className="text-sm font-black text-white font-mono">{threats.length} TXs</div>
          </div>
          <div className="p-2.5 rounded-xl bg-black/50 border border-gold/10">
            <div className="text-[9px] font-bold text-gray-500 uppercase">Batch Volume</div>
            <div className="text-sm font-black text-gold font-mono truncate">
              {counts.totalBtc.toFixed(2)} BTC
            </div>
            {btcPrice ? (
              <div className="text-[9px] text-gray-400 font-mono truncate">
                ~${Math.round(counts.totalBtc * btcPrice).toLocaleString()}
              </div>
            ) : null}
          </div>
          <div className="p-2.5 rounded-xl bg-black/50 border border-gold/10">
            <div className="text-[9px] font-bold text-gray-500 uppercase">Avg Fee Rate</div>
            <div className="text-sm font-black text-emerald-400 font-mono">
              {counts.avgFeeRate.toFixed(1)} <span className="text-[9px] text-gray-400">sat/vB</span>
            </div>
          </div>
        </div>

        {/* Visual Risk Distribution & Live AML Flags */}
        {threats.length > 0 && (
          <div className="space-y-2 px-1">
            <div className="h-2 w-full rounded-full overflow-hidden flex bg-white/5 border border-white/10">
              {counts.critical > 0 && (
                <div
                  style={{ width: `${(counts.critical / threats.length) * 100}%` }}
                  className="bg-red-500 h-full transition-all"
                  title={`Critical: ${counts.critical}`}
                />
              )}
              {counts.high > 0 && (
                <div
                  style={{ width: `${(counts.high / threats.length) * 100}%` }}
                  className="bg-orange-500 h-full transition-all"
                  title={`High: ${counts.high}`}
                />
              )}
              {counts.medium > 0 && (
                <div
                  style={{ width: `${(counts.medium / threats.length) * 100}%` }}
                  className="bg-sky-400 h-full transition-all"
                  title={`Medium: ${counts.medium}`}
                />
              )}
              {counts.low > 0 && (
                <div
                  style={{ width: `${(counts.low / threats.length) * 100}%` }}
                  className="bg-emerald-500 h-full transition-all"
                  title={`Low: ${counts.low}`}
                />
              )}
            </div>
            {counts.topFlags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {counts.topFlags.map(([flag, count]) => (
                  <span
                    key={flag}
                    className="text-[9px] font-mono px-2 py-0.5 rounded bg-gold/10 text-gold border border-gold/20"
                  >
                    {flag}: {count}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filter & Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-gold/10">
          <div className="flex items-center gap-1">
            {([
              { id: 'ALL', label: 'All' },
              { id: 'ELEVATED', label: 'Crit/High' },
              { id: 'MEDIUM', label: 'Med' },
              { id: 'LOW', label: 'Low' },
            ] as const).map((item) => (
              <button
                key={item.id}
                onClick={() => setFilter(item.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                  filter === item.id
                    ? 'bg-gold text-black'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 text-[10px]">
            <span className="text-gray-500 font-bold uppercase mr-1">Sort:</span>
            {(['RISK', 'VALUE', 'FEE'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSortBy(s)}
                className={`px-2 py-1 rounded-md font-bold uppercase transition-colors ${
                  sortBy === s ? 'bg-white/15 text-gold' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Transaction Feed List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar">
          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl bg-white/5 border border-white/5 animate-pulse" />
              ))}
            </div>
          ) : errorMsg && threats.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 rounded-xl border border-red-500/20 bg-red-950/10">
              <AlertCircle className="size-8 text-red-400 mb-3" />
              <p className="text-xs text-red-300 font-bold mb-3">{errorMsg}</p>
              <button
                onClick={() => fetchThreats(true)}
                className="px-4 py-1.5 rounded-lg bg-gold text-black text-[10px] font-black uppercase tracking-wider hover:bg-yellow-400"
              >
                Retry Mempool Sync
              </button>
            </div>
          ) : visibleThreats.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-gray-500 italic">
              No mempool transactions match this risk filter right now.
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {visibleThreats.map((tx) => {
                const isExpanded = expandedTx === tx.txid;
                const usdValue = btcPrice ? (tx.value / 1e8) * btcPrice : null;

                return (
                  <motion.div
                    layout
                    key={tx.txid}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    onClick={() => setExpandedTx(isExpanded ? null : tx.txid)}
                    className="p-3 rounded-xl border border-gold/10 bg-black/50 backdrop-blur-sm relative overflow-hidden group hover:border-gold/30 transition-all cursor-pointer"
                  >
                    {/* Left Severity Bar */}
                    <div
                      className={`absolute left-0 top-0 bottom-0 w-1 ${
                        tx.risk.level === 'CRITICAL'
                          ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.6)]'
                          : tx.risk.level === 'HIGH'
                          ? 'bg-orange-500'
                          : tx.risk.level === 'MEDIUM'
                          ? 'bg-blue-500'
                          : 'bg-emerald-500'
                      }`}
                    />

                    {/* Row 1: TXID + Actions + Amount */}
                    <div className="flex items-start justify-between gap-3 pl-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                              tx.risk.level === 'CRITICAL'
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : tx.risk.level === 'HIGH'
                                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                : tx.risk.level === 'MEDIUM'
                                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            }`}
                          >
                            {tx.risk.level} · {tx.risk.score}
                          </span>
                          <span className="text-[11px] font-mono text-gray-300 group-hover:text-white truncate">
                            {tx.txid.slice(0, 10)}...{tx.txid.slice(-6)}
                          </span>
                          <button
                            onClick={(e) => handleCopy(e, tx.txid)}
                            title="Copy TXID"
                            className="p-0.5 text-gray-500 hover:text-gold transition-colors"
                          >
                            {copiedTx === tx.txid ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                          </button>
                          <a
                            href={`https://mempool.space/tx/${tx.txid}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title="Inspect on Mempool.space"
                            className="p-0.5 text-gray-500 hover:text-gold transition-colors"
                          >
                            <ExternalLink className="size-3" />
                          </a>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-black text-white font-mono">
                          {(tx.value / 1e8).toFixed(4)} BTC
                        </div>
                        <div className="text-[9px] text-gray-400 font-mono">
                          {usdValue !== null
                            ? `~$${usdValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                            : `${tx.fee.toLocaleString()} sats fee`}
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Structural Telemetry + Flags */}
                    <div className="mt-2 pl-2 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <div className="flex items-center gap-2 font-mono text-gray-400">
                        {tx.enriched ? (
                          <span className="text-gray-300">
                            {tx.vinCount} in <ArrowRight className="inline size-2.5 text-gold/60" /> {tx.voutCount} out
                          </span>
                        ) : (
                          <span>Unenriched</span>
                        )}
                        <span>•</span>
                        <span>{tx.feeRateSatVb} sat/vB</span>
                        <span>•</span>
                        <span>{tx.vsize} vB</span>
                        {tx.seenAt && (
                          <>
                            <span>•</span>
                            <span className="text-gray-500">{tx.seenAt.slice(11, 19)} UTC</span>
                          </>
                        )}
                      </div>
                      <span className="text-gray-500">
                        {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                      </span>
                    </div>

                    {/* Row 3: Heuristic Flags */}
                    <div className="mt-2 pl-2 flex flex-wrap gap-1">
                      {tx.risk.flags.length > 0 ? (
                        tx.risk.flags.map((f) => (
                          <span
                            key={f}
                            className="text-[8px] font-black px-1.5 py-0.5 rounded bg-gold/10 text-gold border border-gold/20 uppercase tracking-tight"
                          >
                            {f}
                          </span>
                        ))
                      ) : (
                        <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-white/5 text-gray-500 uppercase">
                          STANDARD_TRANSFER
                        </span>
                      )}
                    </div>

                    {/* Expandable UTXO Details + Input/Output Flow Bar */}
                    {isExpanded && tx.enriched && (
                      <div className="mt-3 pt-3 pl-2 border-t border-white/10 space-y-3 text-[10px] font-mono">
                        <div>
                          <div className="flex justify-between text-[9px] font-bold text-gray-500 uppercase mb-1">
                            <span>Inputs Share ({tx.vinCount})</span>
                            <span>Outputs Share ({tx.voutCount})</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-white/5">
                            <div
                              className="bg-sky-400 h-full"
                              style={{
                                width: `${Math.max(10, Math.round((tx.vinCount / Math.max(1, tx.vinCount + tx.voutCount)) * 100))}%`,
                              }}
                            />
                            <div
                              className="bg-gold h-full flex-1"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <div className="text-[9px] font-bold text-gray-500 uppercase mb-1">
                              Top Inputs ({tx.vinCount})
                            </div>
                            <div className="space-y-1">
                              {tx.inputs.map((inp, idx) => (
                                <div key={idx} className="flex justify-between text-gray-300 bg-white/5 px-2 py-1 rounded">
                                  <span className="truncate mr-2">{formatAddress(inp.address)}</span>
                                  <span className="text-gray-400 shrink-0">{(inp.value / 1e8).toFixed(4)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] font-bold text-gray-500 uppercase mb-1">
                              Top Outputs ({tx.voutCount})
                            </div>
                            <div className="space-y-1">
                              {tx.outputs.map((out, idx) => (
                                <div key={idx} className="flex justify-between text-gray-300 bg-white/5 px-2 py-1 rounded">
                                  <span className="truncate mr-2">{formatAddress(out.address)}</span>
                                  <span className="text-gold shrink-0">{(out.value / 1e8).toFixed(4)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Footer Sync Bar */}
        <div className="pt-2 border-t border-gold/10 flex items-center justify-between text-[10px]">
          <div className="flex items-center gap-2 text-gold/70 font-black uppercase">
            <Activity className="size-3 text-gold" />
            <span>{paused ? 'AUTO_SYNC: PAUSED' : 'SCAN_RATE: 20s/REQ'}</span>
          </div>
          <span className="text-gray-500 font-mono">
            {lastSynced ? `Synced ${lastSynced.toLocaleTimeString()}` : 'Connecting...'}
          </span>
        </div>
      </div>
    </HubCard>
  );
};

export default ThreatFeed;
