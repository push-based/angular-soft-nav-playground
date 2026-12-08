import { Component, inject } from '@angular/core';
import { ScenarioShell } from '../scenario-shell';
import { BackgroundStatusPoll } from './background-status-poll';

/** 5b. The click hands its navigation to a poll that was already running. */
@Component({
  selector: 'app-polling-background-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="polling-background">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="pay(page)">
          Pay, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class PollingBackgroundScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly poll = inject(BackgroundStatusPoll);

  // #region snippet: polling-background
  protected pay(page: string): void {
    this.poll.navigateWhenDone(`/scenarios/polling-background/${page}`); // snippet: highlight
  }
  // #endregion
}
