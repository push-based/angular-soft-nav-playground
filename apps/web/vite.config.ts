import { defineConfig } from 'vite';
import { ngp } from '@push-based/vite-plugin-ngp';

export default defineConfig({
  // Imports of libraries go through the paths in tsconfig.base.json.
  resolve: { tsconfigPaths: true },
  plugins: [
    ngp({
      // Renders every page with src/main.server.ts, in the dev server and in `vite build`.
      ssr: true,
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
