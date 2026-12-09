import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AWAITED, KEEPS, LOSES, TOUR, type Claim } from './findings';
import {
  BUILDS,
  CHROME_VERSION,
  CURRENT_BUILD,
  deploymentOf,
  result,
  tally,
  VERDICTS,
  type Verdict,
} from './results/results';
import { SCENARIOS } from './scenarios/scenarios';

const BY_ID = new Map(SCENARIOS.map((s) => [s.id, s]));

/** A link to a scenario, with its result in this build. */
function chip(id: string) {
  const s = BY_ID.get(id)!;
  const verdict = result(id)?.verdict ?? null;
  return {
    id,
    link: `/scenarios/${s.path}`,
    verdict,
    /** For the tooltip: `Polling that was already running — Missed`. */
    title: s.title + (verdict ? ` — ${VERDICTS[verdict].label}` : ''),
    icon: verdict ? VERDICTS[verdict].icon : '–',
  };
}

/**
 * A link to the scenario a tour step is about. Where this build's result isn't the one the step
 * describes, the link opens the build it's from: each build is its own deployment.
 */
function tourChip(claim: Claim) {
  const build = claim.build ?? 'default';
  const here = result(claim.id)?.verdict === claim.verdict;
  const base = chip(claim.id);
  return {
    ...base,
    verdict: claim.verdict,
    icon: VERDICTS[claim.verdict].icon,
    /** `Missed`, or `Missed in the zone build ↗` for a link to another build. */
    what: VERDICTS[claim.verdict].label + (here ? '' : ` in the ${build} build ↗`),
    href: here ? null : deploymentOf(build) + base.link,
  };
}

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
  imports: [NgTemplateOutlet, RouterLink],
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

  protected readonly tour = TOUR.map((step) => ({ ...step, chips: step.claims.map(tourChip) }));
  protected readonly keeps = KEEPS.map((item) => ({ label: item.label, chips: item.ids.map(chip) }));
  protected readonly loses = LOSES.map((item) => ({ label: item.label, chips: item.ids.map(chip) }));
  protected readonly awaited = AWAITED.map((a) => chip(a.id));
  /** One mark per scenario, grouped by library, in the order each library first appears. */
  protected readonly map = [...new Set(SCENARIOS.map((s) => s.library))].map((library) => ({
    library,
    chips: SCENARIOS.filter((s) => s.library === library).map((s) => chip(s.id)),
  }));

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
