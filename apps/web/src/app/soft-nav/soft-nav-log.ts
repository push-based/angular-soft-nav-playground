import { inject, Injectable, NgZone, signal } from '@angular/core';
import { buildRows, MAX_WAIT_MS, type Recording, type Row, type SoftNavEntry } from './soft-nav-rows';

export type { SoftNavEntry } from './soft-nav-rows';

declare global {
  interface Window {
    /** Read by scripts that drive the playground, such as Playwright. */
    __softNavLog?: { supported: boolean; entries: SoftNavEntry[] };
  }
}

/** How often the timer looks for something new to draw. */
const TICK_MS = 100;
/** Rows the panel keeps. */
const MAX_ROWS = 50;
/** URL changes kept before the oldest half is dropped, with everything recorded before them. */
const MAX_URL_CHANGES = 200;
/** Interactions kept: typing without navigating shouldn't grow the recording for ever. */
const MAX_INTERACTIONS = 2000;

/**
 * Records, in the browser, what a soft navigation is made of: trusted clicks and keys, same-document
 * URL changes, new content on screen in the scenario's page, and the `soft-navigation` entries
 * Chrome reports. The same things tools/runner.mjs records for the matrix.
 *
 * Nothing here may be the paint Chrome credits to a click, or delay one, so:
 * - The recorders only read. They never write the DOM or set a signal.
 * - Rows are handed to `draw` from a timer that starts with the page, outside Angular. Chrome
 *   doesn't link what a timer that was already running does to a later click (scenario 5b; the
 *   e2e suite checks it), and plain DOM calls from that timer never share a render with the app:
 *   a signal set here could be flushed by a render the click scheduled, and the other way round.
 */
@Injectable({ providedIn: 'root' })
export class SoftNavLog {
  /** `null` until `start()` runs; then whether this browser reports soft navigations. */
  readonly supported = signal<boolean | null>(null);

  private readonly zone = inject(NgZone);
  private started = false;
  private readonly rec: Recording = { since: 0, interactions: [], urlChanges: [], contentChanges: [], entries: [] };
  /** Something was recorded since the last draw. */
  private dirty = false;
  /** Rows can still change with time alone (a miss is only called once Chrome had time) until then. */
  private watchUntil = 0;

  /**
   * Starts recording, once, after the first render in the browser; never on the server. `draw`
   * gets the rows, oldest first, whenever they may have changed.
   */
  start(draw: (rows: Row[]) => void): void {
    if (this.started) return;
    this.started = true;

    const supported = PerformanceObserver.supportedEntryTypes.includes('soft-navigation');
    this.supported.set(supported);
    window.__softNavLog = { supported, entries: [] };
    if (!supported) return;

    this.rec.since = performance.now();
    // zone.js would run change detection after every listener and timer below.
    this.zone.runOutsideAngular(() => {
      this.recordEntries();
      this.recordInteractions();
      this.recordPointerUps();
      this.recordUrlChanges();
      this.recordContentChanges();
      setInterval(() => {
        const now = performance.now();
        if (!this.dirty && now > this.watchUntil) return;
        this.dirty = false;
        draw(buildRows(this.rec, now).slice(-MAX_ROWS));
      }, TICK_MS);
    });
  }

  /** Empties the panel. Drawn by the timer's next tick, like everything else. */
  clear(): void {
    const { rec } = this;
    rec.since = performance.now();
    rec.interactions = [];
    rec.urlChanges = [];
    rec.contentChanges = [];
    rec.entries = [];
    if (window.__softNavLog) window.__softNavLog.entries = [];
    this.dirty = true;
  }

  private touched(): void {
    this.dirty = true;
    this.watchUntil = performance.now() + MAX_WAIT_MS + 2 * TICK_MS;
  }

  private recordEntries(): void {
    new PerformanceObserver((list) => {
      const added = list.getEntries().map((entry) => ({
        name: entry.name,
        startTime: entry.startTime,
        raw: entry.toJSON() as Record<string, unknown>,
      }));
      window.__softNavLog!.entries.push(...added);
      this.rec.entries.push(...added);
      this.touched();
    }).observe({ type: 'soft-navigation', buffered: true });
  }

  private recordInteractions(): void {
    for (const type of ['pointerdown', 'keydown'] as const) {
      addEventListener(
        type,
        (e) => {
          if (!e.isTrusted) return;
          const target = e.target instanceof Element ? e.target : null;
          // The panel's own buttons aren't part of any scenario.
          if (target?.closest('app-soft-nav-panel')) return;
          const { interactions } = this.rec;
          interactions.push({
            t: e.timeStamp,
            what: e instanceof KeyboardEvent ? `key “${e.key === ' ' ? 'Space' : e.key}”` : `click ${describe(target)}`,
          });
          if (interactions.length > MAX_INTERACTIONS) interactions.splice(0, MAX_INTERACTIONS / 2);
          this.touched();
        },
        { capture: true, passive: true },
      );
    }
  }

  /** A click's interaction is timed from when the pointer comes up. */
  private recordPointerUps(): void {
    addEventListener(
      'pointerup',
      (e) => {
        const last = this.rec.interactions.at(-1);
        if (e.isTrusted && last && !last.what.startsWith('key') && last.end === undefined) last.end = e.timeStamp;
      },
      { capture: true, passive: true },
    );
  }

  private recordUrlChanges(): void {
    const path = (url: string | null | undefined) => {
      if (!url) return undefined;
      const u = new URL(url);
      return u.pathname + u.search + u.hash;
    };
    navigation.addEventListener('currententrychange', (e) => {
      const url = location.pathname + location.search + location.hash;
      // The router also replaces the current entry to update its state, without changing the URL.
      if (path(e.from.url) === url) return;
      this.rec.urlChanges.push({ t: performance.now(), url, ...(e.navigationType ? { type: e.navigationType } : {}) });
      this.trim();
      this.touched();
    });
  }

  /**
   * New content on screen in the scenario's page: what the router renders, not the shell, the
   * code and the previous/next links below the page, or this panel. Read in the next frame, once
   * layout is done for the paint anyway. The same check as tools/runner.mjs.
   */
  private recordContentChanges(): void {
    const inPage = (el: Element | null) =>
      !!el?.closest('main.ui-main') && !el.closest('app-scenario-code, app-scenario-pager');
    const element = (n: Node) => (n instanceof Element ? n : n.parentElement);
    const media = 'img, svg, canvas, video';
    const hasContent = (n: Node) =>
      n instanceof Element
        ? (n.textContent ?? '').trim() !== '' || n.matches(media) || n.querySelector(media) !== null
        : (n.nodeValue ?? '').trim() !== '';
    const onScreen = (el: Element | null) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
    };
    new MutationObserver((records) => {
      const t = performance.now();
      const nodes = records
        .flatMap((r) => (r.type === 'characterData' ? [r.target] : [...r.addedNodes]))
        .filter((n) => (n.nodeType === Node.ELEMENT_NODE || n.nodeType === Node.TEXT_NODE) && inPage(element(n)));
      if (nodes.length === 0) return;
      requestAnimationFrame(() => {
        if (!nodes.some((n) => n.isConnected && hasContent(n) && onScreen(element(n)))) return;
        this.rec.contentChanges.push(t);
        this.touched();
      });
    }).observe(document, { childList: true, subtree: true, characterData: true });
  }

  /** Drops the oldest half of a long recording, and what was recorded before it. */
  private trim(): void {
    const { rec } = this;
    if (rec.urlChanges.length <= MAX_URL_CHANGES) return;
    rec.urlChanges.splice(0, MAX_URL_CHANGES / 2);
    // Keep what led up to the oldest URL change that's left.
    const cutoff = rec.urlChanges[0].t - 30_000;
    rec.since = Math.max(rec.since, cutoff);
    rec.interactions = rec.interactions.filter((i) => i.t >= cutoff);
    rec.contentChanges = rec.contentChanges.filter((t) => t >= cutoff);
    rec.entries = rec.entries.filter((e) => e.startTime >= cutoff);
  }
}

/** What was clicked, in a few words: `“Pay, then page B”`, or `the page` for anything else. */
function describe(target: Element | null): string {
  const control = target?.closest('a, button, summary, label, input, select, textarea, [role="button"], [role="tab"]');
  if (!control) return 'the page';
  const text = (control.getAttribute('aria-label') ?? control.textContent ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return `a ${control.localName}`;
  return `“${text.length > 28 ? `${text.slice(0, 27)}…` : text}”`;
}
