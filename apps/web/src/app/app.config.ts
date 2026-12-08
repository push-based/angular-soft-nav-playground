import { isPlatformBrowser } from '@angular/common';
import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  inject,
  PLATFORM_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  type ApplicationConfig,
} from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideState, provideStore } from '@ngrx/store';
import { changeDetectionProviders, routerFeatures } from '../variant';
import { routes } from './app.routes';
import { providers as routerProviders } from './scenarios/lib-router/providers';
import { providers as timingProviders } from './scenarios/lib-timing/providers';
import { providers as nativeObservableProviders } from './scenarios/lib-native-observable/providers';
import { providers as angularProviders } from './scenarios/lib-angular/providers';
import { providers as apolloProviders } from './scenarios/lib-apollo/providers';
import { providers as ngrxProviders } from './scenarios/lib-ngrx/providers';
import { providers as ngxsProviders } from './scenarios/lib-ngxs/providers';
import { providers as rxAngularProviders } from './scenarios/lib-rx-angular/providers';
import { providers as tanstackQueryProviders } from './scenarios/lib-tanstack-query/providers';

import { BackgroundStatusPoll } from './scenarios/polling/background-status-poll';
import { paymentEffects, paymentFeature } from './scenarios/polling-ngrx/payment';

/** Providers shared by the browser (main.ts) and the server (main.server.ts). */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Zoneless or zone.js, and router features, per build variant (src/variant.ts).
    ...changeDetectionProviders,
    provideRouter(routes, ...routerFeatures),
    // The HTTP scenarios call /api/slow with the fetch backend. XHR is a variant still to test.
    provideHttpClient(withFetch()),
    // The browser takes over the server-rendered DOM instead of rendering it again, and replays
    // clicks that happen before it has.
    provideClientHydration(withEventReplay()),
    // Scenarios 5c and 5d. The effects are root effects, so 5d's poll starts on ROOT_EFFECTS_INIT.
    provideStore(),
    provideState(paymentFeature),
    provideEffects(paymentEffects),
    // Scenario 5b: an app-wide poll that starts with the app, in the browser only.
    provideAppInitializer(() => {
      if (isPlatformBrowser(inject(PLATFORM_ID))) inject(BackgroundStatusPoll).start();
    }),
    // Root providers of the library scenarios (scenarios/lib-*/providers.ts).
    ...routerProviders,
    ...timingProviders,
    ...nativeObservableProviders,
    ...angularProviders,
    ...apolloProviders,
    ...ngrxProviders,
    ...ngxsProviders,
    ...rxAngularProviders,
    ...tanstackQueryProviders,
  ],
};
