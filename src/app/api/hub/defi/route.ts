import { NextResponse } from 'next/server';

export const revalidate = 300;

export async function GET() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const [protocolsRes, histRes] = await Promise.allSettled([
      fetch('https://api.llama.fi/protocols', {
        signal: controller.signal,
        next: { revalidate: 300 },
      }),
      fetch('https://api.llama.fi/v2/historicalChainTvl', {
        signal: controller.signal,
        next: { revalidate: 300 },
      }),
    ]);
    clearTimeout(timeoutId);

    if (protocolsRes.status !== 'fulfilled' || !protocolsRes.value.ok) {
      return NextResponse.json(
        { error: 'DeFiLlama protocols upstream unavailable' },
        { status: 502 }
      );
    }

    const raw: any[] = await protocolsRes.value.json();
    const active = (Array.isArray(raw) ? raw : [])
      .filter((p) => Number(p?.tvl) > 0 && p?.category !== 'CEX')
      .sort((a, b) => (Number(b.tvl) || 0) - (Number(a.tvl) || 0));

    const sectorMap = new Map<string, number>();
    const chainMap = new Map<string, number>();
    let totalTvl = 0;
    let totalChainTvl = 0;

    for (const p of active) {
      const tvl = Number(p?.tvl) || 0;
      totalTvl += tvl;
      const cat = String(p?.category || 'Other');
      sectorMap.set(cat, (sectorMap.get(cat) || 0) + tvl);

      const chainTvls = p?.chainTvls;
      if (chainTvls && typeof chainTvls === 'object') {
        for (const [chainName, chainVal] of Object.entries(chainTvls)) {
          if (chainName.includes('-') || chainName === 'borrowed' || chainName === 'staking') {
            continue;
          }
          const val = Number(chainVal) || 0;
          if (val > 0) {
            chainMap.set(chainName, (chainMap.get(chainName) || 0) + val);
            totalChainTvl += val;
          }
        }
      }
    }

    const sortedSectors = Array.from(sectorMap.entries()).sort((a, b) => b[1] - a[1]);
    const sortedChains = Array.from(chainMap.entries()).sort((a, b) => b[1] - a[1]);
    const topSec = sortedSectors[0];
    const topCh = sortedChains[0];

    let histTvl90d: Array<{ dateLabel: string; tvlBn: number }> = [];
    if (histRes.status === 'fulfilled' && histRes.value.ok) {
      const histRaw: Array<{ date: number; tvl: number }> = await histRes.value.json();
      if (Array.isArray(histRaw)) {
        histTvl90d = histRaw.slice(-90).map((pt) => ({
          dateLabel: new Date(Number(pt.date) * 1000).toISOString().slice(5, 10),
          tvlBn: Number(((Number(pt.tvl) || 0) / 1e9).toFixed(2)),
        }));
      }
    }

    const topChains = sortedChains.slice(0, 10).map(([name, val]) => ({
      name,
      tvlBn: Number((val / 1e9).toFixed(2)),
    }));

    const topSectors = sortedSectors.slice(0, 6).map(([name, val]) => ({
      name,
      tvlBn: Number((val / 1e9).toFixed(2)),
      share: totalTvl > 0 ? Number(((val / totalTvl) * 100).toFixed(1)) : 0,
    }));

    const protocols = active.slice(0, 120).map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      logo: p.logo,
      symbol: p.symbol,
      category: p.category,
      tvl: Number(p.tvl) || 0,
      change_1d: typeof p.change_1d === 'number' ? p.change_1d : null,
      chains: Array.isArray(p.chains) ? p.chains.slice(0, 4) : [],
    }));

    return NextResponse.json({
      summary: {
        totalCount: active.length,
        totalTvl,
        topSector: topSec
          ? { name: topSec[0].toUpperCase(), share: totalTvl > 0 ? (topSec[1] / totalTvl) * 100 : 0 }
          : { name: '—', share: 0 },
        topChain: topCh
          ? {
              name: topCh[0].toUpperCase(),
              share: totalChainTvl > 0 ? (topCh[1] / totalChainTvl) * 100 : 0,
            }
          : { name: '—', share: 0 },
        categories: ['ALL', ...sortedSectors.slice(0, 6).map(([name]) => name)],
      },
      histTvl90d,
      topChains,
      topSectors,
      protocols,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('DeFi proxy error:', error);
    return NextResponse.json({ error: 'Failed to aggregate live DeFiLlama data' }, { status: 502 });
  }
}
