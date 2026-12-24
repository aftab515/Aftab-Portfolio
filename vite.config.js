import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  // three.js is loaded on demand after the page, so its size does not delay the text.
  build: { chunkSizeWarningLimit: 900 },
});
