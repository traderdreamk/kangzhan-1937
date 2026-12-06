import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 使用相對路徑 './'，無論 GitHub Repository 命名為何，GitHub Pages 都能正確載入資源
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
