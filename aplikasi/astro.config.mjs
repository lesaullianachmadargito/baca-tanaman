import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

const sumber = fileURLToPath(new URL('./src/lib/sumber.ts', import.meta.url));

/** Komponen situs memakai `tautan()` dari src/lib/sumber. Di aplikasi, tautannya diarahkan ke layar aplikasi. */
const tautanAplikasi = { name: 'tautan-aplikasi', enforce: 'pre', resolveId: (id, dari) => (/\/lib\/sumber$|^\.\/sumber$/.test(id) && dari && !dari.replaceAll('\\', '/').includes('/aplikasi/src/lib/') ? sumber : null) };

/** Di layar sentuh, gaya :hover menempel setelah jari diangkat. Semua aturannya dibatasi untuk tetikus. */
const hoverTetikus = { postcssPlugin: 'hover-tetikus', Rule(r, { AtRule }) {
  if (!r.selector.includes(':hover') || r.parent?.params === '(hover: hover) and (pointer: fine)') return;
  const bungkus = new AtRule({ name: 'media', params: '(hover: hover) and (pointer: fine)' }); r.replaceWith(bungkus); bungkus.append(r);
} };

// Halamannya berkas .html biasa, karena server lokal Capacitor mengembalikan index.html untuk alamat tanpa ekstensi.
export default defineConfig({
  root: import.meta.dirname,
  publicDir: '../public',
  outDir: './dist',
  build: { format: 'file', assets: 'aset' },
  devToolbar: { enabled: false },
  vite: {
    plugins: [tautanAplikasi],
    css: { postcss: { plugins: [hoverTetikus] } },
    worker: { format: 'es' },
    optimizeDeps: { exclude: ['onnxruntime-web'] },
    build: { chunkSizeWarningLimit: 900 },
    server: { fs: { allow: ['..'] } },
  },
});
