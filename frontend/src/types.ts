// Contrato conforme o README da API.
export type Sexo = 'M' | 'F';

export interface Foto { id: string; url: string }
export interface Pelagem { id: string; nome: string }
export interface Raca { id: string; nome: string }
export interface Ref { id: string; nome: string }

export interface Equideo {
  id: string;
  nome: string;
  sexo: Sexo;
  racaId?: string;
  raca?: Raca | string;
  pelagemId?: string;
  pelagem?: Pelagem | string;
  dataNascimento?: string;
  // filiação: ou o id (e a resposta traz pai/mae), ou só o nome
  paiId?: string | null;
  maeId?: string | null;
  pai?: Ref | null;
  mae?: Ref | null;
  nomePai?: string | null;
  nomeMae?: string | null;
  fotos?: Foto[];
}

export interface Atendimento { id: string; dataAtendimento: string; veterinario?: string; motivo?: string; diagnostico?: string; observacoes?: string }
export interface Vacinacao { id: string; nomeVacina: string; dataAplicacao: string; dose?: string; lote?: string; proximaDose?: string; atrasada?: boolean }
export interface FichaSanitaria { observacoesGerais?: string; atendimentos?: Atendimento[]; vacinacoes?: Vacinacao[] }

// tipoCobertura: "Monta natural" | "Inseminação artificial"
// situacao: "Em andamento" | "Concluída" | "Interrompida"
export interface Reproducao {
  id: string;
  equideo?: Ref;
  tipoCobertura?: string;
  reprodutorId?: string | null;
  reprodutor?: Ref | null;
  nomeReprodutor?: string | null;
  dataCobertura?: string;
  dataConfirmacaoPrenhez?: string | null;
  dataPrevistaParto?: string | null;
  dataParto?: string | null;
  situacao?: string;
}

export type Perfil = 'super_admin' | 'admin' | 'usuario';
export interface Usuario { id: string; nome: string; email: string; perfil: Perfil }

// Símbolo do catálogo (fica no front; as imagens vêm da pasta assets/simbolos). `imagem` é o caminho enviado ao back.
export interface Simbolo {
  id: string; nome: string; alt?: string; imagem: string;
  simbolo?: string; cor?: string;   // círculo com texto, usado só enquanto não há imagens na pasta
  source?: number;                  // require('...png') do símbolo
  dataUri?: string;                 // imagem dos símbolos criados no app
  custom?: boolean;                 // criado no app (fica só neste navegador/aparelho)
}

// Símbolo posicionado, como o back guarda. coordenadaX/Y vão de 0 a 1 em relação ao desenho.
export interface CaracteristicaApi {
  id: string; nome: string; descricao?: string | null; imagem?: string | null; alt?: string | null;
  coordenadaX: number; coordenadaY: number;
  escala?: number; rotacao?: number; // só existem se o back passar a guardar (veja config.ts)
}
