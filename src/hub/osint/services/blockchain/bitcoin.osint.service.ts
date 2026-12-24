// src/hub/osint/services/blockchain/bitcoin.osint.service.ts
import { hubFetch } from '../../../services/hub.fetcher';
import { OSINT_API_ENDPOINTS } from '../../osint.constants';

export const BitcoinOSINTService = {
  async getAddressStats(address: string) {
    return hubFetch<any>(`${OSINT_API_ENDPOINTS.BLOCKSTREAM}/address/${encodeURIComponent(address)}`);
  },

  async getTransactions(address: string) {
    return hubFetch<any[]>(`${OSINT_API_ENDPOINTS.BLOCKSTREAM}/address/${encodeURIComponent(address)}/txs`);
  },

  async getTransaction(txid: string) {
    return hubFetch<any>(`${OSINT_API_ENDPOINTS.BLOCKSTREAM}/tx/${encodeURIComponent(txid)}`);
  },

  async getOutspends(txid: string) {
    try {
      return await hubFetch<any[]>(`${OSINT_API_ENDPOINTS.BLOCKSTREAM}/tx/${encodeURIComponent(txid)}/outspends`);
    } catch {
      return [];
    }
  },
};
