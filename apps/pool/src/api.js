import { request } from '../../shared/request.js';

const BASE = '/api/pool';

export const api = {
  pool: () => request(BASE),
  removeDeal: (id) => request(`${BASE}/deals/${id}`, { method: 'DELETE' }),
  clear: () => request(BASE, { method: 'DELETE' }),
  complete: (auto) => request(`${BASE}/complete`, { method: 'POST', body: { auto } }),
  saveFeeRate: (feeRate) => request('/api/auto-withdrawal/fee-rates/BITCOIN', { method: 'PUT', body: { feeRate } }),
};

export const isInteger = (value) => /^\d{1,9}$/.test(value);

export const plural = (number, one, few, many) => {
  const tail = number % 100;
  if (tail > 10 && tail < 20) return many;
  if (number % 10 === 1) return one;
  if (number % 10 >= 2 && number % 10 <= 4) return few;
  return many;
};
