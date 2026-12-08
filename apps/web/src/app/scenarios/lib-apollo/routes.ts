import type { Route, Routes } from '@angular/router';
import { RenderMode, type ServerRoute } from '@angular/ssr';
import { pages, shared } from '../scenario-routes';
import { ApolloJobsPollScenario } from './jobs-poll-scenario';
import { ApolloMutateScenario } from './mutate-scenario';
import { apolloRouteProviders } from './providers';

/**
 * Each scenario gets its own Apollo client and cache from route-level providers, so Apollo stays
 * out of the other scenarios and no cache is shared between them.
 */
const withApollo = (route: Route): Route => ({ ...route, providers: apolloRouteProviders() });

export const routes: Routes = [
  withApollo(shared('apollo-mutate', ApolloMutateScenario, pages(), { refetchQueries: false })),
  withApollo(
    shared('apollo-mutate-refetch-queries', ApolloMutateScenario, pages(), { refetchQueries: true }),
  ),
  withApollo(shared('apollo-start-polling', ApolloJobsPollScenario, pages(), { startPolling: true })),
  withApollo(shared('apollo-poll-interval', ApolloJobsPollScenario, pages(), { startPolling: false })),
];

/**
 * Render modes for this library's routes, matched before the catch-all prerender route. These
 * pages run a query as soon as they render, and /graphql doesn't exist while prerendering (and
 * would need an absolute URL on the server). The mutation-only page prerenders as usual.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'scenarios/apollo-mutate-refetch-queries/**', renderMode: RenderMode.Client },
  { path: 'scenarios/apollo-start-polling/**', renderMode: RenderMode.Client },
  { path: 'scenarios/apollo-poll-interval/**', renderMode: RenderMode.Client },
];
