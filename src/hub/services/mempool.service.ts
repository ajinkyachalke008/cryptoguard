// src/hub/services/mempool.service.ts
import { HUB_CACHE_TTL } from '../hub.constants';
import { hubFetch } from './hub.fetcher';

export interface EnrichedMempoolTx {
  txid: string;
  fee: number;
  vsize: number;
  value: number;
  feeRateSatVb: number;
  vinCount: number;
  voutCount: number;
  inputs: Array<{ address: string; value: number }>;
  outputs: Array<{ address: string; value: number }>;
  enriched: boolean;
  seenAt: string;
  risk: {
    score: number;
    flags: string[];
    level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  };
}

export interface MempoolFeeBucket {
  range: string;
  minSatVb: number;
  vbytesMb: number;
}

export interface MinedBlockSummary {
  height: number;
  timestamp: string;
  txCount: number;
  sizeMb: number;
  medianFee: number;
  totalFeeBtc: number;
  poolName: string;
}

export interface MiningPoolStat {
  name: string;
  blockCount: number;
  sharePct: number;
  avgMatchRate: number;
}

const FEE_BANDS = [
  { range: '1-2 sat/vB', min: 0, max: 2 },
  { range: '2-5 sat/vB', min: 2, max: 5 },
  { range: '5-10 sat/vB', min: 5, max: 10 },
  { range: '10-25 sat/vB', min: 10, max: 25 },
  { range: '25-50 sat/vB', min: 25, max: 50 },
  { range: '50+ sat/vB', min: 50, max: Infinity },
] as const;

export const MempoolService = {
  /**
   * Gets real-time BTC fee recommendations.
   */
  async getFees() {
    return hubFetch('https://mempool.space/api/v1/fees/recommended', {
      cacheTtlSec: 15,
    });
  },

  /**
   * Fetches live mempool fee-rate histogram bucketed into sat/vB tiers (in MB of vsize).
   */
  async getMempoolHistogram(): Promise<MempoolFeeBucket[]> {
    const data = await hubFetch<any>('https://mempool.space/api/mempool', {
      cacheTtlSec: 20,
    });
    const hist: Array<[number, number]> = Array.isArray(data?.fee_histogram)
      ? data.fee_histogram
      : [];
    if (hist.length === 0) return [];

    const buckets = FEE_BANDS.map((b) => ({
      range: b.range,
      minSatVb: b.min,
      vbytesMb: 0,
    }));

    for (const tuple of hist) {
      const feeRate = Number(tuple?.[0]) || 0;
      const vsize = Number(tuple?.[1]) || 0;
      if (vsize <= 0) continue;
      const bandIdx = FEE_BANDS.findIndex((b) => feeRate >= b.min && feeRate < b.max);
      if (bandIdx >= 0) {
        buckets[bandIdx].vbytesMb += vsize / 1e6;
      }
    }

    return buckets.map((b) => ({
      ...b,
      vbytesMb: Number(b.vbytesMb.toFixed(3)),
    }));
  },

  /**
   * Fetches latest confirmed Bitcoin blocks with miner pool & fee metadata.
   */
  async getRecentBlocks(limit = 8): Promise<MinedBlockSummary[]> {
    const blocks = await hubFetch<any[]>('https://mempool.space/api/v1/blocks', {
      cacheTtlSec: 30,
    });
    if (!Array.isArray(blocks)) return [];

    return blocks.slice(0, limit).map((b) => ({
      height: Number(b.height) || 0,
      timestamp: b.timestamp ? new Date(Number(b.timestamp) * 1000).toISOString() : '',
      txCount: Number(b.tx_count) || 0,
      sizeMb: Number(((Number(b.size) || 0) / 1e6).toFixed(2)),
      medianFee: Number(b.extras?.medianFee || 0),
      totalFeeBtc: Number(((Number(b.extras?.totalFees) || 0) / 1e8).toFixed(4)),
      poolName: String(b.extras?.pool?.name || 'Unknown'),
    }));
  },

  /**
   * Fetches 1-week Bitcoin mining pool distribution.
   */
  async getMiningPools(limit = 6): Promise<MiningPoolStat[]> {
    const res = await hubFetch<any>('https://mempool.space/api/v1/mining/pools/1w', {
      cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS,
    });
    const pools: any[] = Array.isArray(res?.pools) ? res.pools : [];
    const totalBlocks =
      Number(res?.blockCount) || pools.reduce((acc, p) => acc + (Number(p?.blockCount) || 0), 0);
    if (pools.length === 0 || totalBlocks <= 0) return [];

    return pools.slice(0, limit).map((p) => {
      const count = Number(p.blockCount) || 0;
      return {
        name: String(p.name || 'Unknown'),
        blockCount: count,
        sharePct: Number(((count / totalBlocks) * 100).toFixed(1)),
        avgMatchRate: Number(p.avgMatchRate || 0),
      };
    });
  },

  /**
   * Gets recent unconfirmed transactions for the threat feed.
   */
  async getRecentTransactions() {
    return hubFetch<any[]>('https://mempool.space/api/mempool/recent', {
      cacheTtlSec: 10,
    });
  },

  /**
   * Gets full transaction details (inputs, outputs, weight, fee) cached by immutable TXID.
   */
  async getTransactionDetail(txid: string) {
    return hubFetch<any>(
      `https://mempool.space/api/tx/${txid}`,
      { cacheTtlSec: HUB_CACHE_TTL.PROTOCOLS, timeoutMs: 4500 },
      1
    );
  },

  /**
   * Fetches recent mempool transactions and enriches them with real vin/vout details.
   */
  async getEnrichedRecentTransactions(limit = 10): Promise<EnrichedMempoolTx[]> {
    const recent = await this.getRecentTransactions();
    const slice = Array.isArray(recent) ? recent.slice(0, limit) : [];

    const details = await Promise.allSettled(
      slice.map((tx: any) => this.getTransactionDetail(tx.txid))
    );

    const seenAt = new Date().toISOString();

    return slice.map((baseTx: any, idx: number) => {
      const detailRes = details[idx];
      const detail = detailRes.status === 'fulfilled' ? detailRes.value : null;

      const vinList = Array.isArray(detail?.vin) ? detail.vin : [];
      const voutList = Array.isArray(detail?.vout) ? detail.vout : [];
      const totalVoutValue = voutList.reduce(
        (sum: number, o: any) => sum + (Number(o?.value) || 0),
        0
      );

      const value = Number(baseTx.value) || totalVoutValue;
      const fee = Number(detail?.fee ?? baseTx.fee) || 0;
      const vsize =
        Number(baseTx.vsize) ||
        (detail?.weight ? Math.ceil(detail.weight / 4) : Number(detail?.size) || 1);
      const feeRateSatVb = vsize > 0 ? Number((fee / vsize).toFixed(1)) : 0;

      const mergedForScoring = {
        ...baseTx,
        value,
        fee,
        vsize,
        vin: vinList,
        vout: voutList,
      };

      return {
        txid: baseTx.txid,
        fee,
        vsize,
        value,
        feeRateSatVb,
        vinCount: vinList.length,
        voutCount: voutList.length,
        inputs: vinList.slice(0, 4).map((i: any) => ({
          address: i?.prevout?.scriptpubkey_address || 'Coinbase / Shielded',
          value: Number(i?.prevout?.value) || 0,
        })),
        outputs: voutList.slice(0, 4).map((o: any) => ({
          address: o?.scriptpubkey_address || 'OP_RETURN / Script',
          value: Number(o?.value) || 0,
        })),
        enriched: !!detail,
        seenAt,
        risk: this.calculateRiskScore(mergedForScoring),
      };
    });
  },

  /**
   * Gets current block height.
   */
  async getBlockHeight() {
    return hubFetch(
      'https://mempool.space/api/blocks/tip/height',
      { cacheTtlSec: 15 },
      2,
      false
    );
  },

  /**
   * Gets difficulty adjustment metrics.
   */
  async getDifficulty() {
    return hubFetch('https://mempool.space/api/v1/difficulty-adjustment', {
      cacheTtlSec: 60,
    });
  },

  /**
   * Calculates a structural AML heuristic risk score (Heuristic V2) for a Bitcoin transaction.
   */
  calculateRiskScore(tx: any): {
    score: number;
    flags: string[];
    level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  } {
    let score = 0;
    const flags: string[] = [];

    const valueBtc = (Number(tx.value) || 0) / 1e8;
    if (valueBtc > 100) {
      score += 40;
      flags.push('WHALE_MOVEMENT');
    } else if (valueBtc > 10) {
      score += 20;
      flags.push('HIGH_VALUE');
    } else if (valueBtc > 1) {
      score += 10;
      flags.push('NOTABLE_VALUE');
    }

    const vout = Array.isArray(tx.vout) ? tx.vout : [];
    if (vout.length > 20) {
      score += 25;
      flags.push('FAN_OUT_MIXING');
    } else if (vout.length > 10) {
      score += 15;
      flags.push('COMPLEX_DISB');
    }

    if (vout.length >= 4) {
      const valueCounts = new Map<number, number>();
      for (const o of vout) {
        const val = Number(o?.value) || 0;
        if (val >= 10000) valueCounts.set(val, (valueCounts.get(val) || 0) + 1);
      }
      const maxEqual = Math.max(0, ...valueCounts.values());
      if (maxEqual >= 3) {
        score += 25;
        flags.push('COINJOIN_PATTERN');
      }
    }

    const vin = Array.isArray(tx.vin) ? tx.vin : [];
    if (vin.length > 10) {
      score += 20;
      flags.push('CONSOLIDATION');
    } else if (vin.length > 4) {
      score += 10;
      flags.push('MULTI_INPUT');
    }

    if (vout.length === 2 && tx.value > 0) {
      const v0 = (Number(vout[0]?.value) || 0) / tx.value;
      const v1 = (Number(vout[1]?.value) || 0) / tx.value;
      if (v0 < 0.01 || v1 < 0.01) {
        score += 20;
        flags.push('PEELING_CHAIN');
      }
    }

    const feeRate = tx.vsize > 0 ? (Number(tx.fee) || 0) / Number(tx.vsize) : 0;
    if (feeRate > 50) {
      score += 15;
      flags.push('URGENT_FEE_SPIKE');
    }

    const clamped = Math.min(score, 100);
    return {
      score: clamped,
      flags,
      level:
        clamped >= 70 ? 'CRITICAL' : clamped >= 40 ? 'HIGH' : clamped >= 15 ? 'MEDIUM' : 'LOW',
    };
  },
};
