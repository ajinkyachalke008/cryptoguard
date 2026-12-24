// src/hub/services/alternativeMe.service.ts
import { HUB_CACHE_TTL } from '../hub.constants';
import { hubFetch } from './hub.fetcher';

export const AlternativeMeService = {
  async getFearGreed(limit = 7) {
    try {
      const safeLimit = Math.max(1, Math.min(90, Math.round(limit)));
      const data = await hubFetch<any>(`https://api.alternative.me/fng/?limit=${safeLimit}`, {
        cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS,
      });
      return Array.isArray(data?.data) ? data.data : [];
    } catch (error) {
      console.error('Failed to fetch Fear & Greed index:', error);
      return [];
    }
  },
};
