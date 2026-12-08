import type { ServerRoute } from '@angular/ssr';
import type { Routes } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { pages, shared } from '../scenario-routes';
import { EffectsLoginScenario, loginEffects } from './effects-login';
import { RxMethodScenario } from './rx-method';
import { StoreEventsScenario } from './store-events';
import { StorePollScenario } from './store-poll';
import { StoreSearchScenario } from './store-search';

export const routes: Routes = [
  shared('ngrx-rx-method-call', RxMethodScenario, pages(), { input: 'value' }),
  shared('ngrx-rx-method-signal', RxMethodScenario, pages(), { input: 'signal' }),
  { path: 'scenarios/ngrx-signal-store-poll', component: StorePollScenario, children: pages() },
  { path: 'scenarios/ngrx-signal-store-search', component: StoreSearchScenario },
  { path: 'scenarios/ngrx-signal-store-events', component: StoreEventsScenario, children: pages() },
  {
    path: 'scenarios/ngrx-effects-login',
    component: EffectsLoginScenario,
    // Feature-level effects, registered when the route is first activated.
    providers: [provideEffects(loginEffects)],
    children: pages(),
  },
];

/**
 * Render modes for this library's routes, matched before the catch-all prerender route. None
 * needed: no page requests anything while rendering (the search and the poll start in the
 * browser only).
 */
export const serverRoutes: ServerRoute[] = [];
