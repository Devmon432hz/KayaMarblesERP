import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("recharts")) return "charts_vendor";
          if (id.includes("react-dom") || id.includes("react")) return "react_vendor";
          return undefined;
        }
      }
    }
  }
});
