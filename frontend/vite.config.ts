import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "url";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
  resolve: {
    alias: {
      // "@" now points at the src folder
      //"@": new URL("./src", import.meta.url).pathname,
      "@" : fileURLToPath(new URL ("./src", import.meta.url))
    },
  },
});
