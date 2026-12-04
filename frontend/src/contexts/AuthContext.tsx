import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService, userService } from '../services';
import { api, setUnauthorizedHandler, tokenStore } from '../services/api';
import { Perfil } from '../types';

interface Ctx {
  token: string | null;
  loading: boolean;
  trocarSenha: boolean;       // senha provisória: só é possível trocar a senha
  perfil: Perfil | null;      // null = ainda não identificado
  isSuperAdmin: boolean;
  podeEditar: boolean;        // false só para o perfil "usuario" (apenas consulta)
  signIn: (email: string, senha: string) => Promise<void>;
  changePassword: (senhaAtual: string, novaSenha: string) => Promise<void>;
  signOut: () => Promise<void>;
}
const AuthContext = createContext<Ctx>({} as Ctx);
export const useAuth = () => useContext(AuthContext);

// --- perfil lido do token JWT, se ele trouxer (sem depender de atob, que nem todo ambiente tem) ---
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function b64decode(input: string): string {
  let out = '', buffer = 0, bits = 0;
  for (const ch of input.replace(/=+$/, '')) {
    const v = B64.indexOf(ch);
    if (v < 0) continue;
    buffer = (buffer << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out += String.fromCharCode((buffer >> bits) & 0xff); }
  }
  return out;
}
const comoPerfil = (v: any): Perfil | null => {
  const t = String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s-]+/g, '_');
  if (t === 'super_admin' || t === 'superadmin') return 'super_admin';
  if (t === 'admin' || t === 'administrador') return 'admin';
  if (t === 'usuario' || t === 'user') return 'usuario';
  return null;
};
function perfilDoToken(token: string): Perfil | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const bin = b64decode(part.replace(/-/g, '+').replace(/_/g, '/'));
    const c = JSON.parse(decodeURIComponent(bin.split('').map((x) => '%' + x.charCodeAt(0).toString(16).padStart(2, '0')).join('')));
    const achados = [c.perfil, c.role, c.tipo, c.papel, ...(Array.isArray(c.roles) ? c.roles : [c.roles])].map(comoPerfil).filter(Boolean) as Perfil[];
    return (['super_admin', 'admin', 'usuario'] as Perfil[]).find((p) => achados.includes(p)) ?? null;
  } catch { return null; }
}

// Se o token não traz o perfil, descobre perguntando à API (sem efeito colateral):
//  - GET /users só responde 200 para o super admin;
//  - DELETE em um id que não existe: o "usuario" recebe 403; o admin recebe 404/400.
const ID_INEXISTENTE = '00000000-0000-4000-8000-000000000000';
async function descobrirPerfil(): Promise<Perfil | null> {
  try { await userService.list(); return 'super_admin'; }
  catch (e: any) { if (e?.response?.status !== 403) return null; }
  try { await api.delete(`/resumo/${ID_INEXISTENTE}`); return 'admin'; }
  catch (e: any) {
    const st = e?.response?.status;
    if (st === 403) return 'usuario';
    return st ? 'admin' : null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [trocarSenha, setTrocarSenha] = useState(false);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => { setToken(null); setTrocarSenha(false); setPerfil(null); });
    Promise.all([tokenStore.get(), tokenStore.getTrocar()])
      .then(([t, f]) => { setTrocarSenha(f); setToken(t); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let cancelado = false;
    setPerfil(null);
    if (!token || trocarSenha) return;
    const doToken = perfilDoToken(token);
    if (doToken) { setPerfil(doToken); return; }
    descobrirPerfil().then((p) => { if (!cancelado) setPerfil(p); });
    return () => { cancelado = true; };
  }, [token, trocarSenha]);

  const guardar = async (t: string, trocar: boolean) => {
    await tokenStore.set(t);
    await tokenStore.setTrocar(trocar);
    setTrocarSenha(trocar);
    setToken(t);
  };

  const signIn = async (email: string, senha: string) => {
    const r = await authService.login(email.trim(), senha);
    await guardar(r.token, r.trocarSenha);
  };

  const changePassword = async (senhaAtual: string, novaSenha: string) => {
    const r = await authService.changePassword(senhaAtual, novaSenha);
    await guardar(r.token, false); // a resposta traz um token novo, que substitui o anterior
  };

  const signOut = async () => { await tokenStore.clear(); setToken(null); setTrocarSenha(false); setPerfil(null); };

  return (
    <AuthContext.Provider value={{ token, loading, trocarSenha, perfil, isSuperAdmin: perfil === 'super_admin', podeEditar: perfil !== 'usuario', signIn, changePassword, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
