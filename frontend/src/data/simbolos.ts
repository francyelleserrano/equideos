import { Simbolo } from '../types';
import { SIMBOLOS_IMAGENS } from './simbolos.generated';

// Catálogo de símbolos da resenha (fica no front; o back só guarda cada símbolo já posicionado).
// As imagens vêm da pasta assets/simbolos: coloque os arquivos lá e rode "npm start" (ou "npm run simbolos").
// Enquanto a pasta estiver vazia, aparecem estes símbolos de exemplo (círculo com texto).
const EXEMPLOS: Simbolo[] = [
  { id: 'estrela',    nome: 'Estrela',      alt: 'Estrela',      imagem: '/simbolos/estrela.png',    simbolo: '★',  cor: '#1F5FA8' },
  { id: 'listra',     nome: 'Listra',       alt: 'Listra',       imagem: '/simbolos/listra.png',     simbolo: '┃',  cor: '#1F5FA8' },
  { id: 'mancha',     nome: 'Mancha',       alt: 'Mancha',       imagem: '/simbolos/mancha.png',     simbolo: '●',  cor: '#7A4B1E' },
  { id: 'redemoinho', nome: 'Redemoinho',   alt: 'Redemoinho',   imagem: '/simbolos/redemoinho.png', simbolo: '◎',  cor: '#1C2420' },
  { id: 'cicatriz',   nome: 'Cicatriz',     alt: 'Cicatriz',     imagem: '/simbolos/cicatriz.png',   simbolo: '✕',  cor: '#C0392B' },
  { id: 'marca-fogo', nome: 'Marca a fogo', alt: 'Marca a fogo', imagem: '/simbolos/marca-fogo.png', simbolo: 'MF', cor: '#C0392B' },
];

export const SIMBOLOS: Simbolo[] = SIMBOLOS_IMAGENS.length ? SIMBOLOS_IMAGENS : EXEMPLOS;
