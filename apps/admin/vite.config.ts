import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Admin dashboard: client-only SPA (no SEO needed). Tailwind arrives in T0.02. */
export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  server: { port: 5173, strictPort: true },
});
