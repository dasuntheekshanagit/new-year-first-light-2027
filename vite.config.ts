import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build:single` makes one HTML file you can open by double-click.
export default defineConfig(({ mode }) => ({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  define: {
    'process.env.IS_PREACT': JSON.stringify('false'),
  },
  server: {
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      '/api': 'http://127.0.0.1:3001',
    },
  },
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist' },
}));
