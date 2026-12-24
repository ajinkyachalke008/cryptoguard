// src/hub/services/blockchain.service.ts
import { HUB_CACHE_TTL } from '../hub.constants';
import { hubFetch } from './hub.fetcher';

export interface ChainStats {
  chain: string;
  slug: string;
  tps: number;
  mempoolTps: number;
  transactions24h: number;
  mempoolTransactions: number;
  gasPriceUsd: number | null;
  hodlingAddresses: number | null;
  bestBlockHeight: number;
  difficulty: number;
  marketCap: number;
  status: 'OPTIMAL' | 'DEGRADED' | 'CONGESTED' | 'UNAVAILABLE';
  healthScore: number;
  error?: string;
}

export interface GasQuote {
  low: number;
  average: number;
  high: number;
  unit: string;
  load: number;
  source: string;
}

const BLOCKCHAIR_SLUGS: Record<string, string> = {
  bitcoin: 'bitcoin',
  ethereum: 'ethereum',
  litecoin: 'litecoin',
  dogecoin: 'dogecoin',
  'bitcoin-cash': 'bitcoin-cash',
  dash: 'dash',
};

const CHAIN_DISPLAY_NAMES: Record<string, string> = {
  bitcoin: 'BITCOIN',
  ethereum: 'ETHEREUM',
  litecoin: 'LITECOIN',
  dogecoin: 'DOGECOIN',
  'bitcoin-cash': 'BITCOIN CASH',
  dash: 'DASH',
};

const PUBLIC_EVM_RPCS: Record<'eth' | 'polygon' | 'base' | 'arbitrum', string[]> = {
  eth: ['https://ethereum-rpc.publicnode.com', 'https://cloudflare-eth.com'],
  polygon: ['https://polygon-bor-rpc.publicnode.com', 'https://polygon-rpc.com'],
  base: ['https://base-rpc.publicnode.com', 'https://mainnet.base.org', 'https://1rpc.io/base'],
  arbitrum: ['https://arb1.arbitrum.io/rpc', 'https://arbitrum-one-rpc.publicnode.com'],
};

const SOLANA_RPCS = [
  'https://solana-rpc.publicnode.com',
  'https://api.mainnet-beta.solana.com',
];

export const BlockchainService = {
  getSupportedBlockchairChains(): string[] {
    return Object.keys(BLOCKCHAIR_SLUGS);
  },

  /**
   * Fetches live global L1 stats for a Blockchair-supported chain.
   * Returns UNAVAILABLE state cleanly without fabricating metrics.
   */
  async getChainStats(chain: string): Promise<ChainStats> {
    const key = chain.toLowerCase();
    const slug = BLOCKCHAIR_SLUGS[key];
    const displayName = CHAIN_DISPLAY_NAMES[key] || chain.toUpperCase();

    if (!slug) {
      return {
        chain: displayName,
        slug: key,
        tps: 0,
        mempoolTps: 0,
        transactions24h: 0,
        mempoolTransactions: 0,
        gasPriceUsd: null,
        hodlingAddresses: null,
        bestBlockHeight: 0,
        difficulty: 0,
        marketCap: 0,
        status: 'UNAVAILABLE',
        healthScore: 0,
        error: `Unsupported Blockchair L1 chain: ${chain}`,
      };
    }

    try {
      const data = await hubFetch<any>(`https://api.blockchair.com/${slug}/stats`, {
        cacheTtlSec: HUB_CACHE_TTL.PRICES,
      });
      const stats = data?.data;
      if (!stats) {
        throw new Error(`Invalid Blockchair stats response for ${slug}`);
      }

      const tx24h = Number(stats.transactions_24h) || 0;
      const mempoolTps = Number(stats.mempool_tps) || 0;
      const tps = tx24h > 0 ? tx24h / 86400 : mempoolTps;
      const mempool = Number(stats.mempool_transactions) || 0;
      const rawFeeUsd = stats.median_transaction_fee_usd_24h;
      const gasPriceUsd =
        typeof rawFeeUsd === 'number' && Number.isFinite(rawFeeUsd) ? rawFeeUsd : null;
      const hodlers =
        typeof stats.hodling_addresses === 'number' && stats.hodling_addresses > 0
          ? stats.hodling_addresses
          : null;

      return {
        chain: displayName,
        slug,
        tps,
        mempoolTps,
        transactions24h: tx24h,
        mempoolTransactions: mempool,
        gasPriceUsd,
        hodlingAddresses: hodlers,
        bestBlockHeight: Number(stats.best_block_height) || 0,
        difficulty: Number(stats.difficulty) || 0,
        marketCap: Number(stats.market_cap_usd) || 0,
        status: mempool > 50000 ? 'CONGESTED' : mempool > 15000 ? 'DEGRADED' : 'OPTIMAL',
        healthScore: this.calculateHealthScore(tps, mempool),
      };
    } catch (error) {
      console.error(`Failed to fetch stats for ${chain}:`, error);
      return {
        chain: displayName,
        slug,
        tps: 0,
        mempoolTps: 0,
        transactions24h: 0,
        mempoolTransactions: 0,
        gasPriceUsd: null,
        hodlingAddresses: null,
        bestBlockHeight: 0,
        difficulty: 0,
        marketCap: 0,
        status: 'UNAVAILABLE',
        healthScore: 0,
        error: 'Blockchair rate limit or upstream error',
      };
    }
  },

  calculateHealthScore(tps: number, mempool: number): number {
    let score = 80;
    if (tps > 10) score += 10;
    if (tps > 50) score += 10;
    if (mempool > 50000) score -= 35;
    else if (mempool > 15000) score -= 15;
    return Math.min(100, Math.max(0, score));
  },

  /**
   * Fetches live gas price via multi-RPC failover across public EVM JSON-RPC nodes.
   * Returns null if every RPC fails (never fabricates gas numbers).
   */
  async getEvmGas(
    network: 'eth' | 'polygon' | 'base' | 'arbitrum' = 'eth'
  ): Promise<GasQuote | null> {
    const rpcUrls = PUBLIC_EVM_RPCS[network];
    for (const rpcUrl of rpcUrls) {
      try {
        const rpcRes = await hubFetch<any>(
          rpcUrl,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_gasPrice', params: [] }),
            timeoutMs: 5000,
          },
          1
        );

        const hex = rpcRes?.result;
        if (typeof hex !== 'string') continue;

        const priceGwei = parseInt(hex, 16) / 1e9;
        if (!Number.isFinite(priceGwei)) continue;

        const scaleMax = network === 'eth' ? 50 : network === 'polygon' ? 150 : 1;
        const load = Math.min(100, Math.max(5, Math.round((priceGwei / scaleMax) * 100)));

        return {
          low: Number((priceGwei * 0.9).toFixed(4)),
          average: Number(priceGwei.toFixed(4)),
          high: Number((priceGwei * 1.25).toFixed(4)),
          unit: 'Gwei',
          load,
          source: rpcUrl.replace('https://', ''),
        };
      } catch (error) {
        console.warn(`EVM RPC failover triggered on ${network} (${rpcUrl}):`, error);
      }
    }
    return null;
  },

  async getBtcGas(): Promise<GasQuote | null> {
    try {
      const fees = await hubFetch<any>('https://mempool.space/api/v1/fees/recommended', {
        cacheTtlSec: 15,
      });
      if (typeof fees?.fastestFee !== 'number') return null;

      const load = Math.min(100, Math.max(5, Math.round((fees.fastestFee / 60) * 100)));
      return {
        low: fees.hourFee,
        average: fees.halfHourFee,
        high: fees.fastestFee,
        unit: 'sat/vB',
        load,
        source: 'mempool.space',
      };
    } catch (error) {
      console.error('Failed to fetch BTC fee recommendations:', error);
      return null;
    }
  },

  async getSolanaGas(): Promise<GasQuote | null> {
    for (const rpcUrl of SOLANA_RPCS) {
      try {
        const res = await hubFetch<any>(
          rpcUrl,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              jsonrpc: '2.0',
              id: 1,
              method: 'getRecentPrioritizationFees',
            }),
            timeoutMs: 5000,
          },
          1
        );

        const samples: Array<{ prioritizationFee: number }> = Array.isArray(res?.result)
          ? res.result
          : [];
        if (samples.length === 0) continue;

        const sorted = samples.map((s) => Number(s.prioritizationFee) || 0).sort((a, b) => a - b);
        const toSol = (microLamportsPerCu: number) =>
          Number((0.000005 + (microLamportsPerCu * 200000) / 1e15).toFixed(6));

        const low = toSol(sorted[Math.floor(sorted.length * 0.25)] || 0);
        const average = toSol(sorted[Math.floor(sorted.length * 0.5)] || 0);
        const high = toSol(sorted[Math.floor(sorted.length * 0.9)] || 0);
        const load = Math.min(
          100,
          Math.max(5, Math.round(((sorted[Math.floor(sorted.length * 0.75)] || 0) / 50000) * 100))
        );

        return {
          low,
          average,
          high,
          unit: 'SOL',
          load,
          source: rpcUrl.replace('https://', ''),
        };
      } catch (error) {
        console.warn(`Solana RPC failover triggered (${rpcUrl}):`, error);
      }
    }
    return null;
  },
};
