import type { ServerRoute } from '@angular/ssr';
import type { Routes } from '@angular/router';
import { pages, shared } from '../scenario-routes';
import { NgxsPagesScenario } from './ngxs-pages-scenario';
import { NgxsSearchScenario } from './ngxs-search-scenario';

export const routes: Routes = [
  shared('ngxs-navigate', NgxsPagesScenario, pages(), { mode: 'navigate' }),
  shared('ngxs-action-http-navigate', NgxsPagesScenario, pages(), { mode: 'action-navigate' }),
  shared('ngxs-dispatch-subscribe', NgxsPagesScenario, pages(), { mode: 'dispatch-subscribe' }),
  shared('ngxs-action-successful', NgxsPagesScenario, pages(), { mode: 'action-successful' }),
  shared('ngxs-search-debounced', NgxsSearchScenario, []),
];

/**
 * Render modes for this library's routes, matched before the catch-all prerender route. None
 * needed: the HTTP requests start on click, never while rendering.
 */
export const serverRoutes: ServerRoute[] = [];
