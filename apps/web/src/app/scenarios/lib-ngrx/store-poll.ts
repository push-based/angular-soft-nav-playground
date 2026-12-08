import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { exhaustMap, filter, interval, map, pipe } from 'rxjs';
import { JOB_MS, type JobStatus, statusUrl } from '../polling/job-status';
import { ScenarioShell } from '../scenario-shell';

interface Pending {
  url: string;
  readyAt: number;
}

/**
 * N3. A SignalStore that starts polling in withHooks({ onInit }) by feeding its `checkStatus`
 * rxMethod an interval(1000), as the docs show for each of the two. Every tick reads the pending
 * payment, if any, from state, checks /api/status and navigates once it's done.
 */
export const PaymentStatusStore = signalStore(
  withState({ pending: null as Pending | null }),
  withMethods((store, http = inject(HttpClient), router = inject(Router)) => ({
    request(pending: Pending): void {
      patchState(store, { pending });
    },
    // #region snippet: ngrx-signal-store-poll
    checkStatus: rxMethod<number>(
      pipe(
        map(() => store.pending()),
        filter((pending): pending is Pending => pending !== null),
        exhaustMap((pending) =>
          http.get<JobStatus>(statusUrl(pending.readyAt)).pipe(
            tapResponse({
              next: (status) => {
                if (!status.done) return;
                patchState(store, { pending: null });
                void router.navigateByUrl(pending.url); // snippet: highlight
              },
              error: console.error,
            }),
          ),
        ),
      ),
    ),
  })),
  withHooks({
    onInit(store) {
      // Browser only: an endless interval on the server would keep SSR from finishing.
      if (isPlatformBrowser(inject(PLATFORM_ID))) store.checkStatus(interval(1000)); // snippet: highlight
    },
  }),
    // #endregion
);

/**
 * The store is provided by the scenario component, so the poll starts when the scenario opens,
 * before any click. The click only records the pending payment.
 */
@Component({
  selector: 'app-ngrx-store-poll-scenario',
  imports: [ScenarioShell],
  providers: [PaymentStatusStore],
  template: `
    <app-scenario-shell path="ngrx-signal-store-poll">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="pay(page)"
        >
          Pay, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class StorePollScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly store = inject(PaymentStatusStore);

  // #region snippet: ngrx-signal-store-poll
  protected pay(page: string): void {
    this.store.request({ // snippet: highlight
      url: `/scenarios/ngrx-signal-store-poll/${page}`,
      readyAt: Date.now() + JOB_MS,
    });
  }
  // #endregion
}
