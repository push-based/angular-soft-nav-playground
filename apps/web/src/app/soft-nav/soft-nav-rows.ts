/**
 * Turns what the page recorded into the rows the soft navigations panel shows: one per
 * same-document URL change, judged the way tools/runner.mjs judges a matrix step. Pure functions
 * of the recording and the time, so the verdicts can be tested without a browser.
 */

/** One `soft-navigation` performance entry, as Chrome reported it. */
export interface SoftNavEntry {
  /** The URL Chrome attributed the soft navigation to. */
  name: string;
  /** When the interaction Chrome credits started. */
  startTime: number;
  /** Every field of the entry, from `toJSON()`, so new fields show up without code changes. */
  raw: Record<string, unknown>;
}

/** A trusted pointerdown or keydown, e.g. `click “Page B”` or `key “s”`. */
export interface Interaction {
  t: number;
  what: string;
  /** For a click, when the pointer came up: the time Chrome gives the click's interaction. */
  end?: number;
}

/** A same-document change of the URL, to `url` (path, query and hash). */
export interface UrlChange {
  t: number;
  url: string;
  /** 'push', 'replace' or 'traverse', when the Navigation API says. */
  type?: string;
}

/** Everything the page recorded, all on the `performance.now()` clock. */
export interface Recording {
  /** When recording started. */
  since: number;
  interactions: Interaction[];
  urlChanges: UrlChange[];
  /** When new content appeared on screen in the scenario's page. */
  contentChanges: number[];
  entries: SoftNavEntry[];
}

/**
 * - `pass`: Chrome reported the navigation, with a paint from after the URL change.
 * - `missed`: the URL changed and new content rendered, but Chrome reported nothing.
 * - `wrong`: Chrome reported it, but with a paint from before the URL change, credited to an
 *   interaction other than the last one before the URL change, or for a URL the page never had.
 * - `quiet`: the URL changed and nothing new appeared on screen, so there was no paint to report.
 */
export type RowVerdict = 'pass' | 'missed' | 'wrong' | 'quiet';

export interface ChainStep {
  kind: 'interaction' | 'url' | 'content' | 'paint';
  label: string;
  /** Milliseconds after the row's first step. */
  at: number;
  /** A short tag after the label: 'credited', 'push', … */
  tag?: string;
  /** This step is what makes the row wrong. */
  flagged?: boolean;
}

export interface Row {
  /** Stable across redraws: the URL change's time, or the entry's for a row without one. */
  key: string;
  /** Path, query and hash. */
  url: string;
  verdict: RowVerdict;
  /** One or two sentences on what Chrome did. */
  why: string;
  /** The interaction, the URL change, the new content and Chrome's paint, in time order. */
  steps: ChainStep[];
  /** When the row's last step happened, for ordering. */
  t: number;
}

/**
 * How far before the URL change a reported paint may be stamped and still belong to the frame
 * that applied it. The same allowance as SAME_FRAME_MS in tools/runner.mjs.
 */
export const SAME_FRAME_MS = 16;
/** How long after the URL change and its last new content Chrome gets to report, before a miss. */
export const SETTLE_MS = 1200;
/** A navigation whose page keeps changing is judged after this long, whatever it's still doing. */
export const MAX_WAIT_MS = 5000;
/** Interactions listed per row before the middle ones are folded into one line. */
const MAX_INTERACTIONS = 4;

const pathOf = (name: string): string => {
  try {
    const u = new URL(name);
    return u.pathname + u.search + u.hash;
  } catch {
    return name;
  }
};

/** The paint Chrome counted for an entry. */
const paintOf = (e: SoftNavEntry): number => {
  const paint = e.raw['paintTime'];
  const duration = e.raw['duration'];
  return typeof paint === 'number' && paint > 0 ? paint : e.startTime + (typeof duration === 'number' ? duration : 0);
};

/** The last interaction at or before `t`: the one Chrome most likely credited (as in the runner). */
const lastBefore = (interactions: Interaction[], t: number): Interaction | undefined =>
  interactions.filter((i) => i.t <= t + 1).at(-1);

/**
 * The rows for a recording, oldest first. A URL change Chrome hasn't reported shows up only once
 * Chrome has had time to report it (`SETTLE_MS`); if an entry still arrives later, the row changes.
 */
export function buildRows(rec: Recording, now: number): Row[] {
  const { interactions, urlChanges, contentChanges, entries } = rec;

  // Each entry belongs to the first URL change to its URL after its interaction started.
  const entryOf = new Map<number, SoftNavEntry>();
  const loose: SoftNavEntry[] = [];
  for (const entry of entries) {
    const url = pathOf(entry.name);
    const i = urlChanges.findIndex((c, j) => !entryOf.has(j) && c.url === url && c.t >= entry.startTime - 1);
    if (i === -1) loose.push(entry);
    else entryOf.set(i, entry);
  }

  // A URL change during a navigation Chrome did report (a redirect, a second replaceState) is
  // part of that navigation, not a miss of its own: it's listed as a step of that row.
  const foldedInto = new Map<number, number>();
  urlChanges.forEach((c, i) => {
    if (entryOf.has(i)) return;
    for (const [row, entry] of entryOf) {
      if (c.t >= entry.startTime - 1 && c.t <= paintOf(entry) + SAME_FRAME_MS) foldedInto.set(i, row);
    }
  });

  const rows: Row[] = [];
  urlChanges.forEach((change, i) => {
    if (foldedInto.has(i)) return;
    const extra = urlChanges.filter((_, j) => foldedInto.get(j) === i);
    const next = urlChanges.find((c, j) => j > i && !foldedInto.has(j));
    const until = next?.t ?? Infinity;
    const content = contentChanges.filter((t) => t >= change.t - 1 && t < until);
    const trigger = lastBefore(interactions, change.t);
    const entry = entryOf.get(i);

    if (!entry) {
      const quietSince = Math.max(change.t, content.at(-1) ?? 0);
      const settled = now >= quietSince + SETTLE_MS || now >= change.t + MAX_WAIT_MS;
      if (!settled) return;
      const steps: Timed[] = [
        ...(trigger ? [step('interaction', trigger.what, trigger.t)] : []),
        step('url', 'URL changed', change.t, change.type),
        ...(content.length ? [step('content', 'New content on screen', content[0])] : []),
      ];
      const before = trigger ? `${trigger.what}, ${ms(change.t - trigger.t)} earlier` : 'an interaction: there was none before it';
      rows.push({
        key: `u${change.t}`,
        url: change.url,
        verdict: content.length ? 'missed' : 'quiet',
        why: content.length
          ? `Chrome reported nothing: it didn’t link this URL change and the new content to ${before}.`
          : `Chrome reported nothing. The URL changed${trigger ? `, ${ms(change.t - trigger.t)} after ${trigger.what},` : ''} but nothing new appeared on screen, so there was no paint to report.`,
        ...finish(steps),
      });
      return;
    }

    const paint = paintOf(entry);
    // A toolbar back or forward is no interaction with the page. Chrome still gives it an
    // interaction id, so it's told apart by time: its entry starts when no click or key did.
    const last = lastBefore(interactions, entry.startTime);
    const byBrowser =
      entry.raw['navigationType'] === 'traverse' && !(last && entry.startTime <= (last.end ?? last.t) + 1);
    const credited = byBrowser ? undefined : last;
    const earlyPaint = paint < change.t - SAME_FRAME_MS;
    const otherCredit = !byBrowser && credited !== undefined && trigger !== undefined && credited !== trigger;

    const from = Math.min(credited?.t ?? Infinity, trigger?.t ?? Infinity, entry.startTime);
    const between = byBrowser ? [] : interactions.filter((x) => x.t >= from - 1 && x.t <= change.t + 1);
    const shown =
      between.length > MAX_INTERACTIONS
        ? [between[0], { t: between[1].t, what: `${between.length - 2} more interactions` }, between.at(-1)!]
        : between;
    const steps: Timed[] = [
      ...(byBrowser ? [step('interaction', 'Browser back or forward', entry.startTime, 'credited')] : []),
      ...shown.map((x) => step('interaction', x.what, x.t, x === credited ? 'credited' : undefined, x === credited && otherCredit)),
      step('url', 'URL changed', change.t, change.type),
      ...extra.map((c) => step('url', `URL also changed, to ${c.url}`, c.t, c.type)),
      ...(content.length ? [step('content', 'New content on screen', content[0])] : []),
      step('paint', 'Paint Chrome counted', paint, undefined, earlyPaint),
    ];
    const problems = [
      earlyPaint && `The paint Chrome counted came ${ms(change.t - paint)} before the URL change.`,
      otherCredit &&
        `Chrome credited ${credited.what}, not ${trigger.what}, the last interaction before the URL change.`,
    ].filter((p): p is string => !!p);
    rows.push({
      key: `u${change.t}`,
      url: change.url,
      verdict: problems.length ? 'wrong' : 'pass',
      why: problems.length
        ? problems.join(' ')
        : `Chrome reported it${byBrowser ? ' as a traversal' : credited ? `, credited to ${credited.what}` : ''}: ${ms(paint - entry.startTime)} from the interaction to the paint.`,
      ...finish(steps),
    });
  });

  // An entry for a URL the page never changed to, or from before recording started.
  for (const entry of loose) {
    const credited = lastBefore(interactions, entry.startTime);
    const recorded = entry.startTime >= rec.since;
    rows.push({
      key: `e${entry.startTime}`,
      url: pathOf(entry.name),
      verdict: recorded ? 'wrong' : 'pass',
      why: recorded
        ? 'Chrome reported a soft navigation to a URL the page didn’t change to after that interaction.'
        : 'Chrome reported it before the panel started recording.',
      ...finish([
        ...(credited ? [step('interaction', credited.what, credited.t, 'credited')] : []),
        step('paint', 'Paint Chrome counted', paintOf(entry)),
      ]),
    });
  }

  return rows.sort((a, b) => a.t - b.t);
}

/** Rows per verdict, for the panel's header. */
export function countRows(rows: Row[]): Record<RowVerdict, number> {
  const counts: Record<RowVerdict, number> = { pass: 0, missed: 0, wrong: 0, quiet: 0 };
  for (const r of rows) counts[r.verdict]++;
  return counts;
}

type Timed = Omit<ChainStep, 'at'> & { t: number };

const step = (kind: ChainStep['kind'], label: string, t: number, tag?: string, flagged?: boolean): Timed => ({
  kind,
  label,
  t,
  ...(tag ? { tag } : {}),
  ...(flagged ? { flagged } : {}),
});

/** Steps in time order, timed from the first one. */
function finish(steps: Timed[]): Pick<Row, 'steps' | 't'> {
  const sorted = [...steps].sort((a, b) => a.t - b.t);
  const start = sorted[0].t;
  return {
    steps: sorted.map(({ t, ...s }) => ({ ...s, at: Math.round(t - start) })),
    t: sorted.at(-1)!.t,
  };
}

/** `1,520 ms`. */
export const ms = (n: number): string => `${Math.round(n).toLocaleString('en-US')} ms`;
