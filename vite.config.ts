import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
  server: {
    hmr: false,               // ปิด WebSocket HMR
    watch: {
      usePolling: true,       // ใช้ polling สำหรับ AI Studio
      interval: 1000,
    },
  },
});