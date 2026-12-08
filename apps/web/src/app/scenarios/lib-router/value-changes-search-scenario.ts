import { Component, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { FormsResults } from './forms-results';

/**
 * The classic Reactive Forms type-ahead: a FormControl's valueChanges, piped through
 * debounceTime(300) and distinctUntilChanged(), calls router.navigate() with ?q=. valueChanges
 * emits in each input event's task; debounceTime's asyncScheduler then fires from a timer.
 */
@Component({
  selector: 'app-value-changes-search-scenario',
  imports: [ScenarioShell, ReactiveFormsModule, FormsResults],
  template: `
    <app-scenario-shell path="forms-value-changes-search">
      <label class="pb-field">
        <span class="pb-field-label">Search forms APIs</span>
        <input class="pb-input" data-testid="search" autocomplete="off" [formControl]="search" />
      </label>
    </app-scenario-shell>
    <app-forms-results [query]="urlQuery()" />
  `,
})
export class ValueChangesSearchScenario {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly urlQuery = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('q') ?? '')),
    { requireSync: true },
  );
  protected readonly search = new FormControl(this.urlQuery(), { nonNullable: true });

  constructor() {
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((q) => {
        void this.router.navigate([], { relativeTo: this.route, queryParams: { q: q || null } });
      });
  }
}
