import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

/**
 * Configuração do app web do Firebase. Estes valores NÃO são segredo (vão no navegador de
 * qualquer visitante); a proteção real está nas regras do Firestore (firestore.rules) e no
 * Firebase Auth. Podem ser sobrescritos por variáveis VITE_FIREBASE_* (veja .env.example).
 */
const env = import.meta.env;
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyALNV1hSQS9BfTA2DA8cs-wSeg1SvoDJ5o",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "escala-f7987.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "escala-f7987",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "escala-f7987.firebasestorage.app",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "866021060082",
  appId: env.VITE_FIREBASE_APP_ID || "1:866021060082:web:38b1d8ab5e67d889468f6b",
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || "G-6HG367XQ2R",
};

export const app = getApps()[0] ?? initializeApp(firebaseConfig);

/**
 * Cache local persistente (IndexedDB): a última escala baixada continua
 * disponível sem internet (ex.: dentro da igreja). Se o navegador não suportar
 * (modo privado antigo), o Firebase cai sozinho para cache em memória.
 */
let db: Firestore;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    ignoreUndefinedProperties: true,
  });
} catch {
  // Já inicializado (ex.: recarga rápida do Vite em desenvolvimento).
  db = getFirestore(app);
}

export default db;
