import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, type EnvironmentProviders, type Provider } from '@angular/core';
import { InMemoryCache } from '@apollo/client';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';

/**
 * Root providers this library's scenarios need. None: each Apollo scenario route provides its own
 * client with `apolloRouteProviders()` (see routes.ts).
 */
export const providers: (Provider | EnvironmentProviders)[] = [];

/**
 * The client from the Apollo Angular get-started guide (HttpLink to /graphql, InMemoryCache), for a
 * route's `providers`. On the server it sets `ssrMode: true`, as the SSR guide recommends, which
 * also keeps Apollo Client from polling there.
 */
export const apolloRouteProviders = (): Provider[] => [
  provideApollo(() => {
    const httpLink = inject(HttpLink);
    return {
      link: httpLink.create({ uri: '/graphql' }),
      cache: new InMemoryCache(),
      ssrMode: !isPlatformBrowser(inject(PLATFORM_ID)),
    };
  }),
];
