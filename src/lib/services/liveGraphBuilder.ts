/**
 * Live On-Chain Multi-Hop Graph Builder
 *
 * Queries genuine EVM asset transfers (inbound & outbound) via Alchemy JSON-RPC
 * up to requested BFS depth, classifies known mainnet entities/sanctions,
 * and projects a verifiable ProjectedGraphData constellation tagged VERIFIED_ON_CHAIN.
 */

import { ethers } from 'ethers';
import { web3Service, type OnChainTransfer } from './web3Service';
import {
  GRAPH_SPECTRUM_WINGS,
  type CanonicalAccount,
  type CanonicalTransaction,
  type ForensicActionPlan,
  type FlowStage,
  type GraphLink,
  type GraphNode,
  type GraphStats,
  type NodeType,
  type ProjectedGraphData
} from './canonicalCaseEngine';
import { computeDeterministicSeed, getRiskLevelFromScore, normalizeChainName } from './forensicEngine';

interface KnownEntityMeta {
  label: string;
  nodeType: NodeType;
  riskScore: number;
  role: string;
  tag: string;
  sanctioned?: boolean;
}

const KNOWN_MAINNET_ENTITIES: Record<string, KnownEntityMeta> = {
  // Sanctioned Mixers & Threat Actors
  '0x8589427373d6d84e98730d7795d8f6f8731fda16': { label: 'Tornado.Cash: Router', nodeType: 'mixer', riskScore: 98, role: 'OFAC Sanctioned Mixer', tag: 'OFAC SDN Tornado Cash', sanctioned: true },
  '0x722122df12d4e14e13ac3b6895a86e84145b6967': { label: 'Tornado.Cash: 0.1 ETH Proxy', nodeType: 'mixer', riskScore: 98, role: 'OFAC Sanctioned Mixer', tag: 'OFAC SDN Tornado Cash', sanctioned: true },
  '0xd90e2f925da726b50c4ed8d0fb90ad053324f31b': { label: 'Tornado.Cash: Router V2', nodeType: 'mixer', riskScore: 99, role: 'OFAC Sanctioned Mixer', tag: 'OFAC SDN Tornado Cash', sanctioned: true },
  '0x47ce0c6ed5b0ce3d3a51fdb1c52dc66a7c3c2936': { label: 'Tornado.Cash: 100 ETH Pool', nodeType: 'sanctioned_pool', riskScore: 99, role: 'OFAC Sanctioned Pool', tag: 'OFAC SDN Tornado Cash', sanctioned: true },
  '0x098b716b8aaf21512996dc57eb0615e2383e2f96': { label: 'Lazarus Group (Ronin Exploiter)', nodeType: 'lazarus_proxy', riskScore: 100, role: 'State-Sponsored Threat Actor', tag: 'OFAC SDN DPRK APT38', sanctioned: true },
  '0x3845badade8e6dff049820680d1f14bd3903a5d0': { label: 'Sanctioned Exploiter Address', nodeType: 'ransomware', riskScore: 95, role: 'High-Risk Threat Cluster', tag: 'Threat Intelligence Flag', sanctioned: true },
  '0x742d35cc6634c0532925a3b844bc9e7595f2bd3e': { label: 'Bitfinex Multi-Sig / Watchlist Hub', nodeType: 'cex', riskScore: 76, role: 'High-Volume Institutional Hub', tag: 'Flagged Watchlist Hub' },

  // Major Exchanges (CEX)
  '0x28c6c06298d514db089934071355e5743bf21d60': { label: 'Binance 14 Hot Wallet', nodeType: 'cex', riskScore: 22, role: 'Centralized Exchange Custody', tag: 'Verified CEX Hot Wallet' },
  '0x21a31ee1afc51d94c2efccaa2092ad1028285549': { label: 'Binance 15 Hot Wallet', nodeType: 'cex', riskScore: 22, role: 'Centralized Exchange Custody', tag: 'Verified CEX Hot Wallet' },
  '0xdfd5293d8e347dfe59e90efd55b2956a1343963d': { label: 'Binance 16 Hot Wallet', nodeType: 'cex', riskScore: 22, role: 'Centralized Exchange Custody', tag: 'Verified CEX Hot Wallet' },
  '0x56eddb7aa87536c09ccc2793473599fd21a8b17f': { label: 'Binance 17 Hot Wallet', nodeType: 'cex', riskScore: 22, role: 'Centralized Exchange Custody', tag: 'Verified CEX Hot Wallet' },
  '0xa9d1e08c7793af67e9d92fe308d5697fb81d3e43': { label: 'Coinbase 10 Hot Wallet', nodeType: 'cex', riskScore: 12, role: 'Regulated US Exchange', tag: 'Coinbase Prime Custody' },
  '0x71660c4005ba85c37ccec55d0c4493e66fe775d3': { label: 'Coinbase Institutional Deposit', nodeType: 'cex', riskScore: 12, role: 'Regulated US Exchange', tag: 'Coinbase Custody' },
  '0x2910543af39aba0cd09dbb2d50200b3e800a63d2': { label: 'Kraken Exchange Wallet', nodeType: 'cex', riskScore: 15, role: 'Regulated Exchange', tag: 'Kraken Custody' },

  // Major DeFi, DEX & Token Contracts
  '0x7a250d5630b4cf539739df2c5dacb4c659f2488d': { label: 'Uniswap V2: Router 02', nodeType: 'defi', riskScore: 18, role: 'Decentralized AMM Router', tag: 'Verified DeFi Router' },
  '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45': { label: 'Uniswap V3: Router 02', nodeType: 'defi', riskScore: 18, role: 'Decentralized AMM Router', tag: 'Verified DeFi Router' },
  '0x3fc91a3afd70395cd496c647d5a6cc9d4b2b7fad': { label: 'Uniswap: Universal Router', nodeType: 'defi', riskScore: 18, role: 'Universal DEX Aggregator', tag: 'Verified DeFi Router' },
  '0x1111111254fb6c44bac0bed2854e76f90643097d': { label: '1inch Aggregation Router v4', nodeType: 'defi', riskScore: 24, role: 'DEX Aggregator Contract', tag: '1inch Protocol' },
  '0x87870bca3f3fd6335c3f4ce8392d69350b4fa4e2': { label: 'Aave V3: Lending Pool', nodeType: 'defi', riskScore: 14, role: 'Audited Money Market', tag: 'Aave V3 Pool' },
  '0xdac17f958d2ee523a2206206994597c13d831ec7': { label: 'Tether USD (USDT) Contract', nodeType: 'contract', riskScore: 25, role: 'ERC-20 Stablecoin Contract', tag: 'Tether Treasury Contract' },
  '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48': { label: 'USD Coin (USDC) Contract', nodeType: 'contract', riskScore: 12, role: 'Regulated Stablecoin Contract', tag: 'Circle USDC Contract' },
  '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2': { label: 'Wrapped Ether (WETH)', nodeType: 'contract', riskScore: 10, role: 'Canonical WETH Contract', tag: 'Core EVM Token' },

  // Cross-Chain Bridges
  '0x8731d54e9d02c286767d56ac03e8037c07e01e98': { label: 'Stargate Finance: Router', nodeType: 'bridge', riskScore: 34, role: 'Cross-Chain Bridge Router', tag: 'LayerZero Bridge' },
  '0x3ee18b2214aff97000d974cf647e7c347e8fa585': { label: 'Wormhole: Portal Bridge', nodeType: 'bridge', riskScore: 38, role: 'Cross-Chain Token Bridge', tag: 'Wormhole Bridge' }
};

const ASSET_USD_ESTIMATE: Record<string, number> = {
  ETH: 2650,
  WETH: 2650,
  BTC: 64200,
  WBTC: 64200,
  MATIC: 0.52,
  POL: 0.52,
  BNB: 585,
  USDT: 1,
  USDC: 1,
  DAI: 1,
  USDS: 1,
  ARB: 0.68,
  OP: 1.65,
  UNI: 7.5,
  LINK: 14.5
};

function estimateUsdValue(value: number, asset: string): number {
  const unit = ASSET_USD_ESTIMATE[(asset || 'ETH').toUpperCase()] ?? 1;
  const usd = value * unit;
  return Number.isFinite(usd) ? Math.round(usd * 100) / 100 : 0;
}

const ALCHEMY_CHAIN_TO_KEY: Record<string, string> = {
  ethereum: 'eth',
  eth: 'eth',
  polygon: 'polygon',
  matic: 'polygon',
  arbitrum: 'arbitrum',
  arb: 'arbitrum',
  optimism: 'optimism',
  opt: 'optimism',
  base: 'base'
};

/**
 * Build a live multi-hop ProjectedGraphData from genuine Alchemy JSON-RPC transfers.
 * Returns null if unkeyed, unsupported chain, invalid target, or zero on-chain transfers exist.
 */
export async function buildLiveGraphFromOnChain(
  input: string,
  chain: string = 'ethereum',
  depth: number = 3
): Promise<ProjectedGraphData | null> {
  const cleanInput = (input || '').trim();
  const normChain = normalizeChainName(chain);
  const alchemyChain = ALCHEMY_CHAIN_TO_KEY[normChain];
  if (!alchemyChain || !web3Service.hasLiveRpc(alchemyChain)) {
    return null;
  }

  let rootAddress = cleanInput;

  // Support 64-hex transaction hash lookups by resolving sender/receiver from live RPC
  if (/^0x[a-fA-F0-9]{64}$/.test(cleanInput)) {
    const txDetails = await web3Service.getTransactionDetails(cleanInput, alchemyChain).catch(() => null);
    if (!txDetails || txDetails.evidenceStatus !== 'VERIFIED_ON_CHAIN' || !txDetails.from) {
      return null;
    }
    rootAddress = txDetails.from;
  }

  if (!ethers.isAddress(rootAddress)) {
    return null;
  }

  const rootLower = rootAddress.toLowerCase();
  const clampedDepth = Math.max(1, Math.min(5, depth));
  // Cap live recursive RPC hops to 3 so responses return cleanly within HTTP timeouts
  const rpcMaxDepth = Math.min(clampedDepth, 3);
  const MAX_NODES = 85;

  const collectedTransfers: OnChainTransfer[] = [];
  const seenTransferKeys = new Set<string>();
  const fetchedAddresses = new Set<string>();
  const nodeHopDistance = new Map<string, number>([[rootLower, 0]]);
  const branchSector = new Map<string, number>();

  let frontier: string[] = [rootLower];

  for (let hop = 0; hop < rpcMaxDepth; hop++) {
    if (frontier.length === 0 || nodeHopDistance.size >= MAX_NODES) break;

    const maxPerBatch = hop === 0 ? 1 : hop === 1 ? 8 : 6;
    const perDirectionLimit = hop === 0 ? 22 : hop === 1 ? 10 : 6;

    const batch = frontier
      .filter(addr => !fetchedAddresses.has(addr))
      .slice(0, maxPerBatch);

    if (batch.length === 0) break;
    batch.forEach(a => fetchedAddresses.add(a));

    const results = await Promise.all(
      batch.map(addr => web3Service.getAssetTransfers(addr, alchemyChain, perDirectionLimit).catch(() => null))
    );

    const nextCandidates = new Map<string, number>();

    results.forEach((res, idx) => {
      if (!res || res.transfers.length === 0) return;
      const parentAddr = batch[idx];

      for (const tx of res.transfers) {
        const key = `${tx.hash}:${tx.from}:${tx.to}:${tx.asset}`;
        if (seenTransferKeys.has(key)) continue;
        seenTransferKeys.add(key);
        collectedTransfers.push(tx);

        const counterparty = tx.from === parentAddr ? tx.to : tx.from;
        if (!counterparty || !ethers.isAddress(counterparty)) continue;

        if (!nodeHopDistance.has(counterparty) && nodeHopDistance.size < MAX_NODES) {
          nodeHopDistance.set(counterparty, hop + 1);
          if (hop === 0) {
            branchSector.set(counterparty, branchSector.size % GRAPH_SPECTRUM_WINGS.length);
          } else {
            branchSector.set(counterparty, branchSector.get(parentAddr) ?? 0);
          }
          const scoreWeight = estimateUsdValue(tx.value, tx.asset) + 1;
          nextCandidates.set(counterparty, (nextCandidates.get(counterparty) || 0) + scoreWeight);
        }
      }
    });

    // Prioritize highest-volume counterparties for next BFS hop
    frontier = Array.from(nextCandidates.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([addr]) => addr);
  }

  if (collectedTransfers.length === 0 || nodeHopDistance.size <= 1) {
    return null;
  }

  // Filter transfers to only edges connecting discovered nodes
  const validNodeSet = new Set(nodeHopDistance.keys());
  const activeTransfers = collectedTransfers.filter(
    t => validNodeSet.has(t.from) && validNodeSet.has(t.to)
  );

  // Aggregate metrics per address
  const volumeByAddr = new Map<string, number>();
  const txCountByAddr = new Map<string, number>();
  const inboundByAddr = new Map<string, number>();
  const outboundByAddr = new Map<string, number>();
  const firstSeenByAddr = new Map<string, string>();
  const lastSeenByAddr = new Map<string, string>();

  const canonicalTxs: CanonicalTransaction[] = activeTransfers.map((tx, idx) => {
    const usd = estimateUsdValue(tx.value, tx.asset);
    volumeByAddr.set(tx.from, (volumeByAddr.get(tx.from) || 0) + usd);
    volumeByAddr.set(tx.to, (volumeByAddr.get(tx.to) || 0) + usd);
    txCountByAddr.set(tx.from, (txCountByAddr.get(tx.from) || 0) + 1);
    txCountByAddr.set(tx.to, (txCountByAddr.get(tx.to) || 0) + 1);
    outboundByAddr.set(tx.from, (outboundByAddr.get(tx.from) || 0) + 1);
    inboundByAddr.set(tx.to, (inboundByAddr.get(tx.to) || 0) + 1);

    for (const addr of [tx.from, tx.to]) {
      const prevFirst = firstSeenByAddr.get(addr);
      const prevLast = lastSeenByAddr.get(addr);
      if (!prevFirst || tx.timestamp < prevFirst) firstSeenByAddr.set(addr, tx.timestamp);
      if (!prevLast || tx.timestamp > prevLast) lastSeenByAddr.set(addr, tx.timestamp);
    }

    const fromMeta = KNOWN_MAINNET_ENTITIES[tx.from];
    const toMeta = KNOWN_MAINNET_ENTITIES[tx.to];
    const edgeRisk = Math.max(fromMeta?.riskScore ?? 20, toMeta?.riskScore ?? 20);
    const hop = Math.min(nodeHopDistance.get(tx.from) ?? 1, nodeHopDistance.get(tx.to) ?? 1);
    const stage: FlowStage =
      tx.to === rootLower ? 'ingress' :
      tx.from === rootLower ? 'core' :
      toMeta?.nodeType === 'mixer' ? 'anonymize' :
      toMeta?.nodeType === 'cex' ? 'egress' :
      hop >= 2 ? 'peel' : 'core';

    return {
      transactionId: `TX-LIVE-${idx + 1}`,
      txHash: tx.hash,
      source: tx.from,
      destination: tx.to,
      amount: tx.value,
      amountUSD: usd,
      token: tx.asset,
      timestamp: tx.timestamp,
      blockNumber: tx.blockNumber,
      chain: normChain.toUpperCase(),
      gasFee: 0,
      gasToken: 'ETH',
      riskScore: edgeRisk,
      riskLevel: getRiskLevelFromScore(edgeRisk),
      patternLabel: `${tx.asset} ${tx.category.toUpperCase()} Transfer`,
      flowReason: `On-chain ${tx.category} transfer at block #${tx.blockNumber || 'latest'}`,
      stage,
      heuristicFlags: ['VERIFIED_ON_CHAIN', `ALCHEMY_${alchemyChain.toUpperCase()}`],
      forensicNotes: `Confirmed via Alchemy JSON-RPC (${tx.asset} ${tx.value})`,
      relatedTxIds: [],
      caseId: `LIVE-${rootLower.slice(2, 10).toUpperCase()}`,
      evidenceStatus: 'VERIFIED_ON_CHAIN'
    };
  });

  // Build GraphNodes with real role classification & spectrum colors
  const nodes: GraphNode[] = Array.from(validNodeSet).map((addr, idx) => {
    const isTarget = addr === rootLower;
    const known = KNOWN_MAINNET_ENTITIES[addr];
    const hop = nodeHopDistance.get(addr) ?? 1;
    const txCount = txCountByAddr.get(addr) || 1;
    const vol = Math.round(volumeByAddr.get(addr) || 0);
    const inCount = inboundByAddr.get(addr) || 0;
    const outCount = outboundByAddr.get(addr) || 0;

    let nodeType: NodeType = known?.nodeType || (isTarget ? 'target' : 'cold_wallet');
    if (!known && !isTarget) {
      if (inCount >= 4 && outCount >= 4) nodeType = 'peel_hop';
      else if (inCount >= 5) nodeType = 'otc_broker';
      else if (outCount >= 5) nodeType = 'sybil_node';
    }

    let riskScore = known?.riskScore ?? 18;
    if (!known) {
      if (vol > 250000) riskScore += 18;
      if (txCount >= 6) riskScore += 10;
      if (hop <= 1) riskScore += 6;
      riskScore = Math.max(8, Math.min(72, riskScore));
    }

    const wingIdx = branchSector.get(addr) ?? (idx % GRAPH_SPECTRUM_WINGS.length);
    const wingShades = GRAPH_SPECTRUM_WINGS[wingIdx];
    const shadeIdx = (hop + idx) % wingShades.length;
    const visualColor = isTarget ? '#f59e0b' : wingShades[shadeIdx];

    const label = known?.label || (
      isTarget
        ? `Target (${addr.slice(0, 6)}...${addr.slice(-4)})`
        : `${addr.slice(0, 6)}...${addr.slice(-4)}`
    );

    const acc: CanonicalAccount = {
      id: addr,
      address: addr,
      label,
      nodeType,
      riskScore,
      riskLevel: getRiskLevelFromScore(riskScore),
      volume: vol,
      transactionCount: txCount,
      country: 'On-Chain (EVM)',
      countryCode: 'CHAIN',
      behavioralTag: known?.tag || (inCount > outCount ? 'Counterparty Receiver' : 'Counterparty Sender'),
      entityRole: known?.role || (isTarget ? 'Investigated Address' : 'On-Chain Counterparty'),
      nodeExplanation: known
        ? `Identified mainnet entity: ${known.label} (${known.role}).`
        : `Live EVM counterparty discovered at BFS hop ${hop} (${inCount} inbound, ${outCount} outbound transfers).`,
      sanctionDetails: known?.sanctioned ? 'Matched against OFAC SDN / CryptoGuard watchlist' : undefined,
      contractVerified: Boolean(known),
      layer: Math.min(5, hop + 1),
      firstSeen: firstSeenByAddr.get(addr) || new Date().toISOString(),
      lastSeen: lastSeenByAddr.get(addr) || new Date().toISOString(),
      heuristicFlags: known?.sanctioned ? ['OFAC_SANCTION_MATCH', 'VERIFIED_ON_CHAIN'] : ['VERIFIED_ON_CHAIN'],
      evidenceStatus: 'VERIFIED_ON_CHAIN',
      visualColor
    };
    return acc;
  });

  // Aggregate directed GraphLinks
  const linkMap = new Map<string, GraphLink>();
  for (const tx of canonicalTxs) {
    const key = `${tx.source}--->${tx.destination}`;
    const existing = linkMap.get(key);
    if (!existing) {
      linkMap.set(key, {
        source: tx.source,
        target: tx.destination,
        value: tx.amountUSD,
        token: tx.token,
        transactionCount: 1,
        hashes: [tx.txHash],
        patternLabel: tx.patternLabel,
        flowReason: tx.flowReason,
        riskLevel: tx.riskLevel,
        stage: tx.stage,
        transactions: [tx]
      });
    } else {
      existing.value += tx.amountUSD;
      existing.transactionCount += 1;
      if (!existing.hashes.includes(tx.txHash)) existing.hashes.push(tx.txHash);
      existing.transactions?.push(tx);
    }
  }

  const links = Array.from(linkMap.values());
  const targetNode = nodes.find(n => n.address === rootLower) || nodes[0];

  const maxNeighborRisk = nodes.reduce((max, n) => Math.max(max, n.riskScore), targetNode.riskScore);
  const overallRisk = Math.min(100, Math.max(targetNode.riskScore, Math.round(maxNeighborRisk * 0.85)));

  const stats: GraphStats = {
    totalNodes: nodes.length,
    totalLinks: links.length,
    riskScore: overallRisk,
    riskLevel: getRiskLevelFromScore(overallRisk),
    fraudPattern: maxNeighborRisk >= 90 ? 'Sanctioned / Mixer Exposure (On-Chain)' : 'Live On-Chain Counterparty Flow',
    patternCategory: 'Verified Blockchain Telemetry',
    patternSummary: `Live ${rpcMaxDepth}-hop graph reconstructed from ${canonicalTxs.length} verified Alchemy JSON-RPC transfers across ${nodes.length} on-chain addresses.`,
    remediationAdvice: maxNeighborRisk >= 80
      ? 'Flagged interaction with sanctioned or high-risk entity detected on-chain. Enforce enhanced AML review.'
      : 'Review top-volume counterparties and verify institutional custody destinations.',
    regulatoryImpact: 'Verified cryptographic ledger evidence suitable for SAR / compliance audit trail.',
    detectedMixers: nodes.filter(n => n.nodeType === 'mixer' || n.nodeType === 'sanctioned_pool').length,
    bridgesUsed: nodes.filter(n => n.nodeType === 'bridge').length,
    cexDepositNodes: nodes.filter(n => n.nodeType === 'cex').length,
    peelHops: nodes.filter(n => n.nodeType === 'peel_hop').length,
    victimsCount: 0,
    depth: rpcMaxDepth,
    totalInflowUSD: canonicalTxs.filter(t => t.destination === rootLower).reduce((s, t) => s + t.amountUSD, 0),
    totalOutflowUSD: canonicalTxs.filter(t => t.source === rootLower).reduce((s, t) => s + t.amountUSD, 0)
  };

  const actionPlan: ForensicActionPlan[] = [
    {
      actionId: 'LIVE-01',
      priority: maxNeighborRisk >= 80 ? 'CRITICAL' : 'MEDIUM',
      title: 'Inspect Verified Transfer Provenance',
      description: `Audited ${canonicalTxs.length} real on-chain transfers via Alchemy JSON-RPC on ${normChain.toUpperCase()}.`,
      targetEntity: targetNode.label
    }
  ];

  return {
    caseId: `LIVE-${normChain.toUpperCase()}-${rootLower.slice(2, 10).toUpperCase()}`,
    seed: computeDeterministicSeed(rootLower),
    generationVersion: 'v3.0.0-live-rpc',
    provenance: 'VERIFIED_ON_CHAIN',
    scenarioId: 'live_on_chain',
    nodes,
    links,
    stats,
    actionPlan,
    target: targetNode,
    allTransactions: canonicalTxs
  };
}
