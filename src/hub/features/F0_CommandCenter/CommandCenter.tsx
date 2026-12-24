// src/hub/features/F0_CommandCenter/CommandCenter.tsx
import React, { useEffect, useState } from 'react';
import MarketPulse from './components/MarketPulse';
import ThreatFeed from './components/ThreatFeed';
import MempoolMonitor from './components/MempoolMonitor';
import { MempoolTelemetryCharts } from './components/MempoolTelemetryCharts';
import {
  SpotVolumeSpotlight,
  DEFAULT_SPOTLIGHT_PRESETS,
} from '../../shared/SpotVolumeSpotlight';
import { CoinGeckoService } from '../../services/coinGecko.service';
import { AlternativeMeService } from '../../services/alternativeMe.service';
import { Radio } from 'lucide-react';

const CommandCenter: React.FC = () => {
  const [btcPrice, setBtcPrice] = useState<number | undefined>(undefined);
  const [fearGreed, setFearGreed] = useState<{ value: string; classification: string } | null>(null);
  const [spotlightCoin, setSpotlightCoin] = useState<string>('bitcoin');

  useEffect(() => {
    const syncHeaderTelemetry = async () => {
      const [pricesRes, fgRes] = await Promise.allSettled([
        CoinGeckoService.getPrices(['bitcoin']),
        AlternativeMeService.getFearGreed(),
      ]);

      if (pricesRes.status === 'fulfilled') {
        const liveBtc = pricesRes.value?.bitcoin?.usd;
        if (typeof liveBtc === 'number' && liveBtc > 0) {
          setBtcPrice(liveBtc);
        }
      }

      if (fgRes.status === 'fulfilled' && Array.isArray(fgRes.value) && fgRes.value[0]) {
        setFearGreed({
          value: fgRes.value[0].value,
          classification: fgRes.value[0].value_classification,
        });
      }
    };

    syncHeaderTelemetry();
    const interval = setInterval(syncHeaderTelemetry, 60000);
    return () => clearInterval(interval);
  }, []);

  const activePreset = DEFAULT_SPOTLIGHT_PRESETS.find((p) => p.id === spotlightCoin);

  return (
    <div className="space-y-8 max-w-[1700px] mx-auto pb-20">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-gold/10 pb-8 relative">
        <div className="absolute -bottom-px left-0 w-48 h-[2px] bg-gold shadow-[0_0_20px_rgba(255,215,0,0.6)]" />
        <div>
          <div className="flex items-center space-x-3 text-gold/60 text-[10px] font-black uppercase tracking-[0.6em] mb-3">
            <Radio className="size-3 animate-pulse text-gold" />
            <span>Live On-Chain &amp; Market Telemetry</span>
          </div>
          <h1 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">
            INTEL<span className="text-gold">·</span>HUB
          </h1>
        </div>

        <div className="flex items-center space-x-8 bg-black/60 border border-gold/10 px-8 py-4 rounded-2xl backdrop-blur-3xl shadow-[inset_0_0_20px_rgba(255,215,0,0.05)]">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">BTC Spot</span>
            <span className="text-lg font-black text-white font-mono">
              {btcPrice ? `$${btcPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '—'}
            </span>
          </div>
          <div className="h-10 w-[1px] bg-gold/10" />
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Fear &amp; Greed</span>
            <span className="text-lg font-black text-gold font-mono">
              {fearGreed ? `${fearGreed.value} · ${fearGreed.classification}` : '—'}
            </span>
          </div>
        </div>
      </div>

      <MarketPulse />

      <SpotVolumeSpotlight
        coinId={spotlightCoin}
        coinName={activePreset?.name}
        onSelectCoin={setSpotlightCoin}
        presets={DEFAULT_SPOTLIGHT_PRESETS}
        defaultDays={7}
        height={235}
      />

      <MempoolTelemetryCharts />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left/Main Column: Enriched Live AML Mempool Threat Feed */}
        <div className="lg:col-span-8 h-[780px]">
          <ThreatFeed btcPrice={btcPrice} />
        </div>

        {/* Right Column: Live Bitcoin Network Health */}
        <div className="lg:col-span-4">
          <MempoolMonitor btcPrice={btcPrice} />
        </div>
      </div>
    </div>
  );
};

export default CommandCenter;
