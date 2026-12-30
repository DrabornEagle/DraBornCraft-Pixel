import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));
const build = process.env.BUILD_ID || new Date().toISOString().slice(2, 16).replace(/[-:]/g, '').replace('T', '.');
/** Launcher'ın güncelleme denetimi bu dosyayı okur. */
const version = () => ({ name: 'version-json', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: pkg.version, build }) }); }, configureServer(s) { s.middlewares.use('/version.json', (q, r) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ version: pkg.version, build: 'dev' })); }); } });
export default defineConfig({
  base: './',
  plugins: [version()],
  define: { __VERSION__: JSON.stringify(pkg.version), __BUILD__: JSON.stringify(build) },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 2500 },
  worker: { format: 'es' },
  server: { port: 5173, fs: { strict: true } },
});
