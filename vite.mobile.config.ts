// Build do app nativo (Capacitor): `npm run mobile:build` gera dist-mobile/.
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  root: "mobile",
  base: "./",
  publicDir: false,
  plugins: [tailwindcss(), viteReact()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  define: { "import.meta.env.VITE_AUTH_ENABLED": JSON.stringify("false") },
  build: { outDir: "../dist-mobile", emptyOutDir: true, target: "es2020", chunkSizeWarningLimit: 4000 },
});
