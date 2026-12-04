import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const API_URL = (typeof window !== 'undefined' && (window as any).__ENV__?.API_URL) || process.env.EXPO_PUBLIC_API_URL;
const KEY = 'haras_token';
const KEY_TROCAR = 'haras_trocar_senha';

// localStorage no navegador, SecureStore no celular
const storage = Platform.OS === 'web'
  ? {
      get: async (k: string) => localStorage.getItem(k),
      set: async (k: string, v: string) => localStorage.setItem(k, v),
      del: async (k: string) => localStorage.removeItem(k),
    }
  : {
      get: (k: string) => SecureStore.getItemAsync(k),
      set: (k: string, v: string) => SecureStore.setItemAsync(k, v),
      del: (k: string) => SecureStore.deleteItemAsync(k),
    };

export const tokenStore = {
  get: () => storage.get(KEY),
  set: (t: string) => storage.set(KEY, t),
  clear: async () => { await storage.del(KEY); await storage.del(KEY_TROCAR); },
  // senha provisória: o token só serve para trocar a senha
  getTrocar: async () => (await storage.get(KEY_TROCAR)) === '1',
  setTrocar: (v: boolean) => (v ? storage.set(KEY_TROCAR, '1') : storage.del(KEY_TROCAR)),
};

let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

export const api = axios.create({ baseURL: API_URL, timeout: 15000 });

api.interceptors.request.use(async (config) => {
  const token = await tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const url: string = error?.config?.url ?? '';
    // login e troca de senha podem responder 401 (senha errada) sem que isso signifique "sessão vencida"
    if (error?.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/senha')) {
      await tokenStore.clear();
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

// A API pode devolver /uploads/arquivo.jpg ou uma URL com localhost; ambas passam a apontar para o servidor configurado.
export const photoUrl = (u?: string) => {
  if (!u) return undefined;
  if (/^(data:|blob:|file:|content:)/.test(u)) return u;
  if (/^https?:\/\//.test(u)) return u.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, API_URL);
  return `${API_URL}${u.startsWith('/') ? '' : '/'}${u}`;
};
