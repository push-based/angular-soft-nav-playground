import { defineConfig } from 'vitest/config';

// The e2e suite: every scenario in Chrome against a production build, checked against the results
// in results/summary.json. Not part of `npm test`; run it with `npm run e2e` after a build.
//
//   npm run build && npm run e2e
//   VARIANT=zone npm run build && VARIANT=zone npm run e2e
//   E2E_FILTER=polling npm run e2e     # like `node tools/matrix.mjs polling`
//   E2E_SHARD=2/3 npm run e2e          # every third scenario, starting with the second
//
// Env as for tools/matrix.mjs: VARIANT, PORT, BASE_URL, CHROME_CHANNEL, HEADED.
export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['**/*.e2e.mjs'],
    globalSetup: ['./global-setup.mjs'],
    // One Chrome, one scenario at a time: soft-navigation timing is what's under test.
    fileParallelism: false,
    testTimeout: 120_000,
    hookTimeout: 60_000,
    // Timing on a shared CI runner can be off once; a result has to hold in one of three runs.
    retry: process.env.CI ? 2 : 0,
  },
});
