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

/**
 * Label, icon, a short hint and a plain sentence per verdict. Status is never shown by color
 * alone.
 */
export const VERDICTS: Record<Verdict, { label: string; icon: string; hint: string; meaning: string }> = {
  pass: {
    label: 'Detected',
    icon: '✓',
    hint: 'Chrome reported every step, credited to the right click',
    meaning: 'Chrome reported a soft navigation for every step, with the right URL, credited to that step’s click or key.',
  },
  missed: {
    label: 'Missed',
    icon: '✕',
    hint: 'the page changed, but Chrome reported nothing',
    meaning:
      'The page changed, but Chrome reported no soft navigation: it didn’t link the URL change and the new content to the click. Monitoring that relies on soft navigations won’t see these.',
  },
  wrong: {
    label: 'Wrong',
    icon: '!',
    hint: 'Chrome reported, but not right on every step',
    meaning:
      'Chrome reported something, but not what it should on every step: a wrong or extra URL, credit to an earlier click, or the paint counted before the URL changed.',
  },
  offscreen: {
    label: 'Off-screen',
    icon: '↓',
    hint: 'the page rendered below the fold, where Chrome ignores paints',
    meaning: 'The new content rendered below the fold, where Chrome ignores paints. A layout problem in the scenario, not a result.',
  },
  stuck: {
    label: 'Broken',
    icon: '⨯',
    hint: 'the page never changed in this build',
    meaning: 'The app never showed the page the step asked for in this build. A bug in the scenario, not a result.',
  },
};

/**
 * Where each build is deployed: one Worker per build (wrangler.jsonc), named after the build, so
 * the same page can be opened in another build.
 */
export function deploymentOf(build: string): string {
  return `https://angular-soft-nav-playground${build === 'default' ? '' : `-${build}`}.chris-holder.workers.dev`;
}
