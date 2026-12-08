import { create as createAxiosInstance } from 'axios';
import { router } from 'expo-router';
import { clearSessionToken, getSessionToken } from './sessionStorage';
import { API_REQUEST_TIMEOUT_MS } from '../constants/network';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const publicRoutes = new Set(['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password']);
let expiringSession;
let redirectedToLogin = false;

const api = createAxiosInstance({
  baseURL: apiBaseUrl,
  timeout: API_REQUEST_TIMEOUT_MS,
});

api.interceptors.request.use(async (config) => {
  let address;
  try {
    address = new URL(config.baseURL);
  } catch {
    throw new Error('Lumen’s server address is missing or incorrect. Ask your administrator to check the app settings.');
  }
  if (!['http:', 'https:'].includes(address.protocol) || !/\/api\/?$/.test(address.pathname) || address.search || address.hash) {
    throw new Error('Lumen’s server address must point to the API. Ask your administrator to check the app settings.');
  }

  if (publicRoutes.has(config.url)) return config;
  const token = await getSessionToken();
  if (token) {
    redirectedToLogin = false;
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(undefined, async (error) => {
  if (error.response?.status === 401 && !publicRoutes.has(error.config?.url)) {
    const sentToken = error.config?.headers?.Authorization?.slice(7) || null;
    if (!expiringSession) {
      expiringSession = (async () => {
        if ((!sentToken && redirectedToLogin) || await getSessionToken() !== sentToken) return;
        await clearSessionToken();
        redirectedToLogin = true;
        router.replace('/login');
      })().finally(() => { expiringSession = undefined; });
    }
    await expiringSession;
  }
  throw error;
});

export default api;
