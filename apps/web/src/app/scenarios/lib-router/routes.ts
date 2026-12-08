import { RenderMode, type ServerRoute } from '@angular/ssr';
import type { Routes } from '@angular/router';
import { pages, PAGES, shared } from '../scenario-routes';
import { CanDeactivateScenario } from './can-deactivate-scenario';
import { DeferPage } from './defer-page';
import { FragmentScenario } from './fragment-scenario';
import { confirmLeave, LeaveDialog } from './leave-dialog';
import { LinksScenario } from './links-scenario';
import { LoadingPage } from './loading-page';
import { LocationScenario } from './location-scenario';
import { NamedOutletScenario } from './named-outlet-scenario';
import { NavigateScenario } from './navigate-scenario';
import { NgModelSearchScenario } from './ng-model-search-scenario';
import { ParamPage } from './param-page';
import { QueryTabsScenario } from './query-tabs-scenario';
import { RadioScenario } from './radio-scenario';
import { ReactiveSubmitScenario } from './reactive-submit-scenario';
import { ScenarioPage } from '../scenario-page';
import { slowCanMatch } from './slow-can-match';
import { ValueChangesSearchScenario } from './value-changes-search-scenario';

/** A `:id` detail route the router reuses between ids, after a redirect from the bare path. */
const paramRoutes = (data: Record<string, unknown> = {}): Routes => [
  { path: '', redirectTo: PAGES[0], pathMatch: 'full' },
  { path: ':id', component: ParamPage, data },
];

/** RT11: one route per scenario with the page in a param, so a reload shows the right page. */
const locationRoute = (scenario: string, change: string): Routes => [
  { path: `scenarios/${scenario}`, redirectTo: `scenarios/${scenario}/${PAGES[0]}`, pathMatch: 'full' },
  { path: `scenarios/${scenario}/:page`, component: LocationScenario, data: { scenario, change } },
];

export const routes: Routes = [
  shared('router-navigate-by-url', NavigateScenario, pages(), { call: 'navigateByUrl' }),
  shared('router-link-button', LinksScenario, pages(), { button: true }),
  shared('router-link-keyboard', LinksScenario, pages()),
  shared('router-query-tabs', QueryTabsScenario, []),
  shared('router-query-tabs-merge', QueryTabsScenario, [], { merge: true }),
  { path: 'scenarios/router-fragment', component: FragmentScenario },
  shared('router-param-reuse', LinksScenario, paramRoutes()),
  shared('router-param-reuse-http', LinksScenario, paramRoutes({ http: true })),
  shared('router-loading-text', LinksScenario, pages((page) => ({ component: LoadingPage, data: { page } }))),
  shared(
    'router-loading-skeleton',
    LinksScenario,
    pages((page) => ({ component: LoadingPage, data: { page, skeleton: true } })),
  ),
  shared(
    'router-loading-skeleton-active',
    LinksScenario,
    pages((page) => ({ component: LoadingPage, data: { page, skeleton: true } })),
    { active: true },
  ),
  {
    path: 'scenarios/router-named-outlet',
    component: NamedOutletScenario,
    children: PAGES.map((page) => ({ path: page, outlet: 'panel', component: ScenarioPage, data: { page } })),
  },
  shared('router-redirect', LinksScenario, [...pages(), { path: 'old/:page', redirectTo: ':page' }], {
    prefix: ['old'],
  }),
  shared(
    'router-redirect-fn',
    LinksScenario,
    [
      ...pages(),
      {
        path: 'old/:page',
        redirectTo: ({ params }) => `/scenarios/router-redirect-fn/${params['page']}`,
      },
    ],
    { prefix: ['old'] },
  ),
  shared('router-load-children-can-match', LinksScenario, [
    { path: '', canMatch: [slowCanMatch], loadChildren: () => import('./lazy-children') },
  ]),
  ...locationRoute('router-location-go', 'go'),
  ...locationRoute('router-location-replace-state', 'replaceState'),
  ...locationRoute('router-history-push-state', 'pushState'),
  shared('router-replace-url', NavigateScenario, pages(), { extras: { replaceUrl: true } }),
  shared('router-skip-location-change', NavigateScenario, pages(), { extras: { skipLocationChange: true } }),
  shared('router-location-back', LinksScenario, pages(), { back: true }),
  shared('router-browser-history', LinksScenario, pages()),
  shared('router-defer-immediate', LinksScenario, pages((page) => ({ component: DeferPage, data: { page } }))),
  shared(
    'router-defer-idle',
    LinksScenario,
    pages((page) => ({ component: DeferPage, data: { page, idle: true } })),
  ),
  {
    path: 'scenarios/router-can-deactivate-dialog',
    component: CanDeactivateScenario,
    providers: [LeaveDialog],
    children: pages(() => ({ canDeactivate: [confirmLeave] })),
  },
  shared('forms-reactive-submit', ReactiveSubmitScenario, pages()),
  shared('forms-reactive-enter', ReactiveSubmitScenario, pages(), { enter: true }),
  { path: 'scenarios/forms-value-changes-search', component: ValueChangesSearchScenario },
  { path: 'scenarios/forms-ng-model-search', component: NgModelSearchScenario },
  { path: 'scenarios/forms-radio-navigate', component: RadioScenario, children: pages() },
];

/** Prerenders a route with a param once per page. */
const prerenderPages = (path: string, param: string): ServerRoute => ({
  path,
  renderMode: RenderMode.Prerender,
  getPrerenderParams: async () => PAGES.map((page) => ({ [param]: page })),
});

/**
 * Render modes for this group's routes, matched before the catch-all prerender route. The pages
 * that call /api/slow while they render (RT6b, RT7, and RT10's canMatch) render in the browser
 * only: the API doesn't exist while prerendering. Param routes (and the redirects from old/:page)
 * prerender once per page.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'scenarios/router-param-reuse-http/**', renderMode: RenderMode.Client },
  { path: 'scenarios/router-loading-text/**', renderMode: RenderMode.Client },
  { path: 'scenarios/router-loading-skeleton/**', renderMode: RenderMode.Client },
  { path: 'scenarios/router-loading-skeleton-active/**', renderMode: RenderMode.Client },
  { path: 'scenarios/router-load-children-can-match/**', renderMode: RenderMode.Client },
  // The route extractor lists the panel routes as if they were primary (/a), which don't exist.
  { path: 'scenarios/router-named-outlet/**', renderMode: RenderMode.Client },
  prerenderPages('scenarios/router-param-reuse/:id', 'id'),
  prerenderPages('scenarios/router-location-go/:page', 'page'),
  prerenderPages('scenarios/router-location-replace-state/:page', 'page'),
  prerenderPages('scenarios/router-history-push-state/:page', 'page'),
  prerenderPages('scenarios/router-redirect/old/:page', 'page'),
  prerenderPages('scenarios/router-redirect-fn/old/:page', 'page'),
];
