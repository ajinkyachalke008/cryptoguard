import { NextRequest, NextResponse } from 'next/server';

const COINGECKO_BASE = 'https://api.coingecko.com/api/v3';
const SAFE_ID_LIST_RE = /^[a-z0-9,-]+$/i;
const SAFE_COIN_ID_RE = /^[a-z0-9-]+$/i;

interface StaleCacheEntry {
  fetchedAt: number;
  freshUntil: number;
  payload: unknown;
}

const cgServerCache = new Map<string, StaleCacheEntry>();
const MAX_STALE_MS = 15 * 60 * 1000;

async function fetchCoinGeckoCached(url: string, freshTtlSec: number) {
  const now = Date.now();
  const cached = cgServerCache.get(url);
  if (cached && cached.freshUntil > now) {
    return { data: cached.payload, status: 200 };
  }

  const key = process.env.HUB_COINGECKO_API_KEY || process.env.NEXT_PUBLIC_COINGECKO_API_KEY || '';
  const headers: Record<string, string> = key ? { 'x-cg-demo-api-key': key } : {};

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {
      headers,
      signal: controller.signal,
      next: { revalidate: freshTtlSec },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const payload = await res.json();
      cgServerCache.set(url, {
        fetchedAt: now,
        freshUntil: now + freshTtlSec * 1000,
        payload,
      });
      return { data: payload, status: 200 };
    }

    // Serve recent cached snapshot on CoinGecko 429 bursts rather than breaking UI
    if (res.status === 429 && cached && now - cached.fetchedAt < MAX_STALE_MS) {
      return { data: cached.payload, status: 200 };
    }

    return { data: { error: `CoinGecko HTTP ${res.status}` }, status: res.status };
  } catch (err) {
    if (cached && now - cached.fetchedAt < MAX_STALE_MS) {
      return { data: cached.payload, status: 200 };
    }
    console.error('CoinGecko proxy error:', err);
    return { data: { error: 'CoinGecko upstream unreachable' }, status: 502 };
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type');

  if (type === 'prices') {
    const ids = searchParams.get('ids') || 'bitcoin';
    const vs = searchParams.get('vs') || 'usd';
    if (!SAFE_ID_LIST_RE.test(ids) || !SAFE_COIN_ID_RE.test(vs)) {
      return NextResponse.json({ error: 'Invalid query parameters' }, { status: 400 });
    }
    const url = `${COINGECKO_BASE}/simple/price?ids=${ids}&vs_currencies=${vs}&include_24hr_change=true&include_market_cap=true`;
    const result = await fetchCoinGeckoCached(url, 30);
    return NextResponse.json(result.data, { status: result.status });
  }

  if (type === 'global') {
    const result = await fetchCoinGeckoCached(`${COINGECKO_BASE}/global`, 60);
    return NextResponse.json(result.data, { status: result.status });
  }

  if (type === 'markets') {
    const rawLimit = Number(searchParams.get('limit') || 50);
    const limit = Math.max(1, Math.min(100, Number.isFinite(rawLimit) ? rawLimit : 50));
    const sparkline = searchParams.get('sparkline') === 'true';
    const url = `${COINGECKO_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=${sparkline}`;
    const result = await fetchCoinGeckoCached(url, 60);
    return NextResponse.json(result.data, { status: result.status });
  }

  if (type === 'chart') {
    const id = searchParams.get('id') || 'bitcoin';
    const rawDays = Number(searchParams.get('days') || 7);
    const allowedDays = [1, 7, 30, 90].includes(rawDays) ? rawDays : 7;
    if (!SAFE_COIN_ID_RE.test(id)) {
      return NextResponse.json({ error: 'Invalid coin id' }, { status: 400 });
    }
    const url = `${COINGECKO_BASE}/coins/${id}/market_chart?vs_currency=usd&days=${allowedDays}`;
    const result = await fetchCoinGeckoCached(url, 600);
    return NextResponse.json(result.data, { status: result.status });
  }

  return NextResponse.json({ error: 'Unsupported CoinGecko endpoint type' }, { status: 400 });
}
