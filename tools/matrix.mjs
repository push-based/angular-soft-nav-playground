// Runs every scenario in installed Chrome against the production build and prints, per step,
// whether Chrome reported the soft navigations it should, for the right URLs, credited to an
// interaction from that step. The e2e suite (e2e/, `npm run e2e`) runs the same steps and fails
// when a result differs from the logs in results/.
//
//   npm run matrix                # builds, then runs everything
//   node tools/matrix.mjs > results/default.txt && node tools/results.mjs   # updates RESULTS.md
//   node tools/matrix.mjs polling # runs the scenarios whose path or library contains "polling",
//                                 # or whose id is "polling" (e.g. `node tools/matrix.mjs N3`)
//
// Every step also checks that the page shows what the step should have led to: a scenario whose
// page doesn't change is 💥 broken, whatever Chrome reported, and the run exits 1.
//
// Env: PORT (default 4317), CHROME_CHANNEL (default "chrome"), HEADED=1 to watch it, SHARD=2/3 to
// run every third scenario starting with the second, VARIANT to
// run a variant build (`VARIANT=zone npm run build` builds apps/web/dist-zone; see vite.config.ts),
// BASE_URL to run against a server that's already up instead of starting the Node server, e.g.
// `wrangler dev` or the deployed demo: BASE_URL=https://….workers.dev node tools/matrix.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { BROKEN, describeStep, fetchScenarios, ICON, PASS, runScenario, startServer, toRun } from './runner.mjs';

const filter = process.argv[2] ?? '';
const VARIANT = process.env.VARIANT ?? '';
const [shard, shards] = (process.env.SHARD ?? '1/1').split('/').map(Number);

let server;
let exitCode = 0;
try {
  server = await startServer({ variant: VARIANT, port: process.env.PORT, baseUrl: process.env.BASE_URL });
  const all = await fetchScenarios(server.base);
  // For tools/results.mjs, which turns the logs in results/ into RESULTS.md.
  if (!filter) writeFileSync(new URL('../results/scenarios.json', import.meta.url), JSON.stringify(all, null, 2));
  const scenarios = all
    .filter((s) => s.path.includes(filter) || s.id === filter || s.library.toLowerCase().includes(filter.toLowerCase()))
    .filter((_, i) => i % shards === shard - 1)
    .map(toRun);
  /** Scenarios whose page didn't do what the step asked: a bug in the app, not a finding. */
  const broken = [];
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL ?? 'chrome',
    headless: !process.env.HEADED,
  });
  console.log(`Chrome ${browser.version()} · ${server.base} · ${VARIANT || 'default build'}\n`);
  for (const scenario of scenarios) {
    const results = await runScenario(browser, server.base, scenario, VARIANT);
    if (results.some((r) => BROKEN.has(r.verdict))) broken.push(scenario.id);
    const ok = results.filter((r) => PASS.has(r.verdict)).length;
    console.log(`${scenario.id}  ${ok}/${results.length}`);
    for (const r of results) {
      console.log(`  ${ICON[r.offscreen ? 'offscreen' : r.verdict]} ${r.label.padEnd(22)} ${describeStep(r)}`);
      // The heuristic's conditions, checked without Chrome: a miss only counts when they all held.
      if (r.heuristics && !r.heuristics.met) console.log(`    ↳ heuristic not met: ${r.heuristics.problems.join('; ')}`);
    }
  }
  await browser.close();
  if (broken.length) {
    console.error(`\n${broken.length} scenario(s) didn't render what their steps asked for: ${broken.join(', ')}`);
    exitCode = 1;
  }
} catch (error) {
  console.error(error);
  exitCode = 1;
} finally {
  server?.stop();
}
process.exit(exitCode);
