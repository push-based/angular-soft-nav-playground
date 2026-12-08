import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ScenarioShell } from '../scenario-shell';

/**
 * Like saving a form, then redirecting: the click requests /api/slow, and the subscribe callback
 * navigates. Nothing on the page changes while the request is in flight, so the only DOM change
 * is the next page.
 */
@Component({
  selector: 'app-http-then-navigate-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="http-then-navigate">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="saveThenGo(page)"
        >
          Save, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
// #region snippet: http-then-navigate
export class HttpThenNavigateScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected saveThenGo(page: string): void {
    this.http.get('/api/slow?ms=300').subscribe(() => { // snippet: highlight
      void this.router.navigate([page], { relativeTo: this.route }); // snippet: highlight
    });
  }
}
// #endregion
