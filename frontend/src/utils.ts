export const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

export const age = (d?: string | null) => {
  if (!d) return '—';
  const b = new Date(d), n = new Date();
  let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth();
  if (n.getDate() < b.getDate()) m--;
  if (m < 12) return `${Math.max(m, 0)} meses`;
  const y = Math.floor(m / 12);
  return `${y} ${y === 1 ? 'ano' : 'anos'}`;
};

export const coatName = (p: any) => (typeof p === 'string' ? p : p?.nome ?? '—');
export const isoOrUndef = (s: string) => (s.trim() ? s.trim() : undefined);
// Datas: a tela usa dd/mm/aaaa; a API recebe aaaa-mm-dd.
export const maskDate = (t: string) => {
  const d = t.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
};
export const isoToBr = (iso?: string | null) => {
  const m = (iso ?? '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};
export const brToIso = (br: string) => {
  const m = br.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
};
export const validDate = (s: string) => {
  if (!s.trim()) return true; // campo opcional vazio
  const iso = brToIso(s);
  if (!iso) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !isNaN(+d) && d.toISOString().slice(0, 10) === iso; // recusa 31/02 etc.
};

export function errMsg(e: any): string {
  const status = e?.response?.status;
  if (status === 403) return 'Seu perfil não tem permissão para esta ação. Cadastrar, alterar e remover dados exige perfil de administrador (e gerenciar contas, o super admin); usuários comuns apenas consultam.';
  const m = e?.response?.data?.message;
  if (Array.isArray(m)) return m.join('\n');
  if (typeof m === 'string') return status ? `${m} (${status})` : m;
  if (status) return `Erro ${status} em ${String(e?.config?.method ?? '').toUpperCase()} ${e?.config?.url ?? ''}`;
  if (e?.message === 'Network Error') return 'Sem conexão com o servidor. Confira o endereço da API no .env e, no navegador, se o CORS está liberado no backend.';
  return e?.message ?? 'Ocorreu um erro inesperado.';
}

export const paiNome = (h: any): string | null => h?.pai?.nome ?? h?.nomePai ?? null;
export const maeNome = (h: any): string | null => h?.mae?.nome ?? h?.nomeMae ?? null;

export const isFutureBr = (s: string) => {
  const iso = brToIso(s);
  if (!iso) return false;
  const t = new Date();
  const hoje = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  return iso > hoje;
};

// raça vem como objeto {id, nome} (a API também aceita o texto antigo)
export const racaNome = (h: any): string | null => (typeof h?.raca === 'string' ? h.raca : h?.raca?.nome ?? null);
