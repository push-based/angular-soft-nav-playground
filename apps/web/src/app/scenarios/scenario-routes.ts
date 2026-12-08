import type { Route, Routes } from '@angular/router';
import { ScenarioPage } from './scenario-page';

/** The pages every page-based scenario navigates between. */
export const PAGES = ['a', 'b', 'c'];

/**
 * Child routes for /scenarios/<path>/a, /b and /c, eager ScenarioPage components unless `extra`
 * overrides something (a guard, a resolver, another component), so only the thing a scenario
 * tests differs from the baseline.
 */
export const pages = (extra: (page: string) => Partial<Route> = () => ({})): Routes => [
  { path: '', redirectTo: PAGES[0], pathMatch: 'full' },
  ...PAGES.map((page) => ({ path: page, component: ScenarioPage, data: { page }, ...extra(page) })),
];

/**
 * A scenario route whose component reads its own path (`data.scenario`) and options from route
 * data, so one component can serve several scenarios.
 */
export const shared = (
  scenario: string,
  component: Route['component'],
  children: Routes,
  data: Record<string, unknown> = {},
): Route => ({
  path: `scenarios/${scenario}`,
  component,
  data: { scenario, ...data },
  children,
});
