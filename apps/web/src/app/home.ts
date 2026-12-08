import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BUILDS, CHROME_VERSION, CURRENT_BUILD, result, tally, VERDICTS, type Verdict } from './results/results';
import { SCENARIOS } from './scenarios/scenarios';

/** The dimensions the scenario matrix covers. */
const DIMENSIONS = [
  { id: 'A', title: 'Change detection', body: 'zone.js and zoneless.' },
  {
    id: 'B',
    title: 'What triggers the navigation',
    body: 'Router, signals, NgRx, NGXS, RxAngular, TanStack Query and native Observable.',
  },
  {
    id: 'C',
    title: 'Between the click and navigate()',
    body: 'Sync, microtask, timers started by the click, timers that already ran, polling, rAF and HTTP.',
  },
  {
    id: 'D',
    title: 'Router internals',
    body: 'Lazy routes, async guards and resolvers, urlUpdateStrategy and view transitions.',
  },
  {
    id: 'E',
    title: 'Rendering mode',
    body: 'CSR, SSR with hydration, event replay and incremental hydration.',
  },
];

/** Column headers for the builds, short enough for a narrow column, and shorter on phones. */
const SHORT: Record<string, [string, string]> = {
  default: ['default', 'def'],
  zone: ['zone', 'zone'],
  'eager-url': ['eager', 'eagr'],
  'view-transitions': ['vt', 'vt'],
  'platform-navigation': ['nav api', 'nav'],
};

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly chrome = CHROME_VERSION;
  protected readonly build = CURRENT_BUILD;
  protected readonly verdicts = VERDICTS;
  protected readonly legend = Object.entries(VERDICTS) as [Verdict, (typeof VERDICTS)[Verdict]][];
  protected readonly dimensions = DIMENSIONS;
  protected readonly builds = BUILDS.map((b) => ({ id: b, short: SHORT[b]?.[0] ?? b, tiny: SHORT[b]?.[1] ?? b }));

  private readonly counts = tally();
  protected readonly stats = [
    { label: 'Scenarios', value: SCENARIOS.length, verdict: null },
    { label: VERDICTS.pass.label, value: this.counts.pass, verdict: 'pass' },
    { label: VERDICTS.missed.label, value: this.counts.missed, verdict: 'missed' },
    {
      label: VERDICTS.wrong.label,
      value: this.counts.wrong + this.counts.stuck + this.counts.offscreen,
      verdict: 'wrong',
    },
  ] as const;

  /** Only show scenarios where some build didn't pass. */
  protected readonly problemsOnly = signal(false);

  private readonly rows = SCENARIOS.map((s) => {
    const cells = BUILDS.map((b) => result(s.id, b));
    return { ...s, cells, problem: cells.some((c) => c && c.verdict !== 'pass') };
  });

  /** Scenarios grouped by library, in the order each library first appears. */
  protected readonly groups = computed(() => {
    const rows = this.problemsOnly() ? this.rows.filter((r) => r.problem) : this.rows;
    return [...new Set(this.rows.map((s) => s.library))]
      .map((library) => {
        const all = this.rows.filter((s) => s.library === library);
        return {
          library,
          total: all.length,
          passing: all.filter((s) => result(s.id)?.verdict === 'pass').length,
          rows: rows.filter((s) => s.library === library),
        };
      })
      .filter((g) => g.rows.length);
  });
}
