/** How `npm run matrix` drives a scenario. */
export type ScenarioTest =
  /**
   * Opens /scenarios/<path>/a, then clicks [data-testid="nav-b"], nav-c, nav-a and nav-b. Each
   * click must lead to one soft navigation to /scenarios/<path>/<page> within `timeoutMs`
   * (default 3000).
   */
  | { kind: 'pages'; timeoutMs?: number }
  /**
   * Opens /scenarios/<path>, types "swi" into [data-testid="search"], then selects all and types
   * "ti". With `perKey`, every keystroke must navigate to ?q=<value so far>; without, each burst
   * must lead to one navigation to ?q=swi and ?q=ti.
   */
  | { kind: 'search'; perKey: boolean };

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
  /** How the matrix drives it. Defaults to `{ kind: 'pages' }`. */
  test?: ScenarioTest;
}
