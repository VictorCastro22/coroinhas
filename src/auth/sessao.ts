import { useEffect, useSyncExternalStore } from "react";
import {
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import db, { app } from "../../firebaseConfig";
import { definirAutor } from "../dados/useEscalaMensal";

/**
 * Sessão da coordenação (Firebase Auth).
 * Quem pode editar = usuário autenticado que tem um documento em mestres/{uid}.
 * As regras do Firestore (firestore.rules) aplicam a mesma condição no servidor — a tela
 * aqui só evita que alguém sem permissão veja botões que não funcionariam.
 */

export const COLECAO_MESTRES = "mestres";
const DOMINIO = import.meta.env.VITE_DOMINIO_USUARIOS || "coroinhas.penha";

export interface Mestre {
  uid: string;
  email: string;
  nome: string;
}

export type Sessao =
  | { status: "carregando" }
  | { status: "anonimo" }
  | { status: "sem-permissao"; usuario: Mestre }
  | { status: "autorizado"; usuario: Mestre };

let sessao: Sessao = { status: "carregando" };
const ouvintes = new Set<() => void>();
function publicar(nova: Sessao) {
  sessao = nova;
  if (nova.status === "autorizado") definirAutor(nova.usuario.nome);
  ouvintes.forEach((o) => o());
}

const auth = getAuth(app);
auth.languageCode = "pt";

function nomeCurto(u: User, dados?: Record<string, unknown>): string {
  const doDoc = typeof dados?.nome === "string" ? dados.nome.trim() : "";
  if (doDoc) return doDoc;
  if (u.displayName) return u.displayName;
  const local = (u.email ?? "").split("@")[0];
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : "Mestre";
}

async function verificar(u: User) {
  const chaveLocal = `mestre:${u.uid}`;
  const base = { uid: u.uid, email: u.email ?? "" };
  try {
    const snap = await getDoc(doc(db, COLECAO_MESTRES, u.uid));
    if (snap.exists()) {
      const usuario = { ...base, nome: nomeCurto(u, snap.data()) };
      try {
        localStorage.setItem(chaveLocal, usuario.nome);
      } catch {
        /* ignora */
      }
      publicar({ status: "autorizado", usuario });
    } else {
      publicar({ status: "sem-permissao", usuario: { ...base, nome: nomeCurto(u) } });
    }
  } catch (e) {
    // Sem internet: confia na última verificação feita neste aparelho.
    let nome: string | null = null;
    try {
      nome = localStorage.getItem(chaveLocal);
    } catch {
      /* ignora */
    }
    if (nome) publicar({ status: "autorizado", usuario: { ...base, nome } });
    else {
      console.error("[sessao] Não foi possível verificar o acesso:", e);
      publicar({ status: "sem-permissao", usuario: { ...base, nome: nomeCurto(u) } });
    }
  }
}

let iniciado = false;
function iniciar() {
  if (iniciado) return;
  iniciado = true;
  onAuthStateChanged(auth, (u) => {
    if (!u) publicar({ status: "anonimo" });
    else {
      publicar({ status: "carregando" });
      void verificar(u);
    }
  });
}

export function useSessao(): Sessao {
  const atual = useSyncExternalStore(
    (o) => {
      ouvintes.add(o);
      return () => ouvintes.delete(o);
    },
    () => sessao,
  );
  useEffect(iniciar, []);
  return atual;
}

/** "kauan" -> "kauan@coroinhas.penha"; e-mails completos passam direto. */
export function paraEmail(usuario: string): string {
  const u = usuario.trim().toLowerCase();
  return u.includes("@") ? u : `${u.replace(/\s+/g, ".")}@${DOMINIO}`;
}

function mensagem(e: unknown): string {
  const codigo = (e as { code?: string })?.code ?? "";
  switch (codigo) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "Usuário ou senha incorretos.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Espere alguns minutos e tente de novo.";
    case "auth/network-request-failed":
      return "Sem conexão com a internet.";
    case "auth/user-disabled":
      return "Este acesso foi desativado pela coordenação.";
    case "auth/operation-not-allowed":
      return "Login por e-mail/senha não está ativado no Firebase (veja o README).";
    default:
      return "Não foi possível entrar. Tente de novo.";
  }
}

export async function entrar(usuario: string, senha: string): Promise<void> {
  try {
    await signInWithEmailAndPassword(auth, paraEmail(usuario), senha);
  } catch (e) {
    throw new Error(mensagem(e));
  }
}

export async function sair(): Promise<void> {
  await signOut(auth);
}

export async function redefinirSenha(email: string): Promise<void> {
  if (!email.includes("@") || email.endsWith(`@${DOMINIO}`)) {
    throw new Error("Informe um e-mail de verdade. Quem entra só com “usuário” pede a nova senha à coordenação.");
  }
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (e) {
    throw new Error(mensagem(e));
  }
}
