import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, Vite forwards any request starting with /api to the FastAPI
// server on port 8000. That way the browser only talks to one origin.
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 800 }, // Recharts is large; that's fine for this app
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8000",
    },
  },
});
