import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true, // fail loudly instead of silently moving to another port
    host: 'localhost', // not exposed on the local network
  },
  preview: { port: 4173, strictPort: true, host: 'localhost' },
  build: {
    target: 'es2023',
    sourcemap: true,
  },
});
