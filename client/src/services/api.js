import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

export const fetchBootstrap = () => api.get('/bootstrap').then((r) => r.data);
export const createClientApi = (client) => api.post('/clients', client).then((r) => r.data);
export const createStaffApi = (staff) => api.post('/staff', staff).then((r) => r.data);
export const createWorkApi = (work) => api.post('/work', work).then((r) => r.data);
export const toggleChecklistApi = (ref, index, done) =>
  api.patch(`/work/${encodeURIComponent(ref)}/checklist`, { index, done }).then((r) => r.data);
export const completeWorkApi = (ref) =>
  api.patch(`/work/${encodeURIComponent(ref)}/complete`).then((r) => r.data);
export const recordReceiptApi = (ref, amount, mode) =>
  api.post(`/fees/${encodeURIComponent(ref)}/receipt`, { amount, mode }).then((r) => r.data);

export default api;
