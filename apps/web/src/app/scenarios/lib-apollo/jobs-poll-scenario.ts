import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { ScenarioShell } from '../scenario-shell';
import { JOBS, START_JOB } from './operations';

const POLL_MS = 500;

/**
 * G3 and G4. The page watches the Jobs query (watchQuery + valueChanges.subscribe). The click runs
 * the StartJob mutation and records the job; the valueChanges subscriber navigates once a poll
 * shows that job COMPLETE. `startPolling` (route data) picks who starts the poll:
 * - G3: the query fetches once on render, and the mutation's callback calls
 *   queryRef.startPolling(500); stopPolling() once the job is done.
 * - G4: the query was created with pollInterval: 500 and has polled since the page rendered.
 * Apollo Client polls with a setTimeout chain: each poll's timeout is set when the previous fetch
 * settles, so the chain descends from whoever started it.
 */
@Component({
  selector: 'app-apollo-jobs-poll-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="start(page)">
          Run job, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class ApolloJobsPollScenario {
  private readonly route = inject(ActivatedRoute);
  /** From route data: 'apollo-start-polling' or 'apollo-poll-interval'. */
  protected readonly path: string = this.route.snapshot.data['scenario'];
  private readonly startPolling: boolean = this.route.snapshot.data['startPolling'];
  protected readonly pages = ['a', 'b', 'c'];
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);

  // #region snippet: apollo-start-polling, apollo-poll-interval
  /** The job the click started, and the page to open when it's done. */
  private pending: { id: string; page: string } | null = null;

  private readonly jobsQuery = this.apollo.watchQuery({
    query: JOBS,
    pollInterval: this.startPolling ? 0 : POLL_MS, // snippet: highlight
  });

  constructor() {
    this.jobsQuery.valueChanges.pipe(takeUntilDestroyed()).subscribe(({ data }) => {
      const pending = this.pending;
      const job = pending && data?.jobs?.find((j) => j?.id === pending.id);
      if (!pending || job?.status !== 'COMPLETE') return;
      this.pending = null;
      if (this.startPolling) this.jobsQuery.stopPolling();
      void this.router.navigate([pending.page], { relativeTo: this.route }); // snippet: highlight
    });
  }

  protected start(page: string): void {
    this.apollo.mutate({ mutation: START_JOB }).subscribe(({ data }) => {
      if (!data) return;
      this.pending = { id: data.startJob.id, page };
      if (this.startPolling) this.jobsQuery.startPolling(POLL_MS); // snippet: highlight
    });
  }
  // #endregion
}
