// Lê as imagens de assets/simbolos e gera src/data/simbolos.generated.ts (o catálogo da resenha).
// Roda sozinho em "npm start", "npm run web" etc.; para atualizar com o app aberto: npm run simbolos
const fs = require('fs');
const path = require('path');

const pasta = path.join(__dirname, '..', 'assets', 'simbolos');
const saida = path.join(__dirname, '..', 'src', 'data', 'simbolos.generated.ts');
const nomes = require('./nomes-simbolos.json'); // nome do arquivo (sem acento) -> nome com acentuação
const EXT = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];

const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ').trim();
const slug = (s) => norm(s).replace(/ /g, '-');
const bonito = (base) => { const t = base.replace(/[_\-]+/g, ' ').replace(/\s+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };

const arquivos = fs.existsSync(pasta) ? fs.readdirSync(pasta) : [];
const itens = [];
const ignorados = [];
const usados = new Set();

for (const f of arquivos) {
  if (f.startsWith('.')) continue;
  const ext = path.extname(f).toLowerCase();
  const base = path.basename(f, path.extname(f));
  if (ext === '.svg') { ignorados.push(`${f} (SVG não aparece no celular; salve como PNG)`); continue; }
  if (!EXT.includes(ext)) continue;
  let id = slug(base), n = 2;
  while (usados.has(id)) id = `${slug(base)}-${n++}`;
  usados.add(id);
  const nome = nomes[norm(base)] || bonito(base);
  itens.push({ f, id, nome, imagem: `/simbolos/${id}${ext}` });
}
itens.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

const linhas = itens.map((i) =>
  `  { id: ${JSON.stringify(i.id)}, nome: ${JSON.stringify(i.nome)}, alt: ${JSON.stringify(i.nome)}, imagem: ${JSON.stringify(i.imagem)}, source: require(${JSON.stringify('../../assets/simbolos/' + i.f)}) },`);

fs.writeFileSync(saida, `// GERADO por scripts/gerar-simbolos.js a partir de assets/simbolos. Não edite à mão.
import { Simbolo } from '../types';

export const SIMBOLOS_IMAGENS: Simbolo[] = [
${linhas.join('\n')}
];
`);

console.log(`[símbolos] ${itens.length} imagem(ns) em assets/simbolos`);
ignorados.forEach((i) => console.log(`[símbolos] ignorado: ${i}`));
