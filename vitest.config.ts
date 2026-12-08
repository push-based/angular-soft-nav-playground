import { defineConfig } from 'vitest/config';

// Every app and library with its own vitest.config.ts is a Vitest project. `npm test` runs them
// all; `npx vitest run --project web` runs one. libs/design-system is CSS only and has no config.
export default defineConfig({
  test: {
    projects: ['apps/*/vitest.config.ts', 'libs/*/vitest.config.ts'],
  },
});
