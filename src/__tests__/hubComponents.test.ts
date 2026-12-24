import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import CommandCenter from '@/hub/features/F0_CommandCenter/CommandCenter';
import { MempoolTelemetryCharts } from '@/hub/features/F0_CommandCenter/components/MempoolTelemetryCharts';
import MarketDashboard from '@/hub/features/F1_MarketDashboard/MarketDashboard';
import DefiExplorer from '@/hub/features/F3_DefiExplorer/DefiExplorer';
import DexAnalyzer from '@/hub/features/F4_DexAnalyzer/DexAnalyzer';
import APIHealthPanel from '@/hub/features/F8_APIHealthPanel/APIHealthPanel';
import ChainAnalysis from '@/hub/features/F11_ChainAnalysis/ChainAnalysis';
import ResourceGuide from '@/hub/features/F9_ResourceGuide/ResourceGuide';
import ContractAuditor from '@/hub/osint/features/F8_ContractAudit/ContractAuditor';
import TransactionTracer from '@/hub/osint/features/F1_Tracer/TransactionTracer';
import HubBackground from '@/hub/shared/HubBackground';
import MempoolMonitor from '@/hub/features/F0_CommandCenter/components/MempoolMonitor';
import { HubChartFrame, SparklineSvg } from '@/hub/shared/HubCharts';
import {
  SpotVolumeSpotlight,
  DEFAULT_SPOTLIGHT_PRESETS,
} from '@/hub/shared/SpotVolumeSpotlight';

describe('Hub Components SSR & No-Fake-Fallback Verification', () => {
  it('renders all major Hub tabs & new visualization shells cleanly without fake fallbacks', () => {
    const commandHtml = renderToStaticMarkup(React.createElement(CommandCenter));
    expect(commandHtml).toContain('INTEL');
    expect(commandHtml).toContain('BITCOIN SPOT &amp; VOLUME SPOTLIGHT');
    expect(commandHtml).toContain('BTC MEMPOOL FEE-RATE QUEUE DEPTH');
    expect(commandHtml).toContain('30-DAY CRYPTO FEAR &amp; GREED INDEX');
    expect(commandHtml).not.toContain('ENTITY_NETWORK_RADAR');
    expect(commandHtml).not.toContain('ARIA');
    expect(commandHtml).not.toContain('14 MS');
    expect(commandHtml).not.toContain('1,204');

    const telemetryHtml = renderToStaticMarkup(React.createElement(MempoolTelemetryCharts));
    expect(telemetryHtml).toContain('BTC MEMPOOL FEE-RATE QUEUE DEPTH');

    const marketHtml = renderToStaticMarkup(React.createElement(MarketDashboard));
    expect(marketHtml).toContain('GLOBAL');
    expect(marketHtml).toContain('SPOT &amp; VOLUME SPOTLIGHT');
    expect(marketHtml).toContain('24H MOMENTUM SPREAD');
    expect(marketHtml).not.toContain('Synchronized 100%');

    const defiHtml = renderToStaticMarkup(React.createElement(DefiExplorer));
    expect(defiHtml).toContain('DEFI');
    expect(defiHtml).toContain('TVL SPOTLIGHT');
    expect(defiHtml).toContain('90-DAY GLOBAL DEFI TVL');
    expect(defiHtml).toContain('TOP 10 CHAINS BY TVL');
    expect(defiHtml).toContain('SECTOR SHARE');
    expect(defiHtml).not.toContain('58.2%');
    expect(defiHtml).not.toContain('LIQUID STAKING');

    const healthHtml = renderToStaticMarkup(React.createElement(APIHealthPanel));
    expect(healthHtml).toContain('API');
    expect(healthHtml).toContain('LIVE ENDPOINT LATENCY PROFILE');
    expect(healthHtml).not.toContain('99.98%');
    expect(healthHtml).not.toContain('25/25 Integrations');

    const dexHtml = renderToStaticMarkup(React.createElement(DexAnalyzer));
    expect(dexHtml).toContain('DEX');

    const chainHtml = renderToStaticMarkup(React.createElement(ChainAnalysis));
    expect(chainHtml).toContain('CHAIN');
    expect(chainHtml).toContain('BITCOIN BLOCK FEE &amp; TX THROUGHPUT SPOTLIGHT');
    expect(chainHtml).toContain('L1 THROUGHPUT');
    expect(chainHtml).toContain('BITCOIN MINING POOL SHARE');

    const resourceHtml = renderToStaticMarkup(React.createElement(ResourceGuide));
    expect(resourceHtml).toContain('FREE BLOCKCHAIN APIs');
    expect(resourceHtml).toContain('API ACCESS FRICTION TIER DISTRIBUTION');

    const auditHtml = renderToStaticMarkup(React.createElement(ContractAuditor));
    expect(auditHtml).toContain('Token Contract Auditor');

    const tracerHtml = renderToStaticMarkup(React.createElement(TransactionTracer));
    expect(tracerHtml).toContain('1-Hop');
    expect(tracerHtml).toContain('2-Hop');

    const mempoolHtml = renderToStaticMarkup(React.createElement(MempoolMonitor, {}));
    expect(mempoolHtml).toContain('animate-pulse');

    const bgHtml = renderToStaticMarkup(React.createElement(HubBackground));
    expect(bgHtml).toContain('<canvas');

    const frameHtml = renderToStaticMarkup(
      React.createElement(
        HubChartFrame,
        { title: 'TEST CHART' } as React.ComponentProps<typeof HubChartFrame>,
        React.createElement('div', null, 'child')
      )
    );
    expect(frameHtml).toContain('TEST CHART');

    const sparkHtml = renderToStaticMarkup(
      React.createElement(SparklineSvg, { data: [100, 105, 102, 110], positive: true })
    );
    expect(sparkHtml).toContain('<polyline');

    const spotHtml = renderToStaticMarkup(
      React.createElement(SpotVolumeSpotlight, {
        coinId: 'ethereum',
        coinName: 'Ethereum',
        presets: DEFAULT_SPOTLIGHT_PRESETS,
      })
    );
    expect(spotHtml).toContain('ETHEREUM SPOT &amp; VOLUME SPOTLIGHT');
  });
});
