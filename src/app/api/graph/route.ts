import { NextRequest, NextResponse } from "next/server";
import {
  generateSyntheticCase,
  projectCaseToGraph,
  GraphNode,
  GraphLink,
  ForensicActionPlan
} from "@/lib/services/canonicalCaseEngine";
import { buildLiveGraphFromOnChain } from "@/lib/services/liveGraphBuilder";
import { computeDeterministicSeed } from "@/lib/services/forensicEngine";

export type { GraphNode, GraphLink, ForensicActionPlan };

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const address = searchParams.get("address");
    const depth = Math.min(5, Math.max(1, parseInt(searchParams.get("depth") || "3", 10)));
    const chainParam = searchParams.get("chain") || "ethereum";
    const scenario = searchParams.get("scenario") || "";
    const seedParam = searchParams.get("seed");
    const mode = (searchParams.get("mode") || "auto").toLowerCase();

    if (!address) {
      return NextResponse.json({ error: "Address or transaction hash is required" }, { status: 400 });
    }

    const cleanInput = address.trim();

    // 1. Attempt genuine live on-chain multi-hop reconstruction when in auto/live mode and no explicit seed override
    if (mode !== "synthetic" && !scenario && !seedParam) {
      const liveGraph = await buildLiveGraphFromOnChain(cleanInput, chainParam, depth).catch(() => null);
      if (liveGraph && liveGraph.nodes.length > 1 && liveGraph.links.length > 0) {
        return NextResponse.json({
          success: true,
          caseId: liveGraph.caseId,
          seed: liveGraph.seed,
          generationVersion: liveGraph.generationVersion,
          provenance: liveGraph.provenance,
          scenarioId: liveGraph.scenarioId,
          nodes: liveGraph.nodes,
          links: liveGraph.links,
          stats: liveGraph.stats,
          actionPlan: liveGraph.actionPlan,
          target: liveGraph.target,
          allTransactions: liveGraph.allTransactions
        });
      }
    }

    // 2. Deterministic synthetic forensic case fallback
    const seed = seedParam && !isNaN(parseInt(seedParam, 10))
      ? parseInt(seedParam, 10)
      : computeDeterministicSeed(cleanInput);

    const canonicalCase = generateSyntheticCase({
      scenarioId: scenario || undefined,
      targetAddress: cleanInput,
      seed,
      chain: chainParam
    });

    const projected = projectCaseToGraph(canonicalCase, cleanInput, depth);

    return NextResponse.json({
      success: true,
      caseId: projected.caseId,
      seed: projected.seed,
      generationVersion: projected.generationVersion,
      provenance: projected.provenance,
      scenarioId: projected.scenarioId,
      nodes: projected.nodes,
      links: projected.links,
      stats: projected.stats,
      actionPlan: projected.actionPlan,
      target: projected.target,
      allTransactions: projected.allTransactions
    });
  } catch (error: any) {
    console.error("API /api/graph error:", error);
    return NextResponse.json(
      { error: "Internal forensic graph synthesis failure", details: error?.message },
      { status: 500 }
    );
  }
}
