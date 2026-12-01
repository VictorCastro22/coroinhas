/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET?: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  readonly VITE_FIREBASE_MEASUREMENT_ID?: string;
  /** Domínio usado quando o mestre entra só com o "usuário" (ex.: kauan -> kauan@coroinhas.penha). */
  readonly VITE_DOMINIO_USUARIOS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
