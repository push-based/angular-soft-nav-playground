import { Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QueryClient, injectMutation, injectQuery } from '@tanstack/angular-query';
import { lastValueFrom } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { TanstackApi } from './tanstack-api';

/**
 * T4a and T4b. The page polls the job list (injectQuery ['jobs'], refetchInterval 1000) from the
 * moment it renders, like a dashboard. The click starts a job (injectMutation); an effect
 * navigates once a later poll shows that job complete. `invalidate` (route data) decides whether
 * the mutation's onSuccess also invalidates ['jobs'], as in the auto-refetching example. Query
 * Core clears and recreates an observer's refetchInterval timer on every query update, so the
 * invalidation restarts the poll's interval from the click's async work.
 */
@Component({
  selector: 'app-tanstack-poll-running-scenario',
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
export class TanstackPollRunningScenario {
  private readonly route = inject(ActivatedRoute);
  /** From route data: 'tanstack-poll-running' or 'tanstack-poll-running-invalidate'. */
  protected readonly path: string = this.route.snapshot.data['scenario'];
  private readonly invalidate: boolean = this.route.snapshot.data['invalidate'];
  protected readonly pages = ['a', 'b', 'c'];
  private readonly api = inject(TanstackApi);
  private readonly queryClient = inject(QueryClient);
  private readonly router = inject(Router);

  // #region snippet: tanstack-poll-running, tanstack-poll-running-invalidate
  /** The job the click started, and the page to open when it's done. */
  private readonly pending = signal<{ id: string; page: string } | null>(null);

  readonly jobs = injectQuery(() => ({
    queryKey: ['jobs'],
    queryFn: () => lastValueFrom(this.api.getJobs()),
    refetchInterval: 1000, // snippet: highlight
  }));

  readonly startJob = injectMutation(() => ({
    mutationFn: () => lastValueFrom(this.api.startJob()),
    onSuccess: this.invalidate
      ? () => void this.queryClient.invalidateQueries({ queryKey: ['jobs'] }) // snippet: highlight
      : undefined,
  }));

  constructor() {
    effect(() => {
      const pending = this.pending();
      const job = pending && this.jobs.data()?.find((j) => j.id === pending.id);
      if (!pending || job?.status !== 'complete') return;
      this.pending.set(null);
      void this.router.navigate([pending.page], { relativeTo: this.route }); // snippet: highlight
    });
  }

  protected start(page: string): void {
    this.startJob.mutate(undefined, {
      onSuccess: (job) => this.pending.set({ id: job.id, page }),
    });
  }
  // #endregion
}
