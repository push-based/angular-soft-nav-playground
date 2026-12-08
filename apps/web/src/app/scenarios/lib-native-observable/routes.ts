import { RenderMode, type ServerRoute } from '@angular/ssr';
import type { Routes } from '@angular/router';
import { pages, shared } from '../scenario-routes';
import { NativeFormScenario } from './native-form-scenario';
import { NativeNavigationApiScenario } from './native-navigation-api-scenario';
import { NativePagesScenario } from './native-pages-scenario';
import { NativeSearchScenario } from './native-search-scenario';
import * as p from './pipelines';

/** A NativePagesScenario route: `pipeline` wires the buttons, `label` names them. */
const native = (path: string, pipeline: p.Pipeline, data: Record<string, unknown> = {}) =>
  shared(path, NativePagesScenario, pages(), { pipeline, ...data });

export const routes: Routes = [
  native('native-when-click', p.whenClick),
  native('native-switch-map', p.switchMapFetch, { label: 'Fetch, then page' }),
  native('native-flat-map', p.flatMapFetch, { label: 'Save, then page' }),
  native('native-take-until-catch', p.takeUntilCatchFinally, { label: 'Load, then page' }),
  native('native-drop-take', p.dropTakeConfirm, { label: 'Open page' }),
  native('native-first-loop', p.firstLoop),
  native('native-find-loop', p.findLoop),
  native('native-for-each', p.forEachClick),
  shared('native-debounce', NativeSearchScenario, [], { mode: 'debounce' }),
  native('native-polling-click', p.pollingClick, { label: 'Pay, then page' }),
  native('native-polling-background', p.pollingBackground, { label: 'Pay, then page' }),
  native('native-from-promise', p.fromPromise),
  native('native-from-stream', p.fromStream, { label: 'Stream, then page' }),
  { path: 'scenarios/native-from-iterable', component: NativeFormScenario, children: pages() },
  native('native-document-when', p.documentWhen),
  shared('native-keydown-enter', NativeSearchScenario, [], { mode: 'enter' }),
  native('native-capture', p.captureClick, { stopPropagation: true }),
  native('native-rxjs-interop', p.rxjsInterop, { label: 'Fetch, then page' }),
  {
    path: 'scenarios/native-navigation-api',
    component: NativeNavigationApiScenario,
    // Componentless children, so the router matches the URLs the Navigation API handler commits
    // (on reload and back/forward) without rendering anything itself.
    children: [
      { path: '', redirectTo: 'a', pathMatch: 'full' },
      { path: ':page', children: [] },
    ],
  },
];

/**
 * Render modes for this group's routes, matched before the catch-all prerender route. Every
 * Observable starts in the browser only (afterNextRender), so the pages prerender, except NO19,
 * whose `:page` param has no prerender params.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'scenarios/native-navigation-api/**', renderMode: RenderMode.Client },
];
