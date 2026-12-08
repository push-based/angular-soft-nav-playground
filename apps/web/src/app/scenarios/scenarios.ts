/** Every scenario built so far, in the order they're meant to be run. */
export interface Scenario {
  /** Short label, e.g. `0` or `4a`. */
  id: string;
  /** URL segment under /scenarios. */
  path: string;
  title: string;
  /** What happens between the click and the navigation. */
  description: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: '0',
    path: 'router-link',
    title: 'Plain routerLink',
    description:
      'The baseline. A routerLink click on eager routes: the router changes the URL and renders the next page from the click itself.',
  },
  {
    id: '1',
    path: 'lazy-route',
    title: 'routerLink to lazy routes',
    description:
      'Each page is a loadComponent route with its own chunk, so a dynamic import() runs between the click and the render. The first visit to a page fetches its chunk; later visits reuse it.',
  },
  {
    id: '2',
    path: 'navigate-call',
    title: 'router.navigate() in a click handler',
    description: 'Buttons, not links. The (click) handler calls router.navigate() directly.',
  },
  {
    id: '3',
    path: 'http-then-navigate',
    title: 'Click → HTTP → navigate',
    description:
      'Like saving a form, then redirecting. The click requests /api/slow (300 ms) with HttpClient, and the subscribe callback calls router.navigate().',
  },
  {
    id: '4a',
    path: 'guard',
    title: 'Async guard with HTTP',
    description:
      'routerLink to pages behind a canActivate guard that requests /api/slow (300 ms). With the default urlUpdateStrategy, the URL changes only after the guard passes.',
  },
  {
    id: '4b',
    path: 'resolver',
    title: 'Resolver with HTTP',
    description:
      'routerLink to pages with a resolver that requests /api/slow (300 ms). The page renders with the resolved data, after the URL changes.',
  },
];

export function scenario(path: string): Scenario {
  const found = SCENARIOS.find((s) => s.path === path);
  if (!found) throw new Error(`No scenario at ${path}`);
  return found;
}
