import { request } from '../../shared/request.js';

const BASE = '/api/message_image';

export const api = {
  list: () => request(BASE),
  details: (code) => request(`${BASE}/${encodeURIComponent(code)}`),
};
