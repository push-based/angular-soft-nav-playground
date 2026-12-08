import type { Route, Routes } from '@angular/router';
import { RenderMode, type ServerRoute } from '@angular/ssr';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query';
import { pages, shared } from '../scenario-routes';
import { TanstackMutateAsyncScenario } from './mutate-async-scenario';
import { TanstackMutateScenario } from './mutate-scenario';
import { TanstackPollEnabledScenario } from './poll-enabled-scenario';
import { TanstackPollRunningScenario } from './poll-running-scenario';

/**
 * Each scenario gets its own QueryClient from route-level providers, so TanStack Query stays out
 * of the other scenarios and no cache is shared between them.
 */
const withQueryClient = (route: Route): Route => ({
  ...route,
  providers: [provideTanStackQuery(() => new QueryClient())],
});

export const routes: Routes = [
  withQueryClient(shared('tanstack-mutate', TanstackMutateScenario, pages())),
  withQueryClient(shared('tanstack-mutate-async', TanstackMutateAsyncScenario, pages())),
  withQueryClient(shared('tanstack-poll-enabled', TanstackPollEnabledScenario, pages())),
  withQueryClient(
    shared('tanstack-poll-running', TanstackPollRunningScenario, pages(), { invalidate: false }),
  ),
  withQueryClient(
    shared('tanstack-poll-running-invalidate', TanstackPollRunningScenario, pages(), {
      invalidate: true,
    }),
  ),
];

/**
 * Render modes for this library's routes, matched before the catch-all prerender route. These
 * pages run a query as soon as they render, and the API doesn't exist while prerendering. The
 * mutation-only page and the poll that waits for the click (`enabled: false`) prerender as usual.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'scenarios/tanstack-mutate-async/**', renderMode: RenderMode.Client },
  { path: 'scenarios/tanstack-poll-running/**', renderMode: RenderMode.Client },
  { path: 'scenarios/tanstack-poll-running-invalidate/**', renderMode: RenderMode.Client },
];
