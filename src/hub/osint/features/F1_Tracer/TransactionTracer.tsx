// src/hub/osint/features/F1_Tracer/TransactionTracer.tsx
import React, { useMemo, useState } from 'react';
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
import { HubCard } from '../../../shared/HubCard';
import {
  HubChartFrame,
  HubTooltip,
  HUB_AXIS_STYLE,
  HUB_CHART_COLORS,
} from '../../../shared/HubCharts';
import { Search, ArrowRight, Terminal, ExternalLink, Clock } from 'lucide-react';
import { BitcoinOSINTService } from '../../services/blockchain/bitcoin.osint.service';
import { osintUtils } from '../../osint.utils';
import { TraceData } from '../../osint.types';
import NeoGalaxyCanvas from '../../../features/F6_OSINTBoard/components/NeoGalaxyCanvas';
import { motion } from 'framer-motion';

const SAMPLE_BTC_ADDRESS = 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh';
const MAX_GRAPH_NODES = 35;
const MAX_GRAPH_EDGES = 45;

interface AddressSummary {
  fundedBtc: number;
  spentBtc: number;
  balanceBtc: number;
  txCount: number;
}

interface HopEdge {
  source: string;
  target: string;
  amount: number;
  txid: string;
  direction: 'in' | 'out';
  hop: number;
  blockTime: string | null;
  blockHeight: number | null;
}

function extractTxEdges(anchorAddr: string, txs: any[], hop: number, nodes: any[]): HopEdge[] {
  const out: HopEdge[] = [];
  for (const tx of txs) {
    const blockTime = tx?.status?.block_time
      ? new Date(Number(tx.status.block_time) * 1000).toISOString()
      : null;
    const blockHeight = typeof tx?.status?.block_height === 'number' ? tx.status.block_height : null;
    const isSender = tx?.vin?.some(
      (input: any) => input?.prevout?.scriptpubkey_address === anchorAddr
    );

    if (isSender) {
      for (const output of tx?.vout || []) {
        if (nodes.length >= MAX_GRAPH_NODES || out.length >= 15) break;
        const recipient = output?.scriptpubkey_address;
        if (!recipient || recipient === anchorAddr) continue;
        if (!nodes.find((n) => n.id === recipient)) {
          nodes.push({
            id: recipient,
            label: osintUtils.maskAddress(recipient),
            type: 'outflow',
          });
        }
        out.push({
          source: anchorAddr,
          target: recipient,
          amount: Number(output?.value) || 0,
          txid: tx.txid,
          direction: 'out',
          hop,
          blockTime,
          blockHeight,
        });
      }
    } else {
      for (const input of tx?.vin || []) {
        if (nodes.length >= MAX_GRAPH_NODES || out.length >= 15) break;
        const sender = input?.prevout?.scriptpubkey_address;
        if (!sender || sender === anchorAddr) continue;
        if (!nodes.find((n) => n.id === sender)) {
          nodes.push({
            id: sender,
            label: osintUtils.maskAddress(sender),
            type: 'inflow',
          });
        }
        out.push({
          source: sender,
          target: anchorAddr,
          amount: Number(input?.prevout?.value) || 0,
          txid: tx.txid,
          direction: 'in',
          hop,
          blockTime,
          blockHeight,
        });
      }
    }
  }
  return out;
}

const TransactionTracer: React.FC = () => {
  const [address, setAddress] = useState('');
  const [hopDepth, setHopDepth] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<AddressSummary | null>(null);
  const [data, setData] = useState<TraceData | null>(null);

  const startTrace = async (overrideAddress?: string, overrideDepth?: 1 | 2) => {
    const trimmed = (overrideAddress ?? address).trim();
    const depth = overrideDepth ?? hopDepth;
    if (!trimmed) return;
    if (overrideAddress !== undefined) setAddress(trimmed);
    setErrorMsg(null);

    if (!osintUtils.isValidBitcoinAddress(trimmed)) {
      setErrorMsg(
        'Invalid Bitcoin address format or SegWit checksum (expected valid 1..., 3..., or bc1... address).'
      );
      return;
    }

    setLoading(true);
    try {
      const [statsRes, btcRes] = await Promise.all([
        BitcoinOSINTService.getAddressStats(trimmed),
        BitcoinOSINTService.getTransactions(trimmed),
      ]);

      const funded = (Number(statsRes?.chain_stats?.funded_txo_sum) || 0) / 1e8;
      const spent = (Number(statsRes?.chain_stats?.spent_txo_sum) || 0) / 1e8;
      setSummary({
        fundedBtc: funded,
        spentBtc: spent,
        balanceBtc: Math.max(0, funded - spent),
        txCount: Number(statsRes?.chain_stats?.tx_count) || 0,
      });

      const nodes: any[] = [
        {
          id: trimmed,
          label: osintUtils.maskAddress(trimmed),
          type: 'root',
          isSanctioned: false,
        },
      ];
      const hop1Txs = (Array.isArray(btcRes) ? btcRes : []).slice(0, 10);
      const edges: HopEdge[] = extractTxEdges(trimmed, hop1Txs, 1, nodes);

      if (depth === 2 && nodes.length > 1) {
        const hop1Peers = nodes
          .slice(1, 4)
          .map((n) => n.id as string)
          .filter((id) => osintUtils.isValidBitcoinAddress(id));

        const hop2Results = await Promise.allSettled(
          hop1Peers.map((peer) => BitcoinOSINTService.getTransactions(peer))
        );

        hop2Results.forEach((res, idx) => {
          if (res.status === 'fulfilled' && Array.isArray(res.value)) {
            const hop2Edges = extractTxEdges(
              hop1Peers[idx],
              res.value.slice(0, 4),
              2,
              nodes
            );
            edges.push(...hop2Edges);
          }
        });
      }

      setData({
        nodes: nodes.slice(0, MAX_GRAPH_NODES),
        edges: edges.slice(0, MAX_GRAPH_EDGES) as any,
      });
    } catch (error) {
      console.error('Trace failed:', error);
      setData(null);
      setSummary(null);
      setErrorMsg('Blockstream live lookup failed for that address or was rate-limited.');
    } finally {
      setLoading(false);
    }
  };

  const counterpartyBars = useMemo(() => {
    if (!data?.edges?.length) return [];
    const rootAddr = data.nodes[0]?.id;
    const agg = new Map<string, { label: string; btc: number; direction: 'in' | 'out' }>();

    for (const edge of data.edges as any[]) {
      const peer = edge.source === rootAddr ? edge.target : edge.source;
      if (!peer) continue;
      const valBtc = (Number(edge.amount) || 0) / 1e8;
      const existing = agg.get(peer) || {
        label: osintUtils.maskAddress(peer),
        btc: 0,
        direction: edge.direction === 'out' ? 'out' : 'in',
      };
      existing.btc += valBtc;
      agg.set(peer, existing);
    }

    return Array.from(agg.values())
      .sort((a, b) => b.btc - a.btc)
      .slice(0, 8)
      .map((item) => ({
        ...item,
        btc: Number(item.btc.toFixed(5)),
      }));
  }, [data]);

  return (
    <div className="space-y-6 flex flex-col min-h-[680px] p-2">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 px-2">
        <div className="flex flex-1 flex-wrap items-center gap-2 bg-black/40 border border-white/10 p-2 rounded-2xl backdrop-blur-md">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 size-4" />
            <input
              type="text"
              placeholder="Enter Bitcoin Address (1..., 3..., bc1...) to trace..."
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') startTrace();
              }}
              className="w-full bg-transparent border-none focus:ring-0 outline-none text-white font-mono text-sm pl-12 py-3"
            />
          </div>

          <div className="flex items-center rounded-xl border border-white/10 bg-black/60 p-1">
            {([1, 2] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setHopDepth(d)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-colors ${
                  hopDepth === d ? 'bg-gold text-black' : 'text-gray-400 hover:text-white'
                }`}
              >
                {d}-Hop
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => startTrace(SAMPLE_BTC_ADDRESS)}
            className="hidden sm:inline-flex px-3 py-2 rounded-xl border border-gold/20 text-[10px] font-bold uppercase text-gold hover:bg-gold/10 transition-colors"
          >
            Sample BTC
          </button>
          <button
            onClick={() => startTrace()}
            disabled={loading}
            className="px-6 py-3 bg-gold text-black font-black uppercase tracking-widest text-[10px] rounded-xl hover:bg-white transition-all shadow-[0_0_20px_rgba(214,179,93,0.3)] disabled:opacity-50"
          >
            {loading ? 'TRACING...' : 'START_TRACE'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mx-2 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-mono">
          {errorMsg}
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-2">
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[9px] font-bold uppercase text-gray-500">Confirmed TXs</div>
            <div className="text-base font-black text-white font-mono">
              {summary.txCount.toLocaleString()}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[9px] font-bold uppercase text-gray-500">Total Received</div>
            <div className="text-base font-black text-emerald-400 font-mono">
              {summary.fundedBtc.toFixed(4)} BTC
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[9px] font-bold uppercase text-gray-500">Total Sent</div>
            <div className="text-base font-black text-rose-400 font-mono">
              {summary.spentBtc.toFixed(4)} BTC
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[9px] font-bold uppercase text-gray-500">Current Balance</div>
            <div className="text-base font-black text-gold font-mono">
              {summary.balanceBtc.toFixed(4)} BTC
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-[480px]">
        <div className="lg:col-span-8 relative rounded-[2.5rem] overflow-hidden border border-white/5 bg-black/40 backdrop-blur-xl min-h-[460px]">
          <NeoGalaxyCanvas
            nodes={data?.nodes || []}
            edges={data?.edges || []}
            onNodeClick={(nodeId) => {
              if (nodeId && nodeId !== data?.nodes?.[0]?.id) {
                startTrace(nodeId);
              }
            }}
          />

          <div className="absolute top-6 left-6 flex items-center space-x-2 bg-black/80 border border-white/10 px-4 py-2 rounded-full backdrop-blur-xl z-20">
            <div
              className={`size-2 rounded-full ${loading ? 'bg-gold animate-ping' : 'bg-emerald-500'}`}
            />
            <span className="text-[9px] font-black text-white uppercase tracking-[0.2em]">
              BLOCKSTREAM_LIVE: {loading ? 'SYNCING' : data ? `${data.nodes.length} NODES (${hopDepth}-HOP)` : 'READY'}
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4 overflow-hidden">
          {counterpartyBars.length > 0 && (
            <HubChartFrame
              title="TOP COUNTERPARTY FLOWS"
              subtitle="Aggregate BTC across traced hops"
              height={180}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={counterpartyBars}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={HUB_CHART_COLORS.grid} horizontal={false} />
                  <XAxis type="number" {...HUB_AXIS_STYLE} />
                  <YAxis type="category" dataKey="label" width={94} interval={0} {...HUB_AXIS_STYLE} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,215,0,0.05)' }}
                    content={<HubTooltip formatValue={(val) => `${val} BTC`} />}
                  />
                  <Bar dataKey="btc" name="Volume BTC" radius={[0, 4, 4, 0]}>
                    {counterpartyBars.map((entry, idx) => (
                      <Cell
                        key={`${entry.label}-${idx}`}
                        fill={
                          entry.direction === 'out'
                            ? HUB_CHART_COLORS.rose
                            : HUB_CHART_COLORS.sky
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </HubChartFrame>
          )}

          <HubCard
            title="UTXO Flow Ledger"
            resourceId="TRACE_LEDGER"
            dataSource="Blockstream UTXO"
            dataSourceUrl="https://blockstream.info"
            className="flex-1 overflow-hidden flex flex-col max-h-[420px]"
          >
            <div className="space-y-3 overflow-y-auto flex-1 pr-2 custom-scrollbar">
              {data && data.edges.length > 0 ? (
                data.edges.map((edge: any, i: number) => (
                  <motion.div
                    initial={{ x: 20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.04, 0.4) }}
                    key={`${edge.txid}-${i}`}
                    className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-gold/30 transition-all"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span
                        className={`text-[9px] font-black uppercase tracking-widest ${
                          edge.direction === 'out' ? 'text-rose-400' : 'text-sky-400'
                        }`}
                      >
                        {edge.direction === 'out' ? 'OUTFLOW' : 'INFLOW'} · HOP_{edge.hop || 1}
                      </span>
                      <span className="text-[10px] font-mono text-gold font-bold">
                        {((Number(edge.amount) || 0) / 1e8).toFixed(5)} BTC
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-white font-mono">
                        {osintUtils.maskAddress(edge.source)}
                      </span>
                      <ArrowRight className="size-3 text-gold/40 shrink-0" />
                      <span className="text-[10px] text-white font-mono">
                        {osintUtils.maskAddress(edge.target)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[9px] font-mono text-gray-400">
                      {edge.txid && (
                        <a
                          href={`https://mempool.space/tx/${edge.txid}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:text-gold"
                        >
                          <span>tx: {edge.txid.slice(0, 10)}...</span>
                          <ExternalLink className="size-2.5" />
                        </a>
                      )}
                      {edge.blockTime && (
                        <span className="inline-flex items-center gap-1 text-gray-500">
                          <Clock className="size-2.5" />
                          {edge.blockTime.slice(0, 16).replace('T', ' ')}Z
                        </span>
                      )}
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center opacity-20 text-center py-20">
                  <Terminal className="size-12 mb-4" />
                  <p className="text-[8px] font-black uppercase tracking-widest">
                    No Active Ledger Stream
                  </p>
                </div>
              )}
            </div>
          </HubCard>
        </div>
      </div>
    </div>
  );
};

export default TransactionTracer;
