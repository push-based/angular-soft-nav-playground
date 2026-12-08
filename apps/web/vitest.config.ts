import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { ngp } from '@push-based/vite-plugin-ngp';
import { scenarioSnippets } from './vite/scenario-snippets.ts';

/** The code shown below each scenario (vite/scenario-snippets.ts). */
const snippets = scenarioSnippets({
  scenariosDir: fileURLToPath(new URL('./src/app/scenarios', import.meta.url)),
  repoRoot: fileURLToPath(new URL('../..', import.meta.url)),
});

// Specs run in Node on Domino, the DOM Angular renders with on the server. The Testing page on
// https://push-based.github.io/vite-plugin-ngp/testing/ has the jsdom and browser-mode setups.
export default defineConfig({
  // Imports of libraries go through the paths in tsconfig.base.json.
  resolve: { tsconfigPaths: true },
  plugins: [ngp(), snippets],
  test: {
    environment: 'node',
    setupFiles: ['src/test-setup.ts'],
  },
});
