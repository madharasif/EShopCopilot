import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const webProxyTarget = process.env.VITE_WEB_PROXY_TARGET;
const clientDirectory = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [react()],
  server: webProxyTarget ? { proxy: { "/api": webProxyTarget } } : undefined,
  build: {
    outDir: resolve(clientDirectory, "../wwwroot"),
    emptyOutDir: true,
  },
});
