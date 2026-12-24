// src/hub/services/defiLlama.service.ts
import { HUB_CACHE_TTL } from '../hub.constants';
import { hubFetch } from './hub.fetcher';

const BASE = 'https://api.llama.fi';

export interface ProtocolTvlPoint {
  dateLabel: string;
  tvlBn: number;
}

export const DeFiLlamaService = {
  async getProtocols() {
    return hubFetch<any[]>(`${BASE}/protocols`, { cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS });
  },

  async getProtocol(slug: string) {
    return hubFetch<any>(`${BASE}/protocol/${encodeURIComponent(slug)}`, {
      cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS,
    });
  },

  /**
   * Returns ascending daily historical TVL points (USD billions) for a given protocol slug.
   */
  async getProtocolTvlHistory(slug: string, days = 90): Promise<ProtocolTvlPoint[]> {
    const data = await this.getProtocol(slug);
    const list: Array<{ date: number; totalLiquidityUSD: number }> = Array.isArray(data?.tvl)
      ? data.tvl
      : [];
    if (list.length === 0) return [];

    return list.slice(-days).map((pt) => ({
      dateLabel: new Date(Number(pt.date) * 1000).toISOString().slice(5, 10),
      tvlBn: Number(((Number(pt.totalLiquidityUSD) || 0) / 1e9).toFixed(3)),
    }));
  },

  async getChainTVL(chain = 'ethereum') {
    return hubFetch<any[]>(`${BASE}/v2/historicalChainTvl/${chain}`, {
      cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS,
    });
  },

  async getYieldPools() {
    return hubFetch<{ data: any[] }>('https://yields.llama.fi/pools', {
      cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS,
    });
  },

  async getStablecoins() {
    return hubFetch<any>(`${BASE}/stablecoins`, { cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS });
  },

  async getBridges() {
    return hubFetch<any>(`${BASE}/bridges`, { cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS });
  },

  async getDexOverview() {
    return hubFetch<any>(`${BASE}/dexs/overview`, { cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS });
  },
};
