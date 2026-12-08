// Runs every scenario in Chrome and checks each step two ways:
//
// 1. Chrome's verdict (detected, missed, wrong, stuck, …) is the one documented in
//    results/summary.json, the data behind RESULTS.md and the README. A step whose page doesn't
//    show what it asked for is stuck, whatever Chrome reported.
// 2. For a step documented as detected or missed, the heuristic's conditions held: the step's
//    interaction reached the page, the URL changed in the same document to the expected URL, and
//    new content appeared on screen after it. Chrome has to report a navigation like that, so a
//    documented miss is Chrome's, not the scenario's. (For a wrong step, an unmet condition is
//    often the finding itself, e.g. a URL that changed on an earlier click.)
//
// A step that is wrong only because its paint is stamped within a frame before the URL change
// (SAME_FRAME_MS, one frame; view transitions) counts as detected on both sides: it goes either way from run
// to run.
//
// A changed result fails the suite. If the change is real (a new Chrome, a fixed scenario), rerun
// the matrix for that build, regenerate the results and commit them:
//   node tools/matrix.mjs > results/<build>.txt && node tools/results.mjs
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, inject, test } from 'vitest';
import { describeStep, fetchScenarios, runScenario, SAME_FRAME_MS, SUMMARY_VERDICT, toRun } from '../tools/runner.mjs';

const VARIANT = process.env.VARIANT ?? '';
const BUILD = VARIANT || 'default';
const base = inject('baseUrl');

const summary = JSON.parse(readFileSync(new URL('../results/summary.json', import.meta.url), 'utf8'));
const documented = summary.results[BUILD];
if (!documented) throw new Error(`results/summary.json has no results for the ${BUILD} build`);

/**
 * Per scenario, which steps the log in results/<build>.txt records as wrong only because of a
 * paint stamped within a frame before the URL change. summary.json has the verdicts, not why.
 */
const sameFrame = {};
let current;
for (const line of readFileSync(new URL(`../results/${BUILD}.txt`, import.meta.url), 'utf8').split('\n')) {
  const head = line.match(/^(\S+) \S+\s+\d+\/\d+$/);
  if (head) current = sameFrame[head[1]] = [];
  else if (current && /^ {2}\S/u.test(line)) {
    const leads = [...line.matchAll(/URL \+(\d+) ms, paint \+(\d+) ms \(paint before URL change\)/g)].map((m) => m[1] - m[2]);
    current.push(line.startsWith('  ⚠️') && !line.includes('(earlier step)') && leads.length > 0 && leads.every((d) => d <= SAME_FRAME_MS));
  }
}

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

    // 1. Chrome's verdict, step by step, against the documented one.
    const actual = (r) => (r.race ? 'pass' : SUMMARY_VERDICT[r.offscreen ? 'offscreen' : r.verdict]);
    const wanted = (i) => (sameFrame[scenario.id]?.[i] ? 'pass' : expected.steps[i]);
    expect(
      results.map((r) => `${r.label}: ${actual(r)}`),
      `Chrome's results differ from results/summary.json:\n${log}`,
    ).toEqual(results.map((r, i) => `${r.label}: ${wanted(i)}`));
    expect(results).toHaveLength(expected.total);

    // 2. The heuristic's conditions, for every step documented as detected or missed that should
    //    navigate. A scenario documented as broken in this build (stuck, off screen) can't meet them.
    if (expected.steps.some((v) => v === 'stuck' || v === 'offscreen')) return;
    const unmet = results.flatMap((r, i) =>
      r.heuristics && !r.heuristics.met && ['pass', 'missed'].includes(expected.steps[i])
        ? [`${r.label}: ${r.heuristics.problems.join('; ')}`]
        : [],
    );
    expect(unmet, `Steps that didn't meet the soft-navigation heuristic:\n${unmet.join('\n')}\n\n${log}`).toEqual([]);
  });
});
