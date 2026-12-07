import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const projectRoot = new URL('.', import.meta.url);

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/Dunzo-City-Engine/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('index.html', projectRoot)),
        cityEngine: fileURLToPath(new URL('city-engine/index.html', projectRoot)),
      },
    },
  },
});
