// Runs every scenario in Chrome and checks each step two ways:
//
// 1. The heuristic's conditions held: the step's interaction reached the page, the URL changed in
//    the same document to the expected URL, and new content appeared on screen after it. Chrome
//    has to report a navigation like that, so when it doesn't, the miss is Chrome's.
// 2. Chrome's verdict (detected, missed, wrong, …) is the one documented in results/summary.json,
//    the data behind RESULTS.md and the README.
//
// A changed result fails the suite. If the change is real (a new Chrome, a fixed scenario), rerun
// the matrix for that build, regenerate the results and commit them:
//   node tools/matrix.mjs > results/<build>.txt && node tools/results.mjs
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, inject, test } from 'vitest';
import { describeStep, fetchScenarios, runScenario, SUMMARY_VERDICT, toRun } from '../tools/runner.mjs';

const VARIANT = process.env.VARIANT ?? '';
const BUILD = VARIANT || 'default';
const base = inject('baseUrl');

const summary = JSON.parse(readFileSync(new URL('../results/summary.json', import.meta.url), 'utf8'));
const documented = summary.results[BUILD];
if (!documented) throw new Error(`results/summary.json has no results for the ${BUILD} build`);

/** E2E_FILTER works like the matrix's argument; E2E_SHARD=i/n runs every n-th scenario from i. */
const filter = process.env.E2E_FILTER ?? '';
const [shard, shards] = (process.env.E2E_SHARD ?? '1/1').split('/').map(Number);
const scenarios = (await fetchScenarios(base))
  .filter((s) => s.path.includes(filter) || s.id === filter || s.library.toLowerCase().includes(filter.toLowerCase()))
  .filter((_, i) => i % shards === shard - 1);

let browser;
beforeAll(async () => {
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: !process.env.HEADED });
  const [major, documentedMajor] = [browser.version(), summary.chrome.replace('Chrome ', '')].map((v) => v.split('.')[0]);
  if (major !== documentedMajor)
    console.warn(`Running Chrome ${browser.version()}; the documented results are from ${summary.chrome}.`);
});
afterAll(() => browser?.close());

describe(`${BUILD} build`, () => {
  test.each(scenarios.map((s) => [`${s.id} ${s.path}`, s]))('%s', async (_, scenario) => {
    const expected = documented[scenario.id];
    expect(expected, `${scenario.id} has no documented result: run the matrix and tools/results.mjs`).toBeDefined();

    const results = await runScenario(browser, base, toRun(scenario), VARIANT);
    const log = results.map((r, i) => `  ${r.label}: ${r.verdict} (documented: ${expected.steps[i]}) · ${describeStep(r)}`).join('\n');

    // 1. The heuristic's conditions, for every step that should navigate. A step documented as
    //    stuck or off screen is a known broken scenario in this build, so its conditions can't hold.
    const unmet = results.flatMap((r, i) =>
      r.heuristics && !r.heuristics.met && !['stuck', 'offscreen'].includes(expected.steps[i])
        ? [`${r.label}: ${r.heuristics.problems.join('; ')}`]
        : [],
    );
    expect(unmet, `Steps that didn't meet the soft-navigation heuristic:\n${log}`).toEqual([]);

    // 2. Chrome's verdict, step by step, against the documented one.
    expect(
      results.map((r) => `${r.label}: ${SUMMARY_VERDICT[r.offscreen ? 'offscreen' : r.verdict]}`),
      `Chrome's results differ from results/summary.json:\n${log}`,
    ).toEqual(results.map((r, i) => `${r.label}: ${expected.steps[i]}`));
    expect(results).toHaveLength(expected.total);
  });
});
