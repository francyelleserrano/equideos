import { api } from './api';
import { appendFile } from './upload';
import { Atendimento, CaracteristicaApi, Usuario, Perfil, Equideo, FichaSanitaria, Pelagem, Raca, Reproducao, Vacinacao } from '../types';

const lerLogin = (data: any) => {
  const token = data?.token ?? data?.access_token ?? data?.accessToken ?? data?.jwt;
  if (!token || typeof token !== 'string')
    throw new Error(`O servidor respondeu, mas sem um token reconhecido. Resposta: ${JSON.stringify(data)}`);
  return { token: token as string, trocarSenha: data?.trocarSenha === true };
};

export const authService = {
  // login por e-mail e senha; trocarSenha=true => senha provisória (o token só serve para trocá-la)
  login: async (email: string, senha: string) => lerLogin((await api.post('/auth/login', { email, senha })).data),
  // troca a própria senha (mín. 8 caracteres, diferente da atual) e devolve um token novo
  changePassword: async (senhaAtual: string, novaSenha: string) => lerLogin((await api.patch('/auth/senha', { senhaAtual, novaSenha })).data),
};

// Contas: só o super admin acessa (/users)
export const userService = {
  list: () => api.get<Usuario[]>('/users').then((r) => r.data),
  create: (d: { nome: string; email: string; senha: string; perfil?: Exclude<Perfil, 'super_admin'> }) => api.post('/users', d).then((r) => r.data),
  setPerfil: (id: string, perfil: Exclude<Perfil, 'super_admin'>) => api.patch(`/users/${id}/perfil`, { perfil }),
  setSenha: (id: string, senha: string) => api.patch(`/users/${id}/senha`, { senha }),
  remove: (id: string) => api.delete(`/users/${id}`),
};

let coatCache: Pelagem[] | null = null;
const coats = async (): Promise<Pelagem[]> => { try { return coatCache ?? (await coatService.list()); } catch { return []; } };
let racaCache: Raca[] | null = null;
const racasLista = async (): Promise<Raca[]> => { try { return racaCache ?? (await racaService.list()); } catch { return []; } };

// Deixa a resposta do /resumo num formato único para as telas.
const norm = async (raw: any): Promise<Equideo> => {
  const pelagemId = raw.pelagemId ?? raw.pelagem?.id;
  let pelagem = raw.pelagem && typeof raw.pelagem === 'object' ? raw.pelagem : undefined;
  if (!pelagem && pelagemId) pelagem = (await coats()).find((c) => c.id === pelagemId);
  const racaId = raw.racaId ?? raw.raca?.id;
  let raca: any = raw.raca && typeof raw.raca === 'object' ? raw.raca : typeof raw.raca === 'string' ? raw.raca : undefined;
  if (!raca && racaId) raca = (await racasLista()).find((r) => r.id === racaId);
  return {
    ...raw, pelagemId, pelagem, racaId, raca,
    paiId: raw.paiId ?? raw.pai?.id ?? null,
    maeId: raw.maeId ?? raw.mae?.id ?? null,
    fotos: (raw.fotos ?? []).map((f: any, i: number) =>
      typeof f === 'string' ? { id: String(i), url: f } : { id: String(f.id ?? i), url: f.url ?? f.caminho ?? f.arquivo ?? f.path ?? '' }),
  };
};

export const horseService = {
  list: (params?: Record<string, string | undefined>) =>
    api.get<any[]>('/resumo', { params }).then((r) => Promise.all(r.data.map(norm))),
  find: (id: string) => api.get<any>(`/resumo/${id}`).then((r) => norm(r.data)),
  create: (d: any) => api.post<Equideo>('/resumo', d).then((r) => r.data),
  update: (d: any) => api.put<Equideo>('/resumo', d).then((r) => r.data),
  remove: (id: string) => api.delete(`/resumo/${id}`),
  // até 10 imagens, campo "files"
  uploadPhotos: async (id: string, uris: string[]) => {
    const form = new FormData();
    for (let i = 0; i < uris.length; i++) await appendFile(form, 'files', uris[i], `foto${i}`);
    return api.post(`/resumo/${id}/fotos`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  removePhoto: (id: string, fotoId: string) => api.delete(`/resumo/${id}/fotos/${fotoId}`),
};

export const coatService = {
  list: () => api.get<Pelagem[]>('/pelagem').then((r) => (coatCache = r.data)),
  create: (nome: string) => api.post('/pelagem', { nome }).then((r) => { coatCache = null; return r.data; }),
  // atenção: o README não lista editar/excluir pelagem; o backend precisa ter PUT e DELETE em /pelagem/:id
  update: (id: string, nome: string) => api.put(`/pelagem/${id}`, { nome }).then((r) => { coatCache = null; return r.data; }),
  remove: (id: string) => api.delete(`/pelagem/${id}`).then(() => { coatCache = null; }),
};

// Raças: cadastro próprio (a exclusão é lógica: quem já usa a raça continua mostrando o nome dela)
export const racaService = {
  list: (q?: string) => api.get<Raca[]>('/raca', { params: q ? { q } : undefined }).then((r) => { if (!q) racaCache = r.data; return r.data; }),
  create: (nome: string) => api.post('/raca', { nome }).then((r) => { racaCache = null; return r.data; }),
  update: (id: string, nome: string) => api.put(`/raca/${id}`, { nome }).then((r) => { racaCache = null; return r.data; }),
  remove: (id: string) => api.delete(`/raca/${id}`).then(() => { racaCache = null; }),
};

export const healthService = {
  get: (id: string) => api.get<FichaSanitaria>(`/ficha-sanitaria/${id}`).then((r) => r.data),
  saveNotes: (id: string, observacoesGerais: string) => api.put(`/ficha-sanitaria/${id}`, { observacoesGerais }),
  pendingVaccines: (dias = 30) =>
    api.get<any[]>('/ficha-sanitaria/vacinacoes/pendentes', { params: { dias } }).then((r) => r.data),
  addAtendimento: (id: string, d: Partial<Atendimento>) => api.post(`/ficha-sanitaria/${id}/atendimentos`, d),
  updAtendimento: (id: string, aid: string, d: Partial<Atendimento>) => api.put(`/ficha-sanitaria/${id}/atendimentos/${aid}`, d),
  delAtendimento: (id: string, aid: string) => api.delete(`/ficha-sanitaria/${id}/atendimentos/${aid}`),
  addVacinacao: (id: string, d: Partial<Vacinacao>) => api.post(`/ficha-sanitaria/${id}/vacinacoes`, d),
  updVacinacao: (id: string, vid: string, d: Partial<Vacinacao>) => api.put(`/ficha-sanitaria/${id}/vacinacoes/${vid}`, d),
  delVacinacao: (id: string, vid: string) => api.delete(`/ficha-sanitaria/${id}/vacinacoes/${vid}`),
};

export const reproService = {
  inProgress: () => api.get<Reproducao[]>('/reproducao/em-andamento').then((r) => r.data),
  history: (id: string) => api.get<Reproducao[]>(`/reproducao/${id}`).then((r) => r.data),
  create: (id: string, d: Partial<Reproducao>) => api.post(`/reproducao/${id}`, d),
  update: (id: string, rid: string, d: Partial<Reproducao>) => api.put(`/reproducao/${id}/${rid}`, d),
  remove: (id: string, rid: string) => api.delete(`/reproducao/${id}/${rid}`),
};

// Características posicionadas no desenho (rotas usam o id do equídeo). Criar/alterar/remover exige perfil admin.
const normCarac = (r: any): CaracteristicaApi => ({
  id: String(r.id ?? r.caracteristicaId),
  nome: r.nome, descricao: r.descricao ?? null, imagem: r.imagem ?? null, alt: r.alt ?? null,
  coordenadaX: Number(r.coordenadaX), coordenadaY: Number(r.coordenadaY),
  escala: typeof r.escala === 'number' ? r.escala : undefined,
  rotacao: typeof r.rotacao === 'number' ? r.rotacao : undefined,
});

export const caracteristicaService = {
  list: (equideoId: string) =>
    api.get<any[]>(`/caracteristica/${equideoId}`)
      .then((r) => r.data.map(normCarac))
      .catch((e) => (e?.response?.status === 404 ? [] : Promise.reject(e))),
  create: (equideoId: string, body: any) => api.post(`/caracteristica/${equideoId}`, body).then((r) => r.data),
  update: (equideoId: string, id: string, body: any) => api.put(`/caracteristica/${equideoId}/${id}`, body).then((r) => r.data),
  remove: (equideoId: string, id: string) => api.delete(`/caracteristica/${equideoId}/${id}`),
};
