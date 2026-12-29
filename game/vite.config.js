import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(pkg.version), __BUILD__: JSON.stringify(process.env.BUILD_ID || new Date().toISOString().slice(2, 16).replace(/[-:]/g, '').replace('T', '.')) },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 2500 },
  worker: { format: 'es' },
  server: { port: 5173, fs: { strict: true } },
});
