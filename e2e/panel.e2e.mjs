// The soft navigations panel (apps/web/src/app/soft-nav): that it shows a detected, a missed and a
// wrong navigation as such, and that the assumption it's built on holds in this Chrome.
//
// The panel draws its rows from a timer that starts with the page, because Chrome doesn't credit
// what such a timer writes to a later click. If that ever changes, the panel could turn a miss
// into a detection, so the last test checks it on a page of its own.
//
// Runs once per build: in the first shard, and not when E2E_FILTER narrows the run.
import { chromium } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, inject, test } from 'vitest';

const base = inject('baseUrl');
const firstShard = (process.env.E2E_SHARD ?? '1/1').startsWith('1/');

let browser;
let page;
beforeAll(async () => {
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: !process.env.HEADED });
});
afterAll(() => browser?.close());

/** Opens a scenario in a fresh context and waits for the app to record. */
async function open(path, ready = 'page-title') {
  await page?.context().close();
  page = await (await browser.newContext()).newPage();
  await page.goto(base + path);
  await page.waitForFunction(() => window.__softNavLog !== undefined);
  await page.waitForSelector(`[data-testid="${ready}"]`);
  await page.waitForTimeout(300);
}

/** The panel's rows, newest first, once one with `verdict` is there. */
async function rows(verdict) {
  await page.waitForSelector(`app-soft-nav-panel .entry[data-verdict="${verdict}"]`, { timeout: 15_000 });
  return page.evaluate(() =>
    [...document.querySelectorAll('app-soft-nav-panel .entry')].map((entry) => ({
      verdict: entry.dataset.verdict,
      url: entry.querySelector('.url').textContent,
      steps: [...entry.querySelectorAll('.chain li')].map((li) => li.dataset.kind),
      why: entry.querySelector('.why').textContent,
    })),
  );
}

describe.runIf(firstShard && !process.env.E2E_FILTER)('the soft navigations panel', () => {
  test('shows a navigation Chrome reported as detected, with its chain', async () => {
    await open('/scenarios/router-link/a');
    await page.click('[data-testid="nav-b"]');
    expect(await rows('pass')).toEqual([
      {
        verdict: 'pass',
        url: '/scenarios/router-link/b',
        steps: ['interaction', 'url', 'content', 'paint'],
        why: expect.stringContaining('credited to click “Page B”'),
      },
    ]);
  });

  test('shows a navigation Chrome did not report as missed', async () => {
    await open('/scenarios/polling-background/a');
    await page.click('[data-testid="nav-b"]');
    expect(await rows('missed')).toEqual([
      {
        verdict: 'missed',
        url: '/scenarios/polling-background/b',
        steps: ['interaction', 'url', 'content'],
        why: expect.stringContaining('Chrome reported nothing'),
      },
    ]);
  });

  test('shows a navigation reported with a paint from before the URL change as wrong', async () => {
    await open('/scenarios/search-debounced', 'search');
    await page.locator('[data-testid="search"]').pressSequentially('swi', { delay: 80 });
    const [row, ...rest] = await rows('wrong');
    expect(rest).toEqual([]);
    expect(row.url).toBe('/scenarios/search-debounced?q=swi');
    expect(row.why).toContain('before the URL change');
  });

  test('Chrome does not credit what a timer that was already running writes to a click', async () => {
    // The click changes the URL in both cases; what differs is the task that writes the DOM.
    const html = `<!doctype html><meta charset="utf-8"><body>
      <button id="existing">existing timer</button><button id="started">timer the click starts</button>
      <div id="out" style="height: 200px"></div>
      <script>
        window.reported = [];
        new PerformanceObserver((list) => window.reported.push(...list.getEntries().map((e) => new URL(e.name).pathname)))
          .observe({ type: 'soft-navigation', buffered: true });
        const write = (who) => {
          const p = document.createElement('p');
          p.textContent = 'New content, written by ' + who + ', with enough text to count as a contentful paint.';
          out.replaceChildren(p);
        };
        let pending = false;
        setInterval(() => { if (pending) { pending = false; write('a timer that was already running'); } }, 100);
        existing.onclick = () => { history.pushState({}, '', '/existing'); pending = true; };
        started.onclick = () => { history.pushState({}, '', '/started'); setTimeout(() => write('a timer the click started'), 100); };
      </script>`;
    await page?.context().close();
    page = await (await browser.newContext()).newPage();
    await page.route('http://panel-timer.test/**', (route) => route.fulfill({ contentType: 'text/html', body: html }));
    await page.goto('http://panel-timer.test/');
    await page.waitForTimeout(300);

    await page.click('#existing');
    await page.waitForFunction(() => out.textContent.includes('already running'));
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.reported), 'written by a timer that was already running').toEqual([]);

    // The control: the same page does report when the click's own timer writes the DOM.
    await page.click('#started');
    await page.waitForFunction(() => window.reported.length > 0, undefined, { timeout: 5000 });
    expect(await page.evaluate(() => window.reported)).toEqual(['/started']);
  });
});
