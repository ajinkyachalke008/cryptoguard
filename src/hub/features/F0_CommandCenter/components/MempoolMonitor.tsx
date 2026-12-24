// src/hub/features/F0_CommandCenter/components/MempoolMonitor.tsx
import React, { useEffect, useState } from 'react';
import { MempoolService } from '../../../services/mempool.service';
import { BlockstreamService } from '../../../services/blockstream.service';
import { HubBadge } from '../../../shared/HubBadge';
import { HubCard } from '../../../shared/HubCard';
import { Server, Clock, HardDrive, BarChart2, Activity, Zap } from 'lucide-react';

interface MempoolMonitorState {
  fastestFee: number | null;
  height: number | null;
  blockHash: string | null;
  diffChange: number | null;
  remainingBlocks: number | null;
  mempoolCount: number | null;
  mempoolVsize: number | null;
  totalFeeSats: number | null;
}

const MempoolMonitor: React.FC<{ btcPrice?: number }> = ({ btcPrice }) => {
  const [data, setData] = useState<MempoolMonitorState | null>(null);

  const fetchData = async () => {
    const [feesRes, heightRes, diffRes, blocksRes, mstatsRes] = await Promise.allSettled([
      MempoolService.getFees(),
      MempoolService.getBlockHeight(),
      MempoolService.getDifficulty(),
      BlockstreamService.getLatestBlock(),
      BlockstreamService.getMempoolStats(),
    ]);

    const fees = feesRes.status === 'fulfilled' ? (feesRes.value as any) : null;
    const rawHeight = heightRes.status === 'fulfilled' ? Number(heightRes.value) : NaN;
    const diff = diffRes.status === 'fulfilled' ? (diffRes.value as any) : null;
    const blocks = blocksRes.status === 'fulfilled' ? (blocksRes.value as any) : null;
    const mstats = mstatsRes.status === 'fulfilled' ? (mstatsRes.value as any) : null;

    const resolvedHeight =
      Number.isFinite(rawHeight) && rawHeight > 0
        ? rawHeight
        : blocks && Number(blocks.height) > 0
          ? Number(blocks.height)
          : null;

    setData({
      fastestFee: typeof fees?.fastestFee === 'number' ? fees.fastestFee : null,
      height: resolvedHeight,
      blockHash: blocks?.hash && blocks.hash !== '0' ? String(blocks.hash) : null,
      diffChange: typeof diff?.difficultyChange === 'number' ? diff.difficultyChange : null,
      remainingBlocks: typeof diff?.remainingBlocks === 'number' ? diff.remainingBlocks : null,
      mempoolCount: typeof mstats?.count === 'number' && mstats.count > 0 ? mstats.count : null,
      mempoolVsize: typeof mstats?.vsize === 'number' && mstats.vsize > 0 ? mstats.vsize : null,
      totalFeeSats:
        typeof mstats?.total_fee === 'number' && mstats.total_fee > 0 ? mstats.total_fee : null,
    });
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!data) return <div className="h-32 animate-pulse bg-gold/5 rounded-xl border border-gold/10" />;

  const feeBadgeVariant =
    data.fastestFee === null
      ? 'gray'
      : data.fastestFee > 50
        ? 'red'
        : data.fastestFee > 15
          ? 'gold'
          : 'green';

  return (
    <HubCard
      title="NETWORK HEALTH"
      icon={<Server className="text-gold size-4" />}
      dataSource="Mempool.space + Blockstream"
      dataSourceUrl="https://mempool.space"
    >
      <div className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-gold/5 border border-gold/10">
            <div className="flex items-center space-x-3">
              <Clock className="size-4 text-green-500" />
              <div>
                <div className="text-[10px] font-bold text-gray-500 uppercase">Priority Fee</div>
                <div className="text-sm font-black text-white">
                  {data.fastestFee !== null ? `${data.fastestFee} sat/vB` : '—'}
                </div>
              </div>
            </div>
            <HubBadge variant={feeBadgeVariant}>
              {data.fastestFee === null
                ? 'UNAVAILABLE'
                : data.fastestFee > 50
                  ? 'HIGH FEE'
                  : data.fastestFee > 15
                    ? 'ELEVATED'
                    : 'OPTIMAL'}
            </HubBadge>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-gold/5 border border-gold/10">
            <div className="flex items-center space-x-3">
              <HardDrive className="size-4 text-blue-400" />
              <div>
                <div className="text-[10px] font-bold text-gray-500 uppercase">Block Height</div>
                <div className="text-sm font-black text-white">
                  {data.height !== null ? `#${data.height.toLocaleString()}` : '—'}
                </div>
              </div>
            </div>
            <div className="text-[9px] text-gold/60 font-mono truncate max-w-[90px]">
              {data.blockHash ? `${data.blockHash.substring(0, 10)}...` : '—'}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-gold/5 border border-gold/10">
            <div className="flex items-center space-x-3">
              <Activity className="size-4 text-orange-400" />
              <div>
                <div className="text-[10px] font-bold text-gray-500 uppercase">Mempool Volume</div>
                <div className="text-sm font-black text-white">
                  {data.mempoolCount !== null ? `${data.mempoolCount.toLocaleString()} TXs` : '—'}
                </div>
              </div>
            </div>
            <div className="text-[9px] text-gray-500 font-mono">
              {data.mempoolVsize !== null ? `${(data.mempoolVsize / 1e6).toFixed(1)} MB` : '—'}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-gold/5 border border-gold/10">
            <div className="flex items-center space-x-3">
              <Zap className="size-4 text-yellow-400" />
              <div>
                <div className="text-[10px] font-bold text-gray-500 uppercase">Total Locked Fees</div>
                <div className="text-sm font-black text-white">
                  {data.totalFeeSats !== null ? `${(data.totalFeeSats / 1e8).toFixed(2)} BTC` : '—'}
                </div>
              </div>
            </div>
            <div className="text-[9px] text-gray-500 font-mono">
              {data.totalFeeSats !== null
                ? btcPrice
                  ? `~$${Math.round((data.totalFeeSats / 1e8) * btcPrice).toLocaleString()}`
                  : `${data.totalFeeSats.toLocaleString()} sats`
                : '—'}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-gold/5 border border-gold/10">
            <div className="flex items-center space-x-3">
              <BarChart2 className="size-4 text-purple-400" />
              <div>
                <div className="text-[10px] font-bold text-gray-500 uppercase">Difficulty Adj</div>
                <div className="text-sm font-black text-white">
                  {data.diffChange !== null
                    ? `${data.diffChange > 0 ? '+' : ''}${data.diffChange.toFixed(2)}%`
                    : '—'}
                </div>
              </div>
            </div>
            <div className="text-[9px] text-gray-500 font-mono">
              {data.remainingBlocks !== null
                ? `${Math.floor(data.remainingBlocks / 144)}d REMAINING`
                : '—'}
            </div>
          </div>
        </div>
      </div>
    </HubCard>
  );
};

export default MempoolMonitor;
