import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { exhaustMap, filter, interval, map } from 'rxjs';
import { JOB_MS, type JobStatus, statusUrl } from './job-status';

interface Pending {
  url: string;
  readyAt: number;
}

/**
 * 5b. An app-wide poll, started once at bootstrap (see app.config.ts), like a notifications or
 * order-status service. A click only records what it's waiting for; the next tick of the poll
 * finds it, checks /api/status, and navigates when the job is done.
 */
@Injectable({ providedIn: 'root' })
export class BackgroundStatusPoll {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private pending: Pending | null = null;
  private started = false;

  // #region snippet: polling-background
  /** Called once, in the browser, when the app starts. */
  start(): void {
    if (this.started) return;
    this.started = true;
    interval(1000) // snippet: highlight
      .pipe(
        map(() => this.pending),
        filter((pending): pending is Pending => pending !== null),
        exhaustMap((pending) =>
          this.http.get<JobStatus>(statusUrl(pending.readyAt)).pipe(
            filter((status) => status.done),
            map(() => pending),
          ),
        ),
      )
      .subscribe((pending) => {
        if (this.pending !== pending) return;
        this.pending = null;
        void this.router.navigateByUrl(pending.url); // snippet: highlight
      });
  }

  /** What the click calls: navigate to `url` once the job it started is done. */
  navigateWhenDone(url: string): void {
    this.pending = { url, readyAt: Date.now() + JOB_MS }; // snippet: highlight
  }
  // #endregion
}
