"use client"

import { useState, useEffect, useRef, useCallback, Suspense, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import NavBar from "@/components/NavBar"
import Footer from "@/components/Footer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from "@/components/ui/select"
import {
  Search,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Eye,
  Plus,
  Download,
  Filter,
  Activity,
  Wallet,
  ArrowRight,
  Network,
  Layers,
  Play,
  Pause,
  Loader2,
  Shield,
  AlertTriangle,
  Flame,
  Globe2,
  Sparkles,
  GitFork,
  Target,
  Compass,
  Cpu,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Crosshair,
  Share2,
  Info,
  Clock,
  History,
  TrendingDown,
  TrendingUp,
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  HelpCircle,
  CheckCircle2,
  Copy,
  Check,
  Boxes,
  Maximize,
  SlidersHorizontal,
  FileSpreadsheet,
  Dices,
  ListTodo,
  FileText,
  Radio,
  X
} from "lucide-react"
import { toast } from "sonner"
import * as d3 from "d3"

type RiskLevel = "low" | "medium" | "high" | "critical"
type GraphViewMode = "2d-force" | "3d-spatial" | "hierarchical-tree" | "radial-ego" | "risk-matrix"
type TemporalStage = "all" | "genesis" | "target" | "mixers" | "peeling" | "offramps"
type GraphTopologyMotif =
  | "adaptive"
  | "peel_cascade"
  | "starburst_drainer"
  | "mixer_mesh"
  | "bridge_multiverse"
  | "sybil_ring_mesh"
  | "orbital_helix"
  | "hierarchical_pyramid"
  | "triangular_lattice"
  | "bipartite_corridor"

interface GraphPossibilityItem {
  id: string
  title: string
  subtitle: string
  motif: GraphTopologyMotif
  combination: string
  seed: number
  graph: GraphData
}

interface GraphNode {
  id: string
  address: string
  label: string
  nodeType?: "target" | "mixer" | "cex" | "bridge" | "defi" | "peel_hop" | "victim" | "contract" | "cold_wallet" | "otc_broker" | "drainer" | "sybil_node" | "validator" | "darknet" | "ransomware" | "lazarus_proxy" | "sanctioned_pool" | "flash_loan_pool" | "casino" | "market_maker" | "multisig"
  riskScore: number
  riskLevel: RiskLevel
  volume: number
  transactionCount: number
  country?: string
  nodeExplanation?: string
  behavioralTag?: string
  entityRole?: string
  tier?: string
  sanctionDetails?: string
  contractVerified?: boolean
  layer?: number
  visualColor?: string
  evidenceStatus?: string
  heuristicFlags?: string[]
  x?: number
  y?: number
  vx?: number
  vy?: number
  fx?: number | null
  fy?: number | null
}

interface GraphLink {
  source: string | GraphNode
  target: string | GraphNode
  value: number
  token?: string
  transactionCount: number
  hashes: string[]
  patternLabel?: string
  flowReason?: string
  riskLevel?: RiskLevel
  stage?: "ingress" | "core" | "anonymize" | "peel" | "egress"
}

interface ForensicActionPlan {
  actionId: string
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"
  title: string
  description: string
  targetEntity: string
  legalJurisdiction?: string
}

interface GraphStats {
  totalNodes: number
  totalLinks: number
  riskScore: number
  riskLevel: RiskLevel
  fraudPattern: string
  patternCategory?: string
  patternSummary?: string
  remediationAdvice?: string
  regulatoryImpact?: string
  detectedMixers: number
  bridgesUsed: number
  cexDepositNodes: number
  peelHops?: number
  victimsCount?: number
  depth?: number
}

interface GraphData {
  provenance?: string
  caseId?: string
  seed?: number
  motif?: GraphTopologyMotif
  combination?: string
  nodes: GraphNode[]
  links: GraphLink[]
  stats?: GraphStats
  actionPlan?: ForensicActionPlan[]
  target?: any
}

const riskColors: Record<string, string> = {
  low: "#00e676",
  medium: "#ffea00",
  high: "#ff9100",
  critical: "#ff3344"
}

const nodeTypeColors: Record<string, string> = {
  target: "#ffd700",
  mixer: "#a855f7",
  bridge: "#06b6d4",
  cex: "#10b981",
  defi: "#3b82f6",
  victim: "#ff4757",
  peel_hop: "#ff3b3b",
  contract: "#ec4899",
  cold_wallet: "#94a3b8",
  otc_broker: "#8b5cf6",
  drainer: "#ff2e4c",
  sybil_node: "#ffea00",
  validator: "#14b8a6",
  darknet: "#ff3b5c",
  ransomware: "#ff4757",
  lazarus_proxy: "#ff2e55",
  sanctioned_pool: "#9333ea",
  flash_loan_pool: "#0284c7",
  casino: "#ffd700",
  market_maker: "#059669",
  multisig: "#38bdf8"
}

// ═══════════════════════════════════════════════════════════
// 24+ EXPANDED FORENSIC COMBINATIONS & CRIME PRESETS
// ═══════════════════════════════════════════════════════════
const PRESET_GROUPS = [
  {
    category: "🔴 Critical Threat Scenarios (85–100)",
    presets: [
      { label: "🌪️ Tornado Cash 100 ETH Vault (Mixer Loop)", address: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bd3e", scenario: "critical" },
      { label: "🛑 Permit2 Batch Phishing Drainer", address: "0xdac17f958d2ee523a2206206994597c13d831ec7", scenario: "critical" },
      { label: "💀 Lazarus Group APT State Heist (Ronin)", address: "0x098B716B8Aaf21512996dC57EB0615e2383E2f96", scenario: "critical" },
      { label: "🕷️ LockBit Ransomware Multi-Tier Extortion", address: "0x3845badAde8e6dFF049820680d1F14bD3903a5d0", scenario: "critical" },
      { label: "🏛️ Darknet Narcotics Escrow & Tumbler", address: "0x1111111254fb6c44bac0bed2854e76f90643097d", scenario: "critical" },
      { label: "🏴‍☠️ SIM-Swap Executive Wallet Takeover", address: "0x4b16c5de96eb2117bbe5fd171e4d203624b014aa", scenario: "critical" },
      { label: "∞ Infinite Token Mint Protocol Exploit", address: "0x3d9819210a31b4961b30ef54be2aed79b9c9cd3b", scenario: "critical" },
      { label: "💸 DeFi Liquidity Pool Rug Pull", address: "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c", scenario: "critical" },
      { label: "🐷 Pig Butchering Syndicate Hub", address: "0x3301374f17f4ffb4e87c050a97b2eb6a70e7e1f4", scenario: "critical" },
    ]
  },
  {
    category: "🟠 High-Risk Layering & Bridge Exploits (60–84)",
    presets: [
      { label: "🌉 Stargate Cross-Chain Relayer (ETH ➔ AVAX)", address: "0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0bE", scenario: "high" },
      { label: "⚡ Flash Loan & Oracle Exploit (Curve Pool)", address: "0x6b175474e89094c44da98b954eedeac495271d0f", scenario: "high" },
      { label: "🎭 Nested Mixer with 10+ Ephemeral Peel Hops", address: "0x8894e0a0c962cb723c1976a4421c95949be2d4e3", scenario: "high" },
      { label: "🔀 LayerZero Cross-Chain OFT Teleportation", address: "0x66a9893cc07d91d95644aedd05d03f95e1dba8af", scenario: "high" },
      { label: "⚠️ High-Volume High-Risk Offshore CEX", address: "0x28c6c06298d514db089934071355e5743bf21d60", scenario: "high" },
      { label: "🏦 Unlicensed P2P OTC Stablecoin Brokerage", address: "0x47ac0fb4f2d84898e4d9e7b4dab3c24507a6d503", scenario: "high" },
      { label: "🎰 High-Roller Crypto Casino Tumbler", address: "0xa090e606e30bd747d4e6245a1517ebe430f0057e", scenario: "high" },
      { label: "💍 Split Peel Ring Structuring Network", address: "0x5c69bee701ef814a2b6a3edd4b1652cb9cc5aa6f", scenario: "high" },
      { label: "🚫 OFAC Sanctioned Entity Relay Cluster", address: "0x1da5821544e25c636c1417ba96ade4cf6d2f9b5a", scenario: "high" },
    ]
  },
  {
    category: "🟡 Medium-Risk Anomalies & Bot Swarms (30–59)",
    presets: [
      { label: "🤖 Sybil Airdrop Swarm (40+ Puppet Nodes)", address: "0x1f9840a85d5af5bf1d1762f925bdaddc4201f984", scenario: "medium" },
      { label: "🔄 DEX Wash Trading Liquidity Ring", address: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2", scenario: "medium" },
      { label: "📦 Unverified Proxy Contract Execution", address: "0x514910771af9ca656af840dff83e8264ecf986ca", scenario: "medium" },
      { label: "⛽ High-Velocity Gas Subsidized Bot Cluster", address: "0x7a250d5630b4cf539739df2c5dacb4c659f2488d", scenario: "medium" },
      { label: "🧱 Flashbots Private Miner Bribe Relay", address: "0x00000000000000adc04c56bf30ac9d3c0aaf14dc", scenario: "medium" },
      { label: "✨ Address Poisoning / Dusting Attack", address: "0x000000000000000000000000000000000000dead", scenario: "medium" },
    ]
  },
  {
    category: "🟢 Low-Risk & Institutional Flows (0–29)",
    presets: [
      { label: "🛡️ Coinbase Prime Institutional Custody", address: "0x8ba1f109551bD432803012645Ac136ddd64DBA72", scenario: "clean" },
      { label: "🏦 Audited Aave V3 Lending & Flash Mint", address: "0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2", scenario: "clean" },
      { label: "🔐 Gnosis Safe 3/5 Corporate Treasury", address: "0x12302fE9c02ff50939BaAaaf415fc226C078613C", scenario: "clean" },
      { label: "🏢 Tier-1 KYC Market Maker (Wintermute)", address: "0xdbf5e9c5206d0db70a90108bf936da60221dc080", scenario: "clean" },
    ]
  }
]

const TOPOLOGY_MOTIFS: Array<{ id: GraphTopologyMotif; label: string; desc: string }> = [
  { id: "adaptive", label: "Asymmetric Cluster Web", desc: "Balanced multi-pocket organic constellation" },
  { id: "peel_cascade", label: "3-River Peel Cascade", desc: "Parallel serpentine peeling rivers + cold stashes" },
  { id: "starburst_drainer", label: "Bow-Tie Drainer Starburst", desc: "Victim crescent fan-in pinched to collector mules" },
  { id: "mixer_mesh", label: "Binary Star Mixer Mesh", desc: "Twin high-density orbiting privacy orbs" },
  { id: "bridge_multiverse", label: "6-Island Bridge Archipelago", desc: "Six separated L2 chain islands with bridge spans" },
  { id: "sybil_ring_mesh", label: "Polygon Wash Satellites", desc: "Quadrant geometric wash loops around center" },
  { id: "orbital_helix", label: "3-Arm Spiral Galaxy", desc: "Counter-curved logarithmic spiral arms" },
  { id: "hierarchical_pyramid", label: "Top-Down Pyramid Funnel", desc: "Vertical apex-to-base multi-tier divergence" },
  { id: "triangular_lattice", label: "Honeycomb DeFi Lattice", desc: "Tilted isometric staggered mesh grid" },
  { id: "bipartite_corridor", label: "Dual-Wall Harp Corridor", desc: "Left ingress wall cross-wired to right exit sinks" },
]

const THREAT_COMBINATIONS: Array<{ id: string; label: string; defaultMotif: GraphTopologyMotif }> = [
  { id: "", label: "Single Scenario (No Fusion)", defaultMotif: "adaptive" },
  { id: "drainer+tornado_cash", label: "Phishing Drainer + Tornado Cash", defaultMotif: "starburst_drainer" },
  { id: "lazarus+stargate+layerzero", label: "Lazarus APT + Stargate + LayerZero", defaultMotif: "bridge_multiverse" },
  { id: "nested_mixer+split_peel_ring", label: "Nested Mixer + Split Peel Rings", defaultMotif: "peel_cascade" },
  { id: "flash_loan+wash_trading+sybil", label: "Flash Loan + Wash Ring + Sybil", defaultMotif: "sybil_ring_mesh" },
  { id: "pig_butchering+otc_brokerage+offshore_cex", label: "Pig Butchering + OTC + Offshore CEX", defaultMotif: "hierarchical_pyramid" },
  { id: "tornado_cash+darknet+offshore_cex", label: "Mixer + Darknet Escrow + CEX", defaultMotif: "mixer_mesh" },
  { id: "ransomware+stargate+split_peel_ring", label: "Ransomware + Cross-Bridge + Peel", defaultMotif: "orbital_helix" },
  { id: "infinite_mint+flash_loan+wash_trading", label: "Infinite Mint + Flash Loan + Wash", defaultMotif: "triangular_lattice" },
  { id: "sanctioned_entity+otc_brokerage", label: "OFAC Entity + OTC Desk Harp Corridor", defaultMotif: "bipartite_corridor" },
  { id: "casino+dusting_attack+sybil", label: "Crypto Casino + Dusting + Sybil", defaultMotif: "orbital_helix" },
  { id: "corporate_multisig+aave_lending+market_maker", label: "Multisig Custody + Aave + Market Maker", defaultMotif: "triangular_lattice" },
]

/**
 * Computes motif-specific 2D coordinates so every graph motif & combination exhibits
 * a genuinely distinct spatial arrangement across both full-canvas D3 physics and mini cards.
 */
function computeArrangementTargets(params: {
  nodes: GraphNode[]
  links: GraphLink[]
  width: number
  height: number
  motif: GraphTopologyMotif
  seed: number
  padding?: number
}): {
  targets: Map<string, { x: number; y: number }>
  distFromTarget: Map<string, number>
  branchRoot: Map<string, string>
  degreeMap: Map<string, number>
} {
  const { nodes, links, width, height, motif, seed } = params
  const pad = params.padding ?? Math.min(width, height) * 0.08
  const usableW = Math.max(80, width - pad * 2)
  const usableH = Math.max(60, height - pad * 2)
  const cx = width / 2
  const cy = height / 2

  const adjMap = new Map<string, string[]>()
  const degreeMap = new Map<string, number>()
  nodes.forEach(n => {
    adjMap.set(n.id, [])
    degreeMap.set(n.id, 0)
  })
  links.forEach(l => {
    const sId = typeof l.source === "object" ? (l.source as any).id : l.source
    const tId = typeof l.target === "object" ? (l.target as any).id : l.target
    if (adjMap.has(sId)) {
      adjMap.get(sId)!.push(tId)
      degreeMap.set(sId, (degreeMap.get(sId) || 0) + 1)
    }
    if (adjMap.has(tId)) {
      adjMap.get(tId)!.push(sId)
      degreeMap.set(tId, (degreeMap.get(tId) || 0) + 1)
    }
  })

  const targetNode = nodes.find(n => n.nodeType === "target") || nodes[0]
  const targetId = targetNode?.id || ""

  const distFromTarget = new Map<string, number>([[targetId, 0]])
  const branchRoot = new Map<string, string>()
  const queue: string[] = [targetId]
  const hop1 = adjMap.get(targetId) || []
  hop1.forEach(h => branchRoot.set(h, h))

  let qh = 0
  while (qh < queue.length) {
    const cur = queue[qh++]
    const d = distFromTarget.get(cur) || 0
    for (const nb of adjMap.get(cur) || []) {
      if (!distFromTarget.has(nb)) {
        distFromTarget.set(nb, d + 1)
        branchRoot.set(nb, branchRoot.get(cur) || nb)
        queue.push(nb)
      }
    }
  }

  const uniqueRoots = Array.from(new Set(Array.from(branchRoot.values())))
  const rootIndexMap = new Map<string, number>()
  uniqueRoots.forEach((r, idx) => rootIndexMap.set(r, idx))

  const targets = new Map<string, { x: number; y: number }>()
  const N = Math.max(1, nodes.length)

  if (motif === "peel_cascade") {
    // 3 parallel horizontal sinusoidal rivers flowing left -> right
    const laneCount = 3
    nodes.forEach((n, idx) => {
      if (n.id === targetId) {
        targets.set(n.id, { x: pad + usableW * 0.06, y: cy })
        return
      }
      const hop = Math.min(5, distFromTarget.get(n.id) ?? (n.layer || 2))
      const bIdx = rootIndexMap.get(branchRoot.get(n.id) || "") ?? idx
      const lane = bIdx % laneCount
      const laneY = pad + ((lane + 0.5) / laneCount) * usableH
      const progressX = (hop / 5) * usableW * 0.86 + ((idx % 5) - 2) * (usableW * 0.025)
      const waveY = Math.sin(hop * 1.45 + lane * 1.3 + idx * 0.35) * (usableH * 0.11)
      targets.set(n.id, { x: pad + usableW * 0.08 + progressX, y: laneY + waveY })
    })
  } else if (motif === "starburst_drainer") {
    // Bow-Tie Split: Left Ingress Fan -> Pinched Target Hub -> Right Mule Fan
    const leftNodes: GraphNode[] = []
    const rightNodes: GraphNode[] = []
    nodes.forEach((n, idx) => {
      if (n.id === targetId) {
        targets.set(n.id, { x: cx, y: cy })
      } else if (n.nodeType === "victim" || n.layer === 1 || (idx % 3 === 0 && n.nodeType !== "cex" && n.nodeType !== "mixer")) {
        leftNodes.push(n)
      } else {
        rightNodes.push(n)
      }
    })
    leftNodes.forEach((n, i) => {
      const frac = leftNodes.length <= 1 ? 0.5 : i / (leftNodes.length - 1)
      const angle = Math.PI * 0.65 + frac * Math.PI * 0.70
      const hop = distFromTarget.get(n.id) ?? (n.layer || 2)
      const dist = (0.24 + (hop % 3) * 0.11) * usableW
      targets.set(n.id, { x: cx + dist * Math.cos(angle), y: cy + dist * 0.68 * Math.sin(angle) })
    })
    rightNodes.forEach((n, i) => {
      const frac = rightNodes.length <= 1 ? 0.5 : i / (rightNodes.length - 1)
      const angle = -Math.PI * 0.36 + frac * Math.PI * 0.72
      const hop = distFromTarget.get(n.id) ?? (n.layer || 3)
      const dist = (0.18 + ((hop - 1) % 4) * 0.105) * usableW
      targets.set(n.id, { x: cx + dist * Math.cos(angle), y: cy + dist * 0.72 * Math.sin(angle) })
    })
  } else if (motif === "mixer_mesh") {
    // Binary Star Dumbbell: Left Twin Globe <-> Right Twin Globe
    const leftC = { x: cx - usableW * 0.25, y: cy }
    const rightC = { x: cx + usableW * 0.25, y: cy }
    nodes.forEach((n, idx) => {
      if (n.id === targetId) {
        targets.set(n.id, { x: leftC.x, y: leftC.y })
        return
      }
      const bIdx = rootIndexMap.get(branchRoot.get(n.id) || "") ?? idx
      const isRight = n.nodeType === "mixer" || n.nodeType === "sanctioned_pool" || n.nodeType === "cex" || bIdx % 2 === 1
      const c = isRight ? rightC : leftC
      const ang = ((idx * 137.508 + seed) % 360) * (Math.PI / 180)
      const r = (0.06 + ((distFromTarget.get(n.id) || 2) / 6) * 0.17) * Math.min(usableW, usableH * 1.45)
      targets.set(n.id, { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang) })
    })
  } else if (motif === "bridge_multiverse") {
    // 6-Island Archipelago Grid around empty sea
    const islands = [
      { x: pad + usableW * 0.18, y: pad + usableH * 0.22 },
      { x: cx, y: pad + usableH * 0.16 },
      { x: pad + usableW * 0.82, y: pad + usableH * 0.22 },
      { x: pad + usableW * 0.18, y: pad + usableH * 0.78 },
      { x: cx, y: pad + usableH * 0.84 },
      { x: pad + usableW * 0.82, y: pad + usableH * 0.78 },
    ]
    nodes.forEach((n, idx) => {
      if (n.id === targetId) {
        targets.set(n.id, { x: cx, y: cy })
        return
      }
      const bIdx = rootIndexMap.get(branchRoot.get(n.id) || "") ?? idx
      const island = islands[bIdx % islands.length]
      const ang = ((idx * 119 + seed) % 360) * (Math.PI / 180)
      const r = (0.03 + ((idx % 5) * 0.025)) * Math.min(usableW, usableH * 1.3)
      targets.set(n.id, { x: island.x + r * Math.cos(ang), y: island.y + r * Math.sin(ang) })
    })
  } else if (motif === "sybil_ring_mesh") {
    // Nested Polygon Satellite Halos in 4 quadrants around target
    const ringCenters = [
      { x: cx - usableW * 0.24, y: cy - usableH * 0.22 },
      { x: cx + usableW * 0.24, y: cy - usableH * 0.22 },
      { x: cx - usableW * 0.24, y: cy + usableH * 0.22 },
      { x: cx + usableW * 0.24, y: cy + usableH * 0.22 },
    ]
    const buckets: GraphNode[][] = [[], [], [], []]
    nodes.forEach((n, idx) => {
      if (n.id === targetId) {
        targets.set(n.id, { x: cx, y: cy })
      } else {
        const bIdx = rootIndexMap.get(branchRoot.get(n.id) || "") ?? idx
        buckets[bIdx % 4].push(n)
      }
    })
    buckets.forEach((grp, gIdx) => {
      const center = ringCenters[gIdx]
      const polyR = Math.min(usableW, usableH * 1.3) * 0.17
      grp.forEach((n, i) => {
        const layerRing = (i >= Math.ceil(grp.length * 0.65)) ? polyR * 0.52 : polyR
        const ang = (i / Math.max(1, grp.length)) * Math.PI * 2 + gIdx * 0.4
        targets.set(n.id, { x: center.x + layerRing * Math.cos(ang), y: center.y + layerRing * Math.sin(ang) })
      })
    })
  } else if (motif === "orbital_helix") {
    // 3 Sweeping Logarithmic Spiral Galaxy Arms
    const arms = 3
    nodes.forEach((n, idx) => {
      if (n.id === targetId) {
        targets.set(n.id, { x: cx, y: cy })
        return
      }
      const bIdx = rootIndexMap.get(branchRoot.get(n.id) || "") ?? idx
      const arm = bIdx % arms
      const hop = distFromTarget.get(n.id) ?? (n.layer || 2)
      const t = Math.min(1, (hop + (idx % 6) * 0.22) / 5.5)
      const theta = arm * ((Math.PI * 2) / arms) + t * Math.PI * 2.15 + ((seed % 360) * Math.PI) / 180
      const rx = usableW * 0.44 * (0.14 + t * 0.86)
      const ry = usableH * 0.44 * (0.14 + t * 0.86)
      targets.set(n.id, { x: cx + rx * Math.cos(theta), y: cy + ry * Math.sin(theta) })
    })
  } else if (motif === "hierarchical_pyramid") {
    // Top-Down Vertical Expanding Pyramid Cascade
    const byHop: GraphNode[][] = [[], [], [], [], [], []]
    nodes.forEach(n => {
      const h = n.id === targetId ? 0 : Math.min(5, Math.max(1, distFromTarget.get(n.id) ?? (n.layer || 3)))
      byHop[h].push(n)
    })
    byHop.forEach((row, hIdx) => {
      const yPos = pad + (hIdx / 5) * usableH
      const rowSpanW = Math.min(usableW, (0.18 + hIdx * 0.165) * usableW)
      row.forEach((n, colIdx) => {
        const xPos = row.length <= 1 ? cx : cx - rowSpanW / 2 + (colIdx / (row.length - 1)) * rowSpanW
        targets.set(n.id, { x: xPos, y: yPos + ((colIdx % 2) - 0.5) * (usableH * 0.025) })
      })
    })
  } else if (motif === "triangular_lattice") {
    // Tilted Staggered Honeycomb Isometric Grid
    const cols = Math.max(4, Math.ceil(Math.sqrt(N * 1.45)))
    const rows = Math.max(3, Math.ceil(N / cols))
    const cellW = usableW / Math.max(1, cols)
    const cellH = usableH / Math.max(1, rows)
    const rot = ((seed % 40) - 20) * (Math.PI / 180)
    const cosR = Math.cos(rot), sinR = Math.sin(rot)
    nodes.forEach((n, idx) => {
      const r = Math.floor(idx / cols)
      const c = idx % cols
      const gx = (c + (r % 2) * 0.5 - (cols - 1) / 2) * cellW * 0.88
      const gy = (r - (rows - 1) / 2) * cellH * 0.88
      targets.set(n.id, { x: cx + gx * cosR - gy * sinR, y: cy + gx * sinR + gy * cosR })
    })
  } else if (motif === "bipartite_corridor") {
    // Left Ingress Wall <-> Center Bridge Hub <-> Right Exit Wall
    const leftWall: GraphNode[] = []
    const midSpine: GraphNode[] = []
    const rightWall: GraphNode[] = []
    nodes.forEach((n, idx) => {
      if (n.id === targetId || n.nodeType === "bridge" || n.nodeType === "mixer") {
        midSpine.push(n)
      } else if (n.nodeType === "victim" || n.nodeType === "sybil_node" || n.layer === 1 || idx % 3 === 0) {
        leftWall.push(n)
      } else {
        rightWall.push(n)
      }
    })
    leftWall.forEach((n, i) => {
      const y = leftWall.length <= 1 ? cy : pad + (i / (leftWall.length - 1)) * usableH
      targets.set(n.id, { x: pad + usableW * 0.10 + ((i % 2) * usableW * 0.04), y })
    })
    midSpine.forEach((n, i) => {
      const y = midSpine.length <= 1 ? cy : pad + usableH * 0.08 + (i / (midSpine.length - 1)) * (usableH * 0.84)
      targets.set(n.id, { x: cx + (((i % 3) - 1) * usableW * 0.06), y })
    })
    rightWall.forEach((n, i) => {
      const y = rightWall.length <= 1 ? cy : pad + (i / (rightWall.length - 1)) * usableH
      targets.set(n.id, { x: pad + usableW * 0.90 - ((i % 2) * usableW * 0.04), y })
    })
  } else {
    // "adaptive": Asymmetric Community Lobes rotated deterministically by seed
    const branchSizes = new Map<string, number>()
    branchRoot.forEach(r => branchSizes.set(r, (branchSizes.get(r) || 0) + 1))
    const clusterCenters = new Map<string, { x: number; y: number; angle: number }>()
    const baseRotation = ((seed % 360) * Math.PI) / 180

    uniqueRoots.forEach((rootId, i) => {
      const hash = rootId.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
      const angleJitter = ((hash % 23) - 11) * 0.04
      const angle = baseRotation + (i / Math.max(1, uniqueRoots.length)) * 2 * Math.PI + angleJitter
      const clusterSz = branchSizes.get(rootId) || 2
      const lobeScale = Math.min(usableW, usableH * 1.4)
      const lobeDist = lobeScale * (0.20 + Math.min(0.24, clusterSz * 0.016) + (hash % 15) * 0.004)
      clusterCenters.set(rootId, {
        x: cx + lobeDist * Math.cos(angle),
        y: cy + lobeDist * Math.sin(angle),
        angle
      })
    })

    nodes.forEach(n => {
      if (n.id === targetId) {
        targets.set(n.id, { x: cx, y: cy })
        return
      }
      const hops = distFromTarget.get(n.id) || (n.layer || 2)
      const root = branchRoot.get(n.id) || uniqueRoots[0] || ""
      const center = clusterCenters.get(root) || { x: cx, y: cy, angle: Math.PI / 4 }
      const addrCode = n.address ? n.address.charCodeAt(4) * 7 + n.address.charCodeAt(6) * 13 : 17
      const localAngle = center.angle + Math.sin(addrCode + hops * 2.1) * 1.35
      const localSpread = ((hops - 1) * 0.06 + (addrCode % 30) * 0.002) * Math.min(usableW, usableH * 1.3)
      targets.set(n.id, {
        x: center.x + localSpread * Math.cos(localAngle),
        y: center.y + localSpread * Math.sin(localAngle),
      })
    })
  }

  return { targets, distFromTarget, branchRoot, degreeMap }
}

const TEMPORAL_STAGES: { id: TemporalStage; title: string; subtitle: string; icon: string; layer: number[] }[] = [
  { id: "all", title: "Full Network", subtitle: "All lifecycle hops", icon: "🌐", layer: [0, 1, 2, 3, 4, 5] },
  { id: "genesis", title: "1. Historic Genesis", subtitle: "Victims & seed funders", icon: "⏳", layer: [0, 1] },
  { id: "target", title: "2. Exploit Target", subtitle: "Fund aggregator hub", icon: "🎯", layer: [2] },
  { id: "mixers", title: "3. Anonymity Pools", subtitle: "Mixers & bridge routers", icon: "🌪️", layer: [3] },
  { id: "peeling", title: "4. Peel Chains", subtitle: "Sequential balance splitters", icon: "⛓️", layer: [4] },
  { id: "offramps", title: "5. Recent Liquidation", subtitle: "CEX off-ramps (Recent)", icon: "⚠️", layer: [5] }
]

function GraphContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const svgRef = useRef<SVGSVGElement>(null)
  const threeMountRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const zoomRef = useRef<any>(null)
  
  const [address, setAddress] = useState(searchParams.get("address") || "0x742d35Cc6634C0532925a3b844Bc9e7595f2bd3e")
  const [graphData, setGraphData] = useState<GraphData | null>(null)
  const [depth, setDepth] = useState([5])
  const [viewMode, setViewMode] = useState<GraphViewMode>("2d-force")
  const [selectedStage, setSelectedStage] = useState<TemporalStage>("all")
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null)
  const [hoverNode, setHoverNode] = useState<GraphNode | null>(null)
  const [hoverLink, setHoverLink] = useState<GraphLink | null>(null)
  const [selectedLink, setSelectedLink] = useState<GraphLink | null>(null)
  const [riskFilter, setRiskFilter] = useState<"all" | RiskLevel>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [minVolume, setMinVolume] = useState<number>(0)
  const [pathSource, setPathSource] = useState<string | null>(null)
  const [pathTarget, setPathTarget] = useState<string | null>(null)
  const [activePath, setActivePath] = useState<string[]>([])
  const [isPlayingTimeline, setIsPlayingTimeline] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [nodeSearchQ, setNodeSearchQ] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [loadingStage, setLoadingStage] = useState<string>("Connecting to multi-chain RPC archive nodes...")
  const [loadingProgress, setLoadingProgress] = useState<number>(0)
  const [loadingLog, setLoadingLog] = useState<string>("eth_getBlockByNumber('latest')")
  const [currentSeed, setCurrentSeed] = useState<number | null>(null)
  const [dataMode, setDataMode] = useState<"auto" | "synthetic">("auto")
  const [chain, setChain] = useState<string>("ethereum")
  const [motif, setMotif] = useState<GraphTopologyMotif>("adaptive")
  const [combination, setCombination] = useState<string>("")
  const [possibilities, setPossibilities] = useState<GraphPossibilityItem[]>([])
  const [showPossibilities, setShowPossibilities] = useState(false)
  const [isLoadingPossibilities, setIsLoadingPossibilities] = useState(false)
  const simulationRef = useRef<any>(null)
  const nodePositionsRef = useRef<Map<string, { x: number; y: number }>>(new Map())
  const d3SelectionsRef = useRef<any>(null)

  // ─── Fetch Graph Topology API (Live RPC First + Deterministic Fallback) ──
  const fetchGraphData = useCallback(async (
    addr: string,
    d: number,
    isFastDepthChange = false,
    explicitSeed?: number,
    modeOverride?: "auto" | "synthetic",
    chainOverride?: string,
    motifOverride?: GraphTopologyMotif,
    combinationOverride?: string
  ) => {
    const seedToUse = explicitSeed !== undefined ? explicitSeed : currentSeed
    const seedQuery = seedToUse ? `&seed=${seedToUse}` : ""
    const effectiveMode = modeOverride || dataMode
    const modeQuery = `&mode=${effectiveMode}`
    const effectiveChain = chainOverride || chain
    const chainQuery = `&chain=${encodeURIComponent(effectiveChain)}`
    const effectiveMotif = motifOverride !== undefined ? motifOverride : motif
    const motifQuery = effectiveMotif && effectiveMotif !== "adaptive" ? `&motif=${encodeURIComponent(effectiveMotif)}` : ""
    const effectiveCombination = combinationOverride !== undefined ? combinationOverride : combination
    const combinationQuery = effectiveCombination ? `&combination=${encodeURIComponent(effectiveCombination)}` : ""

    if (isFastDepthChange) {
      // Immediate, zero-delay update for hop-depth slider navigation
      try {
        const res = await fetch(`/api/graph?address=${encodeURIComponent(addr)}&depth=${d}${seedQuery}${modeQuery}${chainQuery}${motifQuery}${combinationQuery}`)
        if (!res.ok) throw new Error("Failed to fetch graph data")
        const data = await res.json()
        setGraphData(data)
        if (data.provenance === "VERIFIED_ON_CHAIN") {
          setCurrentSeed(null)
        } else if (data.seed && effectiveMode === "synthetic") {
          setCurrentSeed(data.seed)
        }
        // Keep selectedNode if it still exists in the new depth
        setSelectedNode(prev => {
          if (!prev) return data.nodes?.[0] || null
          const exists = data.nodes?.find((n: GraphNode) => n.id === prev.id)
          return exists || data.nodes?.[0] || null
        })
        setSelectedLink(null)
        setActivePath([])
      } catch {
        toast.error("Failed to update hop depth")
      }
      return
    }

    setIsLoading(true)
    nodePositionsRef.current.clear()
    setLoadingProgress(18)
    setLoadingStage(effectiveMode === "synthetic" ? "Synthesizing asymmetric forensic motif topology..." : `Querying ${effectiveChain.toUpperCase()} asset transfers & reconstructing counterparty clusters...`)
    setLoadingLog(effectiveMode === "synthetic" ? `[GRAPH] Generating BFS scenario (target: ${addr.slice(0, 10)}…, depth: ${d})` : `[RPC] alchemy_getAssetTransfers(chain: ${effectiveChain}, address: ${addr.slice(0, 10)}…, depth: ${d})`)

    // Start background network fetch concurrently
    const networkPromise = fetch(`/api/graph?address=${encodeURIComponent(addr)}&depth=${d}${seedQuery}${modeQuery}${chainQuery}${motifQuery}${combinationQuery}`)
      .then(res => {
        if (!res.ok) throw new Error("Failed to fetch graph data")
        return res.json()
      })

    // Progressive forensic graph stages
    const step1 = new Promise(resolve => setTimeout(resolve, 350)).then(() => {
      setLoadingProgress(45)
      setLoadingStage("Mapping internal transfer hops, bridge relays & peel splitters...")
      setLoadingLog(`[BFS_HOP] Expanding directional transfer paths & cross-cluster satellites`)
    })

    const step2 = new Promise(resolve => setTimeout(resolve, 700)).then(() => {
      setLoadingProgress(75)
      setLoadingStage("Evaluating risk heuristics, mixer proximity & entity attribution...")
      setLoadingLog(`[SCORING] Computing deterministic node risk tiers & chromatic clusters`)
    })

    const step3 = new Promise(resolve => setTimeout(resolve, 1000)).then(() => {
      setLoadingProgress(92)
      setLoadingStage("Synthesizing multi-cluster constellation graph...")
      setLoadingLog(`[TOPOLOGY] Rendering high-density constellation (depth ${d})`)
    })

    try {
      const [data] = await Promise.all([networkPromise, step1, step2, step3])
      setLoadingProgress(100)
      await new Promise(resolve => setTimeout(resolve, 180))

      setGraphData(data)
      if (data.provenance === "VERIFIED_ON_CHAIN") {
        setCurrentSeed(null)
      } else if (data.seed && effectiveMode === "synthetic") {
        setCurrentSeed(data.seed)
      }
      if (data.nodes && data.nodes.length > 0) {
        setSelectedNode(data.nodes[0])
      }
      setSelectedLink(null)
      setActivePath([])
      toast.success(`Forensic constellation ready (${data.nodes?.length || 0} nodes, ${data.links?.length || 0} links)`)
    } catch {
      toast.error("Failed to query forensic graph topology")
    } finally {
      setIsLoading(false)
      setLoadingProgress(0)
    }
  }, [currentSeed, dataMode, chain, motif, combination])

  // ─── Generate 12 Graph Possibilities & Distinct Arrangements Side-by-Side ──
  const fetchPossibilities = async (shuffleSeed = false) => {
    setShowPossibilities(true)
    setIsLoadingPossibilities(true)
    try {
      const seedParam = shuffleSeed ? `&seed=${Math.floor(Math.random() * 899999) + 100000}` : ""
      const res = await fetch(
        `/api/graph?address=${encodeURIComponent(address)}&depth=${depth[0]}&chain=${encodeURIComponent(chain)}&possibilities=12${seedParam}`
      )
      if (!res.ok) throw new Error("Failed to generate graph possibilities")
      const json = await res.json()
      setPossibilities(json.possibilities || [])
    } catch {
      toast.error("Could not synthesize multi-graph possibilities")
    } finally {
      setIsLoadingPossibilities(false)
    }
  }

  const applyPossibility = (item: GraphPossibilityItem) => {
    nodePositionsRef.current.clear()
    setDataMode("synthetic")
    setMotif(item.motif)
    setCombination(item.combination)
    setCurrentSeed(item.seed)
    setGraphData(item.graph)
    if (item.graph.nodes?.length) setSelectedNode(item.graph.nodes[0])
    setSelectedLink(null)
    setActivePath([])
    toast.success(`Loaded arrangement: ${item.title} (${item.graph.nodes.length} nodes)`)
  }

  const handleExplore = (targetAddr?: string) => {
    const addr = (targetAddr || address).trim()
    if (!addr) {
      toast.error("Please enter a wallet address or transaction ID")
      return
    }
    setCurrentSeed(null)
    setAddress(addr)
    fetchGraphData(addr, depth[0], false, undefined, dataMode)
  }

  // 🎲 Randomize Unique Scenario, Motif & Threat Combination Permutation
  const handleRandomize = () => {
    const allPresets = PRESET_GROUPS.flatMap(g => g.presets)
    const randomPreset = allPresets[Math.floor(Math.random() * allPresets.length)]
    const randomMotif = TOPOLOGY_MOTIFS[Math.floor(Math.random() * TOPOLOGY_MOTIFS.length)].id
    const randomCombo = THREAT_COMBINATIONS[Math.floor(Math.random() * THREAT_COMBINATIONS.length)].id
    const newSeed = Math.floor(Math.random() * 899999) + 100000
    setDataMode("synthetic")
    setCurrentSeed(newSeed)
    setMotif(randomMotif)
    setCombination(randomCombo)
    setAddress(randomPreset.address)
    const randomDepth = Math.floor(Math.random() * 2) + 4
    setDepth([randomDepth])
    fetchGraphData(randomPreset.address, randomDepth, false, newSeed, "synthetic", chain, randomMotif, randomCombo)
    toast.success(`New possibility: ${randomMotif.replace(/_/g, " ")}${randomCombo ? ` · ${randomCombo}` : ""}`)
  }

  useEffect(() => {
    const urlAddress = searchParams.get("address") || "0x742d35Cc6634C0532925a3b844Bc9e7595f2bd3e"
    if (urlAddress && !graphData && !isLoading) {
      setAddress(urlAddress)
      fetchGraphData(urlAddress, depth[0])
    }
  }, [searchParams, fetchGraphData, graphData, isLoading, depth])

  // ─── Auto Timeline Stepper ─────────────────────────────────────────────
  useEffect(() => {
    if (!isPlayingTimeline) return
    const stageOrder: TemporalStage[] = ["genesis", "target", "mixers", "peeling", "offramps", "all"]
    let idx = 0
    const interval = setInterval(() => {
      setSelectedStage(stageOrder[idx])
      idx = (idx + 1) % stageOrder.length
    }, 3000)
    return () => clearInterval(interval)
  }, [isPlayingTimeline])

  // ─── Filtered Nodes and Links ──────────────────────────────────────────
  const filteredData = useMemo(() => {
    if (!graphData) return { nodes: [], links: [] }

    const activeStageObj = TEMPORAL_STAGES.find(s => s.id === selectedStage)
    const allowedLayers = activeStageObj ? activeStageObj.layer : [0, 1, 2, 3, 4, 5]

    const nodes = graphData.nodes.filter(n => {
      const nodeLayer = n.layer !== undefined ? n.layer : n.nodeType === "victim" ? 1 : n.nodeType === "target" ? 2 : n.nodeType === "mixer" || n.nodeType === "bridge" ? 3 : n.nodeType === "peel_hop" ? 4 : 5
      if (selectedStage !== "all" && !allowedLayers.includes(nodeLayer)) return false
      if (riskFilter !== "all" && n.riskLevel !== riskFilter) return false
      if (typeFilter !== "all" && n.nodeType !== typeFilter) return false
      if (n.volume < minVolume) return false
      if (nodeSearchQ && !n.label.toLowerCase().includes(nodeSearchQ.toLowerCase()) && !n.address.toLowerCase().includes(nodeSearchQ.toLowerCase())) return false
      return true
    })

    const nodeIds = new Set(nodes.map(n => n.id))
    const links = graphData.links.filter(l => {
      const sId = typeof l.source === "object" ? (l.source as any).id : l.source
      const tId = typeof l.target === "object" ? (l.target as any).id : l.target
      return nodeIds.has(sId) && nodeIds.has(tId)
    })

    return { nodes, links }
  }, [graphData, riskFilter, typeFilter, minVolume, selectedStage, nodeSearchQ])

  // ─── Shortest Path Calculation ─────────────────────────────────────────
  const calculatePath = useCallback((src: string, tgt: string) => {
    if (!graphData || !src || !tgt) return []
    const adj = new Map<string, string[]>()
    graphData.links.forEach(l => {
      const s = typeof l.source === "object" ? (l.source as any).id : l.source
      const t = typeof l.target === "object" ? (l.target as any).id : l.target
      if (!adj.has(s)) adj.set(s, [])
      if (!adj.has(t)) adj.set(t, [])
      adj.get(s)!.push(t)
      adj.get(t)!.push(s)
    })

    const queue: [string, string[]][] = [[src, [src]]]
    const visited = new Set<string>([src])
    while (queue.length > 0) {
      const [curr, path] = queue.shift()!
      if (curr === tgt) return path
      for (const neighbor of adj.get(curr) || []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor)
          queue.push([neighbor, [...path, neighbor]])
        }
      }
    }
    return []
  }, [graphData])

  const handleTracePath = (targetId: string) => {
    if (!pathSource) {
      setPathSource(targetId)
      toast.info("Start node selected. Click a destination node to trace laundering path.")
    } else {
      setPathTarget(targetId)
      const path = calculatePath(pathSource, targetId)
      if (path.length > 0) {
        setActivePath(path)
        toast.success(`Identified tainted path: ${path.length} hops`)
      } else {
        toast.error("No direct connected path found between selected nodes.")
      }
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    toast.success("Address copied to clipboard")
    setTimeout(() => setCopied(false), 2000)
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 1. D3 2D FORCE SIMULATION RENDERER (WITH FLOW DASH ANIMATIONS)
  // ═════════════════════════════════════════════════════════════════════════
  // ═════════════════════════════════════════════════════════════════════════
  // 1. D3 2D FORCE SIMULATION RENDERER (CONSTELLATION BASELINE)
  // ═════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (viewMode !== "2d-force" && viewMode !== "hierarchical-tree" && viewMode !== "radial-ego") return
    if (!filteredData.nodes || filteredData.nodes.length === 0 || !svgRef.current) return

    const svg = d3.select(svgRef.current)
    svg.selectAll("*").remove()

    const container = containerRef.current
    const width = container ? container.clientWidth || 900 : 900
    const height = container ? container.clientHeight || 650 : 650

    const g = svg.append("g")

    // Zoom & Pan Behavior + Click empty canvas to clear focus highlight
    const zoomBehavior = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.15, 6])
      .on("zoom", (event) => g.attr("transform", event.transform))
    svg.call(zoomBehavior as any)
    svg.on("click", (event: any) => {
      if (event.target === svgRef.current) {
        setSelectedNode(null)
        setSelectedLink(null)
      }
    })
    zoomRef.current = zoomBehavior

    // Defs: Filters, Gradients, & Keyframes
    const defs = svg.append("defs")

    const styleEl = defs.append("style")
    styleEl.text(`
      @keyframes flowDash {
        from { stroke-dashoffset: 24; }
        to { stroke-dashoffset: 0; }
      }
      @keyframes particleGlide {
        from { stroke-dashoffset: 40; }
        to { stroke-dashoffset: 0; }
      }
      @keyframes targetBreath {
        0%, 100% { opacity: 0.40; transform: scale(1); }
        50% { opacity: 0.85; transform: scale(1.06); }
      }
      .flowing-edge {
        stroke-dasharray: 6, 4;
        animation: flowDash 2.0s linear infinite;
      }
      .particle-edge {
        stroke-dasharray: 2, 18;
        animation: particleGlide 2.8s linear infinite;
        pointer-events: none;
      }
      .target-pulse {
        animation: targetBreath 3.2s ease-in-out infinite;
        transform-origin: center;
      }
      .callout-badge {
        transition: opacity 0.15s ease, filter 0.15s ease;
      }
      .callout-badge:hover {
        filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.3));
      }
    `)

    // Controlled Gaussian Blur Glow Filters (Anti-aliased, restrained bloom)
    const filterSubtle = defs.append("filter").attr("id", "subtle-glow").attr("x", "-40%").attr("y", "-40%").attr("width", "180%").attr("height", "180%")
    filterSubtle.append("feGaussianBlur").attr("stdDeviation", "2.0").attr("result", "blur")
    const feMergeSubtle = filterSubtle.append("feMerge")
    feMergeSubtle.append("feMergeNode").attr("in", "blur")
    feMergeSubtle.append("feMergeNode").attr("in", "SourceGraphic")

    const filterEntity = defs.append("filter").attr("id", "entity-glow").attr("x", "-60%").attr("y", "-60%").attr("width", "220%").attr("height", "220%")
    filterEntity.append("feGaussianBlur").attr("stdDeviation", "3.2").attr("result", "blur")
    const feMergeEntity = filterEntity.append("feMerge")
    feMergeEntity.append("feMergeNode").attr("in", "blur")
    feMergeEntity.append("feMergeNode").attr("in", "SourceGraphic")

    const filterTarget = defs.append("filter").attr("id", "target-glow").attr("x", "-80%").attr("y", "-80%").attr("width", "260%").attr("height", "260%")
    filterTarget.append("feGaussianBlur").attr("stdDeviation", "4.8").attr("result", "blur")
    const feMergeTarget = filterTarget.append("feMerge")
    feMergeTarget.append("feMergeNode").attr("in", "blur")
    feMergeTarget.append("feMergeNode").attr("in", "SourceGraphic")

    const filterCardShadow = defs.append("filter").attr("id", "card-shadow").attr("x", "-20%").attr("y", "-20%").attr("width", "140%").attr("height", "140%")
    filterCardShadow.append("feDropShadow").attr("dx", "0").attr("dy", "3").attr("stdDeviation", "4").attr("flood-color", "#000000").attr("flood-opacity", "0.90")

    // Pure Black Deep-Space Canvas Background
    const bgLayer = g.append("g").attr("class", "background-layer").attr("pointer-events", "none")

    bgLayer.append("rect")
      .attr("width", width * 4)
      .attr("height", height * 4)
      .attr("x", -width * 1.5)
      .attr("y", -height * 1.5)
      .attr("fill", "#000000")

    const starSeed = (i: number) => Math.abs(Math.sin(i * 12.9898 + 78.233))
    const starPoints = Array.from({ length: 42 }).map((_, i) => ({
      x: (starSeed(i) * width * 1.8) - width * 0.4,
      y: (starSeed(i + 60) * height * 1.8) - height * 0.4,
      r: 0.6 + starSeed(i + 120) * 0.9,
      opacity: 0.08 + starSeed(i + 180) * 0.14,
      color: ["#a855f7", "#ec4899", "#f59e0b", "#10b981", "#06b6d4", "#6366f1"][i % 6]
    }))

    starPoints.forEach(p => {
      bgLayer.append("circle")
        .attr("cx", p.x).attr("cy", p.y).attr("r", p.r)
        .attr("fill", p.color)
        .attr("opacity", p.opacity)
    })

    // Clone data for D3 mutation
    const nodesCopy = filteredData.nodes.map(d => ({ ...d }))
    const linksCopy = filteredData.links.map(d => ({ ...d }))

    // ═══════════════════════════════════════════════════════════════
    // REFERENCE CONSTELLATION NODE HIERARCHY
    // Target Hub > Major Cluster Hubs > Intermediaries > Micro Satellites
    // ═══════════════════════════════════════════════════════════════
    const getNodeMetrics = (d: any) => {
      const t = d.nodeType || ""
      const lbl = (d.label || "").toLowerCase()
      const isSatellite = lbl.includes("burner") || lbl.includes("splitter") || lbl.includes("mule") || lbl.includes("leaf") || lbl.includes("sub-router") || (d.heuristicFlags || []).some((f: string) => f.startsWith("SATELLITE_"))
      const isTarget = t === "target"
      const isMajorHub = !isSatellite && (t === "mixer" || t === "sanctioned_pool" || t === "cex" || t === "bridge" || t === "defi" || (t === "cold_wallet" && d.volume > 45000))
      const isImportant = !isSatellite && (d.riskScore >= 80 || d.volume > 35000)

      const addrSeed = (d.address?.charCodeAt(3) || 7) % 5
      const rVar = (addrSeed - 2) * 0.35

      if (isTarget) {
        return {
          core: 19,
          halo: 28,
          haloStrokeW: 1.5,
          isSatellite: false,
          glowFilter: "url(#target-glow)",
          priority: 1
        }
      }
      if (isMajorHub) {
        return {
          core: 14.5 + rVar,
          halo: 21 + rVar,
          haloStrokeW: 1.25,
          isSatellite: false,
          glowFilter: "url(#entity-glow)",
          priority: 2
        }
      }
      if (isImportant) {
        return {
          core: 10.5 + rVar,
          halo: 15.5 + rVar,
          haloStrokeW: 1.0,
          isSatellite: false,
          glowFilter: "url(#subtle-glow)",
          priority: 3
        }
      }
      if (isSatellite || (d.riskScore < 45 && d.volume < 18000)) {
        const satSize = 3.8 + (addrSeed % 3) * 1.15
        return {
          core: satSize,
          halo: satSize + 3.2,
          haloStrokeW: 0.75,
          isSatellite: true,
          glowFilter: null,
          priority: 5
        }
      }
      return {
        core: 8.5 + rVar,
        halo: 13 + rVar,
        haloStrokeW: 0.9,
        isSatellite: false,
        glowFilter: "url(#subtle-glow)",
        priority: 4
      }
    }

    // D3 Layout Simulation
    let simulation: any

    if (viewMode === "hierarchical-tree") {
      // ═══════════════════════════════════════════════════════════
      // FORENSIC SANKEY FUND-FLOW TREE (6 STAGES + BARYCENTER Y)
      // ═══════════════════════════════════════════════════════════
      const stageLabels = [
        "Origin / Victims",
        "Primary Subject",
        "Mixers / Bridges / DeFi",
        "Peel & Layering",
        "Exchange / Custody",
        "Terminal Sinks"
      ]
      const colPadding = 85
      const layerSpacing = (width - colPadding * 2) / 5

      // Stage guide columns & labels on background canvas
      stageLabels.forEach((lbl, colIdx) => {
        const colX = colPadding + colIdx * layerSpacing
        bgLayer.append("line")
          .attr("x1", colX).attr("y1", 38)
          .attr("x2", colX).attr("y2", height - 24)
          .attr("stroke", "#ffffff12")
          .attr("stroke-width", 1)
          .attr("stroke-dasharray", "3,5")
        bgLayer.append("text")
          .attr("x", colX).attr("y", 24)
          .attr("text-anchor", "middle")
          .attr("fill", "#6b7280")
          .attr("font-size", "9px")
          .attr("font-weight", "700")
          .attr("letter-spacing", "0.08em")
          .text(lbl.toUpperCase())
      })

      const targetId = (nodesCopy.find(n => n.nodeType === "target") || nodesCopy[0])?.id || ""
      const inLinksMap = new Map<string, string[]>()
      const outLinksMap = new Map<string, string[]>()
      nodesCopy.forEach(n => {
        inLinksMap.set(n.id, [])
        outLinksMap.set(n.id, [])
      })
      linksCopy.forEach(l => {
        const sId = typeof l.source === "object" ? (l.source as any).id : l.source
        const tId = typeof l.target === "object" ? (l.target as any).id : l.target
        outLinksMap.get(sId)?.push(tId)
        inLinksMap.get(tId)?.push(sId)
      })

      // BFS column assignment centered on target (col 1) or victim (col 0)
      const colMap = new Map<string, number>()
      colMap.set(targetId, 1)
      ;(inLinksMap.get(targetId) || []).forEach(srcId => {
        if (!colMap.has(srcId)) colMap.set(srcId, 0)
      })
      const qTree: string[] = [targetId]
      let qh = 0
      while (qh < qTree.length) {
        const cur = qTree[qh++]
        const curCol = colMap.get(cur) ?? 1
        for (const nxt of outLinksMap.get(cur) || []) {
          if (!colMap.has(nxt)) {
            colMap.set(nxt, Math.min(5, curCol + 1))
            qTree.push(nxt)
          }
        }
      }

      const buckets: any[][] = [[], [], [], [], [], []]
      nodesCopy.forEach(n => {
        let col = colMap.get(n.id)
        if (col === undefined) {
          col = n.nodeType === "victim" ? 0
            : n.nodeType === "target" ? 1
              : n.nodeType === "mixer" || n.nodeType === "sanctioned_pool" || n.nodeType === "bridge" || n.nodeType === "defi" ? 2
                : n.nodeType === "peel_hop" || n.nodeType === "otc_broker" ? 3
                  : n.nodeType === "cex" || n.nodeType === "cold_wallet" ? 4
                    : Math.min(5, Math.max(0, n.layer ?? 4))
        }
        ;(n as any)._treeCol = col
        n.fx = colPadding + col * layerSpacing
        buckets[col].push(n)
      })

      // Barycenter sort top-to-bottom within each stage column
      const nodeYTarget = new Map<string, number>()
      buckets.forEach((colNodes, colIdx) => {
        colNodes.sort((a, b) => {
          if (colIdx > 0) {
            const parentsA = (inLinksMap.get(a.id) || []).filter(p => nodeYTarget.has(p))
            const parentsB = (inLinksMap.get(b.id) || []).filter(p => nodeYTarget.has(p))
            const meanA = parentsA.length ? parentsA.reduce((s, p) => s + nodeYTarget.get(p)!, 0) / parentsA.length : (b.riskScore - a.riskScore)
            const meanB = parentsB.length ? parentsB.reduce((s, p) => s + nodeYTarget.get(p)!, 0) / parentsB.length : (a.riskScore - b.riskScore)
            if (Math.abs(meanA - meanB) > 1) return meanA - meanB
          }
          return (b.riskScore + b.volume * 0.0001) - (a.riskScore + a.volume * 0.0001)
        })
        const usableH = Math.max(240, height - 110)
        colNodes.forEach((n, idx) => {
          const yPos = colNodes.length === 1
            ? height / 2
            : 65 + (idx / Math.max(1, colNodes.length - 1)) * usableH
          n.y = yPos
          nodeYTarget.set(n.id, yPos)
        })
      })

      simulation = d3.forceSimulation(nodesCopy as any)
        .force("link", d3.forceLink(linksCopy).id((d: any) => d.id).distance(95).strength(0.22))
        .force("charge", d3.forceManyBody().strength(-130))
        .force("y", d3.forceY((d: any) => nodeYTarget.get(d.id) ?? height / 2).strength(0.75))
        .force("collide", d3.forceCollide().radius((d: any) => getNodeMetrics(d).halo + 8))
    } else if (viewMode === "radial-ego") {
      // ═══════════════════════════════════════════════════════════
      // CONCENTRIC BFS HOP-ORBIT RADIAL EGO WITH BRANCH WEDGES
      // ═══════════════════════════════════════════════════════════
      const cx = width / 2, cy = height / 2
      const adjRad = new Map<string, string[]>()
      nodesCopy.forEach(n => adjRad.set(n.id, []))
      linksCopy.forEach(l => {
        const sId = typeof l.source === "object" ? (l.source as any).id : l.source
        const tId = typeof l.target === "object" ? (l.target as any).id : l.target
        adjRad.get(sId)?.push(tId)
        adjRad.get(tId)?.push(sId)
      })

      const targetId = (nodesCopy.find(n => n.nodeType === "target") || nodesCopy[0])?.id || ""
      const hopMap = new Map<string, number>([[targetId, 0]])
      const branchRoot = new Map<string, string>()
      ;(adjRad.get(targetId) || []).forEach(nb => branchRoot.set(nb, nb))

      const qRad: string[] = [targetId]
      let qr = 0
      while (qr < qRad.length) {
        const cur = qRad[qr++]
        const hd = hopMap.get(cur)!
        for (const nb of adjRad.get(cur) || []) {
          if (!hopMap.has(nb)) {
            hopMap.set(nb, Math.min(4, hd + 1))
            branchRoot.set(nb, branchRoot.get(cur) || nb)
            qRad.push(nb)
          }
        }
      }

      const maxRingR = Math.min(width, height) * 0.43
      const ringRadii = [0, maxRingR * 0.30, maxRingR * 0.56, maxRingR * 0.79, maxRingR]

      // Draw subtle concentric forensic hop orbit circles on pure black
      ;[1, 2, 3, 4].forEach(hopIdx => {
        const rr = ringRadii[hopIdx]
        bgLayer.append("circle")
          .attr("cx", cx).attr("cy", cy).attr("r", rr)
          .attr("fill", "none")
          .attr("stroke", hopIdx === 1 ? "#ffd70022" : "#ffffff12")
          .attr("stroke-width", hopIdx === 1 ? 1.2 : 0.9)
          .attr("stroke-dasharray", "4,6")
        bgLayer.append("text")
          .attr("x", cx + 6).attr("y", cy - rr - 4)
          .attr("fill", "#6b7280")
          .attr("font-size", "9px")
          .attr("font-weight", "700")
          .text(`HOP ${hopIdx}`)
      })

      // Subtree-weighted angular wedge placement per 1-hop branch
      const branchCounts = new Map<string, number>()
      branchRoot.forEach(r => branchCounts.set(r, (branchCounts.get(r) || 0) + 1))
      const uniqueBranches = Array.from(new Set(Array.from(branchRoot.values())))
      const totalBranchNodes = Math.max(1, Array.from(branchCounts.values()).reduce((a, b) => a + b, 0))
      const branchWedge = new Map<string, { mid: number; span: number }>()
      let cursorAngle = -Math.PI / 2
      uniqueBranches.forEach(br => {
        const share = ((branchCounts.get(br) || 1) / totalBranchNodes) * Math.PI * 2
        branchWedge.set(br, { mid: cursorAngle + share / 2, span: Math.max(0.24, share) })
        cursorAngle += share
      })

      const radialAnchor = new Map<string, { x: number; y: number; r: number }>()
      nodesCopy.forEach((n, i) => {
        if (n.id === targetId || n.nodeType === "target") {
          n.fx = cx; n.fy = cy
          radialAnchor.set(n.id, { x: cx, y: cy, r: 0 })
        } else {
          const h = hopMap.get(n.id) ?? Math.min(4, Math.max(1, n.layer ?? 2))
          const r = ringRadii[h] || ringRadii[4]
          const br = branchRoot.get(n.id)
          const wedge = br ? branchWedge.get(br) : undefined
          const jitter = ((i % 9) - 4) * 0.08
          const angle = wedge ? wedge.mid + jitter * Math.min(1.6, wedge.span) : (i / nodesCopy.length) * Math.PI * 2
          const ax = cx + r * Math.cos(angle)
          const ay = cy + r * Math.sin(angle)
          n.x = ax; n.y = ay
          radialAnchor.set(n.id, { x: ax, y: ay, r })
        }
      })

      simulation = d3.forceSimulation(nodesCopy as any)
        .force("link", d3.forceLink(linksCopy).id((d: any) => d.id).distance(78).strength(0.28))
        .force("charge", d3.forceManyBody().strength(-135))
        .force("r", d3.forceRadial((d: any) => radialAnchor.get(d.id)?.r ?? ringRadii[2], cx, cy).strength(0.9))
        .force("x", d3.forceX((d: any) => radialAnchor.get(d.id)?.x ?? cx).strength(0.18))
        .force("y", d3.forceY((d: any) => radialAnchor.get(d.id)?.y ?? cy).strength(0.18))
        .force("collide", d3.forceCollide().radius((d: any) => getNodeMetrics(d).halo + 6))
    } else {
      // ═══════════════════════════════════════════════════════════
      // MOTIF-DRIVEN DISTINCT ARCHITECTURAL ARRANGEMENTS (10 SHAPES)
      // ═══════════════════════════════════════════════════════════
      const activeMotif: GraphTopologyMotif = graphData?.motif || motif || "adaptive"
      const activeSeed: number = graphData?.seed || currentSeed || 1337
      const targetNode = nodesCopy.find(n => n.nodeType === "target") || nodesCopy[0]
      const targetId = targetNode?.id || ""

      const { targets, degreeMap } = computeArrangementTargets({
        nodes: nodesCopy as GraphNode[],
        links: linksCopy as GraphLink[],
        width,
        height,
        motif: activeMotif,
        seed: activeSeed,
        padding: 58,
      })

      nodesCopy.forEach(n => {
        const cached = nodePositionsRef.current.get(n.id)
        if (cached) {
          n.x = cached.x
          n.y = cached.y
          return
        }
        const pos = targets.get(n.id)
        n.x = pos ? pos.x : width / 2
        n.y = pos ? pos.y : height / 2
      })

      // Structural motif aware edge lengths & spatial attraction strength
      const isGeometricMotif = activeMotif !== "adaptive"
      const xyPullStrength = isGeometricMotif ? 0.24 : 0.085

      const getLinkDist = (l: any) => {
        const stage = l.stage || ""
        const val = l.value || 0
        if (activeMotif === "peel_cascade" || activeMotif === "bipartite_corridor") return 48
        if (activeMotif === "bridge_multiverse") return stage === "anonymize" ? 95 : 40
        if (stage === "peel") return 38
        if (stage === "core") return val > 100000 ? 46 : 58
        if (stage === "anonymize") return 50
        if (stage === "ingress") return 68
        if (stage === "egress") return 76
        return val > 50000 ? 48 : 66
      }

      const getLinkStrength = (l: any) => {
        if (isGeometricMotif) return 0.22
        const stage = l.stage || ""
        if (stage === "peel" || stage === "anonymize") return 0.72
        if ((l.value || 0) > 80000) return 0.65
        return 0.42
      }

      simulation = d3.forceSimulation(nodesCopy as any)
        .force("link", d3.forceLink(linksCopy).id((d: any) => d.id).distance(getLinkDist).strength(getLinkStrength))
        .force("charge", d3.forceManyBody().strength((d: any) => {
          const deg = degreeMap.get(d.id) || 1
          const m = getNodeMetrics(d)
          if (isGeometricMotif) return m.isSatellite ? -32 : -78
          if (d.nodeType === "target") return -380
          if (deg >= 6 || m.priority === 2) return -220
          if (m.isSatellite) return -42
          return -75 - Math.min(80, deg * 8)
        }))
        .force("collide", d3.forceCollide().radius((d: any) => getNodeMetrics(d).halo + 6).strength(0.84))
        .force("x", d3.forceX((d: any) => targets.get(d.id)?.x ?? width / 2).strength((d: any) => (d.id === targetId && !isGeometricMotif ? 0.14 : xyPullStrength)))
        .force("y", d3.forceY((d: any) => targets.get(d.id)?.y ?? height / 2).strength((d: any) => (d.id === targetId && !isGeometricMotif ? 0.14 : xyPullStrength)))
        .alphaDecay(0.024)
        .velocityDecay(0.36)
    }

    simulationRef.current = simulation

    // ═══════════════════════════════════════════════════════════════
    // DRAW SPECTRUM-GRADIENT HAIRLINE LINKS (Dense Constellation Web)
    // ═══════════════════════════════════════════════════════════════
    const linkGroup = g.append("g").attr("class", "links-layer")
    const arrowsGroup = g.append("g").attr("class", "arrows-layer")

    const edgeGradients = linksCopy.map((l, i) => {
      const sCol = "#ffd700" // Bright Radiant Gold Origin
      const tCol = "#ffea00" // Luminous Bright Yellow-Gold Destination
      const gradId = `edge-grad-${i}`
      const grad = defs.append("linearGradient")
        .attr("id", gradId)
        .attr("gradientUnits", "userSpaceOnUse")
      grad.append("stop").attr("offset", "0%").attr("stop-color", sCol).attr("stop-opacity", 0.96)
      grad.append("stop").attr("offset", "100%").attr("stop-color", tCol).attr("stop-opacity", 0.96)
      ;(l as any)._gradId = gradId
      ;(l as any)._sCol = sCol
      ;(l as any)._tCol = tCol
      return grad
    })

    const linkPairCount = new Map<string, number>()
    const linkPairIdx = new Map<string, number>()
    linksCopy.forEach(l => {
      const sId = typeof l.source === "object" ? (l.source as any).id : l.source
      const tId = typeof l.target === "object" ? (l.target as any).id : l.target
      const pairKey = [sId, tId].sort().join("|||")
      linkPairCount.set(pairKey, (linkPairCount.get(pairKey) || 0) + 1)
    })
    linksCopy.forEach(l => {
      const sId = typeof l.source === "object" ? (l.source as any).id : l.source
      const tId = typeof l.target === "object" ? (l.target as any).id : l.target
      const pairKey = [sId, tId].sort().join("|||")
      const idx = linkPairIdx.get(pairKey) || 0
      linkPairIdx.set(pairKey, idx + 1)
      ;(l as any)._curveIdx = idx
      ;(l as any)._curveTotal = linkPairCount.get(pairKey) || 1
    })

    // Varied natural curvature: Sankey cubic S-curves in Hierarchical Tree, organic arcs in Force/Radial
    const computeArcPath = (d: any) => {
      const sx = d.source.x ?? 0, sy = d.source.y ?? 0
      const tx = d.target.x ?? 0, ty = d.target.y ?? 0
      const dx = tx - sx, dy = ty - sy
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < 1) return `M${sx},${sy}L${tx},${ty}`

      const total = d._curveTotal || 1
      const idx = d._curveIdx || 0

      if (viewMode === "hierarchical-tree") {
        const spanX = Math.max(40, Math.abs(dx) * 0.52)
        const multiOffset = total > 1 ? (idx - (total - 1) / 2) * 18 : 0
        const c1x = sx + (dx >= 0 ? spanX : -spanX)
        const c2x = tx - (dx >= 0 ? spanX : -spanX)
        return `M${sx},${sy}C${c1x},${sy + multiOffset} ${c2x},${ty + multiOffset} ${tx},${ty}`
      }

      const hash = (((d.source.id?.length || 1) * 31 + (d.target.id?.length || 1) * 17) % 7)
      const curveSign = hash % 2 === 0 ? 1 : -1

      if (total <= 1) {
        const curveFactor = dist > 160 ? 0.032 * curveSign : 0.015 * curveSign
        const midX = (sx + tx) / 2 + dy * curveFactor
        const midY = (sy + ty) / 2 - dx * curveFactor
        return `M${sx},${sy}Q${midX},${midY} ${tx},${ty}`
      }

      const curveOffset = ((idx - (total - 1) / 2) * 16) / Math.max(1, dist / 180)
      const midX = (sx + tx) / 2 + (dy / dist) * curveOffset
      const midY = (sy + ty) / 2 - (dx / dist) * curveOffset
      return `M${sx},${sy}Q${midX},${midY} ${tx},${ty}`
    }

    // Mid-path Arrow Transform (cubic derivative for hierarchical-tree, quadratic derivative otherwise)
    const computeArrowTransform = (d: any) => {
      const sx = d.source.x ?? 0, sy = d.source.y ?? 0
      const tx = d.target.x ?? 0, ty = d.target.y ?? 0
      const dx = tx - sx, dy = ty - sy
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < 1) return `translate(${sx},${sy})`

      const total = d._curveTotal || 1
      const idx = d._curveIdx || 0

      if (viewMode === "hierarchical-tree") {
        const spanX = Math.max(40, Math.abs(dx) * 0.52)
        const multiOffset = total > 1 ? (idx - (total - 1) / 2) * 18 : 0
        const c1x = sx + (dx >= 0 ? spanX : -spanX), c1y = sy + multiOffset
        const c2x = tx - (dx >= 0 ? spanX : -spanX), c2y = ty + multiOffset
        const t = 0.5, mt = 0.5
        const px = mt*mt*mt*sx + 3*mt*mt*t*c1x + 3*mt*t*t*c2x + t*t*t*tx
        const py = mt*mt*mt*sy + 3*mt*mt*t*c1y + 3*mt*t*t*c2y + t*t*t*ty
        const dpx = 3*mt*mt*(c1x - sx) + 6*mt*t*(c2x - c1x) + 3*t*t*(tx - c2x)
        const dpy = 3*mt*mt*(c1y - sy) + 6*mt*t*(c2y - c1y) + 3*t*t*(ty - c2y)
        const angle = Math.atan2(dpy, dpx) * (180 / Math.PI)
        return `translate(${px},${py}) rotate(${angle})`
      }

      const hash = (((d.source.id?.length || 1) * 31 + (d.target.id?.length || 1) * 17) % 7)
      const curveSign = hash % 2 === 0 ? 1 : -1

      let midX = (sx + tx) / 2
      let midY = (sy + ty) / 2

      if (total <= 1) {
        const curveFactor = dist > 160 ? 0.032 * curveSign : 0.015 * curveSign
        midX += dy * curveFactor
        midY -= dx * curveFactor
      } else {
        const curveOffset = ((idx - (total - 1) / 2) * 16) / Math.max(1, dist / 180)
        midX += (dy / dist) * curveOffset
        midY -= (dx / dist) * curveOffset
      }

      const t = 0.52
      const oneMinusT = 1 - t
      const px = oneMinusT * oneMinusT * sx + 2 * oneMinusT * t * midX + t * t * tx
      const py = oneMinusT * oneMinusT * sy + 2 * oneMinusT * t * midY + t * t * ty
      const dpx = 2 * oneMinusT * (midX - sx) + 2 * t * (tx - midX)
      const dpy = 2 * oneMinusT * (midY - sy) + 2 * t * (ty - midY)
      const angle = Math.atan2(dpy, dpx) * (180 / Math.PI)
      return `translate(${px},${py}) rotate(${angle})`
    }

    // Fine Gradient Hairline Constellation Links with Clear Visibility & Log-Scaled Weight
    const link = linkGroup.selectAll("path.edge-main")
      .data(linksCopy)
      .enter().append("path")
      .attr("class", "edge-main")
      .attr("fill", "none")
      .attr("stroke", (d: any) => `url(#${d._gradId})`)
      .attr("stroke-width", (d: any) => Math.min(2.85, Math.max(1.05, 0.78 + Math.log10(Math.max(100, d.value || 100)) * 0.28)))
      .attr("stroke-opacity", (d: any) => d.value > 150000 ? 0.94 : d.value > 35000 ? 0.84 : 0.72)

    // Wide invisible hit-area for effortless hover & click detection
    const hitarea = linkGroup.selectAll("path.edge-hitarea")
      .data(linksCopy)
      .enter().append("path")
      .attr("class", "edge-hitarea")
      .attr("fill", "none")
      .attr("stroke", "transparent")
      .attr("stroke-width", 12)
      .style("cursor", "pointer")
      .on("mouseenter", (e: any, d: any) => setHoverLink(d))
      .on("mouseleave", () => setHoverLink(null))
      .on("click", (e: any, d: any) => {
        setSelectedLink(d)
        setSelectedNode(null)
      })

    // Subtle Energy Pulse Overlay on highest-value / critical corridors
    const particleOverlay = linkGroup.selectAll("path.particle-overlay")
      .data(linksCopy.filter(l => l.value > 95000))
      .enter().append("path")
      .attr("class", "particle-edge particle-overlay")
      .attr("fill", "none")
      .attr("stroke", (d: any) => d._tCol || "#ffffff")
      .attr("stroke-width", 1.8)
      .attr("stroke-opacity", 0.55)
      .style("pointer-events", "none")

    // Micro Directional Flow Arrows matching target cluster color
    const arrows = arrowsGroup.selectAll("path.edge-arrow")
      .data(linksCopy.filter(l => l.value > 12000))
      .enter().append("path")
      .attr("class", "edge-arrow")
      .attr("d", "M-2.2,-1.3 L2.4,0 L-2.2,1.3 Z")
      .attr("fill", (d: any) => d._tCol || "#e2e8f0")
      .attr("opacity", 0.62)
      .style("pointer-events", "none")

    // ═══════════════════════════════════════════════════════════════
    // DRAW NODES — Diverse Metrics, Layered Halos, Crisp Clean Glyphs
    // ═══════════════════════════════════════════════════════════════
    const nodeGroup = g.append("g").attr("class", "nodes-layer")

    const node = nodeGroup.selectAll("g.graph-node")
      .data(nodesCopy)
      .enter().append("g")
      .attr("class", "graph-node")
      .style("cursor", "pointer")
      .on("mouseenter", (e: any, d: any) => setHoverNode(d))
      .on("mouseleave", () => setHoverNode(null))
      .on("click", (e: any, d: any) => {
        setSelectedNode(d)
        setSelectedLink(null)
      })
      .call(d3.drag<any, any>()
        .on("start", (event, d: any) => {
          if (!event.active) simulation.alphaTarget(0.3).restart()
          d.fx = d.x; d.fy = d.y
        })
        .on("drag", (event, d: any) => {
          d.fx = event.x; d.fy = event.y
        })
        .on("end", (event, d: any) => {
          if (!event.active) simulation.alphaTarget(0)
          if (viewMode === "2d-force") { d.fx = null; d.fy = null }
        })
      )

    // Node Render Pass
    node.each(function(this: any, d: any) {
      const el = d3.select(this)
      const metrics = getNodeMetrics(d)
      const color = d.visualColor || nodeTypeColors[d.nodeType || ""] || riskColors[d.riskLevel] || "#3b82f6"
      const isTarget = d.nodeType === "target"

      // Target Node Breathing Pulse Aura Ring
      if (isTarget) {
        el.append("circle")
          .attr("class", "target-pulse")
          .attr("r", 38)
          .attr("fill", "none")
          .attr("stroke", "#ffd70044")
          .attr("stroke-width", 1.5)
          .attr("stroke-dasharray", "4, 4")
      } else if (
        d.riskScore >= 85 ||
        (d.heuristicFlags || []).includes("SANCTIONED_COUNTERPARTY_EXPOSURE") ||
        (d.heuristicFlags || []).includes("OFAC_SANCTION_MATCH")
      ) {
        // High-Risk / Tainted Warning Halo Ring
        el.append("circle")
          .attr("r", metrics.halo + 4.5)
          .attr("fill", "none")
          .attr("stroke", d.riskScore >= 85 ? "#ef444466" : "#f9731655")
          .attr("stroke-width", 1.15)
          .attr("stroke-dasharray", "2, 4")
      }

      // Outer Selection Ring (Toggled on selected node)
      el.append("circle")
        .attr("class", "node-selection-ring")
        .attr("r", metrics.halo + 4)
        .attr("fill", "none")
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 1.8)
        .attr("stroke-dasharray", "3, 3")
        .attr("filter", "url(#subtle-glow)")
        .style("display", "none")

      // Outer Translucent Halo
      el.append("circle")
        .attr("class", "node-halo")
        .attr("r", metrics.halo)
        .attr("fill", `${color}18`)
        .attr("stroke", `${color}78`)
        .attr("stroke-width", metrics.haloStrokeW)
        .attr("filter", metrics.glowFilter)

      // Inner Core Circle (Rich chromatic fill with crisp dark/white edge framing)
      el.append("circle")
        .attr("class", "node-core")
        .attr("r", metrics.core)
        .attr("fill", color)
        .attr("stroke", metrics.isSatellite ? "#000000aa" : "#ffffff66")
        .attr("stroke-width", metrics.isSatellite ? 0.9 : 1.35)

      // Crisp White Inner Ring for Clean Sphere Depth (No interior glyph icons)
      if (!metrics.isSatellite && metrics.core >= 10) {
        el.append("circle")
          .attr("r", metrics.core - 2.3)
          .attr("fill", "none")
          .attr("stroke", "#ffffff40")
          .attr("stroke-width", 0.7)
          .style("pointer-events", "none")
      }
    })

    // ═══════════════════════════════════════════════════════════════
    // THREE-TIER LABEL HIERARCHY (NO TEXT CLUTTER)
    // Level 1: Major Entity Callouts (At most ONE per logical cluster)
    // Level 2: Important Nodes (Target title + truncated address)
    // Level 3: Normal Nodes (NO PERMANENT TEXT, revealed on hover/click)
    // ═══════════════════════════════════════════════════════════════

    // Level 1: Rank top real hubs by degree & volume (no hardcoded fake brand names)
    const linkDegree = new Map<string, number>()
    linksCopy.forEach(l => {
      const s = typeof l.source === "object" ? (l.source as any).id : l.source
      const t = typeof l.target === "object" ? (l.target as any).id : l.target
      linkDegree.set(s, (linkDegree.get(s) || 0) + 1)
      linkDegree.set(t, (linkDegree.get(t) || 0) + 1)
    })

    const getUniqueMajorCalloutNodes = (nodes: any[]) => {
      return nodes
        .filter(n => n.nodeType !== "target" && !getNodeMetrics(n).isSatellite)
        .map(n => {
          const deg = linkDegree.get(n.id) || 1
          const isNamed = n.label && !n.label.startsWith("0x")
          const score = deg * 25 + Math.log10(Math.max(10, n.volume)) * 12 + (isNamed ? 20 : 0)
          return { node: n, score }
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map(item => item.node)
    }

    const calloutLayer = g.append("g").attr("class", "callouts-layer")
    const calloutHubs = getUniqueMajorCalloutNodes(nodesCopy)
    const calloutNodeIds = new Set(calloutHubs.map(h => h.id))

    const getCalloutMeta = (d: any) => {
      const volStr = d.volume >= 1000000
        ? `$${(d.volume / 1000000).toFixed(1)}M`
        : d.volume >= 1000
        ? `$${(d.volume / 1000).toFixed(0)}K`
        : `$${Math.round(d.volume || 0)}`
      const txStr = `${d.transactionCount || 1} tx`
      const rawName = (d.label || `${d.address.slice(0, 6)}…${d.address.slice(-4)}`).split("(")[0].trim()
      const name = rawName.length > 18 ? `${rawName.slice(0, 17)}…` : rawName
      const color = d.visualColor || nodeTypeColors[d.nodeType || ""] || "#38bdf8"
      return { name, stats: `${volStr} · ${txStr}`, color }
    }

    const calloutG = calloutLayer.selectAll("g.callout-badge")
      .data(calloutHubs)
      .enter().append("g")
      .attr("class", "callout-badge")
      .style("cursor", "pointer")
      .on("click", (e: any, d: any) => {
        setSelectedNode(d)
        setSelectedLink(null)
      })

    // Level 1: Compact 2-line Callouts with Dynamic Outward Quadrant Placement
    calloutG.each(function(this: any, d: any) {
      const el = d3.select(this)
      const meta = getCalloutMeta(d)
      const boxW = 112
      const boxH = 34

      // Quadrant orientation outward from canvas center (cx, cy)
      const cx = width / 2, cy = height / 2
      const isRight = (d.x ?? cx) >= cx
      const isBottom = (d.y ?? cy) >= cy

      const boxX = isRight ? 32 : -boxW - 32
      const boxY = isBottom ? 18 : -boxH - 18
      const lineEndX = isRight ? boxX : boxX + boxW
      const lineEndY = isBottom ? boxY : boxY + boxH

      el.append("line")
        .attr("x1", 0).attr("y1", 0)
        .attr("x2", lineEndX).attr("y2", lineEndY)
        .attr("stroke", meta.color)
        .attr("stroke-width", 1.0)
        .attr("stroke-dasharray", "2, 2")
        .attr("opacity", 0.65)

      el.append("rect")
        .attr("x", boxX)
        .attr("y", boxY)
        .attr("width", boxW)
        .attr("height", boxH)
        .attr("rx", 6)
        .attr("ry", 6)
        .attr("fill", "rgba(5, 10, 20, 0.94)")
        .attr("stroke", meta.color)
        .attr("stroke-width", 1.2)
        .attr("filter", "url(#card-shadow)")

      // Line 1: Short Name
      el.append("text")
        .attr("x", boxX + 8)
        .attr("y", boxY + 14)
        .attr("fill", meta.color)
        .attr("font-size", "9.5px")
        .attr("font-weight", "800")
        .attr("letter-spacing", "0.4px")
        .text(meta.name)

      // Line 2: Stats
      el.append("text")
        .attr("x", boxX + 8)
        .attr("y", boxY + 26)
        .attr("fill", "#cbd5e1")
        .attr("font-size", "8.5px")
        .attr("font-weight", "600")
        .attr("font-family", "monospace")
        .text(meta.stats)
    })

    // Level 2: Target Node Label (Prominent Title + Truncated Address)
    node.filter((d: any) => d.nodeType === "target")
      .append("text")
      .text("Target")
      .attr("x", 0)
      .attr("y", 38)
      .attr("text-anchor", "middle")
      .attr("fill", "#ffd700")
      .attr("font-size", "9px")
      .attr("font-weight", "700")
      .style("pointer-events", "none")
      .style("text-shadow", "0 0 8px rgba(0,0,0,0.95)")

    node.filter((d: any) => d.nodeType === "target")
      .append("text")
      .text((d: any) => `${d.address.slice(0, 6)}…${d.address.slice(-4)}`)
      .attr("x", 0)
      .attr("y", 48)
      .attr("text-anchor", "middle")
      .attr("fill", "#e2e8f0")
      .attr("font-size", "7.5px")
      .attr("font-family", "monospace")
      .style("pointer-events", "none")

    // Level 2: Important Nodes Only (risk >= 85 or volume > 120K, excluding callout hubs)
    node.filter((d: any) => d.nodeType !== "target" && !calloutNodeIds.has(d.id) && (d.riskScore >= 85 || d.volume > 120000))
      .append("text")
      .text((d: any) => `${d.address.slice(0, 6)}…${d.address.slice(-4)}`)
      .attr("x", 0)
      .attr("y", (d: any) => getNodeMetrics(d).halo + 8)
      .attr("text-anchor", "middle")
      .attr("fill", "#64748b")
      .attr("font-size", "7px")
      .attr("font-family", "monospace")
      .attr("opacity", 0.65)
      .style("pointer-events", "none")

    // Store references for decoupled selection updates
    d3SelectionsRef.current = {
      link,
      hitarea,
      arrows,
      particleOverlay,
      node,
      calloutG,
      nodesCopy,
      linksCopy
    }

    // Simulation Tick — Update edge gradients, links, arrows, particle flows, nodes, and callouts
    simulation.on("tick", () => {
      edgeGradients.forEach((grad: any, i: number) => {
        const l: any = linksCopy[i]
        grad
          .attr("x1", l.source.x ?? 0)
          .attr("y1", l.source.y ?? 0)
          .attr("x2", l.target.x ?? 0)
          .attr("y2", l.target.y ?? 0)
      })
      link.attr("d", computeArcPath)
      hitarea.attr("d", computeArcPath)
      particleOverlay.attr("d", computeArcPath)
      arrows.attr("transform", computeArrowTransform)
      node.attr("transform", (d: any) => {
        nodePositionsRef.current.set(d.id, { x: d.x, y: d.y })
        return `translate(${d.x},${d.y})`
      })
      calloutG.attr("transform", (d: any) => `translate(${d.x},${d.y})`)
    })

    return () => {
      simulation.stop()
    }
  }, [filteredData, viewMode])

  // ═════════════════════════════════════════════════════════════════════════
  // 1b. DECOUPLED DYNAMIC SELECTION STYLING (ZERO SIMULATION JITTER)
  // ═════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (!d3SelectionsRef.current) return
    const { link, arrows, node, linksCopy } = d3SelectionsRef.current

    // 1. Update Edges
    link.each(function(this: any, d: any) {
      const el = d3.select(this)
      const sId = typeof d.source === "object" ? d.source.id : d.source
      const tId = typeof d.target === "object" ? d.target.id : d.target
      const isSelected = selectedLink && (
        (selectedLink.source === sId && selectedLink.target === tId) ||
        ((selectedLink.source as any)?.id === sId && (selectedLink.target as any)?.id === tId)
      )
      const isOnPath = activePath.length > 0 && activePath.includes(sId) && activePath.includes(tId)

      let strokeColor = `url(#${d._gradId})`
      let strokeWidth = Math.min(2.85, Math.max(1.05, 0.78 + Math.log10(Math.max(100, d.value || 100)) * 0.28))
      let strokeOpacity = d.value > 150000 ? 0.94 : d.value > 35000 ? 0.84 : 0.72

      if (isSelected) {
        strokeColor = "#fff176"
        strokeWidth = 2.9
        strokeOpacity = 1.0
      } else if (isOnPath) {
        strokeColor = "#ffea00"
        strokeWidth = 2.6
        strokeOpacity = 1.0
      }

      if (selectedNode) {
        const isNeighbor = sId === selectedNode.id || tId === selectedNode.id
        strokeOpacity = isNeighbor ? 0.98 : 0.56
        if (isNeighbor && !isSelected && !isOnPath) strokeWidth = Math.max(strokeWidth, 2.05)
      } else if (selectedLink && !isSelected) {
        strokeOpacity = 0.48
      }

      el.attr("stroke", strokeColor)
        .attr("stroke-width", strokeWidth)
        .attr("stroke-opacity", strokeOpacity)
    })

    // 2. Update Mid-path Directional Arrows
    arrows.each(function(this: any, d: any) {
      const el = d3.select(this)
      const sId = typeof d.source === "object" ? d.source.id : d.source
      const tId = typeof d.target === "object" ? d.target.id : d.target
      const isSelected = selectedLink && (
        (selectedLink.source === sId && selectedLink.target === tId) ||
        ((selectedLink.source as any)?.id === sId && (selectedLink.target as any)?.id === tId)
      )
      const isOnPath = activePath.length > 0 && activePath.includes(sId) && activePath.includes(tId)

      let fillColor = d._tCol || "#ffea00"
      let opacity = 0.82

      if (isSelected) {
        fillColor = "#fff176"
        opacity = 1.0
      } else if (isOnPath) {
        fillColor = "#ffea00"
        opacity = 1.0
      }

      if (selectedNode) {
        const isNeighbor = sId === selectedNode.id || tId === selectedNode.id
        opacity = isNeighbor ? 0.98 : 0.48
      } else if (selectedLink && !isSelected) {
        opacity = 0.45
      }

      el.attr("fill", fillColor).attr("opacity", opacity)
    })

    // 3. Update Nodes & Selection Rings
    node.each(function(this: any, d: any) {
      const el = d3.select(this)
      const isSelected = selectedNode?.id === d.id

      // Toggle Selection Ring
      el.select(".node-selection-ring")
        .style("display", isSelected ? "inline" : "none")

      // Update Halo Stroke
      const color = d.visualColor || nodeTypeColors[d.nodeType || ""] || riskColors[d.riskLevel] || "#3b82f6"
      el.select(".node-halo")
        .attr("stroke", isSelected ? "#ffffff" : `${color}80`)
        .attr("stroke-width", isSelected ? 2.5 : 1.2)

      // Node Opacity Dimming
      if (selectedNode) {
        if (isSelected) {
          el.attr("opacity", 1.0)
        } else {
          const isNeighbor = linksCopy.some((l: any) => {
            const s = typeof l.source === "object" ? l.source.id : l.source
            const t = typeof l.target === "object" ? l.target.id : l.target
            return (s === selectedNode.id && t === d.id) || (t === selectedNode.id && s === d.id)
          })
          el.attr("opacity", isNeighbor ? 0.98 : 0.65)
        }
      } else {
        el.attr("opacity", 1.0)
      }
    })
  }, [selectedNode, selectedLink, activePath, filteredData, viewMode])

  // ═════════════════════════════════════════════════════════════════════════
  // 2. THREE.JS 3D SPATIAL CONSTELLATION RENDERER
  // ═════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (viewMode !== "3d-spatial" || !threeMountRef.current || !filteredData.nodes.length) return

    let dead = false, raf = 0
    const mount = threeMountRef.current

    ;(async () => {
      try {
        const THREE = await import("three")
        if (dead || !mount) return

        mount.innerHTML = ""
        const W = mount.clientWidth || 800
        const H = mount.clientHeight || 600

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
        renderer.setClearColor(0x000000, 1)
        renderer.setSize(W, H)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        mount.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        scene.background = new THREE.Color(0x000000)
        const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 2000)
        camera.position.set(0, 0, 380)

        // Minimal Starfield background
        const starGeom = new THREE.BufferGeometry()
        const starCount = 350
        const starPos = new Float32Array(starCount * 3)
        for (let i = 0; i < starCount * 3; i++) starPos[i] = (Math.random() - 0.5) * 1200
        starGeom.setAttribute("position", new THREE.BufferAttribute(starPos, 3))
        scene.add(new THREE.Points(starGeom, new THREE.PointsMaterial({ color: 0xffffff, size: 1, transparent: true, opacity: 0.22 })))

        // Lights
        scene.add(new THREE.AmbientLight(0x223344, 2.0))
        const dLight = new THREE.DirectionalLight(0xfff5db, 2.5)
        dLight.position.set(200, 200, 200)
        scene.add(dLight)

        // 3D Force-Directed Spring Constellation Solver (55 iterations)
        const nodesGroup = new THREE.Group()
        const nodePositions = new Map<string, any>()
        const nodeVelocities = new Map<string, any>()
        const nodeColor3D = new Map<string, number>()
        const clickableMeshes: Array<{ mesh: any; node: GraphNode }> = []

        const N3 = filteredData.nodes.length
        filteredData.nodes.forEach((n, i) => {
          const isTarget = n.nodeType === "target"
          const angle = (i / Math.max(1, N3)) * Math.PI * 2.39996 // golden angle spiral seed
          const r = isTarget ? 0 : 45 + (n.layer || 2) * 28 + (i % 4) * 14
          const z = isTarget ? 0 : ((n.layer || 2) - 2.5) * 32 + Math.sin(i * 1.7) * 26
          nodePositions.set(
            n.id,
            isTarget
              ? new THREE.Vector3(0, 0, 0)
              : new THREE.Vector3(r * Math.cos(angle), r * Math.sin(angle), z)
          )
          nodeVelocities.set(n.id, new THREE.Vector3(0, 0, 0))
        })

        // Relax positions with 3D Coulomb repulsion + Hookean edge springs
        const nodeIds3D = filteredData.nodes.map(n => n.id)
        const targetIds3D = new Set(filteredData.nodes.filter(n => n.nodeType === "target").map(n => n.id))
        const deltaVec = new THREE.Vector3()
        for (let iter = 0; iter < 55; iter++) {
          const cooling = 1 - iter / 65
          // Pairwise repulsion (capped cleanly for <= 120 nodes)
          for (let a = 0; a < nodeIds3D.length; a++) {
            const pA = nodePositions.get(nodeIds3D[a])!
            const vA = nodeVelocities.get(nodeIds3D[a])!
            for (let b = a + 1; b < nodeIds3D.length; b++) {
              const pB = nodePositions.get(nodeIds3D[b])!
              const vB = nodeVelocities.get(nodeIds3D[b])!
              deltaVec.subVectors(pA, pB)
              const distSq = Math.max(120, deltaVec.lengthSq())
              const repForce = (2600 / distSq) * cooling
              deltaVec.normalize().multiplyScalar(repForce)
              vA.add(deltaVec)
              vB.sub(deltaVec)
            }
          }
          // Edge spring attraction + mild center pull
          filteredData.links.forEach(l => {
            const sId = typeof l.source === "object" ? (l.source as any).id : l.source
            const tId = typeof l.target === "object" ? (l.target as any).id : l.target
            const pS = nodePositions.get(sId), pT = nodePositions.get(tId)
            const vS = nodeVelocities.get(sId), vT = nodeVelocities.get(tId)
            if (!pS || !pT || !vS || !vT) return
            deltaVec.subVectors(pT, pS)
            const dist = Math.max(1, deltaVec.length())
            const spring = (dist - 58) * 0.055 * cooling
            deltaVec.normalize().multiplyScalar(spring)
            vS.add(deltaVec)
            vT.sub(deltaVec)
          })
          nodeIds3D.forEach(id => {
            if (targetIds3D.has(id)) return
            const p = nodePositions.get(id)!
            const v = nodeVelocities.get(id)!
            v.addScaledVector(p, -0.025 * cooling)
            v.multiplyScalar(0.82)
            p.add(v)
          })
        }

        filteredData.nodes.forEach((n) => {
          const isTarget = n.nodeType === "target"
          const pos = nodePositions.get(n.id)!

          // Node Sphere
          const sz = isTarget ? 6.5 : n.riskScore >= 85 ? 4.8 : n.riskScore >= 60 ? 3.8 : 2.8
          const colorHex = n.visualColor
            ? parseInt(n.visualColor.replace("#", "0x"), 16)
            : (n.riskScore >= 85 ? 0xff3344 : n.riskScore >= 60 ? 0xff9100 : n.riskScore >= 30 ? 0xffea00 : 0x00e676)
          nodeColor3D.set(n.id, colorHex)
          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(sz, 16, 16),
            new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.25, emissive: colorHex, emissiveIntensity: isTarget ? 0.35 : 0.14 })
          )
          sphere.position.copy(pos)
          sphere.userData = { nodeData: n }
          clickableMeshes.push({ mesh: sphere, node: n })
          nodesGroup.add(sphere)

          // Halo Ring
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(sz * 1.35, sz * 1.75, 20),
            new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
          )
          ring.position.copy(pos)
          ring.lookAt(camera.position)
          nodesGroup.add(ring)
        })

        // 3D Radiant Golden Links
        filteredData.links.forEach(l => {
          const sId = typeof l.source === "object" ? (l.source as any).id : l.source
          const tId = typeof l.target === "object" ? (l.target as any).id : l.target
          const p1 = nodePositions.get(sId)
          const p2 = nodePositions.get(tId)
          if (!p1 || !p2) return

          const cStart = new THREE.Color(0xffd700)
          const cEnd = new THREE.Color(0xffea00)
          const geom = new THREE.BufferGeometry().setFromPoints([p1, p2])
          geom.setAttribute(
            "color",
            new THREE.BufferAttribute(new Float32Array([cStart.r, cStart.g, cStart.b, cEnd.r, cEnd.g, cEnd.b]), 3)
          )
          const mat = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: l.value > 150000 ? 0.92 : l.value > 35000 ? 0.76 : 0.62
          })
          const line = new THREE.Line(geom, mat)
          nodesGroup.add(line)
        })

        scene.add(nodesGroup)

        // Mouse Drag Orbit + Scroll Zoom + Raycaster Node Selection
        const raycaster = new THREE.Raycaster()
        const pointer = new THREE.Vector2()
        let dragging = false, moved = false, pX = 0, pY = 0
        const onDown = (e: MouseEvent) => { dragging = true; moved = false; pX = e.clientX; pY = e.clientY }
        const onUp = (e: MouseEvent) => {
          const wasClick = dragging && !moved
          dragging = false
          if (wasClick && mount) {
            const rect = mount.getBoundingClientRect()
            pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
            pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
            raycaster.setFromCamera(pointer, camera)
            const hits = raycaster.intersectObjects(clickableMeshes.map(m => m.mesh), false)
            if (hits.length > 0) {
              const picked = hits[0].object?.userData?.nodeData as GraphNode | undefined
              if (picked) {
                setSelectedNode(picked)
                setSelectedLink(null)
              }
            }
          }
        }
        const onMove = (e: MouseEvent) => {
          if (!dragging) return
          if (Math.abs(e.clientX - pX) > 2 || Math.abs(e.clientY - pY) > 2) moved = true
          nodesGroup.rotation.y += (e.clientX - pX) * 0.005
          nodesGroup.rotation.x += (e.clientY - pY) * 0.005
          pX = e.clientX; pY = e.clientY
        }
        const onWheel = (e: WheelEvent) => {
          e.preventDefault()
          camera.position.z = Math.max(140, Math.min(820, camera.position.z + e.deltaY * 0.35))
        }
        mount.addEventListener("mousedown", onDown)
        mount.addEventListener("wheel", onWheel, { passive: false })
        window.addEventListener("mouseup", onUp)
        window.addEventListener("mousemove", onMove)

        const animate = () => {
          if (dead) return
          raf = requestAnimationFrame(animate)
          if (!dragging) nodesGroup.rotation.y += 0.0018
          renderer.render(scene, camera)
        }
        animate()

        return () => {
          dead = true
          cancelAnimationFrame(raf)
          mount.removeEventListener("mousedown", onDown)
          mount.removeEventListener("wheel", onWheel)
          window.removeEventListener("mouseup", onUp)
          window.removeEventListener("mousemove", onMove)
          renderer.dispose()
          if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement)
        }
      } catch (err) {
        console.error("Three.js 3D spatial graph error:", err)
      }
    })()
  }, [viewMode, filteredData])

  // ─── Canvas Zoom Helpers ───────────────────────────────────────────────
  const handleZoom = (direction: "in" | "out") => {
    if (!svgRef.current || !zoomRef.current) return
    const svg = d3.select(svgRef.current)
    const factor = direction === "in" ? 1.3 : 0.77
    svg.transition().duration(300).call(zoomRef.current.scaleBy, factor)
  }

  const handleResetZoom = () => {
    if (!svgRef.current || !zoomRef.current) return
    const svg = d3.select(svgRef.current)
    svg.transition().duration(400).call(zoomRef.current.transform, d3.zoomIdentity)
  }

  // ─── Selected Node Inbound & Outbound Counterparts ─────────────────────
  const nodeConnections = useMemo(() => {
    if (!selectedNode || !graphData) return { inbound: [], outbound: [] }
    const inbound = graphData.links.filter(l => {
      const tId = typeof l.target === "object" ? (l.target as any).id : l.target
      return tId === selectedNode.id
    })
    const outbound = graphData.links.filter(l => {
      const sId = typeof l.source === "object" ? (l.source as any).id : l.source
      return sId === selectedNode.id
    })
    return { inbound, outbound }
  }, [selectedNode, graphData])

  // ─── Export Graph as JSON ──────────────────────────────────────────────
  const handleExportJSON = () => {
    if (!graphData) return
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(graphData, null, 2))
    const dl = document.createElement("a")
    dl.setAttribute("href", dataStr)
    dl.setAttribute("download", `cryptoguard-forensic-topology-${address.slice(0, 8)}.json`)
    dl.click()
    toast.success("Forensic graph exported as JSON")
  }

  // ═════════════════════════════════════════════════════════════════════════
  // JSX RENDERING
  // ═════════════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-[#000000] text-white flex flex-col">
      <NavBar />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-7xl space-y-6">
        {/* TOP HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-xs px-2.5 py-0.5 font-mono">
                <Network className="w-3.5 h-3.5 mr-1" />
                Forensic Graph Intelligence
              </Badge>
              <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">
                24+ Forensic Combinations
              </Badge>
              <Badge className={`text-xs font-mono ${graphData?.provenance === "VERIFIED_ON_CHAIN" ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/30" : "bg-amber-500/15 text-amber-300 border-amber-500/30"}`}>
                {graphData?.provenance === "VERIFIED_ON_CHAIN" ? "VERIFIED ON-CHAIN" : "SIMULATED FORENSIC CASE"}
              </Badge>
            </div>
            <h1 className="text-3xl font-black tracking-tight mt-2 text-transparent bg-clip-text bg-gradient-to-r from-white via-yellow-200 to-yellow-500">
              Forensic Transaction Graph Engine
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Multi-dimensional topology synthesis, 24+ crime scenarios, temporal hop progression & actionable forensic remediation plans.
            </p>
          </div>

          {/* QUICK PRESETS, MODE & RANDOMIZE BUTTONS */}
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={chain} onValueChange={(nextChain) => {
              setChain(nextChain)
              fetchGraphData(address, depth[0], false, undefined, dataMode, nextChain)
            }}>
              <SelectTrigger className="w-[140px] bg-black/80 border-cyan-500/30 text-xs text-cyan-300 h-9">
                <SelectValue placeholder="Network" />
              </SelectTrigger>
              <SelectContent className="bg-black/95 border-cyan-500/30 text-xs">
                <SelectItem value="ethereum">Ethereum</SelectItem>
                <SelectItem value="polygon">Polygon</SelectItem>
                <SelectItem value="arbitrum">Arbitrum</SelectItem>
                <SelectItem value="optimism">Optimism</SelectItem>
                <SelectItem value="base">Base</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center bg-black/80 border border-white/15 rounded-lg p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setDataMode("auto")
                  setCurrentSeed(null)
                  fetchGraphData(address, depth[0], false, undefined, "auto")
                }}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all ${dataMode === "auto" ? "bg-cyan-500 text-black" : "text-gray-400 hover:text-white"}`}
              >
                Live RPC
              </button>
              <button
                type="button"
                onClick={() => {
                  setDataMode("synthetic")
                  fetchGraphData(address, depth[0], false, undefined, "synthetic")
                }}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all ${dataMode === "synthetic" ? "bg-yellow-500 text-black" : "text-gray-400 hover:text-white"}`}
              >
                Scenarios
              </button>
            </div>

            <Select onValueChange={(val) => {
              setCurrentSeed(null)
              setAddress(val)
              fetchGraphData(val, depth[0], false, undefined, dataMode)
            }}>
              <SelectTrigger className="w-[290px] bg-black/80 border-yellow-500/30 text-xs text-yellow-300 h-9">
                <SelectValue placeholder="⚡ Select 28 Forensic Scenarios" />
              </SelectTrigger>
              <SelectContent className="bg-black/95 border-yellow-500/30 text-xs max-h-80">
                {PRESET_GROUPS.map(grp => (
                  <SelectGroup key={grp.category}>
                    <SelectLabel className="text-[10px] text-gray-400 uppercase tracking-wider font-bold py-1.5 px-2 bg-white/5">
                      {grp.category}
                    </SelectLabel>
                    {grp.presets.map(p => (
                      <SelectItem key={p.label} value={p.address} className="text-xs hover:bg-yellow-500/20 pl-4">
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>

            <Button
              onClick={() => (showPossibilities ? setShowPossibilities(false) : fetchPossibilities(false))}
              variant="outline"
              className={`border-yellow-500/40 text-xs h-9 ${
                showPossibilities
                  ? "bg-yellow-500 text-black font-bold hover:bg-yellow-400"
                  : "text-yellow-300 hover:bg-yellow-500/20"
              }`}
              title="Generate and compare 12 distinct graph arrangements & threat combinations"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              12 Possibilities
            </Button>

            <Button 
              onClick={handleRandomize}
              variant="outline"
              className="border-yellow-500/40 text-yellow-300 hover:bg-yellow-500/20 text-xs h-9"
              title="Generate Random Topology, Threat Combination & Seed Permutation"
            >
              <Dices className="w-4 h-4 mr-1.5 text-yellow-400" />
              Randomize
            </Button>

            <Button 
              onClick={handleExportJSON} 
              variant="outline" 
              className="border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/20 text-xs h-9"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export
            </Button>
          </div>
        </div>

        {/* TOP SEARCH & DEPTH CONTROLS BAR */}
        <Card className="bg-[#090d16]/90 border-yellow-500/20 backdrop-blur-md shadow-xl">
          <CardContent className="p-4 flex flex-col lg:flex-row items-center gap-4 justify-between">
            <div className="flex-1 flex items-center gap-2 w-full">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleExplore()}
                  placeholder="Enter any Ethereum/BTC address, transaction hash, or ENS domain to reconstruct graph..."
                  className="pl-9 bg-black/60 border-white/15 text-sm text-white focus:border-yellow-500"
                />
              </div>
              <Button 
                onClick={() => handleExplore()} 
                disabled={isLoading}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-4"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Play className="w-4 h-4 mr-1.5" />}
                Explore
              </Button>
              <Button 
                onClick={() => fetchGraphData(address, depth[0])} 
                disabled={isLoading}
                variant="outline"
                className="border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 text-xs font-bold px-3 hidden sm:flex items-center"
                title="Force Rescan On-Chain Blockchain Data"
              >
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? "animate-spin text-cyan-400" : ""}`} />
                Rescan On-Chain
              </Button>
            </div>

            {/* Depth Slider */}
            <div className="flex items-center gap-3 bg-black/60 px-4 py-2 rounded-xl border border-white/10 w-full lg:w-auto">
              <Label className="text-xs font-mono text-gray-400 whitespace-nowrap flex items-center gap-2">
                <span>Hop Depth: <span className="text-yellow-400 font-bold">{depth[0]}</span></span>
                {graphData && (
                  <span className="text-[11px] text-gray-400 font-mono">
                    · {graphData.nodes?.length || 0} nodes · {graphData.links?.length || 0} links
                  </span>
                )}
              </Label>
              <Slider
                value={depth}
                onValueChange={(val) => {
                  setDepth(val)
                  fetchGraphData(address, val[0], true)
                }}
                min={1}
                max={5}
                step={1}
                className="w-28"
              />
              <span className="text-[10px] text-gray-500 font-mono">1–5 Hops</span>
            </div>

            {/* View Mode Selector Tabs */}
            <div className="flex items-center gap-1 bg-black/60 p-1 rounded-xl border border-white/10">
              {[
                { id: "2d-force", label: "2D Physics", icon: <Network className="w-3.5 h-3.5 mr-1" /> },
                { id: "3d-spatial", label: "3D Spatial", icon: <Globe2 className="w-3.5 h-3.5 mr-1" /> },
                { id: "hierarchical-tree", label: "Flow Tree", icon: <GitFork className="w-3.5 h-3.5 mr-1" /> },
                { id: "radial-ego", label: "Radial Ego", icon: <Compass className="w-3.5 h-3.5 mr-1" /> },
                { id: "risk-matrix", label: "Risk Matrix", icon: <Layers className="w-3.5 h-3.5 mr-1" /> },
              ].map(mode => (
                <button
                  key={mode.id}
                  onClick={() => setViewMode(mode.id as GraphViewMode)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center transition-all ${
                    viewMode === mode.id
                      ? "bg-yellow-500 text-black font-bold shadow-[0_0_12px_#ffd70044]"
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {mode.icon}
                  {mode.label}
                </button>
              ))}
            </div>
          </CardContent>

          {/* GRAPH MOTIF & THREAT COMBINATION STRIP */}
          <div className="px-4 pb-3 pt-0 flex flex-wrap items-center gap-3 border-t border-white/5 mt-0.5 pt-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider">Structure:</span>
              <Select
                value={motif}
                onValueChange={(nextMotif) => {
                  const m = nextMotif as GraphTopologyMotif
                  setDataMode("synthetic")
                  setMotif(m)
                  fetchGraphData(address, depth[0], false, currentSeed ?? undefined, "synthetic", chain, m, combination)
                }}
              >
                <SelectTrigger className="w-[210px] bg-black/80 border-yellow-500/30 text-xs text-yellow-200 h-8">
                  <SelectValue placeholder="Topology Motif" />
                </SelectTrigger>
                <SelectContent className="bg-black/95 border-yellow-500/30 text-xs">
                  {TOPOLOGY_MOTIFS.map(m => (
                    <SelectItem key={m.id} value={m.id} className="text-xs">
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider">Combination:</span>
              <Select
                value={combination || "__single__"}
                onValueChange={(val) => {
                  const nextCombo = val === "__single__" ? "" : val
                  const presetMatch = THREAT_COMBINATIONS.find(c => c.id === nextCombo)
                  const nextMotif = presetMatch && nextCombo ? presetMatch.defaultMotif : motif
                  setDataMode("synthetic")
                  setCombination(nextCombo)
                  setMotif(nextMotif)
                  fetchGraphData(address, depth[0], false, currentSeed ?? undefined, "synthetic", chain, nextMotif, nextCombo)
                }}
              >
                <SelectTrigger className="w-[270px] bg-black/80 border-yellow-500/30 text-xs text-yellow-200 h-8">
                  <SelectValue placeholder="Threat Combination" />
                </SelectTrigger>
                <SelectContent className="bg-black/95 border-yellow-500/30 text-xs">
                  {THREAT_COMBINATIONS.map(c => (
                    <SelectItem key={c.id || "__single__"} value={c.id || "__single__"} className="text-xs">
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {(motif !== "adaptive" || combination) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setMotif("adaptive")
                  setCombination("")
                  fetchGraphData(address, depth[0], false, undefined, dataMode, chain, "adaptive", "")
                }}
                className="h-8 text-[11px] text-gray-400 hover:text-yellow-300"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Reset Combination
              </Button>
            )}
          </div>
        </Card>

        {/* ─── MULTI-GRAPH POSSIBILITIES & COMBINATIONS GALLERY ────────────── */}
        {showPossibilities && (
          <Card className="bg-[#000000] border-yellow-500/40 shadow-[0_0_30px_#ffd70015]">
            <CardHeader className="p-4 border-b border-yellow-500/20 flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="text-sm font-bold text-yellow-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-yellow-400" />
                  Multi-Graph Possibilities &amp; Combinations Studio
                </CardTitle>
                <CardDescription className="text-[11px] text-gray-400">
                  Compare 12 distinct graph arrangements and fused threat combinations. Each card renders its unique structural layout — click any card to load it onto the interactive canvas.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isLoadingPossibilities}
                  onClick={() => fetchPossibilities(true)}
                  className="border-yellow-500/40 text-yellow-300 hover:bg-yellow-500/20 text-xs h-8"
                >
                  {isLoadingPossibilities ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Dices className="w-3.5 h-3.5 mr-1.5" />}
                  Shuffle 12 More
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowPossibilities(false)}
                  className="text-gray-400 hover:text-white h-8 w-8 p-0"
                  title="Close Possibilities Studio"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {isLoadingPossibilities ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div key={idx} className="h-48 rounded-xl bg-white/5 border border-yellow-500/15 animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {possibilities.map((item) => {
                    const miniNodes = item.graph.nodes || []
                    const miniLinks = item.graph.links || []
                    const W = 260, H = 122
                    const { targets: posMap } = computeArrangementTargets({
                      nodes: miniNodes,
                      links: miniLinks,
                      width: W,
                      height: H,
                      motif: item.motif,
                      seed: item.seed,
                      padding: 12,
                    })
                    const riskScore = item.graph.stats?.riskScore ?? 75

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => applyPossibility(item)}
                        className="text-left p-3 rounded-xl bg-[#000000] border border-yellow-500/25 hover:border-yellow-400 hover:shadow-[0_0_20px_#ffd70022] transition-all group"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-bold text-white group-hover:text-yellow-300 truncate">{item.title}</span>
                          <Badge className="text-[10px] bg-yellow-500/15 text-yellow-300 border border-yellow-500/40 shrink-0">
                            Risk {riskScore}
                          </Badge>
                        </div>
                        <p className="text-[10px] text-gray-400 truncate mb-2">{item.subtitle}</p>
                        <div className="rounded-lg bg-black border border-white/10 overflow-hidden mb-2">
                          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-28 block">
                            {miniLinks.slice(0, 120).map((l, lIdx) => {
                              const sId = typeof l.source === "object" ? (l.source as any).id : l.source
                              const tId = typeof l.target === "object" ? (l.target as any).id : l.target
                              const p1 = posMap.get(sId)
                              const p2 = posMap.get(tId)
                              if (!p1 || !p2) return null
                              return (
                                <line
                                  key={lIdx}
                                  x1={p1.x}
                                  y1={p1.y}
                                  x2={p2.x}
                                  y2={p2.y}
                                  stroke="#ffd700"
                                  strokeOpacity={0.55}
                                  strokeWidth={0.85}
                                />
                              )
                            })}
                            {miniNodes.slice(0, 90).map((n) => {
                              const p = posMap.get(n.id)
                              if (!p) return null
                              const r = n.nodeType === "target" ? 4.5 : n.riskScore >= 80 ? 3.0 : 2.1
                              return (
                                <circle
                                  key={n.id}
                                  cx={p.x}
                                  cy={p.y}
                                  r={r}
                                  fill={n.visualColor || "#ffd700"}
                                />
                              )
                            })}
                          </svg>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-gray-400">
                          <span className="text-yellow-400/90">{item.motif}</span>
                          <span>{miniNodes.length} nodes · {miniLinks.length} links</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ─── TEMPORAL TIMELINE STEPPER (RECENT ➔ OLD PROGRESSION) ────────── */}
        <Card className="bg-[#090d16]/95 border-yellow-500/30 backdrop-blur-md shadow-2xl overflow-hidden">
          <CardHeader className="p-4 border-b border-white/10 bg-yellow-500/5 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2.5">
              <History className="w-4 h-4 text-yellow-400" />
              <div>
                <CardTitle className="text-sm font-bold text-yellow-300">
                  Chronological Hop Progression (Historic Genesis ➔ Recent Exit)
                </CardTitle>
                <CardDescription className="text-[11px] text-gray-400">
                  Step through each temporal phase of the transaction laundering lifecycle to inspect isolated hops.
                </CardDescription>
              </div>
            </div>

            <Button
              onClick={() => setIsPlayingTimeline(!isPlayingTimeline)}
              variant="outline"
              className="border-yellow-500/40 text-yellow-300 hover:bg-yellow-500/20 text-xs h-8"
            >
              {isPlayingTimeline ? <Pause className="w-3.5 h-3.5 mr-1.5 text-yellow-400 animate-pulse" /> : <Play className="w-3.5 h-3.5 mr-1.5 text-yellow-400" />}
              {isPlayingTimeline ? "Pause Timeline" : "Auto Play Timeline"}
            </Button>
          </CardHeader>
          <CardContent className="p-3">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
              {TEMPORAL_STAGES.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSelectedStage(s.id)
                    setIsPlayingTimeline(false)
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    selectedStage === s.id
                      ? "bg-yellow-500/20 border-yellow-400 shadow-[0_0_15px_#ffd70033]"
                      : "bg-black/40 border-white/10 hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-base">{s.icon}</span>
                    <span className="text-[9px] font-mono text-gray-500">
                      {idx === 0 ? "ALL" : idx === 1 ? "OLD" : idx === 5 ? "RECENT" : `HOP ${idx-1}`}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white truncate">{s.title}</div>
                  <div className="text-[10px] text-gray-400 truncate mt-0.5">{s.subtitle}</div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* MAIN GRAPH CANVAS & SIDE INSPECTOR */}
        <div className={`grid grid-cols-1 ${isFullscreen ? "fixed inset-0 z-50 bg-[#000000] p-6 max-w-none" : "lg:grid-cols-4"} gap-6`}>
          {/* LEFT 3 COLS: GRAPH VISUALIZATION CANVAS */}
          <div className={`${isFullscreen ? "col-span-1" : "lg:col-span-3"} flex flex-col gap-4`}>
            <div 
              ref={containerRef}
              className={`relative w-full ${isFullscreen ? "h-[86vh]" : "h-[680px]"} rounded-2xl bg-[#000000] border border-yellow-500/20 overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.95)_inset]`}
            >
              {/* BLOCKCHAIN RETRIEVAL LOADING OVERLAY */}
              {isLoading && (
                <div className="absolute inset-0 z-40 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-6 animate-in fade-in duration-200">
                  {/* Rotating Multi-Ring Cybernetic Radar */}
                  <div className="relative w-28 h-28 flex items-center justify-center mb-6">
                    <div className="absolute inset-0 rounded-full border border-cyan-500/30 animate-ping opacity-25" />
                    <div className="absolute inset-0 rounded-full border-2 border-t-cyan-400 border-r-transparent border-b-yellow-400 border-l-transparent animate-spin" style={{ animationDuration: "2.4s" }} />
                    <div className="absolute inset-3 rounded-full border-2 border-dashed border-cyan-400/50 animate-spin" style={{ animationDirection: "reverse", animationDuration: "4s" }} />
                    <div className="absolute inset-6 rounded-full bg-cyan-500/10 border border-yellow-500/40 flex items-center justify-center shadow-[0_0_25px_#00e5ff55]">
                      <Cpu className="w-8 h-8 text-yellow-300 animate-pulse" />
                    </div>
                  </div>

                  {/* Badges & Titles */}
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/40 text-[10px] font-mono tracking-widest uppercase py-0.5 px-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping inline-block mr-1.5" />
                      Querying Blockchain RPC
                    </Badge>
                    <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/40 text-[10px] font-mono tracking-wider py-0.5 px-2">
                      Multi-Hop Depth {depth[0]}
                    </Badge>
                  </div>

                  <h3 className="text-lg md:text-xl font-black text-white text-center tracking-tight">
                    Synchronizing On-Chain Forensic Ledger
                  </h3>
                  
                  <p className="text-xs text-yellow-300/90 font-mono mt-1 text-center max-w-lg min-h-[1.5rem]">
                    {loadingStage}
                  </p>

                  {/* Glowing Progress Bar */}
                  <div className="w-72 md:w-96 mt-4">
                    <div className="h-2 w-full bg-black/80 rounded-full overflow-hidden border border-white/10 p-0.5 shadow-inner">
                      <div 
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-yellow-400 to-emerald-400 transition-all duration-300 shadow-[0_0_12px_#00e5ff88]"
                        style={{ width: `${loadingProgress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 mt-1.5 px-1">
                      <span>{loadingProgress}% Synchronized</span>
                      <span className="text-cyan-400">Archive Block #{Math.floor(19842100 + loadingProgress * 12)}</span>
                    </div>
                  </div>

                  {/* Monospace Telemetry Terminal */}
                  <div className="w-72 md:w-96 mt-4 p-2.5 rounded-xl bg-black/80 border border-white/10 font-mono text-[10px] text-gray-400 flex items-center gap-2 shadow-lg">
                    <span className="text-emerald-400 select-none">❯</span>
                    <span className="truncate text-gray-300">{loadingLog}</span>
                  </div>

                  {/* Target Address Info */}
                  <div className="text-[10px] font-mono text-gray-500 mt-3 truncate max-w-xs text-center">
                    Scraping Address: <span className="text-gray-400">{address}</span>
                  </div>
                </div>
              )}

              {/* Flow Tree Column Headers in Hierarchical Mode */}
              {viewMode === "hierarchical-tree" && (
                <div className="absolute top-12 inset-x-6 z-10 grid grid-cols-5 gap-2 pointer-events-none text-center">
                  {[
                    "1. Ingress / Victims",
                    "2. Exploit Target",
                    "3. Anonymity Pools",
                    "4. Peel Chains",
                    "5. Off-Ramp Exits"
                  ].map((label) => (
                    <div key={label} className="py-1 px-2 rounded-lg bg-black/70 border border-white/10 text-[10px] font-mono font-bold text-yellow-300 backdrop-blur-md">
                      {label}
                    </div>
                  ))}
                </div>
              )}

              {/* Active Graph Canvas depending on ViewMode */}
              {viewMode === "3d-spatial" ? (
                <div ref={threeMountRef} className="absolute inset-0 w-full h-full" />
              ) : viewMode === "risk-matrix" ? (
                <div className="absolute inset-0 p-6 overflow-y-auto bg-[#000000]">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-yellow-400 uppercase tracking-wider flex items-center gap-2">
                      <Layers className="w-4 h-4" />
                      Forensic Node Risk Breakdown Matrix (Sorted by Risk &amp; Volume)
                    </h3>
                    <span className="text-[11px] text-gray-400 font-mono">
                      Chain: {chain.toUpperCase()} · {filteredData.nodes.length} Entities
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[...filteredData.nodes]
                      .sort((a, b) => b.riskScore - a.riskScore || b.volume - a.volume)
                      .map(n => (
                      <div 
                        key={n.id} 
                        onClick={() => setSelectedNode(n)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                          selectedNode?.id === n.id ? "border-yellow-500 bg-yellow-500/10 shadow-[0_0_15px_#ffd70033]" : "border-white/10 bg-white/5 hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: n.visualColor || riskColors[n.riskLevel] }}
                            />
                            <span className="text-xs font-bold text-white truncate max-w-[180px]">{n.label}</span>
                          </div>
                          <Badge style={{ backgroundColor: `${riskColors[n.riskLevel]}25`, color: riskColors[n.riskLevel], border: `1px solid ${riskColors[n.riskLevel]}60` }}>
                            {n.riskScore}/100 · {n.riskLevel.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-gray-400 font-mono truncate mb-2">{n.address}</div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-2">
                          {n.evidenceStatus && (
                            <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${
                              n.evidenceStatus === "VERIFIED_ON_CHAIN"
                                ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
                                : "bg-yellow-500/15 text-yellow-300 border-yellow-500/30"
                            }`}>
                              {n.evidenceStatus === "VERIFIED_ON_CHAIN" ? "VERIFIED ON-CHAIN" : "SIMULATED"}
                            </span>
                          )}
                          {(n.heuristicFlags || [])
                            .filter(f => f !== "VERIFIED_ON_CHAIN" && !f.startsWith("SATELLITE_"))
                            .slice(0, 2)
                            .map(flag => (
                              <span key={flag} className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-300 border border-red-500/30 font-mono">
                                {flag}
                              </span>
                            ))}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-300">
                          <span>Volume: <strong className="text-yellow-400">${n.volume.toLocaleString()}</strong></span>
                          <span>Txs: <strong className="text-white">{n.transactionCount}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <svg ref={svgRef} className="w-full h-full" />
              )}

              {/* OVERLAY: FILTER CONTROLS BAR (TOP LEFT) */}
              <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-black/85 border border-white/10 backdrop-blur-md">
                {(["all", "critical", "high", "medium", "low"] as const).map(rf => (
                  <button
                    key={rf}
                    onClick={() => setRiskFilter(rf)}
                    className={`h-6 px-2.5 rounded-md text-[10px] font-bold uppercase transition-all ${
                      riskFilter === rf
                        ? rf === "all" ? "bg-yellow-500 text-black shadow-[0_0_8px_#ffd70044]"
                        : rf === "critical" ? "bg-red-600 text-white shadow-[0_0_8px_#ff202066]"
                        : rf === "high" ? "bg-orange-500 text-black shadow-[0_0_8px_#ff8c0055]"
                        : rf === "medium" ? "bg-yellow-500 text-black shadow-[0_0_8px_#ffdd5755]"
                        : "bg-emerald-500 text-black shadow-[0_0_8px_#00e67655]"
                        : "text-gray-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    {rf}
                  </button>
                ))}
              </div>

              {/* OVERLAY: TOP RIGHT TOOLBAR (ZOOM, FULLSCREEN, STATS) */}
              <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
                <div className="px-3 py-1.5 rounded-xl bg-black/85 border border-white/10 backdrop-blur-md flex items-center gap-3 text-xs">
                  <span className="text-gray-400">Nodes: <strong className="text-yellow-400">{filteredData.nodes.length}</strong></span>
                  <span className="text-gray-400">Links: <strong className="text-yellow-400">{filteredData.links.length}</strong></span>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-black/85 border border-white/10 backdrop-blur-md">
                  <button 
                    onClick={() => handleZoom("in")} 
                    title="Zoom In"
                    className="w-7 h-7 rounded-lg text-yellow-300 hover:bg-yellow-500/20 flex items-center justify-center transition-all"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => handleZoom("out")} 
                    title="Zoom Out"
                    className="w-7 h-7 rounded-lg text-yellow-300 hover:bg-yellow-500/20 flex items-center justify-center transition-all"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => handleResetZoom()} 
                    title="Reset View"
                    className="w-7 h-7 rounded-lg text-yellow-300 hover:bg-yellow-500/20 flex items-center justify-center transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => fetchGraphData(address, depth[0])} 
                    title="Rescan On-Chain Blockchain Data"
                    disabled={isLoading}
                    className="w-7 h-7 rounded-lg text-cyan-300 hover:bg-cyan-500/20 flex items-center justify-center transition-all"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-cyan-400" : ""}`} />
                  </button>
                  <button 
                    onClick={() => setIsFullscreen(!isFullscreen)} 
                    title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Canvas"}
                    className="w-7 h-7 rounded-lg text-yellow-300 hover:bg-yellow-500/20 flex items-center justify-center transition-all"
                  >
                    {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* OVERLAY: HOVER TOOLTIP CARD (NODE) */}
              {hoverNode && (
                <div className="absolute top-14 left-3 z-30 p-3 rounded-xl bg-black/95 border border-yellow-500/40 backdrop-blur-md shadow-2xl max-w-xs animate-in fade-in zoom-in-95 duration-150 pointer-events-none">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-xs text-white truncate">{hoverNode.label}</span>
                    <Badge style={{ backgroundColor: `${riskColors[hoverNode.riskLevel]}25`, color: riskColors[hoverNode.riskLevel] }} className="text-[9px] px-1.5 py-0">
                      {hoverNode.riskScore}/100
                    </Badge>
                  </div>
                  <div className="text-[10px] font-mono text-gray-400 truncate mb-1.5">{hoverNode.address}</div>
                  <div className="flex items-center justify-between text-[10px] text-gray-300">
                    <span>Vol: <strong className="text-yellow-400">${hoverNode.volume.toLocaleString()}</strong></span>
                    <span>Role: <strong className="text-white">{hoverNode.entityRole || "Node"}</strong></span>
                  </div>
                </div>
              )}

              {/* OVERLAY: HOVER TOOLTIP CARD (TRANSACTION FLOW EDGE) */}
              {hoverLink && !hoverNode && (
                <div className="absolute top-14 left-3 z-30 p-3 rounded-xl bg-black/95 border border-cyan-500/40 backdrop-blur-md shadow-2xl max-w-xs animate-in fade-in zoom-in-95 duration-150 pointer-events-none">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-xs text-white flex items-center gap-1.5">
                      <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-400" />
                      Transaction Flow
                    </span>
                    <Badge style={{ backgroundColor: `${riskColors[hoverLink.riskLevel || "medium"]}25`, color: riskColors[hoverLink.riskLevel || "medium"] }} className="text-[9px] px-1.5 py-0">
                      {(hoverLink.riskLevel || "medium").toUpperCase()}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-gray-200 mt-1">
                    Amount: <strong className="text-cyan-300 font-mono">${(hoverLink.value).toLocaleString()}</strong>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-gray-400 mt-1">
                    <span>Tx Count: <strong className="text-white">{hoverLink.transactionCount || 1}</strong></span>
                    <span>Stage: <strong className="text-yellow-400 capitalize">{hoverLink.stage || "transfer"}</strong></span>
                  </div>
                </div>
              )}

              {/* OVERLAY: PATH TRACER BANNER */}
              {activePath.length > 0 && (
                <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-yellow-500/20 border border-yellow-500/50 backdrop-blur-md text-xs text-yellow-300">
                  <Crosshair className="w-3.5 h-3.5 text-yellow-400 animate-pulse" />
                  <span>Tainted Laundering Path: <strong>{activePath.length} nodes highlighted</strong></span>
                  <button onClick={() => { setActivePath([]); setPathSource(null); setPathTarget(null) }} className="text-gray-400 hover:text-white ml-2 underline">Clear</button>
                </div>
              )}
            </div>

            {/* TOPOLOGY SUMMARY CARDS */}
            {graphData?.stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Card className="bg-[#090d16]/80 border-white/10 p-3">
                  <div className="text-[10px] text-gray-400 uppercase tracking-wider">Identified Pattern</div>
                  <div className="text-xs font-bold text-yellow-300 mt-1 truncate">{graphData.stats.fraudPattern}</div>
                </Card>
                <Card className="bg-[#090d16]/80 border-white/10 p-3">
                  <div className="text-[10px] text-gray-400 uppercase tracking-wider">Laundering Risk Score</div>
                  <div className="text-base font-black mt-0.5" style={{ color: riskColors[graphData.stats.riskLevel] }}>
                    {graphData.stats.riskScore}/100 · {graphData.stats.riskLevel.toUpperCase()}
                  </div>
                </Card>
                <Card className="bg-[#090d16]/80 border-white/10 p-3">
                  <div className="text-[10px] text-gray-400 uppercase tracking-wider">Anonymity Mixers</div>
                  <div className="text-base font-black text-purple-400 mt-0.5">{graphData.stats.detectedMixers} Pools</div>
                </Card>
                <Card className="bg-[#090d16]/80 border-white/10 p-3">
                  <div className="text-[10px] text-gray-400 uppercase tracking-wider">Peel Intermediaries</div>
                  <div className="text-base font-black text-red-400 mt-0.5">{graphData.stats.peelHops || 0} Hops</div>
                </Card>
              </div>
            )}
          </div>

          {/* RIGHT COL: FORENSIC INSPECTION DOSSIER & REMEDIATION ACTION PLAN */}
          <div className="flex flex-col gap-4">
            {/* 1. Node or Flow Dossier Card */}
            <Card className="bg-[#090d16]/95 border-yellow-500/20 shadow-2xl backdrop-blur-md">
              <CardHeader className="p-4 border-b border-white/10 bg-yellow-500/10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold text-yellow-300 flex items-center gap-2">
                    {selectedLink ? (
                      <>
                        <ArrowRightLeft className="w-4 h-4 text-yellow-400" />
                        Forensic Flow Dossier
                      </>
                    ) : (
                      <>
                        <Target className="w-4 h-4 text-yellow-400" />
                        Forensic Node Dossier
                      </>
                    )}
                  </CardTitle>
                  {selectedNode ? (
                    <Badge style={{ backgroundColor: `${riskColors[selectedNode.riskLevel]}25`, color: riskColors[selectedNode.riskLevel], border: `1px solid ${riskColors[selectedNode.riskLevel]}50` }}>
                      {selectedNode.riskScore}/100
                    </Badge>
                  ) : selectedLink ? (
                    <Badge style={{ backgroundColor: `${riskColors[selectedLink.riskLevel || "medium"]}25`, color: riskColors[selectedLink.riskLevel || "medium"], border: `1px solid ${riskColors[selectedLink.riskLevel || "medium"]}50` }}>
                      {(selectedLink.riskLevel || "MEDIUM").toUpperCase()}
                    </Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4 text-xs">
                {selectedNode ? (
                  <>
                    {/* Node Label & Address with Copy */}
                    <div>
                      <div className="text-sm font-bold text-white">{selectedNode.label}</div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-gray-400 break-all mt-1 p-2 rounded-lg bg-black/60 border border-white/5">
                        <span className="truncate">{selectedNode.address}</span>
                        <button onClick={() => handleCopy(selectedNode.address)} className="text-gray-400 hover:text-white shrink-0 ml-2">
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {/* Key Metrics Grid */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                        <div className="text-[10px] text-gray-400">Total Volume</div>
                        <div className="text-sm font-bold text-yellow-300 mt-0.5">
                          ${selectedNode.volume.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                        <div className="text-[10px] text-gray-400">Tx Count</div>
                        <div className="text-sm font-bold text-white mt-0.5">
                          {selectedNode.transactionCount}
                        </div>
                      </div>
                    </div>

                    {/* Country & Category */}
                    <div className="space-y-2 p-3 rounded-xl bg-black/40 border border-white/10">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Entity Role:</span>
                        <span className="font-semibold text-white">{selectedNode.entityRole || "Counterparty"}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Geographic Origin:</span>
                        <span className="font-semibold text-white">{selectedNode.country || "Global P2P"}</span>
                      </div>
                      {selectedNode.sanctionDetails && (
                        <div className="flex items-center justify-between text-red-400 font-bold">
                          <span>Sanctions:</span>
                          <span>OFAC SDN Designated</span>
                        </div>
                      )}
                    </div>

                    {/* Inbound vs Outbound Summary */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-center">
                        <div className="text-[10px] text-gray-400">Inbound Links</div>
                        <div className="text-sm font-bold text-emerald-400">{nodeConnections.inbound.length}</div>
                      </div>
                      <div className="p-2 rounded-lg bg-orange-500/10 border border-orange-500/20 text-center">
                        <div className="text-[10px] text-gray-400">Outbound Links</div>
                        <div className="text-sm font-bold text-orange-400">{nodeConnections.outbound.length}</div>
                      </div>
                    </div>

                    {/* Forensic Explanation */}
                    {selectedNode.nodeExplanation && (
                      <div>
                        <div className="text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Forensic Explanation</div>
                        <p className="text-gray-300 leading-relaxed text-[11px] p-3 rounded-xl bg-white/5 border border-white/10">
                          {selectedNode.nodeExplanation}
                        </p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <Button 
                        onClick={() => router.push(`/wallet-scan?address=${encodeURIComponent(selectedNode.address)}`)}
                        className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs h-8"
                      >
                        <Shield className="w-3.5 h-3.5 mr-1.5" />
                        Scan in Wallet Scanner
                      </Button>
                      <Button 
                        onClick={() => handleTracePath(selectedNode.id)}
                        variant="outline"
                        className="w-full border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/20 text-xs h-8"
                      >
                        <Crosshair className="w-3.5 h-3.5 mr-1.5" />
                        {pathSource === selectedNode.id ? "Select Destination Node" : "Trace Tainted Path From Here"}
                      </Button>
                      <Button 
                        onClick={() => {
                          setAddress(selectedNode.address)
                          fetchGraphData(selectedNode.address, depth[0])
                        }}
                        variant="ghost"
                        className="w-full text-gray-400 hover:text-white text-xs h-8"
                      >
                        <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                        Set as Central Target & Re-Explore
                      </Button>
                    </div>
                  </>
                ) : selectedLink ? (
                  <>
                    {/* Flow Direction & Stage */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-yellow-300 uppercase tracking-wider">
                        <span>Directed Capital Transfer</span>
                        <Badge 
                          className="text-[9px] px-1.5 py-0 uppercase"
                          style={{
                            backgroundColor: `${riskColors[selectedLink.riskLevel || "medium"]}25`,
                            color: riskColors[selectedLink.riskLevel || "medium"],
                            border: `1px solid ${riskColors[selectedLink.riskLevel || "medium"]}50`
                          }}
                        >
                          {selectedLink.stage || "core"} stage
                        </Badge>
                      </div>

                      {/* Source Endpoint */}
                      <div className="p-2.5 rounded-lg bg-black/60 border border-white/5 space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-gray-400">
                          <span>Source (Originator)</span>
                          <button
                            onClick={() => {
                              const sId = typeof selectedLink.source === "object" ? selectedLink.source.id : selectedLink.source
                              const n = filteredData.nodes.find(node => node.id === sId)
                              if (n) { setSelectedNode(n); setSelectedLink(null); }
                            }}
                            className="text-yellow-400 hover:underline text-[9px] font-semibold"
                          >
                            Inspect Node ➔
                          </button>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-gray-200">
                          <span className="truncate">
                            {typeof selectedLink.source === "object" ? (selectedLink.source as any).address || (selectedLink.source as any).id : selectedLink.source}
                          </span>
                          <button 
                            onClick={() => handleCopy(typeof selectedLink.source === "object" ? (selectedLink.source as any).address || (selectedLink.source as any).id : selectedLink.source)} 
                            className="text-gray-400 hover:text-white shrink-0 ml-2"
                          >
                            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      {/* Flow Connector Animation */}
                      <div className="flex items-center justify-center gap-2 py-0.5 text-yellow-400 text-xs font-mono">
                        <ArrowDownLeft className="w-4 h-4 animate-bounce text-yellow-300" />
                        <span className="text-[10px] font-bold text-gray-400">Transferred {selectedLink.token || "ETH"}</span>
                      </div>

                      {/* Destination Endpoint */}
                      <div className="p-2.5 rounded-lg bg-black/60 border border-white/5 space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-gray-400">
                          <span>Destination (Recipient)</span>
                          <button
                            onClick={() => {
                              const tId = typeof selectedLink.target === "object" ? selectedLink.target.id : selectedLink.target
                              const n = filteredData.nodes.find(node => node.id === tId)
                              if (n) { setSelectedNode(n); setSelectedLink(null); }
                            }}
                            className="text-yellow-400 hover:underline text-[9px] font-semibold"
                          >
                            Inspect Node ➔
                          </button>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-gray-200">
                          <span className="truncate">
                            {typeof selectedLink.target === "object" ? (selectedLink.target as any).address || (selectedLink.target as any).id : selectedLink.target}
                          </span>
                          <button 
                            onClick={() => handleCopy(typeof selectedLink.target === "object" ? (selectedLink.target as any).address || (selectedLink.target as any).id : selectedLink.target)} 
                            className="text-gray-400 hover:text-white shrink-0 ml-2"
                          >
                            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Flow Metrics Grid */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                        <div className="text-[10px] text-gray-400">Cumulative Volume</div>
                        <div className="text-sm font-bold text-yellow-300 mt-0.5">
                          ${selectedLink.value.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                        <div className="text-[10px] text-gray-400">Tx Frequency</div>
                        <div className="text-sm font-bold text-white mt-0.5">
                          {selectedLink.transactionCount || selectedLink.hashes?.length || 1} Txs
                        </div>
                      </div>
                    </div>

                    {/* Pattern Label & Behavioral Reason */}
                    <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                      <div>
                        <div className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5 font-semibold">Identified Transfer Pattern</div>
                        <div className="font-bold text-white text-xs">{selectedLink.patternLabel || "Directed Capital Movement"}</div>
                      </div>
                      {selectedLink.flowReason && (
                        <div>
                          <div className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5 font-semibold">Forensic Telemetry Reason</div>
                          <p className="text-gray-300 text-[11px] leading-relaxed">
                            {selectedLink.flowReason}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Transaction Hashes Ledger */}
                    {selectedLink.hashes && selectedLink.hashes.length > 0 && (
                      <div>
                        <div className="text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold flex items-center justify-between">
                          <span>Transaction Ledger ({selectedLink.hashes.length})</span>
                          <span className="text-[9px] text-yellow-400 font-mono">
                            {graphData?.provenance === "VERIFIED_ON_CHAIN" ? "Verified On-Chain" : "Simulated Forensic Ledger"}
                          </span>
                        </div>
                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                          {selectedLink.hashes.map((h, idx) => (
                            <div key={h + idx} className="flex items-center justify-between p-2 rounded-lg bg-black/60 border border-white/5 text-[10px] font-mono">
                              <span className="truncate text-gray-300 max-w-[200px]">{h}</span>
                              <button onClick={() => handleCopy(h)} className="text-gray-400 hover:text-white shrink-0 ml-1.5">
                                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons for Link */}
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <Button 
                        onClick={() => {
                          const sId = typeof selectedLink.source === "object" ? selectedLink.source.id : selectedLink.source
                          const tId = typeof selectedLink.target === "object" ? selectedLink.target.id : selectedLink.target
                          setPathSource(sId)
                          setPathTarget(tId)
                          const path = calculatePath(sId, tId)
                          if (path.length > 0) {
                            setActivePath(path)
                            toast.success(`Traced path: ${path.length} hops`)
                          }
                        }}
                        className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs h-8"
                      >
                        <Crosshair className="w-3.5 h-3.5 mr-1.5" />
                        Trace Laundering Path Along Flow
                      </Button>
                      <Button 
                        onClick={() => {
                          const tAddr = typeof selectedLink.target === "object" ? (selectedLink.target as any).address || (selectedLink.target as any).id : selectedLink.target
                          router.push(`/wallet-scan?address=${encodeURIComponent(tAddr)}`)
                        }}
                        variant="outline"
                        className="w-full border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/20 text-xs h-8"
                      >
                        <Shield className="w-3.5 h-3.5 mr-1.5" />
                        Scan Recipient in Wallet Scanner
                      </Button>
                      <Button 
                        onClick={() => {
                          const sAddr = typeof selectedLink.source === "object" ? (selectedLink.source as any).address || (selectedLink.source as any).id : selectedLink.source
                          router.push(`/wallet-scan?address=${encodeURIComponent(sAddr)}`)
                        }}
                        variant="ghost"
                        className="w-full text-gray-400 hover:text-white text-xs h-8"
                      >
                        <Shield className="w-3.5 h-3.5 mr-1.5" />
                        Scan Originator in Wallet Scanner
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="p-8 text-center text-gray-500">
                    <Compass className="w-8 h-8 text-yellow-400/50 mx-auto mb-2 animate-pulse" />
                    Click any node or link in the graph to inspect forensic telemetry.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 2. Actionable Forensic Next Steps Remediation Plan */}
            {graphData?.actionPlan && (
              <Card className="bg-[#090d16]/95 border-yellow-500/20 shadow-2xl backdrop-blur-md">
                <CardHeader className="p-3.5 border-b border-white/10 bg-yellow-500/10">
                  <CardTitle className="text-xs font-bold text-yellow-300 flex items-center gap-2">
                    <ListTodo className="w-3.5 h-3.5 text-yellow-400" />
                    Investigative Next Steps Plan
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 space-y-2">
                  {graphData.actionPlan.map(act => (
                    <div key={act.actionId} className="p-2.5 rounded-lg bg-black/60 border border-white/5 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-white text-[11px] truncate">{act.title}</span>
                        <Badge 
                          className="text-[9px] px-1.5 py-0"
                          style={{
                            backgroundColor: act.priority === "CRITICAL" ? "#ff202025" : act.priority === "HIGH" ? "#ff8c0025" : "#00e67625",
                            color: act.priority === "CRITICAL" ? "#ff2020" : act.priority === "HIGH" ? "#ff8c00" : "#00e676"
                          }}
                        >
                          {act.priority}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-gray-400 leading-relaxed mb-1">{act.description}</p>
                      <div className="text-[9px] text-yellow-400/80 font-mono truncate">Jurisdiction: {act.legalJurisdiction}</div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* ─── DEEP NODE TAXONOMY & BEHAVIORAL EXPLANATION SECTION ─────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-white/10">
          {/* Col 1: Node Taxonomy Breakdown */}
          <Card className="bg-[#090d16]/80 border-white/10 p-5">
            <h3 className="text-sm font-bold text-yellow-400 mb-3 flex items-center gap-2">
              <Boxes className="w-4 h-4" />
              Node Classification Taxonomy
            </h3>
            <div className="space-y-2.5 text-xs text-gray-300">
              {[
                { tag: "🎯 Central Target", desc: "The primary address under investigation.", col: "#ffd700" },
                { tag: "🛑 Victim Wallet", desc: "Compromised account drained via phishing/exploits.", col: "#f43f5e" },
                { tag: "🌪️ Anonymity Mixer", desc: "OFAC-designated zero-knowledge pool.", col: "#a855f7" },
                { tag: "⛓️ Peel Hop", desc: "Transient key splitting and forwarding balances.", col: "#ef4444" },
                { tag: "🌉 Bridge Router", desc: "Cross-chain relayer breaking single-chain graph.", col: "#06b6d4" },
                { tag: "⚠️ Offshore CEX", desc: "No-KYC exchange deposit for rapid fiat cashout.", col: "#10b981" },
              ].map(n => (
                <div key={n.tag} className="p-2 rounded-lg bg-black/40 border border-white/5">
                  <div className="font-bold text-white flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: n.col }} />
                    {n.tag}
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5">{n.desc}</div>
                </div>
              ))}
            </div>
          </Card>

          {/* Col 2: Chronological Flow Architecture */}
          <Card className="bg-[#090d16]/80 border-white/10 p-5">
            <h3 className="text-sm font-bold text-yellow-400 mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Temporal Flow Stages (Historic ➔ Recent)
            </h3>
            <div className="space-y-3 text-xs text-gray-300">
              <div className="flex gap-2.5">
                <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 font-bold text-[10px]">1</div>
                <div>
                  <strong className="text-white">Genesis & Victim Inflow (Historic)</strong>
                  <p className="text-[11px] text-gray-400 mt-0.5">Pre-exploit seed funding and unauthorized drains from victim clusters.</p>
                </div>
              </div>
              <div className="flex gap-2.5">
                <div className="w-6 h-6 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0 font-bold text-[10px]">2</div>
                <div>
                  <strong className="text-white">Target Aggregation Hub</strong>
                  <p className="text-[11px] text-gray-400 mt-0.5">Central wallet where stolen capital is pooled before laundering.</p>
                </div>
              </div>
              <div className="flex gap-2.5">
                <div className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 font-bold text-[10px]">3</div>
                <div>
                  <strong className="text-white">Layering & Anonymity Pools</strong>
                  <p className="text-[11px] text-gray-400 mt-0.5">Tornado Cash deposits and cross-chain bridge hops to obscure trails.</p>
                </div>
              </div>
              <div className="flex gap-2.5">
                <div className="w-6 h-6 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center shrink-0 font-bold text-[10px]">4</div>
                <div>
                  <strong className="text-white">Recent Liquidation Exit (Most Recent)</strong>
                  <p className="text-[11px] text-gray-400 mt-0.5">Offshore unregulated exchange off-ramps and OTC settlement.</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Col 3: Risk Scoring & Compliance Heuristics */}
          <Card className="bg-[#090d16]/80 border-white/10 p-5">
            <h3 className="text-sm font-bold text-yellow-400 mb-3 flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Risk Thresholds & OFAC Heuristics
            </h3>
            <div className="space-y-2.5 text-xs text-gray-300">
              <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30">
                <div className="font-bold text-red-400">Critical Risk (85–100/100)</div>
                <div className="text-[11px] text-gray-300 mt-0.5">Direct contact with OFAC SDN mixers, known ransomware or active drainers.</div>
              </div>
              <div className="p-2.5 rounded-lg bg-orange-500/10 border border-orange-500/30">
                <div className="font-bold text-orange-400">High Risk (60–84/100)</div>
                <div className="text-[11px] text-gray-300 mt-0.5">Cross-chain bridge layering, unverified smart contract execution, peel hops.</div>
              </div>
              <div className="p-2.5 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                <div className="font-bold text-yellow-400">Medium Risk (30–59/100)</div>
                <div className="text-[11px] text-gray-300 mt-0.5">Automated airdrop farming swarms, high gas volume, unverified proxies.</div>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                <div className="font-bold text-emerald-400">Low / Clean Risk (0–29/100)</div>
                <div className="text-[11px] text-gray-300 mt-0.5">Regulated institutional custody, audited AMM pools (Uniswap, Aave).</div>
              </div>
            </div>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default function ForensicGraphPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#000000] flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-yellow-500/30 border-t-yellow-400 animate-spin" />
      </div>
    }>
      <GraphContent />
    </Suspense>
  )
}
