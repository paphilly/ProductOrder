import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import http from 'node:http';
import https from 'node:https';

const target = process.env.KONARK_API_TARGET || 'http://127.0.0.1:8083';
const transport = new URL(target).protocol === 'https:' ? https : http;
const agent = new transport.Agent({ keepAlive: true, maxFreeSockets: 8 });
const proxy = { target, changeOrigin: true, agent, headers: { connection: 'keep-alive' } };

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        ...proxy,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      '/login': { ...proxy },
      '/user': { ...proxy },
      '/stores': { ...proxy },
      '/vendors': { ...proxy },
      '/vendorItems': { ...proxy },
      '/inventory': { ...proxy },
      '/salesHistory': { ...proxy },
      '/productorder': { ...proxy },
      '/departments': { ...proxy },
      '/giftCard': { ...proxy },
      '/accountspayable': { ...proxy },
      '/administration': { ...proxy }
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom']
        }
      }
    }
  }
});
