// src/hub/services/dexScreener.service.ts
import { hubFetch } from './hub.fetcher';

const BASE = 'https://api.dexscreener.com/latest';

export type DexOhlcvInterval = '15m' | '1h' | '4h';

export interface PoolOhlcvPoint {
  timestamp: number;
  timeLabel: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volumeUsd: number;
}

const GECKOTERMINAL_NET_MAP: Record<string, string> = {
  ethereum: 'eth',
  polygon: 'polygon_pos',
  bsc: 'bsc',
  base: 'base',
  arbitrum: 'arbitrum',
  optimism: 'optimism',
  avalanche: 'avax',
  solana: 'solana',
};

export const DexScreenerService = {
  async search(query: string) {
    const res = await hubFetch<{ pairs?: any[] }>(
      `${BASE}/dex/search?q=${encodeURIComponent(query)}`
    );
    return Array.isArray(res?.pairs) ? res.pairs : [];
  },

  async getTokenPairs(addresses: string | string[]) {
    const addr = Array.isArray(addresses) ? addresses.join(',') : addresses;
    const res = await hubFetch<{ pairs?: any[] }>(`${BASE}/dex/tokens/${addr}`);
    return Array.isArray(res?.pairs) ? res.pairs : [];
  },

  async getPair(chainId: string, pairAddress: string) {
    const res = await hubFetch<{ pair?: any }>(
      `${BASE}/dex/pairs/${chainId}/${pairAddress}`
    );
    return res?.pair || null;
  },

  /**
   * Fetches active boosted tokens from DexScreener and resolves their highest-liquidity pairs.
   */
  async getTrendingPairs(limit = 10) {
    const boosts = await hubFetch<Array<{ tokenAddress?: string }>>(
      'https://api.dexscreener.com/token-boosts/top/v1',
      { cacheTtlSec: 60 }
    );
    const uniqueAddresses = Array.from(
      new Set(
        (Array.isArray(boosts) ? boosts : [])
          .map((item) => item?.tokenAddress)
          .filter((addr): addr is string => Boolean(addr))
      )
    ).slice(0, 8);

    if (uniqueAddresses.length === 0) return [];

    const pairs = await this.getTokenPairs(uniqueAddresses);
    const bestByToken = new Map<string, any>();
    for (const pair of pairs) {
      const addr = pair?.baseToken?.address?.toLowerCase();
      if (!addr) continue;
      const existing = bestByToken.get(addr);
      if (!existing || (pair?.liquidity?.usd || 0) > (existing?.liquidity?.usd || 0)) {
        bestByToken.set(addr, pair);
      }
    }
    return Array.from(bestByToken.values()).slice(0, limit);
  },

  /**
   * Fetches live OHLCV candles + volume for a DEX pool from GeckoTerminal across 15m, 1h, or 4h bars.
   */
  async getPoolOhlcv(
    chainId: string,
    pairAddress: string,
    limit = 24,
    interval: DexOhlcvInterval = '1h'
  ): Promise<PoolOhlcvPoint[] | null> {
    const net = GECKOTERMINAL_NET_MAP[chainId.toLowerCase()];
    if (!net || !pairAddress) return null;

    const timeframePath = interval === '15m' ? 'minute' : 'hour';
    const aggregate = interval === '15m' ? 15 : interval === '4h' ? 4 : 1;

    try {
      const url = `https://api.geckoterminal.com/api/v2/networks/${encodeURIComponent(net)}/pools/${encodeURIComponent(pairAddress)}/ohlcv/${timeframePath}?aggregate=${aggregate}&limit=${limit}`;
      const res = await hubFetch<any>(url, { cacheTtlSec: 120 }, 1);
      const list: Array<[number, number, number, number, number, number]> =
        res?.data?.attributes?.ohlcv_list;

      if (!Array.isArray(list) || list.length === 0) return null;

      return [...list]
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map(([ts, o, h, l, c, v]) => {
          const d = new Date(Number(ts) * 1000);
          return {
            timestamp: Number(ts),
            timeLabel:
              interval === '4h'
                ? `${d.toISOString().slice(5, 10)} ${d.toISOString().slice(11, 13)}h`
                : d.toISOString().slice(11, 16),
            open: Number(o),
            high: Number(h),
            low: Number(l),
            close: Number(c),
            volumeUsd: Number(v) || 0,
          };
        });
    } catch (error) {
      console.warn(`GeckoTerminal OHLCV unavailable for ${chainId}/${pairAddress}:`, error);
      return null;
    }
  },

  analyzeRisk(pair: any) {
    const buys = Number(pair?.txns?.h24?.buys) || 0;
    const sells = Number(pair?.txns?.h24?.sells) || 0;
    const sellRatio = sells / (buys || 1);
    const liq = Number(pair?.liquidity?.usd) || 0;
    const vol = Number(pair?.volume?.h24) || 0;
    const change24h = Number(pair?.priceChange?.h24) || 0;

    const flags: string[] = [];
    if (liq < 10000) flags.push('Low Liquidity');
    if (sellRatio > 3 && sells > 10) flags.push('High Sell Pressure');
    if (change24h < -30) flags.push('Major Dump');
    if (liq > 0 && vol > liq * 10) flags.push('Suspicious Volume');

    return {
      flags,
      lowLiquidity: liq < 10000,
      highSellPressure: sellRatio > 3 && sells > 10,
      priceDown: change24h < 0,
      suspiciousVolume: liq > 0 && vol > liq * 10,
    };
  },
};
