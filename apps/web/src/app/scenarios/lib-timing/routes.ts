import type { ServerRoute } from '@angular/ssr';
import type { Routes } from '@angular/router';
import { pages, shared } from '../scenario-routes';
import { HopScenario } from './hop-scenario';
import { HOPS } from './hops';
import { OperatorScenario } from './operator-scenario';
import { PIPELINES } from './operators';

/**
 * One route per key of HOPS (P scenarios, /scenarios/async-<via>) and of PIPELINES (O scenarios,
 * /scenarios/rxjs-<via>), each a shared component configured by `via` in its route data.
 */
export const routes: Routes = [
  ...Object.keys(HOPS).map((via) => shared(`async-${via}`, HopScenario, pages(), { via })),
  ...Object.keys(PIPELINES).map((via) => shared(`rxjs-${via}`, OperatorScenario, pages(), { via })),
];

/**
 * Render modes for this group's routes, matched before the catch-all prerender route. None
 * needed: every browser-only API (timers, channels, workers, IndexedDB, schedulers) is used from
 * a click or from afterNextRender, never while rendering.
 */
export const serverRoutes: ServerRoute[] = [];
