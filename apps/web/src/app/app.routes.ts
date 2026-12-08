import type { Route, Routes } from '@angular/router';
import { GuardScenario } from './scenarios/guard/guard-scenario';
import { slowGuard } from './scenarios/guard/slow-guard';
import { HttpThenNavigateScenario } from './scenarios/http-then-navigate/http-then-navigate-scenario';
import { LazyRouteScenario } from './scenarios/lazy-route/lazy-route-scenario';
import { NavigateCallScenario } from './scenarios/navigate-call/navigate-call-scenario';
import { ResolverScenario } from './scenarios/resolver/resolver-scenario';
import { slowResolver } from './scenarios/resolver/slow-resolver';
import { RouterLinkScenario } from './scenarios/router-link/router-link-scenario';
import { ScenarioPage } from './scenarios/scenario-page';

const PAGES = ['a', 'b', 'c'];

/**
 * The pages a scenario navigates between, eager unless a scenario says otherwise, so only the
 * thing a scenario tests differs from the baseline.
 */
const pages = (extra: (page: string) => Partial<Route> = () => ({})): Routes => [
  { path: '', redirectTo: PAGES[0], pathMatch: 'full' },
  ...PAGES.map((page) => ({ path: page, component: ScenarioPage, data: { page }, ...extra(page) })),
];

const lazyPages: Record<string, Route['loadComponent']> = {
  a: () => import('./scenarios/lazy-route/lazy-page-a'),
  b: () => import('./scenarios/lazy-route/lazy-page-b'),
  c: () => import('./scenarios/lazy-route/lazy-page-c'),
};

export const routes: Routes = [
  { path: '', loadComponent: () => import('./home').then((m) => m.Home) },
  { path: 'scenarios/router-link', component: RouterLinkScenario, children: pages() },
  {
    path: 'scenarios/lazy-route',
    component: LazyRouteScenario,
    children: pages((page) => ({ component: undefined, loadComponent: lazyPages[page] })),
  },
  { path: 'scenarios/navigate-call', component: NavigateCallScenario, children: pages() },
  { path: 'scenarios/http-then-navigate', component: HttpThenNavigateScenario, children: pages() },
  {
    path: 'scenarios/guard',
    component: GuardScenario,
    children: pages(() => ({ canActivate: [slowGuard] })),
  },
  {
    path: 'scenarios/resolver',
    component: ResolverScenario,
    children: pages(() => ({ resolve: { resolved: slowResolver } })),
  },
];
