// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

// Try to load SSL certs for HTTPS dev server
let httpsConfig = false;
const certPath = path.resolve('../backend/certs/server.cert');
const keyPath = path.resolve('../backend/certs/server.key');

if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
  httpsConfig = { cert: fs.readFileSync(certPath), key: fs.readFileSync(keyPath) };
}

export default defineConfig({
  plugins: [react()],
  server: {
    https: httpsConfig,
    port: 5173,
    proxy: {
      '/api': {
        target: 'https://localhost:5000',
        changeOrigin: true,
        secure: false, // Allow self-signed certs in development
      },
    },
  },
});
