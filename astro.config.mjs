import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://lesaullianachmadargito.github.io',
  base: '/baca-tanaman',
  trailingSlash: 'always',
  vite: { worker: { format: 'es' }, optimizeDeps: { exclude: ['onnxruntime-web'] }, build: { chunkSizeWarningLimit: 900 } },
});
