/**
 * One thing the matrix does, then the URLs it expects soft navigations to, in order. URLs are
 * relative to /scenarios/<path> and include any query and hash, e.g. '/b', '?tab=b' or '#b'.
 * An empty `expect` makes the step a control: it passes only if Chrome reports nothing.
 */
export type ScenarioStep =
  | { click: string; expect: string[]; label?: string }
  /** Types `text` into [data-testid=<into>] one key at a time, 80 ms apart. */
  | { type: string; into: string; expect: string[]; label?: string }
  /** Presses one key (Playwright key name, e.g. 'Enter') in [data-testid=<into>]. */
  | { press: string; into: string; expect: string[]; label?: string }
  /** Browser back or forward, like the toolbar buttons: not an interaction with the page. */
  | { history: 'back' | 'forward'; expect: string[]; label?: string };

/** How `npm run matrix` drives a scenario. */
export type ScenarioTest =
  /**
   * Opens the page for 'a', then clicks [data-testid="nav-b"], nav-c, nav-a and nav-b. Each click
   * must lead to one soft navigation to that page's URL within `timeoutMs` (default 3000).
   * `url` is the page's URL relative to /scenarios/<path>, with `{page}` for the page: '/{page}'
   * (the default), '?tab={page}', '#{page}', …. With `expectNone`, every click is a control.
   */
  | { kind: 'pages'; timeoutMs?: number; url?: string; expectNone?: boolean }
  /**
   * Opens /scenarios/<path>, types "swi" into [data-testid="search"], then selects all and types
   * "ti". With `perKey`, every keystroke must navigate to ?q=<value so far>; without, each burst
   * must lead to one navigation to ?q=swi and ?q=ti.
   */
  | { kind: 'search'; perKey: boolean }
  /**
   * Opens /scenarios/<path><start> (default ''), waits for [data-testid=<ready>] (default
   * 'page-title') and runs the steps in order.
   */
  | { kind: 'steps'; start?: string; ready?: string; timeoutMs?: number; steps: ScenarioStep[] };

export interface Scenario {
  /** Short label, e.g. `0`, `4a` or `N3`. */
  id: string;
  /** URL segment under /scenarios. */
  path: string;
  /** The library whose pattern this is, for grouping: 'Angular Router', 'RxJS', 'NgRx', … */
  library: string;
  title: string;
  /** What happens between the click and the navigation. */
  description: string;
  /** What to do on the page. Defaults to clicking between the pages. */
  instructions?: string;
  /** Docs and source that use the same pattern, so it's clear the pattern is a real one. */
  links?: { label: string; url: string }[];
  /**
   * Its folder under apps/web/src/app/scenarios, for the link to its code on GitHub. SCENARIOS
   * sets it: the library's folder, or the scenario's path for the core scenarios.
   */
  dir?: string;
  /** How the matrix drives it. Defaults to `{ kind: 'pages' }`. */
  test?: ScenarioTest;
}
