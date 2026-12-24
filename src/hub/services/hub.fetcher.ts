// src/hub/services/hub.fetcher.ts

export class HubAPIError extends Error {
  constructor(
    public status: number,
    public url: string,
    public body: string
  ) {
    super(`API ${status} at ${url}: ${body}`);
  }
}

export interface HubFetchOptions extends RequestInit {
  /** Optional client/server in-memory cache TTL in seconds for GET requests. */
  cacheTtlSec?: number;
  /** Per-attempt request abort timeout in milliseconds (default 6000ms). */
  timeoutMs?: number;
}

interface CacheEntry {
  expiresAt: number;
  data: unknown;
}

const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const MAX_CACHE_ENTRIES = 250;

export function clearHubCache(): void {
  responseCache.clear();
  inFlightRequests.clear();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function setCacheEntry(key: string, data: unknown, ttlSec: number): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, {
    expiresAt: Date.now() + ttlSec * 1000,
    data,
  });
}

export async function hubFetch<T>(
  url: string,
  options: HubFetchOptions = {},
  retries = 2,
  parseJson = true
): Promise<T> {
  const { cacheTtlSec = 0, timeoutMs = 6000, ...fetchOptions } = options;
  const method = (fetchOptions.method || 'GET').toUpperCase();
  const isCacheableGet = method === 'GET';
  const cacheKey = `${parseJson ? 'json' : 'text'}:${url}`;

  if (isCacheableGet && cacheTtlSec > 0) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    if (cached) {
      responseCache.delete(cacheKey);
    }
  }

  if (isCacheableGet) {
    const existingFlight = inFlightRequests.get(cacheKey);
    if (existingFlight) {
      return existingFlight as Promise<T>;
    }
  }

  const execute = async (): Promise<T> => {
    const attempts = Math.max(1, retries);
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        const res = await fetch(url, {
          ...fetchOptions,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (res.status === 429) {
          if (attempt === attempts - 1) {
            throw new HubAPIError(res.status, url, await res.text());
          }
          const delay = Math.min(3000, Math.pow(2, attempt) * 600);
          await sleep(delay);
          continue;
        }

        if (!res.ok) {
          throw new HubAPIError(res.status, url, await res.text());
        }

        const payload = parseJson ? ((await res.json()) as T) : ((await res.text()) as unknown as T);
        if (isCacheableGet && cacheTtlSec > 0) {
          setCacheEntry(cacheKey, payload, cacheTtlSec);
        }
        return payload;
      } catch (err) {
        if (attempt === attempts - 1) throw err;
        await sleep(350 * (attempt + 1));
      }
    }
    throw new Error(`hubFetch failed after ${attempts} attempts: ${url}`);
  };

  if (!isCacheableGet) {
    return execute();
  }

  const promise = execute().finally(() => {
    inFlightRequests.delete(cacheKey);
  });
  inFlightRequests.set(cacheKey, promise);
  return promise;
}
