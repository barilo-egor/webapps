import { request } from '../../shared/request.js';

const BASE = '/api/auto-withdrawal';
const WALLETS = '/api/auto-withdrawal-wallets';

export const api = {
  currencies: () => request(`${BASE}/currencies`),
  saveFeeRate: (cryptoCurrency, feeRate) =>
    request(`${BASE}/fee-rates/${cryptoCurrency}`, { method: 'PUT', body: { feeRate } }),
  variables: () => request(`${BASE}/variables`),
  saveVariable: (type, value) => request(`${BASE}/variables/${type}`, { method: 'PUT', body: { value } }),
  balance: (cryptoCurrency) => request(`${WALLETS}/${cryptoCurrency}/balance`),
  replaceWallet: (cryptoCurrency, seedPhrase) =>
    request(`${WALLETS}/${cryptoCurrency}`, { method: 'POST', body: { seedPhrase } }),
  history: (body) => request('/api/withdrawal-history', { method: 'POST', body, withTotal: true }),
};

export const isInteger = (value) => /^\d{1,9}$/.test(value);
