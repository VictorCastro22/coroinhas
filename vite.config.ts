import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import legacy from "@vitejs/plugin-legacy";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
// Tailwind + autoprefixer são aplicados pelo postcss.config.cjs (não duplicar aqui,
// senão a configuração inline substitui o arquivo e o autoprefixer deixa de rodar).
export default defineConfig({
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
        ],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/__\//, /\.[a-z0-9]+$/i],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Scripts sob demanda (ex.: PDF): guardados após o 1º uso. Nomes têm hash, então nunca ficam velhos.
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === "script",
            handler: "CacheFirst",
            options: { cacheName: "scripts", expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 90 } },
          },
          {
            // Fotos de padres, coroinhas e notícias: guardadas depois da 1ª visualização.
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === "image",
            handler: "CacheFirst",
            options: {
              cacheName: "imagens",
              expiration: { maxEntries: 250, maxAgeSeconds: 60 * 60 * 24 * 60 },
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
