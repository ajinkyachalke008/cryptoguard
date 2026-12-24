import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { hubFetch, clearHubCache } from '@/hub/services/hub.fetcher';
import { BlockchainService } from '@/hub/services/blockchain.service';
import { CoinGeckoService } from '@/hub/services/coinGecko.service';
import { AlternativeMeService } from '@/hub/services/alternativeMe.service';
import { BitcoinOSINTService } from '@/hub/osint/services/blockchain/bitcoin.osint.service';
import { GoPlusService } from '@/hub/osint/services/intelligence/goplus.service';
import { DexScreenerService } from '@/hub/services/dexScreener.service';
import { DeFiLlamaService } from '@/hub/services/defiLlama.service';
import { APIHealthChecker } from '@/hub/services/apiHealthChecker';
import { MempoolService } from '@/hub/services/mempool.service';
import { osintUtils } from '@/hub/osint/osint.utils';

beforeEach(() => {
  clearHubCache();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Hub Live Data Integrity & Performance Guardrails', () => {
  it('hubFetch deduplicates concurrent GETs and serves cached responses within TTL', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      return new Response(JSON.stringify({ ok: 1 }), { status: 200 });
    });

    const [a, b] = await Promise.all([
      hubFetch<{ ok: number }>('https://example.test/data', { cacheTtlSec: 60 }),
      hubFetch<{ ok: number }>('https://example.test/data', { cacheTtlSec: 60 }),
    ]);
    expect(a.ok).toBe(1);
    expect(b.ok).toBe(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const c = await hubFetch<{ ok: number }>('https://example.test/data', { cacheTtlSec: 60 });
    expect(c.ok).toBe(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('BlockchainService fails over from dead primary EVM RPC to healthy secondary RPC', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('bad gateway', { status: 502 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: '0x3b9aca00' }), {
          status: 200,
        })
      );

    const quote = await BlockchainService.getEvmGas('eth');
    expect(quote).not.toBeNull();
    expect(quote?.average).toBe(1);
    expect(quote?.source).toBe('cloudflare-eth.com');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('osintUtils.isValidBitcoinAddress validates P2PKH, P2SH, and Bech32 checksums accurately', () => {
    expect(osintUtils.isValidBitcoinAddress('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa')).toBe(true);
    expect(osintUtils.isValidBitcoinAddress('3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy')).toBe(true);
    expect(
      osintUtils.isValidBitcoinAddress('bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh')
    ).toBe(true);
    // Flip one character in Bech32 payload -> checksum failure
    expect(
      osintUtils.isValidBitcoinAddress('bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlx')
    ).toBe(false);
    expect(osintUtils.isValidBitcoinAddress('0x742d35Cc6634C0532925a3b844Bc454e4438f44e')).toBe(
      false
    );
  });

  it('BlockchainService maps live Blockchair L1 stats accurately without fallback fabrication', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            transactions_24h: 432000,
            mempool_tps: 4.5,
            mempool_transactions: 12000,
            median_transaction_fee_usd_24h: 0.42,
            hodling_addresses: 50000000,
            best_block_height: 890000,
            difficulty: 95000000000000,
            market_cap_usd: 1500000000000,
          },
        }),
        { status: 200 }
      )
    );

    const stats = await BlockchainService.getChainStats('bitcoin');
    expect(stats.status).toBe('OPTIMAL');
    expect(stats.tps).toBeCloseTo(5, 3);
    expect(stats.gasPriceUsd).toBe(0.42);
    expect(stats.bestBlockHeight).toBe(890000);
    expect(stats.hodlingAddresses).toBe(50000000);
  });

  it('BlockchainService returns UNAVAILABLE for unsupported Blockchair chains instead of falling back to bitcoin', async () => {
    const stats = await BlockchainService.getChainStats('solana');
    expect(stats.status).toBe('UNAVAILABLE');
    expect(stats.tps).toBe(0);
    expect(stats.healthScore).toBe(0);
    expect(stats.gasPriceUsd).toBeNull();
  });

  it('BlockchainService returns UNAVAILABLE when Blockchair fails or rate-limits', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('430 Blacklisted'));
    const stats = await BlockchainService.getChainStats('ethereum');
    expect(stats.status).toBe('UNAVAILABLE');
    expect(stats.tps).toBe(0);
    expect(stats.healthScore).toBe(0);
  });

  it('BlockchainService parses live gas quotes and returns null when all RPCs fail', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('RPC timeout'));
    expect(await BlockchainService.getEvmGas('base')).toBeNull();
    expect(await BlockchainService.getBtcGas()).toBeNull();
    expect(await BlockchainService.getSolanaGas()).toBeNull();
  });

  it('CoinGeckoService.getPrices returns null rather than fabricated prices when upstream fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('429 rate limited'));
    const res = await CoinGeckoService.getPrices(['bitcoin']);
    expect(res).toBeNull();
  });

  it('AlternativeMeService.getFearGreed returns empty array rather than fake Neutral 50 on failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network error'));
    const res = await AlternativeMeService.getFearGreed();
    expect(res).toEqual([]);
  });

  it('BitcoinOSINTService propagates errors rather than fabricating UTXO transactions', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('not found', { status: 404 }));
    await expect(BitcoinOSINTService.getTransactions('1InvalidAddr')).rejects.toThrow();
    await expect(BitcoinOSINTService.getAddressStats('1InvalidAddr')).rejects.toThrow();
  });

  it('GoPlusService propagates errors rather than fabricating a safe token audit', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('rate limited', { status: 500 }));
    await expect(
      GoPlusService.checkToken('1', '0xdAC17F958D2ee523a2206206994597C13D831ec7')
    ).rejects.toThrow();
  });

  it('DexScreenerService.analyzeRisk handles sparse pair fields safely and flags anomalies', () => {
    const sparse = DexScreenerService.analyzeRisk({});
    expect(sparse.flags).toEqual(['Low Liquidity']);

    const risky = DexScreenerService.analyzeRisk({
      liquidity: { usd: 5000 },
      txns: { h24: { buys: 2, sells: 25 } },
      priceChange: { h24: -45 },
      volume: { h24: 100000 },
    });
    expect(risky.flags).toEqual([
      'Low Liquidity',
      'High Sell Pressure',
      'Major Dump',
      'Suspicious Volume',
    ]);
  });

  it('MempoolService degrades gracefully to enriched=false when per-tx detail fetch fails and sets seenAt', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify([{ txid: 'abc123', fee: 1200, vsize: 200, value: 50000000 }]),
        { status: 200 }
      )
    );
    fetchSpy.mockRejectedValue(new Error('detail unavailable'));

    const enriched = await MempoolService.getEnrichedRecentTransactions(1);
    expect(enriched).toHaveLength(1);
    expect(enriched[0].txid).toBe('abc123');
    expect(enriched[0].enriched).toBe(false);
    expect(enriched[0].feeRateSatVb).toBe(6);
    expect(typeof enriched[0].seenAt).toBe('string');
  });

  it('APIHealthChecker distinguishes UP, DEGRADED, and DOWN statuses accurately', async () => {
    let call = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      call += 1;
      if (call % 3 === 1) return new Response('{}', { status: 200 });
      if (call % 3 === 2) return new Response('rate limit', { status: 429 });
      throw new Error('connection refused');
    });

    const results = await APIHealthChecker.checkAll();
    const values = Object.values(results);
    expect(values.length).toBe(15);
    expect(values.some((r) => r.status === 'UP' && r.httpCode === 200)).toBe(true);
    expect(values.some((r) => r.status === 'DEGRADED' && r.httpCode === 429)).toBe(true);
    expect(values.some((r) => r.status === 'DOWN' && r.httpCode === 0)).toBe(true);
  });

  it('MempoolService buckets live fee histograms, recent blocks, and mining pool share accurately', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          fee_histogram: [
            [1.5, 500000],
            [6.2, 1000000],
            [55.0, 250000],
          ],
        }),
        { status: 200 }
      )
    );
    const hist = await MempoolService.getMempoolHistogram();
    expect(hist).toHaveLength(6);
    expect(hist[0].vbytesMb).toBe(0.5);
    expect(hist[2].vbytesMb).toBe(1);
    expect(hist[5].vbytesMb).toBe(0.25);

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            height: 981425,
            timestamp: 1798000000,
            tx_count: 3500,
            size: 1650000,
            extras: { medianFee: 4.5, totalFees: 25000000, pool: { name: 'Foundry USA' } },
          },
        ]),
        { status: 200 }
      )
    );
    const blocks = await MempoolService.getRecentBlocks(4);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].poolName).toBe('Foundry USA');
    expect(blocks[0].totalFeeBtc).toBe(0.25);

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          blockCount: 1000,
          pools: [{ name: 'Foundry USA', blockCount: 300, avgMatchRate: 99.9 }],
        }),
        { status: 200 }
      )
    );
    const pools = await MempoolService.getMiningPools(5);
    expect(pools[0].sharePct).toBe(30);
  });

  it('DexScreenerService.getPoolOhlcv maps chain slugs to GeckoTerminal and returns chronological OHLCV', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            attributes: {
              ohlcv_list: [
                [1798106400, 10, 12, 9, 11, 5000],
                [1798102800, 9, 11, 8, 10, 3000],
              ],
            },
          },
        }),
        { status: 200 }
      )
    );

    const ohlcv = await DexScreenerService.getPoolOhlcv('solana', '5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9');
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/networks/solana/pools/5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9/ohlcv/hour'),
      expect.any(Object)
    );
    expect(ohlcv).toHaveLength(2);
    // Ascending sorted timestamps
    expect(ohlcv?.[0].timestamp).toBe(1798102800);
    expect(ohlcv?.[1].close).toBe(11);

    // Unsupported chain returns null cleanly
    expect(await DexScreenerService.getPoolOhlcv('unknownchain', '0x123')).toBeNull();
  });

  it('CoinGeckoService.getTopMarkets forwards sparkline=true flag cleanly', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'bitcoin' }]), { status: 200 }));
    const res = await CoinGeckoService.getTopMarkets(25, true);
    expect(res).toHaveLength(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('per_page=25&page=1&sparkline=true'),
      expect.any(Object)
    );
  });

  it('DeFiLlamaService.getProtocolTvlHistory returns sliced ascending TVL billions and handles 15m/4h GeckoTerminal intervals', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          tvl: [
            { date: 1798000000, totalLiquidityUSD: 12000000000 },
            { date: 1798086400, totalLiquidityUSD: 14100000000 },
          ],
        }),
        { status: 200 }
      )
    );
    const protoHist = await DeFiLlamaService.getProtocolTvlHistory('aave', 30);
    expect(protoHist).toHaveLength(2);
    expect(protoHist[1].tvlBn).toBe(14.1);

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: { attributes: { ohlcv_list: [[1798102800, 1, 2, 0.5, 1.5, 2500]] } },
        }),
        { status: 200 }
      )
    );
    const ohlcv15m = await DexScreenerService.getPoolOhlcv(
      'ethereum',
      '0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640',
      48,
      '15m'
    );
    expect(ohlcv15m).toHaveLength(1);
    expect(fetchSpy).toHaveBeenLastCalledWith(
      expect.stringContaining('/ohlcv/minute?aggregate=15&limit=48'),
      expect.any(Object)
    );
  });
});
