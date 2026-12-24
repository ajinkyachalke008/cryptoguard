// src/hub/reports/engine/ReportDataCompiler.ts
import { WalletReportData, Classification, RiskFlag } from '../reports.types';
import { IntelligenceDossier } from '../reports.types';
import { DataLineageTracker } from './DataLineageTracker';
import { ReportIdGenerator } from './ReportIdGenerator';

export const ReportDataCompiler = {
  async compileWalletData(
    dossier: IntelligenceDossier, 
    classification: Classification,
    operatorName: string,
    tracker: DataLineageTracker
  ): Promise<WalletReportData> {
    
    // Simulate mapping flags if not present
    const riskFlags: RiskFlag[] = [];
    if (dossier.security.isSanctioned) {
      riskFlags.push({
        type: 'OFAC SANCTION MATCH',
        severity: 'CRITICAL',
        detail: 'Address is listed on the US Treasury OFAC SDN list.',
        source: 'US_TREASURY_OFAC'
      });
    }
    
    if (dossier.security.riskScore > 60) {
      riskFlags.push({
        type: 'HIGH VELOCITY ACTIVITY',
        severity: 'HIGH',
        detail: 'Elevated transaction risk or anomalous liquidity signal detected.',
        source: 'CRYPTOGUARD_RISK_ENGINE'
      });
    }

    return {
      reportId: ReportIdGenerator.generate('WALLET'),
      reportType: 'WALLET',
      classification,
      generatedAt: new Date().toISOString(),
      operatorName,
      address: dossier.entity.address,
      network: dossier.entity.chain,
      entityType: dossier.entity.type,
      riskScore: dossier.security.riskScore,
      riskLevel: dossier.security.riskLevel,
      netWorth: dossier.financials.netWorth,
      assets: dossier.financials.assets,
      history: dossier.financials.history,
      riskFlags,
      chainDistribution: [], // Expansion point
      topCounterparties: [], // Expansion point
      dataLineage: tracker.getAll()
    };
  }
};
