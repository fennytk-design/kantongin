import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' membuat hasil build aman dibuka dari alamat mana pun (Netlify, drag-and-drop, dll).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist' },
});
