import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { rxState } from '@rx-angular/state';
import { rxActions } from '@rx-angular/state/actions';
import { rxEffects } from '@rx-angular/state/effects';
import { EMPTY, exhaustMap, filter, interval, map, switchMap, withLatestFrom } from 'rxjs';
import { JOB_MS, type JobStatus, statusUrl } from '../polling/job-status';
import { ScenarioShell } from '../scenario-shell';

/** What /api/slow answers. */
interface Slow {
  servedAt: string;
}

/** A saved order, or a payment the poll waits for. */
interface Job {
  page: string;
  readyAt: number;
}

/**
 * R3. rxState() connects an HTTP source: the click dispatches `load`, and
 * connect('order', load$.pipe(switchMap(http))) writes the response into state. An rxEffects
 * effect on state.select('order') navigates, so the navigation is driven by the state change,
 * not by the request's own callback.
 */
@Component({
  selector: 'app-rx-state-connect-http-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="rx-angular-connect-http">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="actions.load(page)">
          Load, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class RxStateConnectHttpScenario {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly pages = ['a', 'b', 'c'];

  // #region snippet: rx-angular-connect-http
  protected readonly actions = rxActions<{ load: string }>();

  private readonly state = rxState<{ order: { page: string; servedAt: string } | null }>(
    ({ set, connect }) => {
      set({ order: null });
      connect(
        'order',
        this.actions.load$.pipe(
          switchMap((page) =>
            this.http.get<Slow>('/api/slow?ms=300').pipe(map(({ servedAt }) => ({ page, servedAt }))), // snippet: highlight
          ),
        ),
      );
    },
  );

  private readonly effects = rxEffects(({ register }) => {
    register(
      this.state.select('order').pipe(filter((order) => order !== null)),
      ({ page }) => void this.router.navigate([page], { relativeTo: this.route }), // snippet: highlight
    );
  });
  // #endregion
}

/**
 * R4. rxState() connects a polling source that starts with the component, like the docs'
 * connect('timer', interval(250)) and register(interval(2000), refresh). The click only connects
 * a pending payment into state; a later tick of the already-running interval reads it with
 * withLatestFrom(select('pending')), checks /api/status and writes `confirmed`, and an rxEffects
 * effect navigates. Browser only: an endless interval on the server would keep SSR from finishing.
 */
@Component({
  selector: 'app-rx-state-connect-poll-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="rx-angular-connect-poll">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="pay(page)">
          Pay, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class RxStateConnectPollScenario {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly pages = ['a', 'b', 'c'];

  // #region snippet: rx-angular-connect-poll
  protected readonly actions = rxActions<{ pay: Job }>();

  private readonly state = rxState<{ pending: Job | null; confirmed: Job | null }>(
    ({ set, connect, select }) => {
      set({ pending: null, confirmed: null });
      connect('pending', this.actions.pay$); // snippet: highlight
      connect(
        !this.isBrowser
          ? EMPTY
          : interval(1000).pipe( // snippet: highlight
              withLatestFrom(select('pending')),
              map(([, pending]) => pending),
              filter((pending) => pending !== null),
              exhaustMap((pending) =>
                this.http.get<JobStatus>(statusUrl(pending.readyAt)).pipe(
                  filter((status) => status.done),
                  map(() => ({ pending: null, confirmed: pending })),
                ),
              ),
            ),
      );
    },
  );

  private readonly effects = rxEffects(({ register }) => {
    register(
      this.state.select('confirmed').pipe(filter((job) => job !== null)),
      ({ page }) => void this.router.navigate([page], { relativeTo: this.route }), // snippet: highlight
    );
  });

  protected pay(page: string): void {
    this.actions.pay({ page, readyAt: Date.now() + JOB_MS });
  }
  // #endregion
}
