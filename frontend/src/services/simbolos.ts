import AsyncStorage from '@react-native-async-storage/async-storage';
import { SIMBOLOS } from '../data/simbolos';
import { Simbolo } from '../types';

// Características criadas no app: JSON guardado neste navegador/aparelho, somadas ao catálogo da pasta assets/simbolos.
const KEY = 'haras:simbolos';

async function read(): Promise<Simbolo[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try { const j = JSON.parse(raw); return Array.isArray(j) ? j : []; } catch { return []; }
}

export const simbolosService = {
  list: async (): Promise<Simbolo[]> => [...SIMBOLOS, ...(await read()).map((c) => ({ ...c, custom: true }))],
  create: async (d: { nome: string; simbolo?: string; cor?: string; dataUri?: string }): Promise<Simbolo> => {
    const id = `c${Date.now()}`;
    const item: Simbolo = { id, nome: d.nome, alt: d.nome, imagem: `/simbolos/custom-${id}`, simbolo: d.simbolo, cor: d.cor, dataUri: d.dataUri };
    await AsyncStorage.setItem(KEY, JSON.stringify([...(await read()), item]));
    return { ...item, custom: true };
  },
  remove: async (id: string) => { await AsyncStorage.setItem(KEY, JSON.stringify((await read()).filter((c) => c.id !== id))); },
};
