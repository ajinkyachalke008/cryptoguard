// src/hub/osint/features/F8_ContractAudit/ContractAuditor.tsx
import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { HubCard } from '../../../shared/HubCard';
import { HubBadge } from '../../../shared/HubBadge';
import {
  HubChartFrame,
  HubTooltip,
  HUB_AXIS_STYLE,
  HUB_CHART_COLORS,
} from '../../../shared/HubCharts';
import { Shield, AlertTriangle, CheckCircle, Info, Lock, Code } from 'lucide-react';
import { GoPlusService } from '../../services/intelligence/goplus.service';
import { ExportButton } from '../../../reports/components/ExportButton';
import { osintUtils } from '../../osint.utils';
import { TokenAuditResult } from '../../osint.types';

const CHAIN_NAMES: Record<string, string> = {
  '1': 'Ethereum',
  '56': 'BNB Chain',
  '137': 'Polygon',
  '42161': 'Arbitrum',
  '8453': 'Base',
};

const QUICK_SAMPLES = [
  { label: 'USDT (ETH)', chain: '1', address: '0xdAC17F958D2ee523a2206206994597C13D831ec7' },
  { label: 'PEPE (ETH)', chain: '1', address: '0x6982508145454Ce325dDbE47a25d4ec3d2311933' },
  { label: 'UNI (ETH)', chain: '1', address: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984' },
];

const EVM_ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

const ContractAuditor: React.FC = () => {
  const [address, setAddress] = useState('');
  const [chainId, setChainId] = useState('1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audit, setAudit] = useState<TokenAuditResult | null>(null);

  const calculateGrade = (data: any): TokenAuditResult['grade'] => {
    let score = 100;
    if (data.is_honeypot === '1') score -= 60;
    if (data.is_mintable === '1') score -= 20;
    if (data.is_proxy === '1') score -= 10;
    if (parseFloat(data.sell_tax || '0') > 0.1) score -= 20;
    if (data.hidden_owner === '1') score -= 15;
    if (score >= 90) return 'A';
    if (score >= 75) return 'B';
    if (score >= 60) return 'C';
    if (score >= 40) return 'D';
    return 'F';
  };

  const runAudit = async (overrideAddr?: string, overrideChain?: string) => {
    const targetAddr = (overrideAddr ?? address).trim();
    const targetChain = overrideChain ?? chainId;
    if (overrideAddr !== undefined) setAddress(targetAddr);
    if (overrideChain !== undefined) setChainId(targetChain);

    if (!targetAddr) return;
    setError(null);

    if (!EVM_ADDRESS_RE.test(targetAddr)) {
      setError('Enter a valid 42-character EVM token contract address (0x...).');
      return;
    }

    setLoading(true);
    try {
      const goplusRes = await GoPlusService.checkToken(targetChain, targetAddr);
      const data = goplusRes?.result?.[targetAddr.toLowerCase()];

      if (!data) {
        setAudit(null);
        setError('GoPlus returned no security profile for this contract on the selected chain.');
        return;
      }

      const sellTaxPct = parseFloat(data.sell_tax || '0') * 100;
      const buyTaxPct = parseFloat(data.buy_tax || '0') * 100;

      setAudit({
        contractAddress: targetAddr,
        chain: CHAIN_NAMES[targetChain] || `Chain ${targetChain}`,
        grade: calculateGrade(data),
        riskLevel:
          data.is_honeypot === '1'
            ? 'CRITICAL'
            : sellTaxPct > 20 || data.hidden_owner === '1'
              ? 'HIGH'
              : 'LOW',
        honeypot: data.is_honeypot === '1',
        mintable: data.is_mintable === '1',
        proxy: data.is_proxy === '1',
        buyTax: Number.isFinite(buyTaxPct) ? buyTaxPct : 0,
        sellTax: Number.isFinite(sellTaxPct) ? sellTaxPct : 0,
        ownerPrivileges: [
          data.can_take_back_ownership === '1' ? 'Can Reclaim Ownership' : '',
          data.hidden_owner === '1' ? 'Hidden Owner' : '',
          data.transfer_pausable === '1' ? 'Trading Can Be Paused' : '',
          data.is_blacklisted === '1' ? 'Blacklist Enabled' : '',
        ].filter(Boolean),
        holderConcentration: Math.min(100, (parseFloat(data.top10_holder_rate || '0') || 0) * 100),
      });
    } catch (err) {
      console.error('Audit failed:', err);
      setAudit(null);
      setError('GoPlus live security check failed or was rate-limited. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const radarData = useMemo(() => {
    if (!audit) return [];
    return [
      { axis: 'Anti-Honeypot', safety: audit.honeypot ? 0 : 100 },
      { axis: 'Supply Fixed', safety: audit.mintable ? 35 : 100 },
      { axis: 'Non-Proxy', safety: audit.proxy ? 50 : 100 },
      { axis: 'Owner Clean', safety: Math.max(0, 100 - audit.ownerPrivileges.length * 25) },
      { axis: 'Holder Spread', safety: Math.max(0, Math.round(100 - audit.holderConcentration)) },
    ];
  }, [audit]);

  const taxBars = useMemo(() => {
    if (!audit) return [];
    return [
      { metric: 'Buy Tax %', pct: Number(audit.buyTax.toFixed(2)) },
      { metric: 'Sell Tax %', pct: Number(audit.sellTax.toFixed(2)) },
    ];
  }, [audit]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gold tracking-tighter uppercase">
            Token Contract Auditor
          </h1>
          <p className="text-gray-400 text-sm italic">
            Live GoPlus Security V1 smart contract honeypot, tax &amp; privilege analysis
          </p>
        </div>
        <div className="flex items-center space-x-2 bg-black/40 p-2 rounded-xl border border-gold/10">
          <select
            value={chainId}
            onChange={(e) => setChainId(e.target.value)}
            className="bg-transparent text-xs text-gold outline-none border-r border-gold/10 pr-2 mr-2"
          >
            <option value="1" className="bg-black text-white">ETH</option>
            <option value="56" className="bg-black text-white">BSC</option>
            <option value="137" className="bg-black text-white">POL</option>
            <option value="42161" className="bg-black text-white">ARB</option>
            <option value="8453" className="bg-black text-white">BASE</option>
          </select>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runAudit();
            }}
            placeholder="0x Token Contract Address..."
            className="bg-transparent text-sm text-white px-2 outline-none w-64 font-mono"
          />
          <button
            onClick={() => runAudit()}
            disabled={loading}
            className="px-4 py-1.5 bg-gold/10 text-gold text-xs font-bold rounded-lg hover:bg-gold/20 transition-all disabled:opacity-50"
          >
            {loading ? 'ANALYZING...' : 'RUN AUDIT'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
          Quick Live Scans:
        </span>
        {QUICK_SAMPLES.map((s) => (
          <button
            key={s.label}
            onClick={() => runAudit(s.address, s.chain)}
            className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold text-gray-300 hover:text-gold hover:border-gold/30 transition-colors"
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-mono">
          {error}
        </div>
      )}

      {audit && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <HubCard
              title="Security Summary"
              className="lg:col-span-1"
              resourceId="F8_AUDIT"
              dataSource="GoPlus_Security_V1"
              dataSourceUrl="https://gopluslabs.io"
            >
              <div className="flex flex-col items-center justify-center py-6">
                <div
                  className={`text-7xl font-black mb-2 ${
                    audit.grade === 'A'
                      ? 'text-green-500'
                      : audit.grade === 'B'
                        ? 'text-blue-500'
                        : audit.grade === 'C'
                          ? 'text-gold'
                          : audit.grade === 'D'
                            ? 'text-orange-500'
                            : 'text-red-500'
                  }`}
                >
                  {audit.grade}
                </div>
                <HubBadge
                  variant={
                    audit.riskLevel === 'CRITICAL' || audit.riskLevel === 'HIGH' ? 'red' : 'green'
                  }
                >
                  {audit.riskLevel} RISK
                </HubBadge>
              </div>
              <div className="space-y-3 pt-4 border-t border-gold/5">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500 uppercase font-bold">Address</span>
                  <span className="text-white font-mono">
                    {osintUtils.maskAddress(audit.contractAddress)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500 uppercase font-bold">Network</span>
                  <span className="text-white">{audit.chain}</span>
                </div>
                <div className="pt-4 mt-2 border-t border-gold/5">
                  <ExportButton
                    label="Export Security Dossier"
                    className="w-full justify-center py-2 bg-white/5 border border-white/10 rounded-lg"
                    dossier={{
                      entity: {
                        address: audit.contractAddress,
                        chain: chainId,
                        type: 'CONTRACT',
                        tags: ['SECURITY_AUDIT'],
                        isDeterministic: false,
                      },
                      financials: { netWorth: 0, assets: [], history: [] },
                      security: {
                        riskScore: audit.grade === 'F' ? 100 : audit.grade === 'D' ? 70 : 15,
                        riskLevel: audit.riskLevel,
                        isSanctioned: false,
                        maliciousFlags: audit.ownerPrivileges,
                        riskAnalysis: audit,
                      },
                    }}
                  />
                </div>
              </div>
            </HubCard>

            <HubCard
              title="Attack Surface Analysis"
              className="lg:col-span-2"
              dataSource="GoPlus Labs"
              dataSourceUrl="https://gopluslabs.io"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-gold/5 border border-gold/10 space-y-4">
                  <h3 className="text-xs font-bold text-gold uppercase flex items-center">
                    <Shield className="size-3 mr-2" /> Core Security Checks
                  </h3>
                  <div className="space-y-3">
                    <SecurityFlag label="Honeypot Detected" value={audit.honeypot} inverse />
                    <SecurityFlag label="Mintable Functions" value={audit.mintable} inverse />
                    <SecurityFlag label="Proxy / Upgradeable" value={audit.proxy} inverse />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gold/5 border border-gold/10 space-y-4">
                  <h3 className="text-xs font-bold text-gold uppercase flex items-center">
                    <Lock className="size-3 mr-2" /> Ownership &amp; Privileges
                  </h3>
                  <div className="space-y-2">
                    {audit.ownerPrivileges.length > 0 ? (
                      audit.ownerPrivileges.map((p, i) => (
                        <div
                          key={i}
                          className="flex items-center text-[10px] text-orange-400 font-bold uppercase"
                        >
                          <AlertTriangle className="size-3 mr-2" /> {p}
                        </div>
                      ))
                    ) : (
                      <div className="flex items-center text-[10px] text-green-400 font-bold uppercase">
                        <CheckCircle className="size-3 mr-2" /> No High-Risk Privileges Detected
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gold/5 border border-gold/10 space-y-4">
                  <h3 className="text-xs font-bold text-gold uppercase flex items-center">
                    <Code className="size-3 mr-2" /> Tax Configuration
                  </h3>
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="text-[10px] text-gray-500 uppercase font-bold">Buy Tax</div>
                      <div
                        className={`text-xl font-bold ${audit.buyTax > 10 ? 'text-red-500' : 'text-white'}`}
                      >
                        {audit.buyTax.toFixed(1)}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-gray-500 uppercase font-bold">Sell Tax</div>
                      <div
                        className={`text-xl font-bold ${audit.sellTax > 10 ? 'text-red-500' : 'text-white'}`}
                      >
                        {audit.sellTax.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gold/5 border border-gold/10 space-y-4">
                  <h3 className="text-xs font-bold text-gold uppercase flex items-center">
                    <Info className="size-3 mr-2" /> Distribution Risk
                  </h3>
                  <div>
                    <div className="text-[10px] text-gray-500 uppercase font-bold mb-1">
                      Top 10 Holder Concentration
                    </div>
                    <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-1000 ${
                          audit.holderConcentration > 50 ? 'bg-red-500' : 'bg-gold'
                        }`}
                        style={{ width: `${audit.holderConcentration}%` }}
                      />
                    </div>
                    <div className="text-right text-[10px] font-bold text-white mt-1">
                      {audit.holderConcentration.toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>
            </HubCard>
          </div>

          {/* 5-Axis Security Radar + Tax Profile Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HubChartFrame
              title="5-AXIS CONTRACT SAFETY PROFILE"
              subtitle="Higher radius = safer across live GoPlus signals (0–100)"
              height={240}
            >
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
                  <PolarGrid stroke={HUB_CHART_COLORS.grid} />
                  <PolarAngleAxis
                    dataKey="axis"
                    tick={{ fill: '#9CA3AF', fontSize: 10, fontFamily: 'monospace' }}
                  />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Tooltip content={<HubTooltip formatValue={(val) => `${val} / 100`} />} />
                  <Radar
                    name="Safety Score"
                    dataKey="safety"
                    stroke={HUB_CHART_COLORS.emerald}
                    fill={HUB_CHART_COLORS.emerald}
                    fillOpacity={0.28}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </HubChartFrame>

            <HubChartFrame
              title="BUY / SELL TAX EXPOSURE"
              subtitle="Compared against 10% elevated tax threshold"
              height={240}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taxBars} margin={{ top: 12, right: 16, left: -12, bottom: 0 }}>
                  <XAxis dataKey="metric" {...HUB_AXIS_STYLE} />
                  <YAxis domain={[0, (max: number) => Math.max(15, Math.ceil(max + 2))]} {...HUB_AXIS_STYLE} unit="%" />
                  <ReferenceLine y={10} stroke={HUB_CHART_COLORS.rose} strokeDasharray="4 4" />
                  <Tooltip content={<HubTooltip formatValue={(val) => `${val}%`} />} />
                  <Bar dataKey="pct" name="Tax Rate" radius={[6, 6, 0, 0]} maxBarSize={64}>
                    {taxBars.map((entry) => (
                      <Cell
                        key={entry.metric}
                        fill={
                          entry.pct > 10 ? HUB_CHART_COLORS.rose : HUB_CHART_COLORS.emerald
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </HubChartFrame>
          </div>
        </div>
      )}

      {!audit && !loading && !error && (
        <div className="h-64 flex flex-col items-center justify-center text-gray-600 border-2 border-dashed border-gold/5 rounded-2xl">
          <Shield className="size-12 mb-4 opacity-20" />
          <p className="text-sm italic">
            Enter a token contract address or pick a sample token to run a live GoPlus security audit.
          </p>
        </div>
      )}
    </div>
  );
};

const SecurityFlag: React.FC<{ label: string; value: boolean; inverse?: boolean }> = ({
  label,
  value,
  inverse,
}) => (
  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
    <span className="text-gray-400">{label}</span>
    <span
      className={
        value
          ? inverse
            ? 'text-red-500'
            : 'text-green-500'
          : inverse
            ? 'text-green-500'
            : 'text-red-500'
      }
    >
      {value ? 'DETECTED' : 'CLEAR'}
    </span>
  </div>
);

export default ContractAuditor;
