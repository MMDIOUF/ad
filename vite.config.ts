import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import basicSsl from "@vitejs/plugin-basic-ssl";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isDev = mode === 'development';
  const backendPort = Number(process.env.VITE_BACKEND_PORT || process.env.BACKEND_PORT || 10000);
  
  return {
    server: {
      host: "0.0.0.0",
      port: 3000,
      https: {}, // Requis pour caméra sur réseau local
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${backendPort}`,
          changeOrigin: true,
          secure: false,
        },
        '/socket.io': {
          target: `http://127.0.0.1:${backendPort}`,
          ws: true,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    plugins: [
      react(),
      basicSsl(),
      isDev && componentTagger()
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
      dedupe: ["react", "react-dom"],
    },
    // Configuration pour les tests
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/setupTests.ts',
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html'],
      },
      // Configuration pour MSW dans les tests
      deps: {
        inline: ['msw'],
      },
    },
    // Configuration pour le build
    build: {
      sourcemap: isDev,
      minify: !isDev,
      target: 'esnext',
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            // Ne pas extraire react / react-dom / react-router / radix dans un chunk séparé :
            // cela provoque souvent deux copies de React → « Cannot read properties of undefined (reading 'forwardRef') ».
            if (id.includes("@vladmandic") || id.includes("face-api")) return "vendor-face";
            if (id.includes("html5-qrcode") || id.includes("/qrcode/")) return "vendor-qr";
            if (id.includes("@tanstack/react-query")) return "vendor-query";
            if (id.includes("date-fns")) return "vendor-dates";
            if (id.includes("zod")) return "vendor-zod";
            if (id.includes("clsx") || id.includes("tailwind-merge") || id.includes("class-variance-authority")) return "vendor-utils";
            if (id.includes("recharts")) return "vendor-charts";
            if (id.includes("framer-motion")) return "vendor-motion";
            if (id.includes("lucide-react")) return "vendor-icons";
            return undefined;
          },
        },
      },
    },
    // Configuration pour le développement
    preview: {
      port: 3000,
    },
    // Configuration pour MSW
    worker: {
      format: 'es',
      plugins: () => [
        {
          name: 'configure-response-headers',
          configureServer(server) {
            server.middlewares.use((_req, res, next) => {
              res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
              res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
              next();
            });
          },
        },
      ],
    },
  };
});
