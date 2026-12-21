import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import basicSsl from "@vitejs/plugin-basic-ssl";
import { VitePWA } from "vite-plugin-pwa";

// La API de FastAPI corre aparte (uvicorn, puerto 8000). En desarrollo, Vite la proxea en el
// mismo origen: sin CORS, y el celular solo necesita llegar a Vite.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env.API_PROXY_TARGET || "http://127.0.0.1:8000";

  return {
    plugins: [
      vue(),
      // `pnpm dev:movil` / `npm run dev:movil`: HTTPS en la red local. Los navegadores solo dan
      // acceso a la cámara en contextos seguros (HTTPS o localhost).
      ...(mode === "movil" ? [basicSsl()] : []),
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: ["favicon.svg", "apple-touch-icon.png"],
        manifest: {
          name: "Lector de identificaciones",
          short_name: "Lector ID",
          description: "Escanea tu INE o pasaporte y revisa los datos leídos.",
          lang: "es-MX",
          start_url: "/",
          scope: "/",
          display: "standalone",
          orientation: "portrait",
          background_color: "#0f1115",
          theme_color: "#0f1115",
          icons: [
            { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
            { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
            { src: "pwa-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        },
        workbox: {
          // Solo se precachea la app (HTML, JS, CSS, iconos). Las respuestas de la API traen
          // datos personales: nunca se cachean ni se sirven offline.
          globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
          navigateFallbackDenylist: [/^\/v1\//, /^\/health/, /^\/docs/, /^\/openapi\.json/],
          runtimeCaching: [],
        },
      }),
    ],
    server: {
      proxy: {
        "/v1": { target: apiTarget, changeOrigin: true },
        "/health": { target: apiTarget, changeOrigin: true },
      },
    },
    preview: {
      proxy: {
        "/v1": { target: apiTarget, changeOrigin: true },
        "/health": { target: apiTarget, changeOrigin: true },
      },
    },
  };
});
