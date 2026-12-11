import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { buildLiveGraphFromOnChain } from '../lib/services/liveGraphBuilder';

describe('LiveGraphBuilder — Real On-Chain Multi-Hop Graph Construction', () => {
  const targetWallet = '0x1111111111111111111111111111111111111111';
  const counterpartyA = '0x7a250d5630b4cf539739df2c5dacb4c659f2488d'; // Uniswap V2 Router
  const counterpartyB = '0x28c6c06298d514db089934071355e5743bf21d60'; // Binance 14
  const counterpartyC = '0x8589427373d6d84e98730d7795d8f6f8731fda16'; // Tornado Cash Router
  const hop2Wallet = '0x3333333333333333333333333333333333333333';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns null gracefully when no Alchemy API key is configured', async () => {
    vi.stubEnv('ALCHEMY_API_KEY', '');
    vi.stubEnv('HUB_ALCHEMY_API_KEY', '');
    vi.stubEnv('NEXT_PUBLIC_ALCHEMY_API_KEY', '');

    const result = await buildLiveGraphFromOnChain(targetWallet, 'ethereum', 3);
    expect(result).toBeNull();
  });

  it('constructs a multi-hop VERIFIED_ON_CHAIN graph from live Alchemy transfers', async () => {
    vi.stubEnv('ALCHEMY_API_KEY', 'test-alchemy-key');

    const fakeFetch = vi.fn().mockImplementation((_url: string, opts: any) => {
      const body = JSON.parse(opts.body);
      if (body.method !== 'alchemy_getAssetTransfers') {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ result: null }) });
      }
      const filter = body.params?.[0] || {};
      const fromAddr = (filter.fromAddress || '').toLowerCase();
      const toAddr = (filter.toAddress || '').toLowerCase();

      if (fromAddr === targetWallet) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            result: {
              transfers: [
                {
                  hash: '0x' + 'a'.repeat(64),
                  from: targetWallet,
                  to: counterpartyA,
                  value: 12.5,
                  asset: 'ETH',
                  category: 'external',
                  blockNum: '0x12a05f2',
                  metadata: { blockTimestamp: '2026-10-01T10:00:00.000Z' }
                },
                {
                  hash: '0x' + 'b'.repeat(64),
                  from: targetWallet,
                  to: counterpartyC,
                  value: 50000,
                  asset: 'USDT',
                  category: 'erc20',
                  blockNum: '0x12a05f5',
                  metadata: { blockTimestamp: '2026-10-01T10:15:00.000Z' }
                }
              ]
            }
          })
        });
      }

      if (toAddr === targetWallet) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            result: {
              transfers: [
                {
                  hash: '0x' + 'c'.repeat(64),
                  from: counterpartyB,
                  to: targetWallet,
                  value: 25,
                  asset: 'ETH',
                  category: 'external',
                  blockNum: '0x12a05e0',
                  metadata: { blockTimestamp: '2026-10-01T09:00:00.000Z' }
                }
              ]
            }
          })
        });
      }

      if (fromAddr === counterpartyA || toAddr === counterpartyA) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            result: {
              transfers: [
                {
                  hash: '0x' + 'd'.repeat(64),
                  from: counterpartyA,
                  to: hop2Wallet,
                  value: 4.2,
                  asset: 'ETH',
                  category: 'external',
                  blockNum: '0x12a0600',
                  metadata: { blockTimestamp: '2026-10-01T10:30:00.000Z' }
                }
              ]
            }
          })
        });
      }

      return Promise.resolve({ ok: true, json: () => Promise.resolve({ result: { transfers: [] } }) });
    });

    vi.stubGlobal('fetch', fakeFetch);

    const graph = await buildLiveGraphFromOnChain(targetWallet, 'ethereum', 3);
    expect(graph).not.toBeNull();
    expect(graph?.provenance).toBe('VERIFIED_ON_CHAIN');
    expect(graph?.nodes.length).toBeGreaterThanOrEqual(4);
    expect(graph?.links.length).toBeGreaterThanOrEqual(3);

    // Check real entity classification & risk detection
    const mixerNode = graph?.nodes.find(n => n.address.toLowerCase() === counterpartyC);
    expect(mixerNode).toBeDefined();
    expect(mixerNode?.nodeType).toBe('mixer');
    expect(mixerNode?.riskScore).toBeGreaterThanOrEqual(90);

    const cexNode = graph?.nodes.find(n => n.address.toLowerCase() === counterpartyB);
    expect(cexNode?.nodeType).toBe('cex');

    const defiNode = graph?.nodes.find(n => n.address.toLowerCase() === counterpartyA);
    expect(defiNode?.nodeType).toBe('defi');

    const hop2Node = graph?.nodes.find(n => n.address.toLowerCase() === hop2Wallet);
    expect(hop2Node).toBeDefined();
    // Adjacent hop and sibling counterparties must carry distinct interleaved colors
    expect(hop2Node?.visualColor).toBeDefined();
    expect(hop2Node?.visualColor).not.toBe(defiNode?.visualColor);
    expect(new Set([defiNode?.visualColor, cexNode?.visualColor, mixerNode?.visualColor]).size).toBe(3);

    // Downstream taint propagation from Tornado Cash exposure on target should elevate downstream risk/flags
    const targetNode = graph?.nodes.find(n => n.address.toLowerCase() === targetWallet);
    expect(targetNode?.riskScore).toBeGreaterThanOrEqual(60);
    expect(targetNode?.heuristicFlags).toContain('SANCTIONED_COUNTERPARTY_EXPOSURE');
  });

  it('supports Arbitrum/Polygon/Base chain normalization in live RPC graph lookups', async () => {
    vi.stubEnv('ALCHEMY_API_KEY', 'test-alchemy-key');

    const fakeFetch = vi.fn().mockImplementation((url: string, opts: any) => {
      expect(url).toContain('arb-mainnet.g.alchemy.com');
      const body = JSON.parse(opts.body);
      const filter = body.params?.[0] || {};
      if ((filter.fromAddress || '').toLowerCase() === targetWallet) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            result: {
              transfers: [
                {
                  hash: '0x' + 'e'.repeat(64),
                  from: targetWallet,
                  to: counterpartyA,
                  value: 100,
                  asset: 'ARB',
                  category: 'erc20',
                  blockNum: '0x200000',
                  metadata: { blockTimestamp: '2026-10-05T12:00:00.000Z' }
                }
              ]
            }
          })
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ result: { transfers: [] } }) });
    });

    vi.stubGlobal('fetch', fakeFetch);

    const arbGraph = await buildLiveGraphFromOnChain(targetWallet, 'arbitrum', 4);
    expect(arbGraph).not.toBeNull();
    expect(arbGraph?.provenance).toBe('VERIFIED_ON_CHAIN');
    expect(arbGraph?.nodes.length).toBe(2);
  });
});
