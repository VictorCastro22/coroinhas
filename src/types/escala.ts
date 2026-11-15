/** Formato bruto de cada item do JSON colado no Firestore (escalas_mensais/mes_atual). */
export interface CelebracaoBruta {
  id?: string;
  data: string;
  horario: string;
  local: string;
  padre: string;
  coroinhas_escalados?: { nome: string; funcao?: string }[];
}

export type TipoCelebracao = "missa" | "confissao";

export interface Padre {
  chave: string;
  nome: string;
  foto: string;
}

export interface Local {
  chave: string;
  nome: string;
  mapa: string;
  conhecido: boolean;
}

export interface CoroinhaEscalado {
  /** Chave estável usada para filtrar (id do cadastro ou nome normalizado). */
  chave: string;
  /** Nome como veio no PDF/JSON. */
  nomeOriginal: string;
  /** Nome do cadastro (src/dados/coroinhas.ts) quando reconhecido. */
  nome: string;
  foto: string;
  funcao: string;
}

/** Celebração já normalizada e pronta para exibir. */
export interface Celebracao {
  id: string;
  tipo: TipoCelebracao;
  /** yyyy-MM-dd */
  data: string;
  /** HH:mm */
  hora: string;
  /** Ex.: "19h", "6h15" */
  horaLabel: string;
  inicio: Date;
  local: Local;
  localOriginal: string;
  padres: Padre[];
  padreOriginal: string;
  coroinhas: CoroinhaEscalado[];
}
