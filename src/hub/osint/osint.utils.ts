// src/hub/osint/osint.utils.ts

import { OSINTRiskLevel } from './osint.types';

const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BECH32_GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
const BASE58_BTC_RE = /^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/;

function bech32Polymod(values: number[]): number {
  let chk = 1;
  for (const v of values) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) {
      if ((top >> i) & 1) chk ^= BECH32_GEN[i];
    }
  }
  return chk;
}

function bech32HrpExpand(hrp: string): number[] {
  const ret: number[] = [];
  for (let i = 0; i < hrp.length; i++) ret.push(hrp.charCodeAt(i) >> 5);
  ret.push(0);
  for (let i = 0; i < hrp.length; i++) ret.push(hrp.charCodeAt(i) & 31);
  return ret;
}

function verifySegwitAddress(addr: string): boolean {
  const lower = addr.toLowerCase();
  const isMixed = addr !== lower && addr !== addr.toUpperCase();
  if (isMixed || lower.length < 14 || lower.length > 74) return false;

  const pos = lower.lastIndexOf('1');
  if (pos < 1 || pos + 7 > lower.length) return false;
  const hrp = lower.slice(0, pos);
  if (hrp !== 'bc') return false;

  const data: number[] = [];
  for (let i = pos + 1; i < lower.length; i++) {
    const d = BECH32_CHARSET.indexOf(lower[i]);
    if (d === -1) return false;
    data.push(d);
  }

  const version = data[0];
  if (version > 16) return false;

  const chk = bech32Polymod([...bech32HrpExpand(hrp), ...data]);
  const expectedConst = version === 0 ? 1 : 0x2bc830a3;
  if (chk !== expectedConst) return false;

  // Convert 5-bit payload (minus 6-char checksum) to 8-bit length check
  const progBitLen = (data.length - 7) * 5;
  const progByteLen = Math.floor(progBitLen / 8);
  if (progByteLen < 2 || progByteLen > 40) return false;
  if (version === 0 && progByteLen !== 20 && progByteLen !== 32) return false;

  return true;
}

export const osintUtils = {
  isValidBitcoinAddress: (address: string): boolean => {
    const trimmed = address.trim();
    if (!trimmed) return false;
    if (trimmed.toLowerCase().startsWith('bc1')) {
      return verifySegwitAddress(trimmed);
    }
    return BASE58_BTC_RE.test(trimmed);
  },

  maskAddress: (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  },

  calculateRiskLevel: (score: number): OSINTRiskLevel => {
    if (score >= 80) return 'CRITICAL';
    if (score >= 60) return 'HIGH';
    if (score >= 30) return 'MEDIUM';
    return 'LOW';
  },

  formatUSD: (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  },

  sleep: (ms: number) => new Promise((resolve) => setTimeout(resolve, ms)),

  groupBy: <T>(array: T[], keyGetter: (item: T) => string | number) => {
    const map = new Map<string | number, T[]>();
    array.forEach((item) => {
      const key = keyGetter(item);
      const collection = map.get(key);
      if (!collection) {
        map.set(key, [item]);
      } else {
        collection.push(item);
      }
    });
    return map;
  },
};
