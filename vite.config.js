import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    // three.js is loaded on demand after the page, so its size does not delay the text.
    chunkSizeWarningLimit: 900,
    // Two pages: the portfolio, and the free notes at /notes.
    rollupOptions: { input: { main: "index.html", notes: "notes/index.html" } },
  },
});
