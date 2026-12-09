import { describe, expect, it } from 'vitest';
import { buildRows, countRows, SETTLE_MS, type Recording, type SoftNavEntry } from './soft-nav-rows';

const ORIGIN = 'http://localhost:4317';

/** A `soft-navigation` entry to `url`, credited to the interaction at `startTime`. */
const entry = (url: string, startTime: number, paintTime: number, raw: Record<string, unknown> = {}): SoftNavEntry => ({
  name: ORIGIN + url,
  startTime,
  raw: { paintTime, duration: paintTime - startTime, interactionId: 7, navigationType: 'push', ...raw },
});

const recording = (rec: Partial<Recording>): Recording => ({
  since: 0,
  interactions: [],
  urlChanges: [],
  contentChanges: [],
  entries: [],
  ...rec,
});

/** Long after everything recorded: every URL change has settled. */
const LATER = 60_000;

describe('buildRows', () => {
  it('detects a navigation Chrome reported with a paint after the URL change', () => {
    const [row, ...rest] = buildRows(
      recording({
        interactions: [{ t: 1000, what: 'click “Page B”' }],
        urlChanges: [{ t: 1305, url: '/scenarios/guard/b', type: 'push' }],
        contentChanges: [1306],
        entries: [entry('/scenarios/guard/b', 1000.4, 1316)],
      }),
      LATER,
    );
    expect(rest).toEqual([]);
    expect(row.verdict).toBe('pass');
    expect(row.url).toBe('/scenarios/guard/b');
    expect(row.steps).toEqual([
      { kind: 'interaction', label: 'click “Page B”', at: 0, tag: 'credited' },
      { kind: 'url', label: 'URL changed', at: 305, tag: 'push' },
      { kind: 'content', label: 'New content on screen', at: 306 },
      { kind: 'paint', label: 'Paint Chrome counted', at: 316 },
    ]);
    expect(row.why).toContain('credited to click “Page B”');
  });

  it('calls a URL change Chrome never reported a miss, once Chrome has had time', () => {
    const rec = recording({
      interactions: [{ t: 1000, what: 'click “Pay, then page B”' }],
      urlChanges: [{ t: 2520, url: '/scenarios/polling-background/b', type: 'push' }],
      contentChanges: [2530],
    });
    // Too early to tell: Chrome reports after the paint.
    expect(buildRows(rec, 2530 + SETTLE_MS - 1)).toEqual([]);

    const [row] = buildRows(rec, 2530 + SETTLE_MS);
    expect(row.verdict).toBe('missed');
    expect(row.steps.map((s) => [s.kind, s.at])).toEqual([
      ['interaction', 0],
      ['url', 1520],
      ['content', 1530],
    ]);
    expect(row.why).toBe('Chrome reported nothing: it didn’t link this URL change and the new content to click “Pay, then page B”, 1,520 ms earlier.');
  });

  it('turns a miss into a detection when the entry arrives late', () => {
    const rec = recording({
      interactions: [{ t: 1000, what: 'click “Page B”' }],
      urlChanges: [{ t: 1002, url: '/b' }],
      contentChanges: [1003],
    });
    expect(buildRows(rec, LATER)[0].verdict).toBe('missed');
    rec.entries.push(entry('/b', 1000, 4000));
    expect(buildRows(rec, LATER).map((r) => r.verdict)).toEqual(['pass']);
  });

  it('says there was no paint when the URL changed and nothing new appeared on screen', () => {
    const [row] = buildRows(recording({ urlChanges: [{ t: 500, url: '/a?x=1', type: 'replace' }] }), LATER);
    expect(row.verdict).toBe('quiet');
    expect(row.why).toContain('nothing new appeared on screen');
  });

  it('flags a paint from before the URL change: a debounced search', () => {
    const [row] = buildRows(
      recording({
        interactions: [
          { t: 100, what: 'key “s”' },
          { t: 180, what: 'key “w”' },
          { t: 260, what: 'key “i”' },
        ],
        urlChanges: [{ t: 575, url: '/scenarios/search-debounced?q=swi', type: 'push' }],
        contentChanges: [576],
        entries: [entry('/scenarios/search-debounced?q=swi', 100, 119)],
      }),
      LATER,
    );
    expect(row.verdict).toBe('wrong');
    expect(row.why).toContain('456 ms before the URL change');
    expect(row.why).toContain('Chrome credited key “s”, not key “i”');
    expect(row.steps.map((s) => `${s.label}${s.flagged ? ' !' : ''}`)).toEqual([
      'key “s” !',
      'Paint Chrome counted !',
      'key “w”',
      'key “i”',
      'URL changed',
      'New content on screen',
    ]);
  });

  it('allows a paint stamped within a frame before the URL change', () => {
    const [row] = buildRows(
      recording({
        interactions: [{ t: 100, what: 'key “s”' }],
        urlChanges: [{ t: 112, url: '/s?q=s' }],
        contentChanges: [112],
        entries: [entry('/s?q=s', 100, 101)],
      }),
      LATER,
    );
    expect(row.verdict).toBe('pass');
  });

  it('flags credit to an earlier interaction: a guard that waits for a dialog', () => {
    const [row] = buildRows(
      recording({
        interactions: [
          { t: 1000, what: 'click “Page B”' },
          { t: 4800, what: 'click “Leave”' },
        ],
        urlChanges: [{ t: 4848, url: '/dialog/b' }],
        contentChanges: [4850],
        entries: [entry('/dialog/b', 1000, 4878)],
      }),
      LATER,
    );
    expect(row.verdict).toBe('wrong');
    expect(row.why).toBe('Chrome credited click “Page B”, not click “Leave”, the last interaction before the URL change.');
  });

  it('credits a toolbar back or forward to the browser, not to an old click', () => {
    const [row] = buildRows(
      recording({
        interactions: [{ t: 1000, what: 'click “Page C”', end: 1090 }],
        urlChanges: [{ t: 9001, url: '/history/b', type: 'traverse' }],
        contentChanges: [9002],
        // Chrome gives a toolbar traversal an interaction id of its own.
        entries: [entry('/history/b', 9000, 9014, { interactionId: 14, navigationType: 'traverse' })],
      }),
      LATER,
    );
    expect(row.verdict).toBe('pass');
    expect(row.steps[0]).toEqual({ kind: 'interaction', label: 'Browser back or forward', at: 0, tag: 'credited' });
    expect(row.why).toContain('as a traversal');
  });

  it('credits an in-page Back button to its click', () => {
    const [row] = buildRows(
      recording({
        interactions: [{ t: 9000, what: 'click “Back”', end: 9120 }],
        urlChanges: [{ t: 9123, url: '/back/b', type: 'traverse' }],
        contentChanges: [9124],
        entries: [entry('/back/b', 9120, 9136, { navigationType: 'traverse' })],
      }),
      LATER,
    );
    expect(row.verdict).toBe('pass');
    expect(row.steps[0]).toEqual({ kind: 'interaction', label: 'click “Back”', at: 0, tag: 'credited' });
  });

  it('matches each entry to its own visit when a URL is visited twice', () => {
    const rows = buildRows(
      recording({
        interactions: [
          { t: 1000, what: 'click “B”' },
          { t: 5000, what: 'click “A”' },
          { t: 7000, what: 'click “B”' },
        ],
        // The first visit to /b came from a poll, the second from the click.
        urlChanges: [
          { t: 2500, url: '/b' },
          { t: 5002, url: '/a' },
          { t: 7002, url: '/b' },
        ],
        contentChanges: [2501, 5003, 7003],
        entries: [entry('/a', 5000, 5016), entry('/b', 7000, 7016)],
      }),
      LATER,
    );
    expect(rows.map((r) => `${r.url} ${r.verdict}`)).toEqual(['/b missed', '/a pass', '/b pass']);
    expect(countRows(rows)).toEqual({ pass: 2, missed: 1, wrong: 0, quiet: 0 });
  });

  it('lists a second URL change inside a reported navigation as a step, not as a miss', () => {
    const rows = buildRows(
      recording({
        interactions: [{ t: 1000, what: 'click “Old link”' }],
        urlChanges: [
          { t: 1002, url: '/old', type: 'push' },
          { t: 1004, url: '/new', type: 'replace' },
        ],
        contentChanges: [1005],
        entries: [entry('/old', 1000, 1016)],
      }),
      LATER,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].steps.map((s) => s.label)).toContain('URL also changed, to /new');
  });

  it('flags an entry for a URL the page never changed to, unless it predates the recording', () => {
    const rec = recording({ since: 500, entries: [entry('/x', 100, 120), entry('/y', 900, 920)] });
    expect(buildRows(rec, LATER).map((r) => `${r.url} ${r.verdict}`)).toEqual(['/x pass', '/y wrong']);
  });

  it('folds a long run of interactions into one line', () => {
    const keys = [...'abcdef'].map((k, i) => ({ t: 100 + i * 50, what: `key “${k}”` }));
    const [row] = buildRows(
      recording({ interactions: keys, urlChanges: [{ t: 700, url: '/s?q=abcdef' }], contentChanges: [701], entries: [entry('/s?q=abcdef', 100, 110)] }),
      LATER,
    );
    expect(row.steps.filter((s) => s.kind === 'interaction').map((s) => s.label)).toEqual([
      'key “a”',
      '4 more interactions',
      'key “f”',
    ]);
  });
});
