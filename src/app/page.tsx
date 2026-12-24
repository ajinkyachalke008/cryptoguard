"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import dynamic from "next/dynamic"
import NavBar from "@/components/NavBar"
import { DeveloperBadge } from "@/components/DeveloperBadge"
import NeonParticles from "@/components/NeonParticles"
import CursorTrail from "@/components/CursorTrail"
import { GlobeLegend } from "@/components/GlobeLegend"
import TransactionFeed from "@/components/TransactionFeed"
import Analytics from "@/components/Analytics"
import Leaderboard from "@/components/Leaderboard"
import TransactionsTable from "@/components/TransactionsTable"
import TransactionManagement from "@/components/TransactionManagement"
import FeaturesSolutions from "@/components/FeaturesSolutions"
import SecurityFeatures from "@/components/SecurityFeatures"
import Footer from "@/components/Footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Zap, Shield, CheckCircle2, Network, TrendingUp, Fingerprint, Globe, Wallet } from "lucide-react"
import { LiveDemoModal } from "@/components/LiveDemoModal"
import { TypeWriter } from "@/components/TypeWriter"
import { FloatingStats } from "@/components/FloatingStats"
import { SocialProof } from "@/components/SocialProof"
import { TryItDemo } from "@/components/TryItDemo"
import { PricingSection } from "@/components/PricingSection"
import { FAQSection } from "@/components/FAQSection"
import { StickyCTA } from "@/components/StickyCTA"

const GlobeDemo = dynamic(() => import("@/components/GlobeDemo"), {
  ssr: false,
  loading: () => (
    <div className="h-[600px] w-full rounded-xl bg-black/40 backdrop-blur-sm border border-yellow-500/30 shadow-[0_0_40px_#ffd70033] flex items-center justify-center">
      <div className="w-16 h-16 rounded-full border-4 border-yellow-500/30 border-t-yellow-500 animate-spin" />
    </div>
  ),
})

export default function Home() {
  const [demoOpen, setDemoOpen] = useState(false)
  const [heroAddress, setHeroAddress] = useState("")
  const [heroChain, setHeroChain] = useState("ethereum")
  const router = useRouter()

  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-hidden">
      <CursorTrail />
      <NavBar />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          {/* Animated shader-esque gradient + particles */}
          <div className="absolute inset-0 bg-[radial-gradient(1200px_600px_at_50%_-20%,rgba(255,215,0,0.15),transparent_60%),radial-gradient(800px_400px_at_80%_30%,rgba(255,215,0,0.10),transparent_60%),linear-gradient(180deg,transparent,rgba(0,0,0,0.8))]" />
          <NeonParticles />
          
          {/* Radial focus glow behind title */}
          <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-[#FFC623] opacity-20 blur-[120px] rounded-full pointer-events-none" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 lg:pt-20 pb-10 sm:pb-12 text-center">
          {/* Developer Badge */}
          <DeveloperBadge />

          <div className="mx-auto mb-3 sm:mb-4 inline-flex items-center gap-2 rounded-full border border-yellow-500/50 bg-black/60 px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs text-yellow-300 shadow-[0_0_20px_#ffd70044] backdrop-blur-sm">
            <span className="inline-flex items-center gap-1">
              <Zap className="size-2.5 sm:size-3 text-yellow-400" /> NEW • AI Fraud Detection
            </span>
          </div>

          {/* Enhanced Premium Hero Title */}
          <h1 className="mx-auto max-w-4xl px-2 mb-2">
            <span className="relative inline-block text-[30px] sm:text-[40px] md:text-[52px] lg:text-[64px] font-black tracking-[-0.02em] leading-[1.05] sm:leading-[1.1]">
              {/* Main text with metallic gradient */}
              <span className="relative inline-block bg-[linear-gradient(180deg,#B8860B_0%,#FFD53A_45%,#8A6A12_100%)] bg-clip-text text-transparent [text-shadow:0_10px_22px_rgba(0,0,0,0.7)]" style={{
                filter: 'drop-shadow(0 0 24px rgba(255, 213, 58, 0.45)) drop-shadow(0 0 12px rgba(255, 235, 138, 0.25))'
              }}>
                {/* Specular highlight overlay */}
                <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,246,208,0.55)_0%,transparent_30%)] bg-clip-text [-webkit-text-fill-color:transparent] pointer-events-none" style={{
                  WebkitMaskImage: 'linear-gradient(180deg, white 0%, transparent 30%)',
                  maskImage: 'linear-gradient(180deg, white 0%, transparent 30%)'
                }}>
                  Cryptoguard
                </span>
                
                {/* Scan line animation */}
                <span className="absolute inset-0 overflow-hidden pointer-events-none">
                  <span className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-yellow-300/25 to-transparent animate-[scan-line_4s_ease-in-out_infinite]" />
                </span>
                
                {/* Main text */}
                Cryptoguard
              </span>
              
              {/* Subtle noise texture overlay */}
              <span className="absolute inset-0 opacity-[0.08] pointer-events-none mix-blend-overlay" style={{
                backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 400 400\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'3.5\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")',
                backgroundSize: '200px 200px'
              }} />
            </span>
            
            <span className="mt-2 block text-[oklch(0.86_0.16_100)] drop-shadow-[0_0_20px_#ffd70080] text-xl sm:text-2xl md:text-3xl lg:text-4xl">
              <TypeWriter 
                words={[
                  "AI Crypto Fraud Detection",
                  "Real-time Risk Scoring",
                  "Graph Network Analysis",
                  "Compliance Automation"
                ]}
                typingSpeed={80}
                deletingSpeed={40}
                pauseTime={2500}
              />
            </span>
          </h1>
          
          <p className="mx-auto mt-3 sm:mt-4 max-w-2xl text-balance text-xs sm:text-sm lg:text-base text-gray-300 px-4">
            Monitor global crypto transactions in real-time, identify risky flows, and stop fraud with a hybrid AI engine.
          </p>
          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-2 sm:gap-3 px-4">
            <Button 
              onClick={() => setDemoOpen(true)}
              className="w-full sm:w-auto h-10 sm:h-11 rounded-full bg-yellow-500 px-5 sm:px-6 text-sm sm:text-base text-black font-semibold shadow-[0_0_24px_#ffd70080] transition-transform active:scale-95 hover:scale-[1.03] hover:bg-yellow-400"
            >
              Launch Live Demo
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/graph")}
              className="w-full sm:w-auto h-10 sm:h-11 rounded-full border-yellow-500/50 bg-black/40 px-5 sm:px-6 text-sm sm:text-base text-yellow-300 font-bold shadow-[0_0_24px_rgba(255,215,0,0.2)] transition-transform active:scale-95 hover:scale-[1.03] hover:text-white hover:border-yellow-400 hover:bg-yellow-500/20"
            >
              <Network className="size-4 mr-2 text-yellow-400" /> Forensic Graph Explorer
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/hub")}
              className="w-full sm:w-auto h-10 sm:h-11 rounded-full border-gold/40 bg-black/40 px-5 sm:px-6 text-sm sm:text-base text-gold font-bold shadow-[0_0_24px_rgba(255,215,0,0.2)] transition-transform active:scale-95 hover:scale-[1.03] hover:text-white hover:border-gold hover:bg-gold/20"
            >
              <Globe className="size-4 mr-2" /> View Intel Hub
            </Button>
          </div>

          {/* ⚡ HERO INSTANT WALLET & FRAUD SCANNER BAR */}
          <div className="mt-8 mx-auto max-w-3xl px-2">
            <div className="p-3 sm:p-4 rounded-2xl border border-yellow-500/40 bg-black/80 backdrop-blur-xl shadow-[0_0_50px_rgba(255,215,0,0.2)]">
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <div className="relative flex-1 w-full">
                  <Wallet className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-yellow-400/80" />
                  <input
                    type="text"
                    value={heroAddress}
                    onChange={(e) => setHeroAddress(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const addr = heroAddress.trim() || "0x742d35Cc6634C0532925a3b844Bc9e7595f2bd3e"
                        router.push(`/wallet-scan?address=${encodeURIComponent(addr)}&chain=${heroChain}`)
                      }
                    }}
                    placeholder="Enter any wallet address, tx hash, or ENS (e.g. 0x742d35...)"
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-black/60 border border-white/15 text-xs sm:text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-all font-mono"
                  />
                </div>
                <select
                  value={heroChain}
                  onChange={(e) => setHeroChain(e.target.value)}
                  className="h-11 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-yellow-300 font-medium focus:outline-none focus:border-yellow-500"
                >
                  <option value="ethereum">Ethereum (ETH)</option>
                  <option value="bitcoin">Bitcoin (BTC)</option>
                  <option value="solana">Solana (SOL)</option>
                  <option value="bsc">BNB Chain (BSC)</option>
                  <option value="arbitrum">Arbitrum (ARB)</option>
                  <option value="polygon">Polygon (MATIC)</option>
                </select>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button
                    onClick={() => {
                      const addr = heroAddress.trim() || "0x742d35Cc6634C0532925a3b844Bc9e7595f2bd3e"
                      router.push(`/wallet-scan?address=${encodeURIComponent(addr)}&chain=${heroChain}`)
                    }}
                    className="flex-1 sm:flex-none h-11 px-5 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs shadow-[0_0_15px_#ffd70066]"
                  >
                    <Zap className="w-3.5 h-3.5 mr-1.5" />
                    Scan
                  </Button>
                  <Button
                    onClick={() => {
                      const addr = heroAddress.trim() || "0x742d35Cc6634C0532925a3b844Bc9e7595f2bd3e"
                      router.push(`/graph?address=${encodeURIComponent(addr)}`)
                    }}
                    variant="outline"
                    className="flex-1 sm:flex-none h-11 px-4 rounded-xl border-yellow-500/40 text-yellow-300 hover:bg-yellow-500/20 text-xs font-bold"
                  >
                    <Network className="w-3.5 h-3.5 mr-1.5" />
                    Graph
                  </Button>
                </div>
              </div>

              {/* Quick Scenario Chips */}
              <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-1.5 justify-center sm:justify-start text-[11px]">
                <span className="text-gray-400 font-mono">Quick Scenarios:</span>
                {[
                  { label: "🌪️ Tornado Cash", addr: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bd3e" },
                  { label: "🛑 Permit2 Drainer", addr: "0xdac17f958d2ee523a2206206994597c13d831ec7" },
                  { label: "💀 Lazarus APT", addr: "0x098B716B8Aaf21512996dC57EB0615e2383E2f96" },
                  { label: "🛡️ Institutional Vault", addr: "0x8ba1f109551bD432803012645Ac136ddd64DBA72" }
                ].map((chip) => (
                  <button
                    key={chip.label}
                    onClick={() => {
                      setHeroAddress(chip.addr)
                      router.push(`/wallet-scan?address=${encodeURIComponent(chip.addr)}&chain=${heroChain}`)
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-gray-300 hover:text-yellow-300 hover:border-yellow-500/40 hover:bg-yellow-500/10 transition-all font-mono"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Floating Stats */}
          <FloatingStats />
        </div>

        {/* Floating crypto icons orbiting background - hidden on small screens */}
        <div className="pointer-events-none absolute inset-0 -z-10 hidden sm:block">
          <div className="absolute left-1/2 top-1/2 h-[320px] w-[320px] sm:h-[400px] sm:w-[400px] lg:h-[480px] lg:w-[480px] -translate-x-1/2 -translate-y-1/2">
            <span className="absolute left-1/2 top-0 -translate-x-1/2 animate-[spin_18s_linear_infinite] [animation-direction:reverse]">
              <span className="inline-block -translate-x-[140px] sm:-translate-x-[180px] lg:-translate-x-[200px] -translate-y-[16px] rounded-full bg-yellow-500/30 px-2 sm:px-3 py-0.5 sm:py-1 text-xs sm:text-sm text-yellow-300 font-semibold shadow-[0_0_16px_#ffd70066]">
                ₿ BTC
              </span>
            </span>
            <span className="absolute left-1/2 top-0 -translate-x-1/2 animate-[spin_24s_linear_infinite]">
              <span className="inline-block translate-x-[160px] sm:translate-x-[200px] lg:translate-x-[220px] translate-y-[30px] sm:translate-y-[40px] rounded-full bg-yellow-500/30 px-2 sm:px-3 py-0.5 sm:py-1 text-xs sm:text-sm text-yellow-300 font-semibold shadow-[0_0_16px_#ffd70066]">
                Ξ ETH
              </span>
            </span>
            <span className="absolute left-1/2 top-0 -translate-x-1/2 animate-[spin_30s_linear_infinite]">
              <span className="inline-block -translate-x-[80px] sm:-translate-x-[100px] lg:-translate-x-[120px] translate-y-[140px] sm:translate-y-[180px] lg:translate-y-[200px] rounded-full bg-yellow-500/30 px-2 sm:px-3 py-0.5 sm:py-1 text-xs sm:text-sm text-yellow-300 font-semibold shadow-[0_0_16px_#ffd70066]">
                ₮ USDT
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Centerpiece Globe Demo with Legend */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mt-4 sm:mt-6 rounded-xl border border-yellow-500/40 bg-black/50 p-2 sm:p-4 backdrop-blur-sm shadow-[0_0_40px_#ffd70022] relative">
          <GlobeDemo />
          <GlobeLegend />
        </div>
      </section>

      {/* Real-time Feed + Analytics */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8 grid gap-4 sm:gap-6 lg:grid-cols-2">
        <TransactionFeed />
        <Analytics />
      </section>

      {/* Leaderboard + Table */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8 grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Leaderboard />
        <TransactionsTable />
      </section>

      {/* Try It Demo Section */}
      <TryItDemo />

      {/* Transaction Management Section */}
      <TransactionManagement />

      {/* Security Features */}
      <SecurityFeatures />

      {/* Features & Solutions */}
      <section id="features" className="mt-8 sm:mt-12">
        <FeaturesSolutions />
        
        {/* Detailed Feature Explanation Section */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight bg-[linear-gradient(180deg,#fff7cc_0%,#ffd700_50%,#b58100_100%)] bg-clip-text text-transparent mb-4 drop-shadow-[0_0_20px_#ffd70044]">
              Institutional Platform Features
            </h2>
            <p className="text-gray-300 font-medium max-w-2xl mx-auto text-sm sm:text-base">
              Comprehensive enterprise toolset for blockchain forensics, multi-chain risk assessment, and regulatory AML compliance.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {/* Wallet Scanner */}
            <Card className="border-2 border-yellow-500/40 bg-black/80 backdrop-blur-md hover:shadow-[0_0_40px_#ffd70033] transition-all">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-600/10 border border-blue-500/40 flex items-center justify-center mb-4 shadow-[0_0_15px_#38bdf833]">
                  <Shield className="w-6 h-6 text-blue-400" />
                </div>
                <h3 className="text-xl font-bold text-yellow-300 mb-2">Multi-Chain Wallet Scanner</h3>
                <p className="text-sm text-gray-300 mb-4 leading-relaxed">
                  Comprehensive multi-chain risk assessment with OFAC sanctions screening, PEP checks, and AI forensic analysis.
                </p>
                <ul className="space-y-2 text-xs text-gray-500 mb-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    OFAC/EU/UK sanctions screening
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Politically Exposed Person (PEP) detection
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Cross-chain fund flow analysis
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    AI risk explanations & recommendations
                  </li>
                </ul>
                <Button 
                  onClick={() => router.push("/wallet-scan")} 
                  className="w-full bg-blue-500/20 border border-blue-500/50 text-blue-300 hover:bg-blue-500/30"
                >
                  Launch Scanner →
                </Button>
              </CardContent>
            </Card>

            {/* Graph Explorer */}
            <Card className="border-yellow-500/40 bg-black/60 backdrop-blur-sm hover:shadow-[0_0_40px_#ffd70033] transition-all">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500/20 to-green-600/10 border border-green-500/30 flex items-center justify-center mb-4">
                  <Network className="w-6 h-6 text-green-400" />
                </div>
                <h3 className="text-xl font-semibold text-yellow-300 mb-2">Graph Explorer</h3>
                <p className="text-sm text-gray-400 mb-4">
                  Interactive visualization of wallet relationships and fund flows. Trace money movement 
                  across multiple hops with D3.js-powered graphics.
                </p>
                <ul className="space-y-2 text-xs text-gray-500 mb-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Interactive network visualization
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Multi-hop transaction tracing
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Risk-based node coloring
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Live mode for real-time updates
                  </li>
                </ul>
                <Button 
                  onClick={() => router.push("/graph")} 
                  className="w-full bg-green-500/20 border border-green-500/50 text-green-300 hover:bg-green-500/30"
                >
                  Explore Graph →
                </Button>
              </CardContent>
            </Card>

            {/* Crypto Watchlist */}
            <Card className="border-yellow-500/40 bg-black/60 backdrop-blur-sm hover:shadow-[0_0_40px_#ffd70033] transition-all">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-500/20 to-orange-600/10 border border-orange-500/30 flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-orange-400" />
                </div>
                <h3 className="text-xl font-semibold text-yellow-300 mb-2">Crypto Watchlist</h3>
                <p className="text-sm text-gray-400 mb-4">
                  Real-time cryptocurrency market data for 30+ coins. Track prices, market caps, 
                  volume, and 24h changes with auto-refresh functionality.
                </p>
                <ul className="space-y-2 text-xs text-gray-500 mb-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Live prices for 30+ cryptocurrencies
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Market cap & volume tracking
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Price charts & sparklines
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Favorite & filter capabilities
                  </li>
                </ul>
                  <Button 
                    onClick={() => router.push("/crypto-watchlist")} 
                    className="w-full bg-orange-500/20 border border-orange-500/50 text-orange-300 hover:bg-orange-500/30"
                  >
                    View Watchlist →
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* AI Intelligence Features Section */}
            <div className="mt-16">
              <div className="text-center mb-12">
                <h2 className="text-3xl sm:text-4xl font-bold bg-[linear-gradient(180deg,#38bdf8_0%,#06b6d4_50%,#0891b2_100%)] bg-clip-text text-transparent mb-4">
                  AI Intelligence Suite
                </h2>
                <p className="text-gray-400 max-w-2xl mx-auto">
                  Advanced forensic tools powered by explainable AI to detect, prove, and predict crypto risk
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {/* Wallet Intelligence */}
                  <Card className="border-indigo-500/40 bg-black/60 backdrop-blur-sm hover:shadow-[0_0_40px_#6366f133] transition-all group">
                    <CardContent className="pt-6">
                      <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-indigo-500/20 to-indigo-600/10 border border-indigo-500/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Fingerprint className="w-6 h-6 text-indigo-400" />
                      </div>
                      <h3 className="text-xl font-semibold text-indigo-300 mb-2">Wallet Intelligence</h3>
                      <p className="text-sm text-gray-400 mb-4">
                        Probabilistic attribution using timezone fingerprinting, cluster analysis, and geo-inference. 
                        Identify "who" is acting without compromising privacy.
                      </p>
                      <ul className="space-y-2 text-xs text-gray-500 mb-4">
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3 h-3 text-indigo-400" />
                          Behavioral timezone mapping
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3 h-3 text-indigo-400" />
                          Probabilistic geo-inference
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3 h-3 text-indigo-400" />
                          Deterministic wallet clustering
                        </li>
                      </ul>
                      <Button 
                        onClick={() => router.push("/wallet-intelligence")} 
                        className="w-full bg-indigo-500/20 border border-indigo-500/50 text-indigo-300 hover:bg-indigo-500/30"
                      >
                        Run Attribution →
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Intelligence Hub */}
                  <Card className="border-yellow-500/40 bg-black/60 backdrop-blur-sm hover:shadow-[0_0_40px_#ffd70033] transition-all group">
                    <CardContent className="pt-6">
                      <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-yellow-500/20 to-yellow-600/10 border border-yellow-500/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Globe className="w-6 h-6 text-yellow-400" />
                      </div>
                      <h3 className="text-xl font-semibold text-yellow-300 mb-2">Intelligence Hub</h3>
                      <p className="text-sm text-gray-400 mb-4">
                        Live Bitcoin mempool telemetry, DeFi TVL rankings, DEX liquidity pools, and GoPlus contract audits.
                      </p>
                      <ul className="space-y-2 text-xs text-gray-500 mb-4">
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3 h-3 text-yellow-400" />
                          Live Mempool.space &amp; Blockstream feeds
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3 h-3 text-yellow-400" />
                          DeFiLlama &amp; DexScreener real-time data
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3 h-3 text-yellow-400" />
                          GoPlus token security auditing
                        </li>
                      </ul>
                      <Button 
                        onClick={() => router.push("/hub")} 
                        className="w-full bg-yellow-500/20 border border-yellow-500/50 text-yellow-300 hover:bg-yellow-500/30"
                      >
                        Open Intel Hub →
                      </Button>
                    </CardContent>
                  </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Social Proof Section */}
      <SocialProof />

      {/* Pricing Section */}
      <PricingSection />

      {/* FAQ / How It Works Section */}
      <FAQSection />

      <Footer />

      {/* Live Demo Modal */}
      <LiveDemoModal open={demoOpen} onOpenChange={setDemoOpen} />

      {/* Sticky CTA Bar */}
      <StickyCTA 
        onOpenDemo={() => setDemoOpen(true)}
      />
    </div>
  )
}