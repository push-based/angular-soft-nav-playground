import type { ServerRoute } from '@angular/ssr';
import type { Routes } from '@angular/router';
import { pages, shared } from '../scenario-routes';
import { DebouncedSearchScenario } from './debounced-search-scenario';
import { EffectNavigateScenario } from './effect-navigate-scenario';
import { HttpResourceScenario } from './http-resource-scenario';
import { NativeObservableScenario } from './native-observable-scenario';
import { SignalFormsSearchScenario } from './signal-forms-search-scenario';
import { SignalFormsSubmitScenario } from './signal-forms-submit-scenario';

export const routes: Routes = [
  { path: 'scenarios/angular-effect-navigate', component: EffectNavigateScenario, children: pages() },
  { path: 'scenarios/angular-http-resource', component: HttpResourceScenario, children: pages() },
  { path: 'scenarios/angular-debounced-search', component: DebouncedSearchScenario },
  { path: 'scenarios/angular-signal-forms-search', component: SignalFormsSearchScenario },
  { path: 'scenarios/angular-signal-forms-submit', component: SignalFormsSubmitScenario, children: pages() },
  shared('angular-native-observable', NativeObservableScenario, pages()),
  shared('angular-native-observable-fetch', NativeObservableScenario, pages(), { fetchFirst: true }),
];

/**
 * Render modes for this library's routes, matched before the catch-all prerender route. None
 * needed: no page here requests anything while rendering (A2's httpResource stays idle until the
 * first click), and timers and native Observables start in the browser only.
 */
export const serverRoutes: ServerRoute[] = [];
