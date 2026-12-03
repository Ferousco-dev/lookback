/// <reference types="vitest/config" />
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const DECK_ID = 'virtual:lookback-deck';

function deck(): Plugin {
  return {
    name: 'lookback-deck',
    resolveId: (id) => (id === DECK_ID ? `\0${DECK_ID}` : null),
    load(id) {
      if (id !== `\0${DECK_ID}`) return;
      const path = process.env.LOOKBACK_DECK ?? '.lookback/deck.json';
      if (existsSync(path)) this.addWatchFile(path);
      return `export default ${existsSync(path) ? readFileSync(path, 'utf8') : 'null'};`;
    },
  };
}

export default defineConfig({
  plugins: [react(), deck()],
  worker: { format: 'es' },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
