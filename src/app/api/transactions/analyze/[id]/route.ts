import { NextResponse } from "next/server"
import { web3Service } from "@/lib/services/web3Service"
import { buildLiveGraphFromOnChain } from "@/lib/services/liveGraphBuilder"
import {
  generateSyntheticCase,
  projectCaseToGraph,
  type ProjectedGraphData,
} from "@/lib/services/canonicalCaseEngine"

const HEX_TX_REGEX = /^0x[a-fA-F0-9]{64}$/
const HEX_ADDR_REGEX = /^0x[a-fA-F0-9]{40}$/

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const cleanId = decodeURIComponent(id || "").trim()
    const { searchParams } = new URL(request.url)
    const chain = searchParams.get("chain") || "ethereum"

    let graphData: ProjectedGraphData | null = null
    let rootTxDetails: Awaited<ReturnType<typeof web3Service.getTransactionDetails>> | null = null

    if (HEX_TX_REGEX.test(cleanId)) {
      try {
        const txDetails = await web3Service.getTransactionDetails(cleanId, chain)
        if (txDetails.evidenceStatus === "VERIFIED_ON_CHAIN" && txDetails.from) {
          rootTxDetails = txDetails
          graphData = await buildLiveGraphFromOnChain(txDetails.from, chain, 2)
        }
      } catch (err) {
        console.warn("[TX Analyze] Live tx lookup fallback to forensic synthesis:", err)
      }
    } else if (HEX_ADDR_REGEX.test(cleanId)) {
      try {
        graphData = await buildLiveGraphFromOnChain(cleanId, chain, 2)
      } catch (err) {
        console.warn("[TX Analyze] Live address graph fallback to forensic synthesis:", err)
      }
    }

    if (!graphData) {
      const targetSeed = HEX_ADDR_REGEX.test(cleanId)
        ? cleanId
        : `0x${cleanId.replace(/[^a-fA-F0-9]/g, "").padEnd(40, "a").slice(0, 40)}`
      const canonicalCase = generateSyntheticCase({
        targetAddress: targetSeed,
        chain,
      })
      graphData = projectCaseToGraph(canonicalCase, canonicalCase.targetAddress, 3)
    }

    const sanitizedProvenance =
      graphData.provenance === "VERIFIED_ON_CHAIN"
        ? "VERIFIED_ON_CHAIN"
        : "SIMULATED_FORENSIC_CASE"

    const maxRiskNode = graphData.nodes.reduce(
      (max, n) => (n.riskScore > max.riskScore ? n : max),
      graphData.nodes[0]
    )

    const taintedNodes = graphData.nodes.filter(
      n =>
        n.riskScore >= 60 ||
        n.heuristicFlags?.includes("SANCTIONED_COUNTERPARTY_EXPOSURE") ||
        n.heuristicFlags?.includes("OFAC_SANCTION_MATCH")
    )

    const riskFactors = [
      {
        label: "Counterparty & Taint Exposure",
        value: Math.min(100, graphData.stats.riskScore),
        severity:
          graphData.stats.riskScore >= 75
            ? "high"
            : graphData.stats.riskScore >= 40
              ? "medium"
              : "low",
        description:
          taintedNodes.length > 0
            ? `${taintedNodes.length} high-risk or tainted counterparty node(s) detected in ${graphData.stats.depth}-hop neighborhood.`
            : "No sanctioned or critical-risk counterparties observed within inspected hops.",
      },
      {
        label: "Sanction & Mixer Proximity",
        value: Math.min(100, graphData.stats.detectedMixers * 35 + (maxRiskNode?.sanctionDetails ? 45 : 10)),
        severity: graphData.stats.detectedMixers > 0 ? "high" : "low",
        description:
          graphData.stats.detectedMixers > 0
            ? `Detected ${graphData.stats.detectedMixers} obfuscation/mixer or sanctioned pool endpoint(s).`
            : "Direct counterparties checked against CryptoGuard OFAC SDN entity registry.",
      },
      {
        label: "Cross-Chain Bridge Routing",
        value: Math.min(100, graphData.stats.bridgesUsed * 28 + 8),
        severity: graphData.stats.bridgesUsed > 0 ? "medium" : "low",
        description:
          graphData.stats.bridgesUsed > 0
            ? `Observed ${graphData.stats.bridgesUsed} cross-chain bridge gateway(s) capable of multi-chain peeling.`
            : "Activity remains localized to single settlement layer within sampled hops.",
      },
      {
        label: "Peel-Chain / Structuring Density",
        value: Math.min(100, (graphData.stats.peelHops ?? 0) * 18 + Math.min(35, graphData.links.length)),
        severity: (graphData.stats.peelHops ?? 0) >= 2 ? "medium" : "low",
        description: `Analyzed ${graphData.stats.totalLinks} directed value flows across ${graphData.stats.totalNodes} addresses.`,
      },
    ]

    const rootAddress = graphData.target?.address?.toLowerCase()
    const relatedAddresses = graphData.nodes
      .filter(n => n.address.toLowerCase() !== rootAddress)
      .sort((a, b) => b.riskScore - a.riskScore || b.volume - a.volume)
      .slice(0, 8)
      .map(n => ({
        address: n.address,
        label: n.label,
        riskScore: n.riskScore,
        relationship:
          (n.layer ?? 2) <= 1 ? "Direct" : (n.layer ?? 2) === 2 ? "1-hop" : `${(n.layer ?? 2) - 1}-hop`,
        transactionCount: n.transactionCount,
        evidenceStatus: n.evidenceStatus,
      }))

    const flowData = {
      nodes: graphData.nodes.map(n => ({
        id: n.id,
        label: n.label,
        nodeType: n.nodeType,
        risk: n.riskScore,
        amount: n.volume,
        visualColor: n.visualColor,
        evidenceStatus: n.evidenceStatus,
      })),
      edges: graphData.links.map(l => {
        const from = typeof l.source === "string" ? l.source : l.source.id
        const to = typeof l.target === "string" ? l.target : l.target.id
        const latestTx = l.transactions?.[0]
        return {
          from,
          to,
          amount: Math.round(l.value * 100) / 100,
          token: l.token,
          patternLabel: l.patternLabel,
          riskLevel: l.riskLevel,
          timestamp: latestTx?.timestamp || new Date().toISOString(),
        }
      }),
    }

    const sortedTxs = [...(graphData.allTransactions || [])].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    )

    const timeline =
      sortedTxs.length > 0
        ? sortedTxs.slice(0, 6).map(tx => ({
            timestamp: tx.timestamp,
            event: `${tx.patternLabel} (${tx.amount} ${tx.token})`,
            details: `${tx.source.slice(0, 10)}... -> ${tx.destination.slice(0, 10)}... [${tx.flowReason}]`,
            type: tx.riskLevel === "critical" || tx.riskLevel === "high" ? "flag" : "transaction",
          }))
        : [
            {
              timestamp: rootTxDetails?.timestamp || new Date().toISOString(),
              event: "Forensic baseline initialized",
              details: `Constructed ${graphData.stats.totalNodes}-node forensic cluster on ${chain}.`,
              type: "transaction",
            },
          ]

    const redFlags = Array.from(
      new Set(
        graphData.nodes
          .flatMap(n => n.heuristicFlags || [])
          .filter(flag => flag !== "VERIFIED_ON_CHAIN")
      )
    )

    const aiInsights = {
      summary: `${sanitizedProvenance === "VERIFIED_ON_CHAIN" ? "Verified on-chain" : "Simulated forensic"} cluster analysis for ${cleanId}: composite risk ${graphData.stats.riskScore}/100 (${graphData.stats.riskLevel}) across ${graphData.stats.totalNodes} addresses and ${graphData.stats.totalLinks} directed links.`,
      redFlags:
        redFlags.length > 0
          ? redFlags.map(f => f.replace(/_/g, " "))
          : ["No critical AML red flags detected in sampled hops"],
      recommendations: [
        graphData.stats.remediationAdvice,
        ...graphData.actionPlan.map(a => `${a.priority}: ${a.title} — ${a.description}`),
      ],
    }

    return NextResponse.json({
      transactionId: cleanId,
      provenance: sanitizedProvenance,
      chain,
      stats: graphData.stats,
      riskFactors,
      relatedAddresses,
      flowData,
      timeline,
      aiInsights,
    })
  } catch (error) {
    console.error("Error analyzing transaction:", error)
    return NextResponse.json(
      { success: false, error: "Failed to analyze transaction" },
      { status: 500 }
    )
  }
}

