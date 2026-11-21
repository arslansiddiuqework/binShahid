import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * Admin dashboard: client-only SPA (no SEO needed). In development `/v1` is proxied to the API so
 * the admin and API share an origin (session cookie + CSRF just work).
 */
export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: { tsconfigPaths: true },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/v1": { target: process.env.VITE_API_PROXY ?? "http://localhost:4000", changeOrigin: false } },
  },
});
