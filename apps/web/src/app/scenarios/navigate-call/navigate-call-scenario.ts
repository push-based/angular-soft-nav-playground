import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ScenarioShell } from '../scenario-shell';

/** Buttons whose (click) handler calls router.navigate() directly. */
@Component({
  selector: 'app-navigate-call-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="navigate-call">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="go(page)"
        >
          Page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
// #region snippet: navigate-call
export class NavigateCallScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected go(page: string): void {
    void this.router.navigate([page], { relativeTo: this.route }); // snippet: highlight
  }
}
// #endregion
