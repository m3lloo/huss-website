import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev, Vite serves the page and forwards /api to the Flask server.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:5000" } },
});
