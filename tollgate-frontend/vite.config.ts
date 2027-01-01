import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite"; // added

export default defineConfig({
  plugins: [react(), tailwindcss()], // tailwindcss() added
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:8000" }, // added: dev calls go through here, so no CORS or cookie trouble
  },
});