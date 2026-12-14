import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { styleIds } from './src/i18n/content.js';

const apiTarget = process.env.API_TARGET || process.env.ADMIN_API_TARGET || 'http://127.0.0.1:3001';

const styleRoutes = ['styles', ...styleIds.map((id) => `styles/${id}`)];

function redirectDirectoryRoutes(server) {
  const paths = new Set(['booking', ...styleRoutes].map((route) => `${server.config.base}${route}`));
  server.middlewares.use((request, response, next) => {
    const [pathname, query] = (request.url ?? '').split(/\?(.*)/s);
    if ((request.method !== 'GET' && request.method !== 'HEAD') || !paths.has(pathname)) return next();
    response.writeHead(302, { Location: `${pathname}/${query ? `?${query}` : ''}` }).end();
  });
}

export default defineConfig({
  plugins: [react(), { name: 'directory-route-redirect', configureServer: redirectDirectoryRoutes, configurePreviewServer: redirectDirectoryRoutes }],
  server: {
    proxy: { '/api/v1': apiTarget },
  },
  build: {
    rollupOptions: {
      input: {
        home: fileURLToPath(new URL('./index.html', import.meta.url)),
        booking: fileURLToPath(new URL('./booking/index.html', import.meta.url)),
        privacy: fileURLToPath(new URL('./privacy/index.html', import.meta.url)),
        terms: fileURLToPath(new URL('./terms/index.html', import.meta.url)),
        admin: fileURLToPath(new URL('./admin/index.html', import.meta.url)),
        ...Object.fromEntries(styleRoutes.map((route) => [route, fileURLToPath(new URL(`./${route}/index.html`, import.meta.url))])),
      },
    },
  },
});
