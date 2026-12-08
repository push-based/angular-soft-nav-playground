import { Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { injectMutation, injectQuery } from '@tanstack/angular-query';
import { lastValueFrom } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { TanstackApi } from './tanstack-api';

/**
 * T3. The click starts a job (injectMutation) and stores its id in a signal. The job query reads
 * that signal: its key changes and `enabled` turns true, so it starts polling with a
 * refetchInterval function that returns false once the job is complete. An effect navigates when
 * the query's data says the job is complete.
 */
@Component({
  selector: 'app-tanstack-poll-enabled-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="tanstack-poll-enabled">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="start(page)">
          Run job, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class TanstackPollEnabledScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly api = inject(TanstackApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // #region snippet: tanstack-poll-enabled
  /** The job the click started, and the page to open when it's done. */
  private readonly pending = signal<{ id: string; page: string } | null>(null);

  readonly startJob = injectMutation(() => ({
    mutationFn: () => lastValueFrom(this.api.startJob()),
  }));

  readonly jobQuery = injectQuery(() => {
    const jobId = this.pending()?.id;
    return {
      queryKey: ['job', jobId],
      queryFn: () => lastValueFrom(this.api.getJob(jobId!)),
      // Doesn't run until the click has started a job.
      enabled: !!jobId, // snippet: highlight
      // Stop polling once the job finishes.
      refetchInterval: (query) => (query.state.data?.status === 'complete' ? false : 500), // snippet: highlight
    };
  });

  constructor() {
    effect(() => {
      const pending = this.pending();
      const job = this.jobQuery.data();
      if (!pending || job?.id !== pending.id || job.status !== 'complete') return;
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
