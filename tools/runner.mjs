// Drives the scenarios in Chrome and judges each step: the core of tools/matrix.mjs (which prints
// the logs in results/) and of the e2e suite in e2e/ (which checks the results against them).
//
// Every step gets a verdict on what Chrome reported, and a check of the soft-navigation heuristic's
// three conditions, measured independently of Chrome: a user interaction, a same-document URL
// change to the expected URL, and new visible content in the page after that URL change. A miss is
// only a finding when all three held; otherwise the scenario, not Chrome, is broken.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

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
    interaction: `click nav-${p}`,
    expect: expectNone ? [] : [`/scenarios/${scenario}${url.replaceAll('{page}', p)}`],
    // A control (e.g. skipLocationChange) still renders the page it was asked for.
    shows: shownFor(url.replaceAll('{page}', p)),
    timeout: timeoutMs,
  }));

/** Turns a `{ kind: 'steps' }` step from scenario.ts into one the runner runs. */
function customStep(scenario, step, timeout) {
  const testid = (id) => `[data-testid="${id}"]`;
  const [label, act, interaction] =
    'click' in step
      ? [`click ${step.click}`, (page) => page.click(testid(step.click)), `click ${step.click}`]
      : 'type' in step
        ? [`type "${step.type}"`, (page) => page.locator(testid(step.into)).pressSequentially(step.type, { delay: 80 }), 'key']
        : 'press' in step
          ? [`press ${step.press}`, (page) => page.locator(testid(step.into)).press(step.press), `key "${step.press}"`]
          : [
              `browser ${step.history}`,
              (page) => (step.history === 'back' ? page.goBack({ waitUntil: 'commit' }) : page.goForward({ waitUntil: 'commit' })),
              undefined,
            ];
  return {
    label: step.label ?? label,
    act,
    interaction,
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
      interaction: 'key',
      expect: perKey ? ['s', 'sw', 'swi'].map(url) : [url('swi')],
    },
    {
      label: 'select all, type "ti"',
      act: async (page) => {
        await page.locator(box).press('ControlOrMeta+a');
        await page.locator(box).pressSequentially('ti', { delay: 80 });
      },
      interaction: 'key',
      expect: perKey ? ['t', 'ti'].map(url) : [url('ti')],
    },
  ];
};

const pageReady = (page) =>
  page.waitForFunction(() => document.querySelector('[data-testid="page-title"]'));

/** Turns a scenario from /api/scenarios into the steps the runner runs. */
export function toRun(scenario) {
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
 * Runs in every document before the app. Records every trusted click and keystroke, so entries
 * can be matched to interactions; every URL change, so a paint Chrome reports from before the URL
 * change can be spotted; and every change to the page's content, so a step can show it rendered
 * something new on screen. It only reads the DOM, so it can't be what Chrome credits.
 */
function recordInteractions() {
  window.__interactions = [];
  window.__urlChanges = [];
  window.__domChanges = [];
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

  // The page's content: what the router renders, not the shell, the code and the previous/next
  // links below the page, or the panel that lists the navigations (it's drawn after one, so it
  // would count).
  const inPage = (el) => el?.closest('main.ui-main') && !el.closest('app-scenario-code, app-scenario-pager');
  const element = (n) => (n.nodeType === Node.ELEMENT_NODE ? n : n.parentElement);
  const hasContent = (n) =>
    n.nodeType === Node.TEXT_NODE
      ? n.data.trim() !== ''
      : n.textContent.trim() !== '' || n.matches('img, svg, canvas, video') || n.querySelector('img, svg, canvas, video') !== null;
  const onScreen = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  };
  new MutationObserver((records) => {
    const t = performance.now();
    const nodes = records
      .flatMap((r) => (r.type === 'characterData' ? [r.target] : [...r.addedNodes]))
      .filter((n) => (n.nodeType === Node.ELEMENT_NODE || n.nodeType === Node.TEXT_NODE) && inPage(element(n)));
    if (nodes.length === 0) return;
    // Measured in the next frame, once layout is done for the paint anyway.
    requestAnimationFrame(() => {
      const visible = nodes.some((n) => n.isConnected && hasContent(n) && onScreen(element(n)));
      window.__domChanges.push({ t, visible });
    });
  }).observe(document, { childList: true, subtree: true, characterData: true });
}

/**
 * How far before the URL change a reported paint may be timestamped and still belong to the
 * frame that applied it: one 60 Hz frame. A frame's paint is stamped when the frame starts, and
 * the URL change lands during it. Measured gaps split cleanly: 0–1 ms locally and up to 12 ms on
 * CI runners (view transitions), or 275 ms and more (a paint from before the navigation, e.g. a
 * debounced search).
 */
export const SAME_FRAME_MS = 16;

/** The last recorded interaction at or before `startTime`: the one Chrome most likely credited. */
const creditedTo = (interactions, startTime) =>
  interactions.filter((i) => i.t <= startTime + 1).at(-1);

/**
 * Checks the heuristic's conditions for a step that should navigate, from what the page recorded:
 * the step's interaction reached the page, the URL changed in the same document to each expected
 * URL, in order, and new content appeared on screen after each of those URL changes.
 */
function heuristics(step, { interactions, urlChanges, domChanges, sameDocument }, stepStart) {
  if (step.expect.length === 0) return undefined;
  const mine = interactions.filter((i) => i.t >= stepStart);
  const interaction = step.traversal
    ? true
    : mine.some((i) => (step.interaction === 'key' ? i.type === 'keydown' : i.what === step.interaction));
  let from = stepStart;
  const urls = [];
  for (const u of step.expect) {
    const change = urlChanges.find((c) => c.url === u && c.t >= from);
    urls.push({ url: u, t: change?.t });
    if (change) from = change.t;
  }
  const url = sameDocument && urls.every((u) => u.t !== undefined);
  const ui = urls.every((u, i) => {
    if (u.t === undefined) return false;
    const until = urls[i + 1]?.t ?? Infinity;
    return domChanges.some((d) => d.visible && d.t >= u.t && d.t <= until);
  });
  const problems = [
    !interaction && `no ${step.interaction ?? 'interaction'} reached the page`,
    !sameDocument && 'the page reloaded',
    sameDocument && !url && `no same-document URL change to ${urls.filter((u) => u.t === undefined).map((u) => u.url).join(', ')}`,
    url && !ui && 'no new content on screen after the URL change',
  ].filter(Boolean);
  return { interaction, url, ui, met: problems.length === 0, problems };
}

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
  const recorded = await page.evaluate((n) => {
    // Chrome only counts paints in the viewport, so a page that renders below the fold is a
    // problem with the scenario's layout, not a result.
    const title = document.querySelector('[data-testid="page-title"]');
    return {
      entries: window.__softNavLog.entries.slice(n),
      interactions: window.__interactions,
      urlChanges: window.__urlChanges,
      domChanges: window.__domChanges,
      sameDocument: window.__sameDocument === true,
      url: location.pathname + location.search + location.hash,
      offscreen: title ? title.getBoundingClientRect().top >= innerHeight : false,
    };
  }, before);
  const { entries, interactions, urlChanges, url, offscreen } = recorded;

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
      paintLeadMs: urlChange === undefined ? undefined : urlChange.t - paint,
    };
  });
  // Every step also checks that the page shows what the step should have led to: a scenario
  // whose page doesn't change is broken, whatever Chrome reported.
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
  // Wrong only because the paint is timestamped within a frame before the URL change: under
  // withViewTransitions() the frame that applies the URL change is stamped when it starts, and
  // whether it or the next one is reported changes from run to run.
  const race =
    verdict === 'wrong' &&
    urlsMatch &&
    reported.every((r) => r.inStep && (!r.paintBeforeUrl || r.paintLeadMs <= SAME_FRAME_MS));
  return {
    label: step.label,
    verdict,
    race,
    reported,
    navigatedTo: url,
    expected: step.expect,
    offscreen,
    want,
    shown,
    heuristics: heuristics(step, recorded, stepStart),
  };
}

/** Opens a scenario in a fresh context and runs its steps. */
export async function runScenario(browser, base, scenario, variant = '') {
  const context = await browser.newContext();
  try {
    await context.addInitScript(recordInteractions);
    const page = await context.newPage();
    await page.goto(base + scenario.start);
    await page.waitForFunction(() => window.__softNavLog !== undefined);
    const built = await page.evaluate(() => `${window.__variant}${typeof Zone === 'undefined' ? '' : ' (zone.js loaded)'}`);
    if (built.split(' ')[0] !== (variant || 'default')) throw new Error(`Expected the ${variant || 'default'} build, got ${built}`);
    await scenario.ready(page);
    await page.waitForTimeout(300);
    // Gone after a full page load, which would be a hard navigation, not a soft one.
    await page.evaluate(() => (window.__sameDocument = true));

    const results = [];
    for (const step of scenario.steps) results.push(await runStep(page, step));
    return results;
  } finally {
    await context.close();
  }
}

export const ICON = { detected: '✅', quiet: '✅', missed: '❌', stuck: '💥', broken: '💥', wrong: '⚠️ ', unexpected: '⚠️ ', offscreen: '🚫' };
/** Verdicts that mean the scenario, not Chrome, is broken: its page never showed what a step asked for. */
export const BROKEN = new Set(['stuck', 'broken', 'offscreen']);
/** Verdicts that count as passing: a soft navigation where one should be, none where none should. */
export const PASS = new Set(['detected', 'quiet']);
/** A step's verdict in the words of results/summary.json, where the expected results live. */
export const SUMMARY_VERDICT = { detected: 'pass', quiet: 'pass', missed: 'missed', stuck: 'stuck', broken: 'stuck', wrong: 'wrong', unexpected: 'wrong', offscreen: 'offscreen' };

/** One line of the matrix log for a step: what Chrome reported, or why nothing. */
export function describeStep(r) {
  const note = r.verdict === 'broken' ? `; but the page shows ${JSON.stringify(r.shown)}, expected ${JSON.stringify(r.want)}` : '';
  return describeReport(r) + note;
}

function describeReport(r) {
  if (r.offscreen) return "page rendered below the fold; fix the scenario's layout";
  if (r.reported.length)
    return r.reported
      .map(
        (e) =>
          `${e.url} ← ${e.credit}${e.inStep ? '' : ' (earlier step)'}, URL +${e.urlMs ?? '?'} ms, paint +${e.ms} ms` +
          (e.paintBeforeUrl ? ' (paint before URL change)' : ''),
      )
      .join(' | ');
  if (r.expected.length === 0) return `nothing reported, as expected for a control (at ${r.navigatedTo})`;
  if (r.verdict === 'stuck') return `never navigated: still at ${r.navigatedTo}, expected ${r.expected.join(', ')}`;
  return `nothing reported (navigated to ${r.navigatedTo}, expected ${r.expected.join(', ')})`;
}

/**
 * Starts the production server for a build, or uses BASE_URL if set. Returns its base URL and a
 * function that stops it.
 */
export async function startServer({ variant = '', port = '4317', baseUrl } = {}) {
  const base = baseUrl?.replace(/\/$/, '') ?? `http://localhost:${port}`;
  const server = baseUrl
    ? null
    : spawn(process.execPath, [`apps/web/dist${variant && `-${variant}`}/server/server.js`], {
        cwd: root,
        env: { ...process.env, PORT: port },
        stdio: 'ignore',
      });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(base)).ok) return { base, stop: () => server?.kill() };
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  server?.kill();
  throw new Error(`Server didn't start on ${base}`);
}

/** Every scenario, as /api/scenarios lists it. */
export const fetchScenarios = async (base) => (await fetch(`${base}/api/scenarios`)).json();
