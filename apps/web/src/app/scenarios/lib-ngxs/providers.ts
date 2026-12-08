import { inject, provideEnvironmentInitializer, type EnvironmentProviders, type Provider } from '@angular/core';
import { withNgxsRouterPlugin } from '@ngxs/router-plugin';
import { provideStore } from '@ngxs/store';
import { CheckoutNavigator, CheckoutState } from './checkout.state';

/**
 * Root providers for the NGXS scenarios (X1–X5). NGXS's provideStore() is a different function from
 * NgRx's provideStore() in app.config.ts; the two stores, Store classes and Actions streams are
 * separate DI tokens and don't interact.
 *
 * Side effect on every other scenario: withNgxsRouterPlugin() listens to all router events and
 * dispatches NGXS RouterRequest/RouterNavigation/RouterDataResolved/RouterNavigated actions
 * (synchronously) on every navigation in the app.
 */
export const providers: (Provider | EnvironmentProviders)[] = [
  // ngxs.io "Router" plugin, standalone setup: provideStore([...], withNgxsRouterPlugin()).
  provideStore([CheckoutState], withNgxsRouterPlugin()),
  // X4. ngxs.io "Actions Stream": inject the route handler at startup so it listens from the start.
  provideEnvironmentInitializer(() => inject(CheckoutNavigator)),
];
