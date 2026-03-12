import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import basicSsl from "@vitejs/plugin-basic-ssl";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isDev = mode === 'development';
  
  return {
    server: {
      host: "0.0.0.0",
      port: 3000,
      https: {}, // Requis pour caméra sur réseau local
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:3007',
          changeOrigin: true,
          secure: false,
        },
        '/socket.io': {
          target: 'http://127.0.0.1:3007',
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
