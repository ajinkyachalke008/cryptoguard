import { describe, it, expect } from 'vitest';
import { MempoolService } from '@/hub/services/mempool.service';

describe('MempoolService — Structural AML Heuristics', () => {
  it('assigns LOW risk to a normal single-input, small-value transfer', () => {
    const res = MempoolService.calculateRiskScore({
      value: 50_000_000, // 0.5 BTC
      fee: 400,
      vsize: 200, // 2 sat/vB
      vin: [{ prevout: { value: 50_000_400 } }],
      vout: [{ value: 30_000_000 }, { value: 20_000_000 }],
    });
    expect(res.level).toBe('LOW');
    expect(res.score).toBe(0);
    expect(res.flags).toEqual([]);
  });

  it('detects PEELING_CHAIN when one of 2 outputs is < 1% of total value', () => {
    const res = MempoolService.calculateRiskScore({
      value: 200_000_000, // 2 BTC (+10 NOTABLE_VALUE)
      fee: 500,
      vsize: 140,
      vin: [{ prevout: { value: 200_000_500 } }],
      vout: [{ value: 1_000_000 }, { value: 199_000_000 }], // 0.5% peel (+20)
    });
    expect(res.flags).toContain('NOTABLE_VALUE');
    expect(res.flags).toContain('PEELING_CHAIN');
    expect(res.score).toBe(30);
    expect(res.level).toBe('MEDIUM');
  });

  it('detects CRITICAL risk when whale value, fan-out mixing, and consolidation combine', () => {
    const res = MempoolService.calculateRiskScore({
      value: 15_000_000_000, // 150 BTC (+40 WHALE_MOVEMENT)
      fee: 100_000,
      vsize: 1000, // 100 sat/vB (+15 URGENT_FEE_SPIKE)
      vin: Array.from({ length: 12 }, () => ({ prevout: { value: 1_250_000_000 } })), // +20 CONSOLIDATION
      vout: Array.from({ length: 24 }, (_, i) => ({ value: 500_000_000 + i * 1000 })), // +25 FAN_OUT_MIXING
    });
    expect(res.level).toBe('CRITICAL');
    expect(res.score).toBe(100);
    expect(res.flags).toEqual(
      expect.arrayContaining(['WHALE_MOVEMENT', 'FAN_OUT_MIXING', 'CONSOLIDATION', 'URGENT_FEE_SPIKE'])
    );
  });

  it('detects COINJOIN_PATTERN when 3+ non-dust outputs share the exact same amount', () => {
    const res = MempoolService.calculateRiskScore({
      value: 400_000_000, // 4 BTC (+10)
      fee: 2000,
      vsize: 500,
      vin: [{}, {}, {}, {}, {}], // 5 inputs (+10 MULTI_INPUT)
      vout: [
        { value: 100_000_000 },
        { value: 100_000_000 },
        { value: 100_000_000 },
        { value: 100_000_000 },
      ], // 4 equal 1-BTC outputs (+25 COINJOIN_PATTERN)
    });
    expect(res.flags).toContain('COINJOIN_PATTERN');
    expect(res.flags).toContain('MULTI_INPUT');
    expect(res.score).toBe(45);
    expect(res.level).toBe('HIGH');
  });
});
