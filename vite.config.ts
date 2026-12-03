import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative asset paths so the build works under any GitHub Pages sub-path.
  base: './',
  plugins: [react()],
  server: { port: 5173 },
  // The opening book and puzzle set are large but load lazily as their own chunks.
  build: { chunkSizeWarningLimit: 1100 },
});
