// src/hub/features/F11_ChainAnalysis/components/GasTracker.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Gauge } from 'lucide-react';
import { HubCard } from '../../../shared/HubCard';
import { BlockchainService, GasQuote } from '../../../services/blockchain.service';

interface GasRow {
  name: string;
  color: string;
  quote: GasQuote | null;
}

const GasTracker: React.FC = () => {
  const [gasData, setGasData] = useState<GasRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchGas = useCallback(async () => {
    try {
      const [eth, btc, pol, base, sol, arb] = await Promise.all([
        BlockchainService.getEvmGas('eth'),
        BlockchainService.getBtcGas(),
        BlockchainService.getEvmGas('polygon'),
        BlockchainService.getEvmGas('base'),
        BlockchainService.getSolanaGas(),
        BlockchainService.getEvmGas('arbitrum'),
      ]);

      setGasData([
        { name: 'Ethereum', color: 'text-blue-400', quote: eth },
        { name: 'Bitcoin', color: 'text-orange-400', quote: btc },
        { name: 'Polygon', color: 'text-purple-400', quote: pol },
        { name: 'Base', color: 'text-blue-500', quote: base },
        { name: 'Solana', color: 'text-emerald-400', quote: sol },
        { name: 'Arbitrum', color: 'text-cyan-400', quote: arb },
      ]);
    } catch (error) {
      console.error('Gas fetch failed:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGas();
    const interval = setInterval(fetchGas, 30000);
    return () => clearInterval(interval);
  }, [fetchGas]);

  if (loading && gasData.length === 0) {
    return <div className="h-40 animate-pulse bg-white/5 rounded-3xl border border-white/10" />;
  }

  const liveCount = gasData.filter((row) => row.quote !== null).length;

  return (
    <HubCard
      title="GLOBAL FEE &amp; CONGESTION MATRIX"
      icon={<Gauge className="text-gold size-4 animate-pulse" />}
      resourceId="F11_CHAIN"
      dataSource="Public RPC & Mempool.space"
      dataSourceUrl="https://mempool.space"
      className="bg-black/60 border-gold/20 relative"
    >
      <div className="flex items-center justify-end space-x-2 mb-3">
        <div
          className={`size-1.5 rounded-full ${
            liveCount === gasData.length
              ? 'bg-emerald-500 animate-pulse'
              : liveCount > 0
                ? 'bg-amber-400'
                : 'bg-red-500'
          }`}
        />
        <span
          className={`text-[8px] font-black uppercase tracking-widest ${
            liveCount === gasData.length
              ? 'text-emerald-500'
              : liveCount > 0
                ? 'text-amber-400'
                : 'text-red-400'
          }`}
        >
          {liveCount}/{gasData.length} LIVE_FEEDS_SYNCED
        </span>
      </div>

      <div className="overflow-x-auto no-scrollbar pt-1">
        <div className="min-w-[800px] grid grid-cols-7 gap-1">
          <div className="p-2" />
          <div className="p-2 text-[9px] font-black text-gray-500 uppercase text-center border-b border-white/5">
            FEE_PRESSURE
          </div>
          <div className="p-2 text-[9px] font-black text-gray-500 uppercase text-center border-b border-white/5">
            SLOW_PRIO
          </div>
          <div className="p-2 text-[9px] font-black text-gray-500 uppercase text-center border-b border-white/5">
            AVG_PRIO
          </div>
          <div className="p-2 text-[9px] font-black text-gray-500 uppercase text-center border-b border-white/5">
            FAST_PRIO
          </div>
          <div className="p-2 text-[9px] font-black text-gray-500 uppercase text-center border-b border-white/5">
            UNIT
          </div>
          <div className="p-2 text-[9px] font-black text-gray-500 uppercase text-center border-b border-white/5">
            INTENSITY
          </div>

          {gasData.map(({ name, color, quote }) => {
            const load = quote?.load ?? 0;
            const formatFee = (v: number | undefined) => {
              if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
              if (v < 0.001) return v.toFixed(6);
              if (v < 1) return v.toFixed(4);
              return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
            };

            return (
              <React.Fragment key={name}>
                <div className="p-3 flex items-center space-x-2 border-r border-white/5">
                  <span className={`text-[10px] font-black uppercase tracking-tighter ${color}`}>
                    {name.slice(0, 3)}
                  </span>
                  <span className="text-[8px] text-gray-500 hidden sm:inline">
                    {quote ? '' : 'OFFLINE'}
                  </span>
                </div>

                <div className="p-3 flex items-center justify-center">
                  <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${load}%` }}
                      className={`h-full ${
                        !quote
                          ? 'bg-gray-600'
                          : load > 70
                            ? 'bg-red-500'
                            : load > 40
                              ? 'bg-gold'
                              : 'bg-emerald-500'
                      }`}
                    />
                  </div>
                </div>

                <div className="p-3 text-center bg-emerald-500/5 border-x border-white/5">
                  <span className="text-[10px] font-mono text-emerald-400">
                    {formatFee(quote?.low)}
                  </span>
                </div>
                <div className="p-3 text-center bg-gold/5">
                  <span className="text-[10px] font-mono text-gold">
                    {formatFee(quote?.average)}
                  </span>
                </div>
                <div className="p-3 text-center bg-red-500/5 border-x border-white/5">
                  <span className="text-[10px] font-mono text-red-400">
                    {formatFee(quote?.high)}
                  </span>
                </div>

                <div className="p-3 text-center">
                  <span className="text-[8px] font-bold text-gray-500 uppercase">
                    {quote?.unit || '—'}
                  </span>
                </div>

                <div className="p-3 text-center">
                  {quote ? (
                    <span
                      className={`text-[8px] font-black py-0.5 px-1.5 rounded border ${
                        load > 70
                          ? 'border-red-500/30 text-red-500 bg-red-500/10'
                          : load > 40
                            ? 'border-gold/30 text-gold bg-gold/10'
                            : 'border-emerald-500/30 text-emerald-500 bg-emerald-500/10'
                      }`}
                    >
                      {load > 70 ? 'CRITICAL' : load > 40 ? 'ELEVATED' : 'LOW'}
                    </span>
                  ) : (
                    <span className="text-[8px] font-black py-0.5 px-1.5 rounded border border-gray-600 text-gray-400 bg-white/5">
                      UNAVAILABLE
                    </span>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </HubCard>
  );
};

export default GasTracker;
