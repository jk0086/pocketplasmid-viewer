import { readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, normalizePath, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function stripUnusedDetectorFixtures(): Plugin {
  const packageEntry = normalizePath(path.resolve('node_modules/@carabennemsi/plasmid/dist/index.js'));
  return {
    name: 'strip-unused-plasmid-detector-fixtures',
    enforce: 'pre',
    transform(code, id) {
      if (normalizePath(id) !== packageEntry) return null;
      const stripped = code.replace(/var COMMON_FEATURES = \[[\s\S]*?\];/, 'var COMMON_FEATURES = [];');
      if (stripped === code) throw new Error('Renderer detector fixture table was not found; stop asset build.');
      return { code: stripped, map: null };
    },
  };
}

export default defineConfig({
  plugins: [
    stripUnusedDetectorFixtures(),
    react(),
    {
      name: 'package-offline-license-text',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'THIRD_PARTY_NOTICES.txt',
          source: readFileSync(new URL('./src/third-party.txt', import.meta.url)),
        });
      },
    },
  ],
  build: { outDir: 'dist/web', emptyOutDir: true },
});
