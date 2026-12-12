import { describe, it, expect } from 'vitest';
import {
  generateSyntheticCase,
  generateGraphPossibilities,
  projectCaseToGraph,
  GRAPH_SPECTRUM_WINGS,
} from '../lib/services/canonicalCaseEngine';

describe('CanonicalCaseEngine — 5-Hop BFS Graph Projection', () => {
  const targetAddress = '0x1234567890abcdef1234567890abcdef12345678';
  const testCase = generateSyntheticCase({
    targetAddress,
    chain: 'eth',
    scenarioId: 'nested_mixer'
  });

  it('generates a synthetic case with simulated forensic status', () => {
    expect(testCase.accounts.length).toBeGreaterThan(0);
    expect(testCase.transactions.length).toBeGreaterThan(0);
    expect(testCase.targetAddress.toLowerCase()).toBe(targetAddress.toLowerCase());
    expect(testCase.provenance).toBe('SIMULATED_FORENSIC_CASE');
  });

  it('projects graph accurately within requested hop depth', () => {
    const hop1Graph = projectCaseToGraph(testCase, targetAddress, 1);
    const hop3Graph = projectCaseToGraph(testCase, targetAddress, 3);
    const hop5Graph = projectCaseToGraph(testCase, targetAddress, 5);

    // Hop 1 graph must have fewer or equal nodes than Hop 3, which is <= Hop 5
    expect(hop1Graph.nodes.length).toBeLessThanOrEqual(hop3Graph.nodes.length);
    expect(hop3Graph.nodes.length).toBeLessThanOrEqual(hop5Graph.nodes.length);
    expect(hop1Graph.stats.depth).toBe(1);
    expect(hop5Graph.stats.depth).toBe(5);
  });

  it('clamps BFS depth strictly between 1 and 5', () => {
    const underClamped = projectCaseToGraph(testCase, targetAddress, 0);
    const overClamped = projectCaseToGraph(testCase, targetAddress, 10);

    expect(underClamped.stats.depth).toBe(1);
    expect(overClamped.stats.depth).toBe(5);
  });

  it('builds a dense multi-cluster constellation with rich spectrum visual colors at depth 5', () => {
    const hop5Graph = projectCaseToGraph(testCase, targetAddress, 5);
    expect(hop5Graph.nodes.length).toBeGreaterThanOrEqual(65);
    expect(hop5Graph.links.length).toBeGreaterThanOrEqual(95);

    const distinctColors = new Set(
      hop5Graph.nodes.map(n => (n.visualColor || '').toLowerCase()).filter(Boolean)
    );
    expect(distinctColors.size).toBeGreaterThanOrEqual(6);
  });

  it('resolves a transaction hash input to its source wallet for BFS projection', () => {
    const sampleTxHash = testCase.transactions[0]?.txHash;
    expect(sampleTxHash).toBeDefined();

    const txGraph = projectCaseToGraph(testCase, sampleTxHash, 3);
    expect(txGraph.nodes.length).toBeGreaterThan(0);
    expect(txGraph.links.length).toBeGreaterThan(0);
  });

  it('interleaves multiple hue families (green, blue, red, violet, orange) inside every multi-node branch', () => {
    const hop5Graph = projectCaseToGraph(testCase, targetAddress, 5);
    const adj = new Map<string, string[]>();
    hop5Graph.nodes.forEach(n => adj.set(n.id, []));
    hop5Graph.links.forEach(l => {
      const s = typeof l.source === 'string' ? l.source : l.source.id;
      const t = typeof l.target === 'string' ? l.target : l.target.id;
      adj.get(s)?.push(t);
      adj.get(t)?.push(s);
    });

    const colorToFamily = new Map<string, number>();
    GRAPH_SPECTRUM_WINGS.forEach((shades, famIdx) => {
      shades.forEach(hex => colorToFamily.set(hex.toLowerCase(), famIdx));
    });

    const rootId = hop5Graph.target.id;
    const visited = new Set<string>([rootId]);
    const branches: Map<string, Set<string>> = new Map();
    const queue: Array<{ id: string; branch: string }> = [];

    for (const nb of adj.get(rootId) || []) {
      if (!visited.has(nb)) {
        visited.add(nb);
        branches.set(nb, new Set([nb]));
        queue.push({ id: nb, branch: nb });
      }
    }

    let qIdx = 0;
    while (qIdx < queue.length) {
      const { id, branch } = queue[qIdx++];
      for (const nb of adj.get(id) || []) {
        if (!visited.has(nb)) {
          visited.add(nb);
          branches.get(branch)!.add(nb);
          queue.push({ id: nb, branch });
        }
      }
    }

    const nodeById = new Map(hop5Graph.nodes.map(n => [n.id, n]));
    const multiNodeBranches = Array.from(branches.values()).filter(set => set.size >= 4);
    expect(multiNodeBranches.length).toBeGreaterThan(0);

    for (const branchNodes of multiNodeBranches) {
      const familiesInBranch = new Set<number>();
      for (const nid of branchNodes) {
        const hex = (nodeById.get(nid)?.visualColor || '').toLowerCase();
        const fam = colorToFamily.get(hex);
        if (fam !== undefined) familiesInBranch.add(fam);
      }
      expect(familiesInBranch.size).toBeGreaterThanOrEqual(3);
    }
  });

  it('synthesizes structurally distinct topologies across graph motifs', () => {
    const peelCase = generateSyntheticCase({
      targetAddress,
      chain: 'eth',
      scenarioId: 'nested_mixer',
      motif: 'peel_cascade',
      seed: 424242,
    });
    const burstCase = generateSyntheticCase({
      targetAddress,
      chain: 'eth',
      scenarioId: 'nested_mixer',
      motif: 'starburst_drainer',
      seed: 424242,
    });
    const bridgeCase = generateSyntheticCase({
      targetAddress,
      chain: 'eth',
      scenarioId: 'nested_mixer',
      motif: 'bridge_multiverse',
      seed: 424242,
    });

    const peelHops = peelCase.accounts.filter(a => a.nodeType === 'peel_hop').length;
    const victimsBurst = burstCase.accounts.filter(a => a.nodeType === 'victim').length;
    const bridgesMultiverse = bridgeCase.accounts.filter(a => a.nodeType === 'bridge').length;

    expect(peelHops).toBeGreaterThanOrEqual(12);
    expect(victimsBurst).toBeGreaterThanOrEqual(8);
    expect(bridgesMultiverse).toBeGreaterThanOrEqual(6);
    expect(peelCase.accounts.length).not.toBe(burstCase.accounts.length);
  });

  it('fuses multiple threat archetypes when a combination string is provided', () => {
    const combinedCase = generateSyntheticCase({
      targetAddress,
      chain: 'eth',
      scenarioId: 'drainer',
      combination: 'drainer+tornado_cash+stargate',
      seed: 777111,
    });

    expect(combinedCase.ruleFlags).toContain('COMBINED_THREAT_TOPOLOGY');
    expect(combinedCase.accounts.some(a => a.nodeType === 'mixer')).toBe(true);
    expect(combinedCase.accounts.some(a => a.nodeType === 'bridge')).toBe(true);
    expect(combinedCase.scenarioName).toContain('TORNADO');
  });

  it('generates multiple distinct graph possibilities and combinations for exploration', () => {
    const possibilities = generateGraphPossibilities({
      targetAddress,
      chain: 'eth',
      depth: 4,
      baseSeed: 901234,
    });

    expect(possibilities.length).toBeGreaterThanOrEqual(6);
    const motifs = new Set(possibilities.map(p => p.motif));
    expect(motifs.size).toBeGreaterThanOrEqual(5);

    for (const p of possibilities) {
      expect(p.graph.nodes.length).toBeGreaterThan(20);
      expect(p.graph.links.length).toBeGreaterThan(20);
    }
  });

  it('supports extended topology motifs (orbital_helix, hierarchical_pyramid, triangular_lattice, bipartite_corridor) and 12-graph batch synthesis', () => {
    const extendedMotifs = [
      'orbital_helix',
      'hierarchical_pyramid',
      'triangular_lattice',
      'bipartite_corridor',
    ] as const;

    const sizes = extendedMotifs.map(motif => {
      const c = generateSyntheticCase({
        targetAddress,
        chain: 'eth',
        scenarioId: 'nested_mixer',
        motif,
        seed: 551122,
      });
      expect(c.motif).toBe(motif);
      expect(c.accounts.length).toBeGreaterThanOrEqual(45);
      expect(c.transactions.length).toBeGreaterThanOrEqual(60);
      return `${c.accounts.length}:${c.transactions.length}`;
    });

    // At least 3 distinct structural node/edge dimensions across the 4 new motifs
    expect(new Set(sizes).size).toBeGreaterThanOrEqual(3);

    const twelvePossibilities = generateGraphPossibilities({
      targetAddress,
      chain: 'eth',
      depth: 4,
      baseSeed: 884422,
      count: 12,
    });

    expect(twelvePossibilities.length).toBe(12);
    expect(new Set(twelvePossibilities.map(p => p.motif)).size).toBeGreaterThanOrEqual(9);
  });
});
