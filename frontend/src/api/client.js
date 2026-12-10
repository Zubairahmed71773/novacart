/**
 * One shared Axios instance for the whole app.
 *  - adds the JWT access token to every request
 *  - when the access token expires (401), it refreshes it automatically and retries
 */
import axios from 'axios';

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/$/, '');

const ACCESS_KEY = 'lc_access';
const REFRESH_KEY = 'lc_refresh';

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY);
  },
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

const api = axios.create({ baseURL: API_URL, timeout: 25000 });

api.interceptors.request.use((config) => {
  const token = tokenStore.access;
  if (token && !config.skipAuth) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthCall = original?.url?.includes('/auth/login') || original?.url?.includes('/auth/token/refresh');

    if (status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      if (tokenStore.refresh) {
        try {
          // Only one refresh request at a time, even if many calls fail together.
          refreshPromise =
            refreshPromise ||
            axios.post(`${API_URL}/auth/token/refresh/`, { refresh: tokenStore.refresh }).finally(() => {
              refreshPromise = null;
            });
          const { data } = await refreshPromise;
          tokenStore.set(data);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        } catch {
          // fall through to logout below
        }
      }
      // Session is over: log out, then retry once as a guest (public pages keep working).
      tokenStore.clear();
      window.dispatchEvent(new Event('auth:logout'));
      original.skipAuth = true;
      delete original.headers.Authorization;
      return api(original);
    }
    return Promise.reject(error);
  },
);

/** Turns any API error into one readable sentence for toasts and forms. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) {
    return error?.code === 'ECONNABORTED'
      ? 'The server is taking too long (it may be waking up). Please try again.'
      : 'Cannot reach the server. Check your connection.';
  }
  const data = error.response.data;
  if (!data) return fallback;
  if (typeof data === 'string') return fallback;
  if (data.detail) return data.detail;
  const firstKey = Object.keys(data)[0];
  const value = data[firstKey];
  const message = Array.isArray(value) ? value[0] : typeof value === 'object' ? Object.values(value)[0] : value;
  const text = Array.isArray(message) ? message[0] : message;
  if (!text) return fallback;
  return ['non_field_errors', 'detail'].includes(firstKey) ? text : `${firstKey.replace(/_/g, ' ')}: ${text}`;
}

export default api;
