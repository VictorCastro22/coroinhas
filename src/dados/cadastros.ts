/**
 * Cadastros que mudam raramente: padres (fotos), locais (mapas) e apelidos para
 * corrigir variações do PDF/OCR. Os horários em si vêm do Firestore
 * (escalas_mensais/mes_atual) — veja README.md.
 *
 * Para cadastrar uma nova variação basta acrescentar o texto em `apelidos`
 * (acentos, maiúsculas, hífens e pontos são ignorados na comparação).
 */

export interface CadastroPadre {
  chave: string;
  nome: string;
  foto: string;
  apelidos?: string[];
}

export const FOTO_PADRAO = "/imagens/semfoto.jpg";

export const PADRES: CadastroPadre[] = [
  { chave: "rafael", nome: "Padre Rafael", foto: "/pe-rafael.png", apelidos: ["Padre Rafhael", "Padre Raphael", "Padre Rafael Nascimento", "Padre Rafael Rocha"] },
  { chave: "ivan", nome: "Padre Ivan", foto: "/vigario.png" },
  { chave: "eudasio", nome: "Padre Eudásio", foto: "/paroco.jpg" },
  { chave: "adair", nome: "Padre Adair", foto: "/padre-adair.jpg" },
  { chave: "joao-paulo", nome: "Padre João Paulo", foto: "/padre-joaop.png" },
  { chave: "joao-pedro", nome: "Padre João Pedro", foto: "/padre-joao-pedro.jpg" },
  { chave: "aurenio", nome: "Padre Aurênio", foto: "/pe-aurenio.png" },
  { chave: "diego", nome: "Padre Diego", foto: "/pe-diego.jpeg" },
  { chave: "flavio", nome: "Padre Flávio", foto: "/padre-flavio.jpeg" },
  { chave: "washington", nome: "Padre Washington", foto: "/pe-washington.jpg" },
  { chave: "gleison", nome: "Padre Gleison", foto: "/padre-gleison.jpeg" },
  { chave: "william", nome: "Padre William", foto: "/padre-william.png" },
  { chave: "abimael", nome: "Padre Abimael", foto: "/pe-abimael.jpeg" },
  { chave: "padre-antonio", nome: "Padre Antônio", foto: "/pe-antonio.png" },
  { chave: "ednaldo", nome: "Padre Ednaldo", foto: "/pe-ednaldo.jpeg" },
  { chave: "kleriston", nome: "Padre Kleriston", foto: "/pe-kleriston.png" },
  { chave: "savio", nome: "Padre Sávio", foto: "/pe-savio.jpeg" },
  { chave: "vicente", nome: "Padre Vicente", foto: "/pe-vicente.jpeg" },
  { chave: "odesio", nome: "Padre Odésio", foto: "/pe_odesio.png" },
  { chave: "frei-gilmar", nome: "Frei Gilmar", foto: "/frei-gilmar.jpeg" },
  { chave: "conego-vladian", nome: "Cônego Vladian", foto: "/conego-vladian.jpg" },
  { chave: "diacono-alexandre", nome: "Diácono Alexandre", foto: "/diac-alexandre.png" },
  { chave: "dom-antonio", nome: "Dom Antônio", foto: "/dom-antonio.jpg", apelidos: ["Dom Antônio Carlos"] },
  { chave: "dom-gregorio", nome: "Dom Gregório", foto: "/dom-gregorio.png" },
  { chave: "dom-janison", nome: "Dom Jânison", foto: "/dom-janison.jpg" },
  { chave: "dom-jose", nome: "Dom José", foto: "/dom-jose.jpg" },
  { chave: "frei-edgle", nome: "Frei Edgle", foto: FOTO_PADRAO },
  { chave: "paulo-abreu", nome: "Padre Paulo de Abreu", foto: FOTO_PADRAO, apelidos: ["Padre Paulo"] },
  { chave: "nonato", nome: "Padre Nonato", foto: FOTO_PADRAO },
  { chave: "diacono-adriano", nome: "Diácono Adriano", foto: FOTO_PADRAO },
];

const MAPA_MATRIZ = "https://maps.app.goo.gl/wdCowWAsnpkRkzJ59";

export interface CadastroLocal {
  chave: string;
  nome: string;
  /** Link do Google Maps. Sem link, o site faz uma busca pelo nome em Maranguape. */
  mapa?: string;
  apelidos?: string[];
}

export const LOCAIS: CadastroLocal[] = [
  { chave: "matriz", nome: "Matriz", mapa: MAPA_MATRIZ, apelidos: ["Igreja Matriz", "Matriz da Penha", "Matriz Nossa Senhora da Penha"] },
  { chave: "secretaria", nome: "Secretaria Paroquial", mapa: MAPA_MATRIZ, apelidos: ["Secretaria"] },
  { chave: "centro-pastoral", nome: "Centro de Pastoral", mapa: "https://maps.app.goo.gl/odRaEWko8oJospxZA", apelidos: ["Centro Pastoral", "CP"] },
  { chave: "divino", nome: "Divino Espírito Santo", mapa: "https://maps.app.goo.gl/TCVVegRcGQMUg6ys9", apelidos: ["Divino", "Divino Espirito Santo"] },
  { chave: "aparecida", nome: "Nossa Senhora Aparecida", mapa: "https://maps.app.goo.gl/kyntkv5C4pam1Eit7", apelidos: ["Aparecida", "NS Aparecida", "N Sra Aparecida", "Nossa Sra Aparecida"] },
  { chave: "santa-luzia-upa", nome: "Santa Luzia (UPA)", apelidos: ["Santa Luzia/UPA", "Santa Luzia UPA", "UPA"] },
  { chave: "santa-luzia", nome: "Santa Luzia", mapa: "https://maps.app.goo.gl/yBbUwFJgdQZKL6LN7", apelidos: ["Sta Luzia"] },
  { chave: "sagrado-coracao", nome: "Sagrado Coração de Jesus", mapa: "https://maps.app.goo.gl/R7i5ewDzoiKdrdmh7", apelidos: ["Sagrado Coração", "SC Jesus", "SCJesus"] },
  { chave: "sao-joao-batista", nome: "São João Batista", mapa: "https://maps.app.goo.gl/LmRpW9y7Pqmq1QPH9", apelidos: ["S João Batista", "SJ Batista", "SJBatista"] },
  { chave: "mae-rainha", nome: "Mãe Rainha", mapa: "https://maps.app.goo.gl/ytpFjJwJHuBSFhuH6" },
  { chave: "urucara", nome: "Urucará", mapa: "https://maps.app.goo.gl/yph5tbRAgTNSdEaY9" },
  { chave: "sao-pedro", nome: "São Pedro", mapa: "https://maps.app.goo.gl/QCnjNLk5Rj4XiXqL8" },
  { chave: "sao-benedito", nome: "São Benedito", mapa: "https://maps.app.goo.gl/5pYSKE6ZWRXh3wGW6" },
  { chave: "candeias", nome: "Nossa Senhora das Candeias", apelidos: ["Candeias", "NS Candeias", "Nossa Sra das Candeias"] },
  { chave: "dores", nome: "Nossa Senhora das Dores", apelidos: ["NS Dores", "Nossa Sra Das Dores", "N Sra das Dores", "Dores"] },
  { chave: "piedade", nome: "Nossa Senhora da Piedade", apelidos: ["NS Piedade", "Nossa Sra Da Piedade", "N Sra da Piedade", "Piedade"] },
  { chave: "rosario", nome: "Nossa Senhora do Rosário", apelidos: ["Igreja do Rosário", "Rosário", "Nossa Sra do Rosário"] },
  { chave: "irmas", nome: "Capela das Irmãs", apelidos: ["Irmãs"] },
  { chave: "santa-terezinha", nome: "Santa Terezinha", apelidos: ["Sta Terezinha", "Santa Teresinha"] },
  { chave: "santa-rita", nome: "Santa Rita", apelidos: ["Sta Rita"] },
  { chave: "santa-edwiges", nome: "Santa Edwiges", apelidos: ["Sta Edwiges", "Santa Edwirges"] },
  { chave: "santa-dulce", nome: "Santa Dulce", apelidos: ["Santa Dulce dos Pobres"] },
  { chave: "parque-sao-joao", nome: "Parque São João", apelidos: ["Pq São João", "PS João", "Pq S João"] },
  { chave: "santo-antonio", nome: "Santo Antônio", apelidos: ["Sto Antônio"] },
  { chave: "sao-jose", nome: "São José" },
  { chave: "pirapora", nome: "Pirapora", apelidos: ["Enc Pirapora", "Encruzilhada Pirapora"] },
  { chave: "delta", nome: "Delta" },
  { chave: "providencia", nome: "Providência", apelidos: ["Nossa Senhora da Providência", "NS Providência"] },
  { chave: "villares", nome: "Villares", apelidos: ["Vilares"] },
  { chave: "gracas", nome: "Nossa Senhora das Graças", apelidos: ["NS das Graças", "Nossa Sra das Graças", "N Sra das Graças", "Graças"] },
  { chave: "amanari", nome: "Amanari" },
  { chave: "mororo", nome: "Mororó" },
  { chave: "renovar", nome: "Renovar" },
  { chave: "visitas", nome: "Visitas" },
];

/**
 * Apelidos de coroinhas: nome como vem no PDF -> id em src/dados/coroinhas.ts.
 * Só é preciso cadastrar aqui quando a busca automática (por palavras parecidas) falhar.
 */
export const APELIDOS_COROINHAS: Record<string, string> = {
  "Maria Eduarda Cardeiro Nogueira": "36",
  "Maria Eduarda Cordeiro Nogueira": "36",
  "Ana Júlia Arnorim Lima": "4",
  "Ana Júlia Amorim Lima": "4",
  "Isabelly Guedes de Lima Mala": "47",
  "Isabelly Guedes de Lima Maia": "47",
};

/**
 * Funções litúrgicas oferecidas como atalho no painel (o mestre também pode digitar outra).
 * A ordem aqui é a ordem dos botões no celular.
 */
export const FUNCOES_PADRAO = [
  "Turíbulo",
  "Naveta",
  "Cruz e sineta",
  "Missal",
  "Tocha",
  "Ofertório",
  "Tocha e ofertório",
  "Báculo",
  "Mitra",
  "Cruz",
  "Sineta",
  "Credência",
];

/** Texto exibido quando a função ainda não foi escolhida. */
export const FUNCAO_NO_DIA = "Definida no dia";

export function rotuloFuncao(funcao: string | undefined): string {
  return funcao && funcao.trim() ? funcao.trim() : FUNCAO_NO_DIA;
}
