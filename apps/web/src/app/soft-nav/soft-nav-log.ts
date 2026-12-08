import { Injectable, signal } from '@angular/core';

/** One `soft-navigation` performance entry, as Chrome reported it. */
export interface SoftNavEntry {
  /** The URL Chrome attributed the soft navigation to. */
  name: string;
  startTime: number;
  /** Every field of the entry, from `toJSON()`, so new fields show up without code changes. */
  raw: Record<string, unknown>;
}

declare global {
  interface Window {
    /** Read by scripts that drive the playground, such as Playwright. */
    __softNavLog?: { supported: boolean; entries: SoftNavEntry[] };
  }
}

/**
 * Records the soft navigations Chrome reports for this page. It only runs in the browser:
 * `start()` is called after the first render, never on the server.
 */
@Injectable({ providedIn: 'root' })
export class SoftNavLog {
  /** `null` until `start()` runs; then whether this browser reports soft navigations. */
  readonly supported = signal<boolean | null>(null);
  readonly entries = signal<SoftNavEntry[]>([]);

  private started = false;

  start(): void {
    if (this.started) return;
    this.started = true;

    const supported = PerformanceObserver.supportedEntryTypes.includes('soft-navigation');
    this.supported.set(supported);
    window.__softNavLog = { supported, entries: [] };
    if (!supported) return;

    new PerformanceObserver((list) => {
      const added = list.getEntries().map((entry) => ({
        name: entry.name,
        startTime: entry.startTime,
        raw: entry.toJSON() as Record<string, unknown>,
      }));
      window.__softNavLog!.entries.push(...added);
      this.entries.update((entries) => [...entries, ...added]);
    }).observe({ type: 'soft-navigation', buffered: true });
  }

  clear(): void {
    this.entries.set([]);
    if (window.__softNavLog) window.__softNavLog.entries = [];
  }
}
