import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Detect if building for desktop (Electron)
  const isDesktop = process.env.BUILD_TARGET === 'desktop';

  return {
    base: isDesktop ? './' : '/',
    server: {
      host: "::",
      port: 5173,
      hmr: {
        overlay: false,
      },
    },
    build: {
      sourcemap: false,
      minify: mode === 'production' ? 'esbuild' : false,
      chunkSizeWarningLimit: 1000,
    },
    plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
