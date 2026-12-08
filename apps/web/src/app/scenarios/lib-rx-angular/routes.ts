import type { ServerRoute } from '@angular/ssr';
import type { Routes } from '@angular/router';
import { pages } from '../scenario-routes';
import { RxActionsEffectsScenario, RxActionsOnBinderScenario } from './rx-actions-scenarios';
import { RxStateConnectHttpScenario, RxStateConnectPollScenario } from './rx-state-scenarios';

export const routes: Routes = [
  { path: 'scenarios/rx-angular-actions-effects', component: RxActionsEffectsScenario, children: pages() },
  { path: 'scenarios/rx-angular-actions-http', component: RxActionsOnBinderScenario, children: pages() },
  { path: 'scenarios/rx-angular-connect-http', component: RxStateConnectHttpScenario, children: pages() },
  { path: 'scenarios/rx-angular-connect-poll', component: RxStateConnectPollScenario, children: pages() },
];

/**
 * Render modes for this library's routes, matched before the catch-all prerender route. None
 * needed: requests start on click, and R4's poll starts in the browser only.
 */
export const serverRoutes: ServerRoute[] = [];
