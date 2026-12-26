import axios from 'axios';

// Keep the API address in one place. Override with REACT_APP_API_URL when needed.
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8186/api',
  headers: { 'Content-Type': 'application/json' },
});

const isAuthCall = (config) => String(config.url || '').startsWith('/auth/');
const isPublicRead = (config) => config.method === 'get' && /^\/(item|category)(\/|$)/.test(config.url || '');

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  // The API rejects an expired token on every route, so never send one to login or signup.
  if (token && !isAuthCall(config)) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  const { config, response } = error;
  if (response?.status !== 401 || !config || isAuthCall(config) || !config.headers?.Authorization) {
    return Promise.reject(error);
  }
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.dispatchEvent(new Event('auth:expired'));
  if (!isPublicRead(config)) return Promise.reject(error);
  delete config.headers.Authorization;
  return api(config);
});

export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.status === 401 && !isAuthCall(error.config || {})) {
    return 'Your session has expired. Please sign in again.';
  }
  const data = error?.response?.data;
  const fields = data?.fieldErrors ? Object.entries(data.fieldErrors).map(([k, v]) => `${k}: ${v}`).join('; ') : '';
  return fields || data?.message || data?.error || error?.message || fallback;
};

export default api;
