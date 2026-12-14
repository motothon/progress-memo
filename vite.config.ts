import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import process from "node:process";

const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@/domain": path.resolve(import.meta.dirname, "src/domain"),
      "@/app": path.resolve(import.meta.dirname, "src/app"),
      "@/infra": path.resolve(import.meta.dirname, "src/infra"),
      "@/ui": path.resolve(import.meta.dirname, "src/ui"),
    },
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
});