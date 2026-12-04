import AsyncStorage from '@react-native-async-storage/async-storage';

// Tamanho (escala) e giro (rotacao) de cada símbolo, por cavalo: { "<id da característica>": { escala, rotacao } }.
// Local, enquanto o backend não tiver esses campos (veja config.ts).
export type Ajuste = { escala?: number; rotacao?: number };
const key = (equideoId: string) => `haras:ajustes:${equideoId}`;

export const ajustesStore = {
  async get(equideoId: string): Promise<Record<string, Ajuste>> {
    const raw = await AsyncStorage.getItem(key(equideoId));
    if (!raw) return {};
    try { const j = JSON.parse(raw); return j && typeof j === 'object' ? j : {}; } catch { return {}; }
  },
  async set(equideoId: string, map: Record<string, Ajuste>) { await AsyncStorage.setItem(key(equideoId), JSON.stringify(map)); },
};
