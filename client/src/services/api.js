import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const loginApi = (credentials) => api.post('/auth/login', credentials).then((r) => r.data);
export const registerApi = (payload) => api.post('/auth/register', payload).then((r) => r.data);
export const forgotPasswordApi = (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data);
export const resetPasswordApi = (token, password) => api.post('/auth/reset-password', { token, password }).then((r) => r.data);
export const fetchMeApi = () => api.get('/auth/me').then((r) => r.data);

export const fetchBootstrap = () => api.get('/bootstrap').then((r) => r.data);
export const createClientApi = (client) => api.post('/clients', client).then((r) => r.data);
export const updateClientApi = (id, client) => api.patch(`/clients/${encodeURIComponent(id)}`, client).then((r) => r.data);
export const createStaffApi = (staff) => api.post('/staff', staff).then((r) => r.data);
export const updateStaffApi = (id, staff) => api.patch(`/staff/${encodeURIComponent(id)}`, staff).then((r) => r.data);
export const updateFeeApi = (id, fee) => api.patch(`/fees/${encodeURIComponent(id)}`, fee).then((r) => r.data);
export const fetchTransactionsApi = () => api.get('/transactions').then((r) => r.data);
export const createWorkApi = (work) => api.post('/work', work).then((r) => r.data);
export const fetchCompletedWorkApi = () => api.get('/work/completed').then((r) => r.data);
export const toggleChecklistApi = (ref, index, done) =>
  api.patch(`/work/${encodeURIComponent(ref)}/checklist`, { index, done }).then((r) => r.data);
export const updateDelayReasonApi = (ref, delayReason) =>
  api.patch(`/work/${encodeURIComponent(ref)}/delay-reason`, { delayReason }).then((r) => r.data);
export const completeWorkApi = (ref, delayReason) =>
  api.patch(`/work/${encodeURIComponent(ref)}/complete`, delayReason !== undefined ? { delayReason } : {}).then((r) => r.data);
export const recordReceiptApi = (ref, amount, mode, date, utr, split = {}) =>
  api.post(`/fees/${encodeURIComponent(ref)}/receipt`, {
    amount,
    mode,
    date,
    utr,
    taxationAmount: split.taxationAmount,
    feesAmount: split.feesAmount,
  }).then((r) => r.data);

export default api;
