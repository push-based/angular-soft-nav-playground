// Runs every scenario in installed Chrome against the production build and prints, per step,
// whether Chrome reported the soft navigations it should, for the right URLs, credited to an
// interaction from that step.
//
//   npm run matrix                # builds, then runs everything
//   node tools/matrix.mjs > results/default.txt && node tools/results.mjs   # updates RESULTS.md
//   node tools/matrix.mjs polling # runs the scenarios whose path or library contains "polling",
//                                 # or whose id is "polling" (e.g. `node tools/matrix.mjs N3`)
//
// Every step also checks that the page shows what the step should have led to (`shownFor`): a
// scenario whose page doesn't change is 💥 broken, whatever Chrome reported, and the run exits 1.
//
// Env: PORT (default 4317), CHROME_CHANNEL (default "chrome"), HEADED=1 to watch it, SHARD=2/3 to
// run every third scenario starting with the second (CI splits the run this way), VARIANT to
// run a variant build (`VARIANT=zone npm run build` builds apps/web/dist-zone; see vite.config.ts),
// BASE_URL to run against a server that's already up instead of starting the Node server, e.g.
// `wrangler dev` or the deployed demo: BASE_URL=https://….workers.dev node tools/matrix.mjs
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const PORT = process.env.PORT ?? '4317';
const BASE = process.env.BASE_URL?.replace(/\/$/, '') ?? `http://localhost:${PORT}`;
const filter = process.argv[2] ?? '';

const VARIANT = process.env.VARIANT ?? '';
const [shard, shards] = (process.env.SHARD ?? '1/1').split('/').map(Number);

/**
 * What the page must show once a step settles at `url`: the page card for a page in the path,
 * query (`?tab=`), fragment or named outlet (`/b`, `?tab=b`, `#b`, `(panel:b)`), or the query in
 * the results line of a search (`?q=swi`). Null when the URL names neither.
 */
function shownFor(url) {
  const q = /[?&]q=([^&#]*)/.exec(url);
  if (q) return { testid: 'result-count', text: `“${decodeURIComponent(q[1])}”` };
  const page = /(?:\/|[?&]tab=|#|panel:)([a-c])(?=$|[?#&)])/.exec(url)?.[1];
  return page ? { testid: 'page-title', text: `Page ${page.toUpperCase()}` } : null;
}

/**
 * Clicks b → c → a → b, each expected to produce one soft navigation to that page's URL (`url`,
 * with `{page}` for the page), or none with `expectNone`.
 */
const pageClicks = (scenario, { timeoutMs = 3000, url = '/{page}', expectNone = false }) =>
  ['b', 'c', 'a', 'b'].map((p) => ({
    label: `click ${p}`,
    act: (page) => page.click(`[data-testid="nav-${p}"]`),
    expect: expectNone ? [] : [`/scenarios/${scenario}${url.replaceAll('{page}', p)}`],
    // A control (e.g. skipLocationChange) still renders the page it was asked for.
    shows: shownFor(url.replaceAll('{page}', p)),
    timeout: timeoutMs,
  }));

/** Turns a `{ kind: 'steps' }` step from scenario.ts into one the matrix runs. */
function customStep(scenario, step, timeout) {
  const testid = (id) => `[data-testid="${id}"]`;
  const [label, act] =
    'click' in step
      ? [`click ${step.click}`, (page) => page.click(testid(step.click))]
      : 'type' in step
        ? [`type "${step.type}"`, (page) => page.locator(testid(step.into)).pressSequentially(step.type, { delay: 80 })]
        : 'press' in step
          ? [`press ${step.press}`, (page) => page.locator(testid(step.into)).press(step.press)]
          : [
              `browser ${step.history}`,
              (page) => (step.history === 'back' ? page.goBack({ waitUntil: 'commit' }) : page.goForward({ waitUntil: 'commit' })),
            ];
  return {
    label: step.label ?? label,
    act,
    // Browser back/forward isn't an interaction with the page; Chrome reports it as a traversal.
    traversal: 'history' in step,
    expect: step.expect.map((u) => `/scenarios/${scenario}${u}`),
    timeout,
  };
}

/** Types into the search box; `perKey` says whether every keystroke should navigate. */
const searchSteps = (scenario, perKey) => {
  const url = (q) => `/scenarios/${scenario}?q=${q}`;
  const box = '[data-testid="search"]';
  return [
    {
      label: 'type "swi"',
      act: (page) => page.locator(box).pressSequentially('swi', { delay: 80 }),
      expect: perKey ? ['s', 'sw', 'swi'].map(url) : [url('swi')],
    },
    {
      label: 'select all, type "ti"',
      act: async (page) => {
        await page.locator(box).press('ControlOrMeta+a');
        await page.locator(box).pressSequentially('ti', { delay: 80 });
      },
      expect: perKey ? ['t', 'ti'].map(url) : [url('ti')],
    },
  ];
};

const pageReady = (page) =>
  page.waitForFunction(() => document.querySelector('[data-testid="page-title"]'));

/** Turns a scenario from /api/scenarios into the steps the matrix runs. */
function toRun(scenario) {
  const test = scenario.test ?? { kind: 'pages' };
  if (test.kind === 'search') {
    return {
      id: `${scenario.id} ${scenario.path}`,
      start: `/scenarios/${scenario.path}`,
      ready: (page) => page.waitForSelector('[data-testid="search"]'),
      steps: searchSteps(scenario.path, test.perKey),
    };
  }
  if (test.kind === 'steps') {
    return {
      id: `${scenario.id} ${scenario.path}`,
      start: `/scenarios/${scenario.path}${test.start ?? ''}`,
      ready: (page) => page.waitForSelector(`[data-testid="${test.ready ?? 'page-title'}"]`),
      steps: test.steps.map((step) => customStep(scenario.path, step, test.timeoutMs ?? 3000)),
    };
  }
  return {
    id: `${scenario.id} ${scenario.path}`,
    start: `/scenarios/${scenario.path}${(test.url ?? '/{page}').replaceAll('{page}', 'a')}`,
    ready: pageReady,
    steps: pageClicks(scenario.path, test),
  };
}

/**
 * Records every trusted click and keystroke, so entries can be matched to interactions, and when
 * the URL changes, so a paint Chrome reports from before the URL change can be spotted.
 */
function recordInteractions() {
  window.__interactions = [];
  window.__urlChanges = [];
  navigation.addEventListener('currententrychange', () => {
    window.__urlChanges.push({ url: location.pathname + location.search + location.hash, t: performance.now() });
  });
  for (const type of ['pointerdown', 'keydown']) {
    addEventListener(
      type,
      (e) => {
        if (!e.isTrusted) return;
        const target = e.target instanceof Element ? e.target.closest('[data-testid]') : null;
        window.__interactions.push({
          type,
          t: e.timeStamp,
          what: type === 'keydown' ? `key "${e.key}"` : `click ${target?.dataset.testid ?? '?'}`,
        });
      },
      { capture: true },
    );
  }
}

/** The last recorded interaction at or before `startTime`: the one Chrome most likely credited. */
const creditedTo = (interactions, startTime) =>
  interactions.filter((i) => i.t <= startTime + 1).at(-1);

/** The text of what the page shows: its page card's title, or a search's results line. */
const pageText = (page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('[data-testid="page-title"], [data-testid="result-count"]')]
        .map((el) => el.textContent.trim())
        .join(' | ') || null,
  );

async function runStep(page, step) {
  const stepStart = await page.evaluate(() => performance.now());
  const before = await page.evaluate(() => window.__softNavLog.entries.length);
  const last = step.expect.at(-1);
  // A step that shouldn't navigate (opening a dialog, typing before Enter) must leave the page
  // as it was. Not as the URL says: with urlUpdateStrategy 'eager' the URL changes first.
  const unchanged = last === undefined && !step.shows ? await pageText(page) : undefined;
  await step.act(page);
  if (last === undefined) {
    // A control: nothing to wait for but time.
    await page.waitForTimeout(step.timeout ?? 3000);
  } else {
    await page
      .waitForFunction((u) => location.pathname + location.search + location.hash === u, last, {
        timeout: step.timeout ?? 3000,
      })
      .catch(() => {});
  }
  // Chrome reports a soft navigation after it paints; give it time to.
  await page.waitForTimeout(800);
  const { entries, interactions, urlChanges, url, offscreen } = await page.evaluate((n) => {
    // Chrome only counts paints in the viewport, so a page that renders below the fold is a
    // problem with the scenario's layout, not a result.
    const title = document.querySelector('[data-testid="page-title"]');
    return {
      entries: window.__softNavLog.entries.slice(n),
      interactions: window.__interactions,
      urlChanges: window.__urlChanges,
      url: location.pathname + location.search + location.hash,
      offscreen: title ? title.getBoundingClientRect().top >= innerHeight : false,
    };
  }, before);

  const reported = entries.map((e) => {
    const u = new URL(e.name);
    const entryUrl = u.pathname + u.search + u.hash;
    // A toolbar back/forward has no page interaction to credit: count a traversal that starts in
    // the step instead.
    const traversal = step.traversal && e.raw.navigationType === 'traverse' && e.startTime >= stepStart;
    const credit = traversal
      ? { what: 'browser history (traverse)', t: e.startTime }
      : creditedTo(interactions, e.startTime);
    const urlChange = urlChanges.filter((c) => c.url === entryUrl && c.t >= stepStart).at(-1);
    const paint = e.raw.paintTime ?? e.startTime + (e.raw.duration ?? 0);
    return {
      url: entryUrl,
      credit: credit?.what ?? 'nothing',
      inStep: credit !== undefined && credit.t >= stepStart,
      ms: Math.round(paint - e.startTime),
      urlMs: urlChange ? Math.round(urlChange.t - e.startTime) : undefined,
      // The paint Chrome reports must come after the URL change it belongs to.
      paintBeforeUrl: urlChange !== undefined && paint < urlChange.t,
    };
  });
  const shown = await pageText(page);
  const target = step.shows ?? (last === undefined ? null : shownFor(last));
  const want = target ? target.text : unchanged !== undefined ? unchanged : null;
  const rendered = want === null || (target ? (shown?.includes(want) ?? false) : shown === want);
  const urlsMatch =
    reported.length === step.expect.length && reported.every((r, i) => r.url === step.expect[i]);
  const verdict = offscreen
    ? 'offscreen'
    : !rendered
      ? 'broken'
      : step.expect.length === 0
      ? reported.length === 0
        ? 'quiet'
        : 'unexpected'
      : reported.length === 0
      ? // The app never got there: a broken scenario or build, not a soft-navigation result.
        url !== step.expect.at(-1)
        ? 'stuck'
        : 'missed'
      : urlsMatch && reported.every((r) => r.inStep && !r.paintBeforeUrl)
        ? 'detected'
        : 'wrong';
  return { label: step.label, verdict, reported, navigatedTo: url, expected: step.expect, offscreen, want, shown };
}

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server didn't start on ${BASE}`);
}

const root = fileURLToPath(new URL('..', import.meta.url));
const server = process.env.BASE_URL
  ? null
  : spawn(process.execPath, [`apps/web/dist${VARIANT && `-${VARIANT}`}/server/server.js`], {
      cwd: root,
      env: { ...process.env, PORT },
      stdio: 'ignore',
    });

const ICON = { detected: '✅', quiet: '✅', missed: '❌', stuck: '💥', broken: '💥', wrong: '⚠️ ', unexpected: '⚠️ ', offscreen: '🚫' };
/** Verdicts that count as passing: a soft navigation where one should be, none where none should. */
const PASS = new Set(['detected', 'quiet']);
let exitCode = 0;
try {
  await waitForServer();
  const all = await (await fetch(`${BASE}/api/scenarios`)).json();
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
  console.log(`Chrome ${browser.version()} · ${BASE} · ${VARIANT || 'default build'}\n`);
  for (const scenario of scenarios) {
    const context = await browser.newContext();
    await context.addInitScript(recordInteractions);
    const page = await context.newPage();
    await page.goto(BASE + scenario.start);
    await page.waitForFunction(() => window.__softNavLog !== undefined);
    const built = await page.evaluate(() => `${window.__variant}${typeof Zone === 'undefined' ? '' : ' (zone.js loaded)'}`);
    if (built.split(' ')[0] !== (VARIANT || 'default')) throw new Error(`Expected the ${VARIANT || 'default'} build, got ${built}`);
    await scenario.ready(page);
    await page.waitForTimeout(300);

    const results = [];
    for (const step of scenario.steps) results.push(await runStep(page, step));
    await context.close();

    if (results.some((r) => ['stuck', 'broken', 'offscreen'].includes(r.verdict))) broken.push(scenario.id);
    const ok = results.filter((r) => PASS.has(r.verdict)).length;
    console.log(`${scenario.id}  ${ok}/${results.length}`);
    for (const r of results) {
      const detail = r.reported.length
        ? r.reported
            .map(
              (e) =>
                `${e.url} ← ${e.credit}${e.inStep ? '' : ' (earlier step)'}, URL +${e.urlMs ?? '?'} ms, paint +${e.ms} ms` +
                (e.paintBeforeUrl ? ' (paint before URL change)' : ''),
            )
            .join(' | ')
        : r.expected.length === 0
          ? `nothing reported, as expected for a control (at ${r.navigatedTo})`
          : r.verdict === 'stuck'
            ? `never navigated: still at ${r.navigatedTo}, expected ${r.expected.join(', ')}`
            : `nothing reported (navigated to ${r.navigatedTo}, expected ${r.expected.join(', ')})`;
      if (r.offscreen) {
        console.log(`  ${ICON.offscreen} ${r.label.padEnd(22)} page rendered below the fold; fix the scenario's layout`);
        continue;
      }
      const note = r.verdict === 'broken' ? `; but the page shows ${JSON.stringify(r.shown)}, expected ${JSON.stringify(r.want)}` : '';
      console.log(`  ${ICON[r.verdict]} ${r.label.padEnd(22)} ${detail}${note}`);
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
  server?.kill();
}
process.exit(exitCode);
