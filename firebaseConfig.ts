import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyALNV1hSQS9BfTA2DA8cs-wSeg1SvoDJ5o",
  authDomain: "escala-f7987.firebaseapp.com",
  projectId: "escala-f7987",
  storageBucket: "escala-f7987.firebasestorage.app",
  messagingSenderId: "866021060082",
  appId: "1:866021060082:web:38b1d8ab5e67d889468f6b",
  measurementId: "G-6HG367XQ2R",
};

const app = getApps()[0] ?? initializeApp(firebaseConfig);

/**
 * Cache local persistente (IndexedDB): a última escala baixada continua
 * disponível sem internet (ex.: dentro da igreja). Se o navegador não suportar
 * (modo privado antigo), o Firebase cai sozinho para cache em memória.
 */
let db: Firestore;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
} catch {
  // Já inicializado (ex.: recarga rápida do Vite em desenvolvimento).
  db = getFirestore(app);
}

export default db;
