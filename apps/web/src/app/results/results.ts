import { VARIANT } from '../../variant';
import summary from '../../../../../results/summary.json';

/**
 * The last matrix run, from results/summary.json (written by `node tools/results.mjs`). It's
 * bundled at build time, so showing it never fetches or renders anything after a click.
 */

/** How a step, or a whole scenario, came out. Same meaning as the icons in RESULTS.md. */
export type Verdict = 'pass' | 'missed' | 'wrong' | 'offscreen' | 'stuck';

export interface ScenarioResult {
  verdict: Verdict;
  ok: number;
  total: number;
  steps: Verdict[];
}

interface Summary {
  chrome: string;
  builds: string[];
  results: Record<string, Record<string, ScenarioResult>>;
}

const data = summary as Summary;

/** e.g. "Chrome 158.0.8127.108". */
export const CHROME_VERSION = data.chrome;

/** Every build the matrix ran, default first. */
export const BUILDS = data.builds;

/** The build this app is: 'default', 'zone', 'eager-url', … */
export const CURRENT_BUILD = VARIANT || 'default';

export function result(id: string, build = CURRENT_BUILD): ScenarioResult | undefined {
  return data.results[build]?.[id];
}

/** Scenario count per verdict, for one build. */
export function tally(build = CURRENT_BUILD): Record<Verdict, number> {
  const counts: Record<Verdict, number> = { pass: 0, missed: 0, wrong: 0, offscreen: 0, stuck: 0 };
  for (const r of Object.values(data.results[build] ?? {})) counts[r.verdict]++;
  return counts;
}

/** Label and icon per verdict. Status is never shown by color alone. */
export const VERDICTS: Record<Verdict, { label: string; icon: string; hint: string }> = {
  pass: { label: 'Detected', icon: '✓', hint: 'Every step reported as expected' },
  missed: { label: 'Missed', icon: '✕', hint: 'Chrome reported nothing' },
  wrong: { label: 'Wrong', icon: '!', hint: 'Reported, but the wrong URL or interaction, or only partly' },
  offscreen: { label: 'Off-screen', icon: '↓', hint: 'Content rendered below the fold' },
  stuck: { label: 'Broken', icon: '⨯', hint: 'The app never navigated in this build' },
};

/**
 * Where each build is deployed: one Worker per build (wrangler.jsonc), named after the build, so
 * the same page can be opened in another build.
 */
export function deploymentOf(build: string): string {
  return `https://angular-soft-nav-playground${build === 'default' ? '' : `-${build}`}.chris-holder.workers.dev`;
}
