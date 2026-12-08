import { Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { debounce, form, FormField } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { ApiResults } from './api-results';

/**
 * A4. The search field from the Signal Forms guide: [formField] with debounce(query, 300) in the
 * schema, so the model only changes once typing pauses; an effect syncs the model to ?q=. The
 * debounce is a setTimeout per keystroke, started from the input event, and the model write runs
 * when the last one fires.
 */
@Component({
  selector: 'app-signal-forms-search-scenario',
  imports: [ScenarioShell, ApiResults, FormField],
  template: `
    <app-scenario-shell path="angular-signal-forms-search">
      <label class="pb-field">
        <span class="pb-field-label">Search Angular APIs</span>
        <input
          class="pb-input"
          data-testid="search"
          autocomplete="off"
          [formField]="searchForm.query"
        />
      </label>
    </app-scenario-shell>
    <app-api-results [query]="urlQuery()" />
  `,
})
export class SignalFormsSearchScenario {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly urlQuery = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('q') ?? '')),
    { requireSync: true },
  );
  private readonly searchModel = signal({ query: this.urlQuery() });
  protected readonly searchForm = form(this.searchModel, (schemaPath) => {
    debounce(schemaPath.query, 300);
  });

  constructor() {
    effect(() => {
      const q = this.searchForm.query().value();
      if (q === untracked(this.urlQuery)) return;
      untracked(
        () => void this.router.navigate([], { relativeTo: this.route, queryParams: { q: q || null } }),
      );
    });
  }
}
