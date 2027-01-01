import { defineConfig, loadEnv } from 'vite';
import { createRequire } from 'node:module';
import react from '@vitejs/plugin-react';

// Use the production access rules for local development and preview.
function studyApi(server) {
  const env = loadEnv(server.config.mode, server.config.root, 'VITE_FIREBASE_PROJECT_ID');
  if (env.VITE_FIREBASE_PROJECT_ID) process.env.VITE_FIREBASE_PROJECT_ID = env.VITE_FIREBASE_PROJECT_ID;
  const { default: handler } = createRequire(import.meta.url)('./api/study-access.js');
  server.middlewares.use('/api/study-access', async (req, res, next) => {
    try {
      req.query = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams);
      res.status = code => {
        res.statusCode = code;
        return res;
      };
      res.json = data => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      };
      await handler(req, res);
    } catch (error) {
      next(error);
    }
  });
}

export default defineConfig({
  plugins: [react(), { name: 'study-api', configureServer: studyApi, configurePreviewServer: studyApi }],
  build: {
    minify: 'esbuild',
    cssMinify: true,
    chunkSizeWarningLimit: 2200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'vendor-react';
          if (id.includes('node_modules/firebase')) return 'vendor-firebase';
          if (id.includes('node_modules/pdfjs-dist')) return 'vendor-pdf';
          if (id.includes('node_modules/jszip')) return 'vendor-zip';
          // Rollup tüm bağımlılıkları tek pakete alırsa giriş ekranı da sözlüğü indirir.
          if (id.includes('/src/data/tusGlossary')) return 'glossary-bank';
          return undefined;
        },
      },
    },
  },
});
