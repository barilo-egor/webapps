import { request } from '../../shared/request.js';

const BASE = '/api/groups';

export const api = {
  page: (params) => request(BASE, { params, withTotal: true }),
  ignore: (pids) => request(`${BASE}/ignore`, { method: 'POST', body: pids }),
  restore: (pid) => request(`${BASE}/${pid}/ignore`, { method: 'DELETE' }),
  assign: (type, pid) => request(`${BASE}/assignments/${type}`, { method: 'PUT', body: { pid } }),
  unassign: (type) => request(`${BASE}/assignments/${type}`, { method: 'DELETE' }),
};
