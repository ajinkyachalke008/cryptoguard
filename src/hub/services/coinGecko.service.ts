// src/hub/services/coinGecko.service.ts
import { HUB_CACHE_TTL } from '../hub.constants';
import { hubFetch } from './hub.fetcher';

const BASE = 'https://api.coingecko.com/api/v3';

export const CoinGeckoService = {
  get HEADERS() {
    const key = process.env.NEXT_PUBLIC_COINGECKO_API_KEY || process.env.HUB_COINGECKO_API_KEY || '';
    return key ? { 'x-cg-demo-api-key': key } : undefined;
  },

  async fetch(path: string, cacheTtlSec: number = HUB_CACHE_TTL.PRICES) {
    try {
      const headers = this.HEADERS;
      return await hubFetch<any>(
        `${BASE}${path}`,
        headers ? { headers, cacheTtlSec } : { cacheTtlSec }
      );
    } catch (error) {
      console.warn(`CoinGecko fetch failed for ${path}:`, error);
      return null;
    }
  },

  async fetchProxy(proxyQuery: string, cacheTtlSec: number) {
    try {
      return await hubFetch<any>(`/api/hub/coingecko?${proxyQuery}`, { cacheTtlSec }, 1);
    } catch {
      return null;
    }
  },

  async getPrices(ids: string[], vs = 'usd') {
    if (typeof window !== 'undefined') {
      const proxied = await this.fetchProxy(
        `type=prices&ids=${encodeURIComponent(ids.join(','))}&vs=${encodeURIComponent(vs)}`,
        HUB_CACHE_TTL.PRICES
      );
      if (proxied) return proxied;
    }
    return this.fetch(
      `/simple/price?ids=${ids.join(',')}&vs_currencies=${vs}&include_24hr_change=true&include_market_cap=true`,
      HUB_CACHE_TTL.PRICES
    );
  },

  async getTopMarkets(limit = 100, sparkline = false) {
    if (typeof window !== 'undefined') {
      const proxied = await this.fetchProxy(
        `type=markets&limit=${limit}&sparkline=${sparkline}`,
        60
      );
      if (Array.isArray(proxied)) return proxied;
    }
    const data = await this.fetch(
      `/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=${sparkline}`,
      60
    );
    return Array.isArray(data) ? data : [];
  },

  async getChart(coinId: string, days = 30) {
    if (typeof window !== 'undefined') {
      const proxied = await this.fetchProxy(
        `type=chart&id=${encodeURIComponent(coinId)}&days=${days}`,
        600
      );
      if (proxied) return proxied;
    }
    return this.fetch(`/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`, 600);
  },

  async getCoinDetail(coinId: string) {
    return this.fetch(
      `/coins/${coinId}?localization=false&tickers=false&community_data=true&developer_data=false`,
      HUB_CACHE_TTL.PROTOCOLS
    );
  },

  async getGlobalData() {
    if (typeof window !== 'undefined') {
      const proxied = await this.fetchProxy('type=global', 60);
      if (proxied) return proxied;
    }
    return this.fetch('/global', 60);
  },
};
