import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import legacy from "@vitejs/plugin-legacy";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
// Tailwind + autoprefixer são aplicados pelo postcss.config.cjs (não duplicar aqui,
// senão a configuração inline substitui o arquivo e o autoprefixer deixa de rodar).
/**
 * Plugin do Workbox: só guarda no cache respostas 200 com o tipo certo. Evita que uma página
 * HTML (ex.: erro/404 do servidor) fique guardada no lugar de um .js ou de uma imagem.
 * (Serializado para dentro do sw.js — não pode usar nada de fora da função.)
 */
const soScripts = {
  cacheWillUpdate: async ({ response }: { response: Response }) =>
    response && response.status === 200 && /javascript|wasm/i.test(response.headers.get("content-type") || "") ? response : null,
};
const soImagens = {
  cacheWillUpdate: async ({ response }: { response: Response }) =>
    response && response.status === 200 && /^image\//i.test(response.headers.get("content-type") || "") ? response : null,
};

export default defineConfig({
  // Assets sempre servidos da raiz (/assets/...), em qualquer rota do site.
  base: "/",
  plugins: [
    react(),
    legacy({
      targets: ["defaults", "not IE 11"], // gera também uma versão para iPhones/Androids antigos
    }),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      manifest: {
        id: "/",
        name: "Paróquia Nossa Senhora da Penha – Maranguape",
        short_name: "Paróquia Penha",
        description: "Horários de missas, confissões e escala dos coroinhas da Paróquia N. Sra. da Penha.",
        lang: "pt-BR",
        dir: "ltr",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        theme_color: "#F2EDD4",
        background_color: "#F9FAFB",
        categories: ["lifestyle", "education"],
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
          { name: "Horários de Missas", short_name: "Missas", url: "/calendario-missas", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
          { name: "Confissões", url: "/calendario-confissoes", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
          { name: "Escala dos Coroinhas", short_name: "Escala", url: "/escala-fixa", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
        ],
      },
      workbox: {
        // Pré-cache: o "esqueleto" do app. Os horários vêm do Firestore, que guarda
        // sua própria cópia offline (persistentLocalCache em firebaseConfig.ts).
        globPatterns: [
          "**/*.{js,css,html,ico,webmanifest}",
          "icons/*.png",
          "logo.png",
          "capa.png",
          "chapeu-natal.png",
          "imagens/semfoto.jpg",
        ],
        // Fora do pré-cache: bundle para navegadores antigos e as bibliotecas de PDF
        // (~600 KB, só baixadas quando alguém toca em "Baixar PDF").
        globIgnores: [
          "**/*-legacy-*.js",
          "**/polyfills-legacy-*.js",
          "**/jspdf*.js",
          "**/html2canvas*.js",
          "**/purify.es-*.js",
          "**/index.es-*.js",
          // Só usados na área da coordenação (baixados sob demanda e guardados após o 1º uso).
          "**/pdfjs-*.js",
          "**/firebase-auth-*.js",
          "**/PainelCoordenacao-*.js",
          "**/LoginCoordenacao-*.js",
          "**/sessao-*.js",
          // Carregado pelo próprio sw.js (importScripts).
          "sw-recuperar.js",
        ],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Navegação (abrir /escala-fixa etc.) responde com o index.html guardado — mas NUNCA
        // para arquivos: /assets/*, .js, .css, .wasm, imagens… vão direto para a rede.
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/__\//, /^\/assets\//, /\.[a-zA-Z0-9]+$/],
        cleanupOutdatedCaches: true,
        // Versão nova assume na hora (sem esperar fechar todas as abas)…
        skipWaiting: true,
        clientsClaim: true,
        // …e recarrega as abas abertas da versão antiga (public/sw-recuperar.js).
        importScripts: ["/sw-recuperar.js"],
        runtimeCaching: [
          {
            // Scripts sob demanda (ex.: PDF): guardados após o 1º uso. Nomes têm hash, então nunca ficam velhos.
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === "script",
            handler: "CacheFirst",
            options: {
              // "-v2": o cache antigo "scripts" podia ter guardado HTML no lugar de .js.
              cacheName: "scripts-v2",
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 90 },
              plugins: [soScripts],
            },
          },
          {
            // Fotos de padres, coroinhas e notícias: guardadas depois da 1ª visualização.
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === "image",
            handler: "CacheFirst",
            options: {
              cacheName: "imagens",
              expiration: { maxEntries: 250, maxAgeSeconds: 60 * 60 * 24 * 60 },
              plugins: [soImagens],
            },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.googleapis.com",
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts-css" },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.gstatic.com",
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts",
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    // O Firestore sozinho tem ~500 KB; separado, fica em cache mesmo quando o app muda.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/pdfjs-dist")) return "pdfjs";
          if (id.includes("node_modules/@firebase/auth") || id.includes("node_modules/firebase/auth")) return "firebase-auth";
          if (id.includes("node_modules/firebase") || id.includes("node_modules/@firebase")) return "firebase";
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return "react";
        },
      },
    },
  },
});
