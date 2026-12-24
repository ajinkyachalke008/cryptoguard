// src/hub/services/apiHealthChecker.ts
import { HealthResult } from '../hub.types';

export interface EndpointCheckMeta extends HealthResult {
  category: string;
  endpoint: string;
}

async function ping(
  url: string,
  opts: RequestInit = {},
  method = 'GET'
): Promise<HealthResult> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { ...opts, method, signal: controller.signal });
    clearTimeout(timeoutId);
    return {
      status: res.ok ? 'UP' : 'DEGRADED',
      latencyMs: Date.now() - start,
      httpCode: res.status,
    };
  } catch {
    return { status: 'DOWN', latencyMs: Date.now() - start, httpCode: 0 };
  }
}

function pingRpc(url: string, method = 'eth_blockNumber'): Promise<HealthResult> {
  return ping(
    url,
    {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: [] }),
    },
    'POST'
  );
}

const HEALTH_PROBES: Array<{
  name: string;
  category: string;
  endpoint: string;
  run: () => Promise<HealthResult>;
}> = [
  {
    name: 'Mempool.space',
    category: 'BTC Mempool',
    endpoint: 'mempool.space/api/v1/fees/recommended',
    run: () => ping('https://mempool.space/api/v1/fees/recommended'),
  },
  {
    name: 'Blockstream',
    category: 'BTC UTXO',
    endpoint: 'blockstream.info/api/blocks/tip/height',
    run: () => ping('https://blockstream.info/api/blocks/tip/height'),
  },
  {
    name: 'CoinGecko',
    category: 'Market Data',
    endpoint: 'api.coingecko.com/api/v3/ping',
    run: () => ping('https://api.coingecko.com/api/v3/ping'),
  },
  {
    name: 'DeFiLlama',
    category: 'DeFi TVL',
    endpoint: 'api.llama.fi/protocols',
    run: () => ping('https://api.llama.fi/protocols'),
  },
  {
    name: 'DexScreener',
    category: 'DEX Pairs',
    endpoint: 'api.dexscreener.com/token-boosts/top/v1',
    run: () => ping('https://api.dexscreener.com/token-boosts/top/v1'),
  },
  {
    name: 'GeckoTerminal',
    category: 'DEX Pools',
    endpoint: 'api.geckoterminal.com/api/v2/networks',
    run: () => ping('https://api.geckoterminal.com/api/v2/networks'),
  },
  {
    name: 'Blockchair',
    category: 'L1 Analytics',
    endpoint: 'api.blockchair.com/bitcoin/stats',
    run: () => ping('https://api.blockchair.com/bitcoin/stats'),
  },
  {
    name: 'GoPlus Security',
    category: 'Contract Audit',
    endpoint: 'api.gopluslabs.io/api/v1/token_security/1',
    run: () =>
      ping(
        'https://api.gopluslabs.io/api/v1/token_security/1?contract_addresses=0xdAC17F958D2ee523a2206206994597C13D831ec7'
      ),
  },
  {
    name: 'Alternative.me',
    category: 'Fear & Greed',
    endpoint: 'api.alternative.me/fng/?limit=1',
    run: () => ping('https://api.alternative.me/fng/?limit=1'),
  },
  {
    name: 'Binance',
    category: 'CEX Price Parity',
    endpoint: 'api.binance.com/api/v3/ping',
    run: () => ping('https://api.binance.com/api/v3/ping'),
  },
  {
    name: 'Ethereum RPC',
    category: 'EVM Gas / State',
    endpoint: 'ethereum-rpc.publicnode.com',
    run: () => pingRpc('https://ethereum-rpc.publicnode.com'),
  },
  {
    name: 'Polygon RPC',
    category: 'EVM Gas / State',
    endpoint: 'polygon-bor-rpc.publicnode.com',
    run: () => pingRpc('https://polygon-bor-rpc.publicnode.com'),
  },
  {
    name: 'Base RPC',
    category: 'L2 Gas / State',
    endpoint: 'base-rpc.publicnode.com',
    run: () => pingRpc('https://base-rpc.publicnode.com'),
  },
  {
    name: 'Arbitrum RPC',
    category: 'L2 Gas / State',
    endpoint: 'arb1.arbitrum.io/rpc',
    run: () => pingRpc('https://arb1.arbitrum.io/rpc'),
  },
  {
    name: 'Solana RPC',
    category: 'SVM Priority Fees',
    endpoint: 'solana-rpc.publicnode.com',
    run: () => pingRpc('https://solana-rpc.publicnode.com', 'getRecentPrioritizationFees'),
  },
];

export const APIHealthChecker = {
  async checkAll(): Promise<Record<string, EndpointCheckMeta>> {
    const entries = await Promise.all(
      HEALTH_PROBES.map(async (probe) => {
        const res = await probe.run();
        return [
          probe.name,
          {
            ...res,
            category: probe.category,
            endpoint: probe.endpoint,
          },
        ] as const;
      })
    );

    return Object.fromEntries(entries);
  },
};
