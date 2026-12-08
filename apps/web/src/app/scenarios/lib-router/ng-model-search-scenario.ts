import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { FormsResults } from './forms-results';

/**
 * A template-driven search box: [(ngModel)] keeps the query, and (ngModelChange) calls
 * router.navigate() with ?q= on every keystroke, synchronously in the input event's task.
 */
@Component({
  selector: 'app-ng-model-search-scenario',
  imports: [ScenarioShell, FormsModule, FormsResults],
  template: `
    <app-scenario-shell path="forms-ng-model-search">
      <label class="pb-field">
        <span class="pb-field-label">Search forms APIs</span>
        <input
          class="pb-input"
          name="q"
          data-testid="search"
          autocomplete="off"
          [(ngModel)]="query"
          (ngModelChange)="onSearch($event)"
        />
      </label>
    </app-scenario-shell>
    <app-forms-results [query]="urlQuery()" />
  `,
})
export class NgModelSearchScenario {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly urlQuery = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('q') ?? '')),
    { requireSync: true },
  );
  protected readonly query = signal(this.urlQuery());

  protected onSearch(q: string): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { q: q || null } });
  }
}
