import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Store } from '@ngrx/store';
import { JOB_MS } from '../polling/job-status';
import { ScenarioShell } from '../scenario-shell';
import { PaymentActions } from './payment';

/**
 * 5c and 5d. The click dispatches an action; NgRx effects poll and navigate. `scenario` (route data)
 * picks whether the click starts the poll (Pay) or a poll started at app init finds it (Requested).
 */
@Component({
  selector: 'app-polling-ngrx-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="pay(page)">
          Pay, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class PollingNgrxScenario {
  /** From route data: 'polling-click-ngrx' or 'polling-background-ngrx'. */
  protected readonly path: string = inject(ActivatedRoute).snapshot.data['scenario'];
  protected readonly pages = ['a', 'b', 'c'];
  private readonly store = inject(Store);

  // #region snippet: polling-click-ngrx, polling-background-ngrx
  protected pay(page: string): void {
    const url = `/scenarios/${this.path}/${page}`;
    const readyAt = Date.now() + JOB_MS;
    this.store.dispatch( // snippet: highlight
      this.path === 'polling-click-ngrx'
        ? PaymentActions.pay({ url, readyAt })
        : PaymentActions.requested({ url, readyAt }),
    );
  }
  // #endregion
}
