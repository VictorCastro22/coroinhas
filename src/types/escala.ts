/**
 * Coroinha dentro de uma missa, como fica gravado no Firestore.
 *  - Reconhecido no cadastro:  { k, id: "23", nome: "Clara Albuquerque", funcao: "Turíbulo" }
 *  - Não cadastrado:           { k, nome: "Fulana de Tal", funcao: "" }
 *  - Vaga em aberto:           { k, vaga: true, nome: "", funcao: "" }
 * `k` é uma chave curta e estável (permite editar com segurança mesmo com várias pessoas mexendo).
 */
export interface EscaladoBruto {
  k?: string;
  id?: string;
  nome?: string;
  funcao?: string;
  vaga?: boolean;
}

/** Formato bruto de cada missa no Firestore (escalas_mensais/mes_atual → campo "missas"). */
export interface CelebracaoBruta {
  id?: string;
  data: string;
  horario: string;
  local: string;
  padre: string;
  /** Observação litúrgica pública (ex.: "Natal", "Primeira Eucaristia"). */
  observacao?: string;
  /** Anotação só para a coordenação (ex.: exceção de limite de missas). */
  nota?: string;
  coroinhas_escalados?: (EscaladoBruto | string)[];
}

/** Missa bruta já com id e chaves garantidos — é o que o editor manipula. */
export interface MissaBruta extends Omit<CelebracaoBruta, "coroinhas_escalados"> {
  id: string;
  coroinhas_escalados: EscaladoBruto[];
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
  /** Chave da posição dentro da missa (estável entre edições). */
  k: string;
  /** Chave estável da pessoa (id do cadastro ou "x-nome-normalizado"); vazia nas vagas. */
  chave: string;
  /** Nome como está gravado. */
  nomeOriginal: string;
  /** Nome exibido (do cadastro src/dados/coroinhas.ts quando reconhecido). */
  nome: string;
  foto: string;
  /** Função litúrgica ("" = ainda não definida). */
  funcao: string;
  vaga: boolean;
  /** true quando vinculado a um registro de src/dados/coroinhas.ts. */
  cadastrado: boolean;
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
  observacao: string;
  nota: string;
  coroinhas: CoroinhaEscalado[];
}
