import { request } from '../../shared/request.js';

const BASE = '/api/message_image';

const path = (code) => `${BASE}/${encodeURIComponent(code)}`;

export const api = {
  list: () => request(BASE),
  details: (code) => request(path(code)),
  save: (code, text) => request(path(code), { method: 'PATCH', body: { text } }),
  reset: (code) => request(`${path(code)}/text`, { method: 'DELETE' }),
  fileBlob: (code) => request(`${path(code)}/file`, { raw: true }).then((res) => res.blob()),
  uploadFile: (code, file) => {
    const body = new FormData();
    body.append('file', file);
    return request(`${path(code)}/file`, { method: 'POST', body });
  },
  deleteFile: (code) => request(`${path(code)}/file`, { method: 'DELETE' }),
};
