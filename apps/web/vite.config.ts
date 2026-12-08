import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { ngp } from '@push-based/vite-plugin-ngp';
import { scenarioSnippets } from './vite/scenario-snippets.ts';

/** The code shown below each scenario (vite/scenario-snippets.ts). */
const snippets = scenarioSnippets({
  scenariosDir: fileURLToPath(new URL('./src/app/scenarios', import.meta.url)),
  repoRoot: fileURLToPath(new URL('../..', import.meta.url)),
});

/**
 * App-wide settings the matrix compares, one build each. `VARIANT=zone npm run build` builds into
 * apps/web/dist-zone, and `VARIANT=zone node tools/matrix.mjs` runs it. See src/variant.ts.
 */
const VARIANTS = ['zone', 'view-transitions', 'platform-navigation', 'eager-url'];
const variant = process.env['VARIANT'] ?? '';
if (variant && !VARIANTS.includes(variant)) {
  throw new Error(`Unknown VARIANT "${variant}". Known: ${VARIANTS.join(', ')}`);
}

export default defineConfig({
  // Imports of libraries go through the paths in tsconfig.base.json.
  resolve: { tsconfigPaths: true },
  define: { __VARIANT__: JSON.stringify(variant) },
  build: { outDir: variant ? `dist-${variant}` : 'dist' },
  plugins: [
    snippets,
    ngp({
      // Renders every page with src/main.server.ts, in the dev server and in `vite build`.
      ssr: true,
      // zone.js also makes the plugin rewrite async/await, as the Angular CLI does for zone apps.
      polyfills: variant === 'zone' ? ['zone.js'] : [],
      // `vite build` warns past the first size and fails past the second. The initial budget is
      // twice ng new's: every scenario and library is eager, on purpose, so lazy loading only
      // happens where a scenario tests it.
      budgets: [
        { type: 'initial', maximumWarning: '1MB', maximumError: '2MB' },
        { type: 'anyComponentStyle', maximumWarning: '4kB', maximumError: '8kB' },
      ],
    }),
  ],
});
