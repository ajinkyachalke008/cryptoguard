import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from '@/app/api/transactions/analyze/[id]/route';

vi.mock('@/lib/services/web3Service', () => ({
  web3Service: {
    getTransactionDetails: vi.fn(),
    getAssetTransfers: vi.fn(),
    hasLiveRpc: vi.fn().mockReturnValue(false),
  },
}));

vi.mock('@/lib/services/liveGraphBuilder', () => ({
  buildLiveGraphFromOnChain: vi.fn().mockResolvedValue(null),
}));

describe('GET /api/transactions/analyze/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns deterministic forensic flow with provenance and connected node/edge IDs', async () => {
    const addr = '0x742d35cc6634c0532925a3b844bc9e7595f2bd3e';
    const req1 = new Request(`http://localhost:3000/api/transactions/analyze/${addr}?chain=ethereum`);
    const req2 = new Request(`http://localhost:3000/api/transactions/analyze/${addr}?chain=ethereum`);

    const res1 = await GET(req1, { params: Promise.resolve({ id: addr }) });
    const res2 = await GET(req2, { params: Promise.resolve({ id: addr }) });

    expect(res1.status).toBe(200);
    const data1 = await res1.json();
    const data2 = await res2.json();

    expect(data1.provenance).toBe('SIMULATED_FORENSIC_CASE');
    expect(data1.chain).toBe('ethereum');
    expect(data1.flowData.nodes.length).toBeGreaterThan(3);
    expect(data1.flowData.edges.length).toBeGreaterThan(0);

    // Every edge must reference existing nodes in flowData.nodes (never disconnected Math.random IDs)
    const nodeIds = new Set(data1.flowData.nodes.map((n: { id: string }) => n.id));
    for (const edge of data1.flowData.edges) {
      expect(nodeIds.has(edge.from)).toBe(true);
      expect(nodeIds.has(edge.to)).toBe(true);
    }

    // Deterministic output across repeated requests
    expect(data1.riskFactors).toEqual(data2.riskFactors);
    expect(data1.flowData.nodes.length).toBe(data2.flowData.nodes.length);
  });
});
