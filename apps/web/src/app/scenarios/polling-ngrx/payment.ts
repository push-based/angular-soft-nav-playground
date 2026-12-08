import { HttpClient } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType, ROOT_EFFECTS_INIT } from '@ngrx/effects';
import { concatLatestFrom } from '@ngrx/operators';
import { createActionGroup, createFeature, createReducer, on, props, Store } from '@ngrx/store';
import { EMPTY, exhaustMap, filter, first, interval, map, switchMap, tap, timer } from 'rxjs';
import { type JobStatus, statusUrl } from '../polling/job-status';

export const PaymentActions = createActionGroup({
  source: 'Payment',
  events: {
    /** 5c: the click asks the effect to poll. */
    Pay: props<{ url: string; readyAt: number }>(),
    /** 5d: the click records a pending payment for the background poll to find. */
    Requested: props<{ url: string; readyAt: number }>(),
    Confirmed: props<{ url: string }>(),
  },
});

export const paymentFeature = createFeature({
  name: 'payment',
  reducer: createReducer(
    { pending: null as { url: string; readyAt: number } | null },
    on(PaymentActions.requested, (_, { url, readyAt }) => ({ pending: { url, readyAt } })),
    on(PaymentActions.confirmed, () => ({ pending: null })),
  ),
});

// #region snippet: polling-click-ngrx
/** 5c. The effect starts a poll for each Pay action: timer(0, 500) → status → first(done). */
export const payAndPoll = createEffect(
  (actions$ = inject(Actions), http = inject(HttpClient)) =>
    actions$.pipe(
      ofType(PaymentActions.pay),
      switchMap(({ url, readyAt }) =>
        timer(0, 500).pipe( // snippet: highlight
          switchMap(() => http.get<JobStatus>(statusUrl(readyAt))),
          first((status) => status.done),
          map(() => PaymentActions.confirmed({ url })),
        ),
      ),
    ),
  { functional: true },
);
// #endregion

// #region snippet: polling-background-ngrx
/**
 * 5d. A poll that starts with the app (ROOT_EFFECTS_INIT) and checks the store's pending payment
 * every second. Browser only: an endless interval on the server would keep SSR from finishing.
 */
export const backgroundStatusPoll = createEffect(
  (
    actions$ = inject(Actions),
    store = inject(Store),
    http = inject(HttpClient),
    platformId = inject(PLATFORM_ID),
  ) =>
    !isPlatformBrowser(platformId)
      ? EMPTY
      : actions$.pipe(
          ofType(ROOT_EFFECTS_INIT),
          switchMap(() => interval(1000)), // snippet: highlight
          concatLatestFrom(() => store.select(paymentFeature.selectPending)), // snippet: highlight
          map(([, pending]) => pending),
          filter((pending) => pending !== null),
          exhaustMap((pending) =>
            http.get<JobStatus>(statusUrl(pending.readyAt)).pipe(
              filter((status) => status.done),
              map(() => PaymentActions.confirmed({ url: pending.url })),
            ),
          ),
        ),
  { functional: true },
);
// #endregion

// #region snippet: polling-click-ngrx, polling-background-ngrx
/** Both: navigate when the payment is confirmed. */
export const navigateOnConfirmed = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(PaymentActions.confirmed),
      tap(({ url }) => void router.navigateByUrl(url)), // snippet: highlight
    ),
  { functional: true, dispatch: false },
);
// #endregion

export const paymentEffects = { payAndPoll, backgroundStatusPoll, navigateOnConfirmed };
