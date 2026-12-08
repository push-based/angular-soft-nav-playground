import type { Route, Routes } from '@angular/router';
import { routes as routerRoutes } from './scenarios/lib-router/routes';
import { routes as timingRoutes } from './scenarios/lib-timing/routes';
import { routes as nativeObservableRoutes } from './scenarios/lib-native-observable/routes';
import { routes as angularRoutes } from './scenarios/lib-angular/routes';
import { routes as apolloRoutes } from './scenarios/lib-apollo/routes';
import { routes as ngrxRoutes } from './scenarios/lib-ngrx/routes';
import { routes as ngxsRoutes } from './scenarios/lib-ngxs/routes';
import { routes as rxAngularRoutes } from './scenarios/lib-rx-angular/routes';
import { routes as tanstackQueryRoutes } from './scenarios/lib-tanstack-query/routes';
import { GuardScenario } from './scenarios/guard/guard-scenario';
import { slowGuard } from './scenarios/guard/slow-guard';
import { HttpThenNavigateScenario } from './scenarios/http-then-navigate/http-then-navigate-scenario';
import { LazyRouteScenario } from './scenarios/lazy-route/lazy-route-scenario';
import { NavigateCallScenario } from './scenarios/navigate-call/navigate-call-scenario';
import { PollingBackgroundScenario } from './scenarios/polling/polling-background-scenario';
import { PollingClickScenario } from './scenarios/polling/polling-click-scenario';
import { PollingNgrxScenario } from './scenarios/polling-ngrx/polling-ngrx-scenario';
import { ResolverScenario } from './scenarios/resolver/resolver-scenario';
import { slowResolver } from './scenarios/resolver/slow-resolver';
import { RouterLinkScenario } from './scenarios/router-link/router-link-scenario';
import { pages, shared } from './scenarios/scenario-routes';
import { RafPage } from './scenarios/scheduled/raf-page';
import { RxLetPage } from './scenarios/scheduled/rx-let-page';
import { ScheduledScenario } from './scenarios/scheduled/scheduled-scenario';
import { SearchScenario } from './scenarios/search/search-scenario';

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
  { path: 'scenarios/polling-click', component: PollingClickScenario, children: pages() },
  { path: 'scenarios/polling-background', component: PollingBackgroundScenario, children: pages() },
  shared('polling-click-ngrx', PollingNgrxScenario, pages()),
  shared('polling-background-ngrx', PollingNgrxScenario, pages()),
  shared('search-debounced', SearchScenario, [], { debounceMs: 300 }),
  shared('search-every-key', SearchScenario, [], { debounceMs: 0 }),
  shared('render-raf', ScheduledScenario, pages(() => ({ component: RafPage }))),
  shared('render-rx-let', ScheduledScenario, pages(() => ({ component: RxLetPage }))),
  shared('render-rx-let-busy', ScheduledScenario, pages(() => ({ component: RxLetPage })), { busy: true }),
  ...routerRoutes,
  ...timingRoutes,
  ...nativeObservableRoutes,
  ...angularRoutes,
  ...apolloRoutes,
  ...ngrxRoutes,
  ...ngxsRoutes,
  ...rxAngularRoutes,
  ...tanstackQueryRoutes,
];
