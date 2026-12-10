import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true },
  build: {
    sourcemap: false,
    // Split big libraries into their own files so the first page loads faster.
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          state: ['@reduxjs/toolkit', 'react-redux', 'axios'],
          motion: ['framer-motion'],
          charts: ['recharts'],
        },
      },
    },
  },
});
