import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { first, switchMap, timer } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { JOB_MS, type JobStatus, statusUrl } from './job-status';

/**
 * 5a. The click starts a poll: timer(0, 500) → GET /api/status → first(done) → navigate. The
 * navigation runs from a later tick of an interval the click created.
 */
@Component({
  selector: 'app-polling-click-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="polling-click">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="pay(page)">
          Pay, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
// #region snippet: polling-click
export class PollingClickScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected pay(page: string): void {
    const readyAt = Date.now() + JOB_MS;
    timer(0, 500) // snippet: highlight
      .pipe(
        switchMap(() => this.http.get<JobStatus>(statusUrl(readyAt))),
        first((status) => status.done),
      )
      .subscribe(() => void this.router.navigate([page], { relativeTo: this.route })); // snippet: highlight
  }
}
// #endregion
