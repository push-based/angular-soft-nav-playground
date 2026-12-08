import { Component, debounced, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { ApiResults } from './api-results';

/**
 * A3. The search box from the debounced() guide: (input) sets a signal, debounced(query, 300)
 * settles it, and an effect syncs the settled value to ?q=. debounced() runs its timer from its own
 * effect: each keystroke schedules change detection, the effect clears the last setTimeout and
 * starts a new one, so the timer that fires was started by the last keystroke's effect, not by the
 * keystroke itself (compare 6a, where RxJS reuses one setInterval).
 */
@Component({
  selector: 'app-debounced-search-scenario',
  imports: [ScenarioShell, ApiResults],
  template: `
    <app-scenario-shell path="angular-debounced-search">
      <label class="pb-field">
        <span class="pb-field-label">Search Angular APIs</span>
        <input
          class="pb-input"
          data-testid="search"
          autocomplete="off"
          [value]="query()"
          (input)="query.set($any($event.target).value)"
        />
      </label>
    </app-scenario-shell>
    <app-api-results [query]="urlQuery()" />
  `,
})
export class DebouncedSearchScenario {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly urlQuery = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('q') ?? '')),
    { requireSync: true },
  );
  protected readonly query = signal(this.urlQuery());
  private readonly debouncedQuery = debounced(this.query, 300);

  constructor() {
    effect(() => {
      if (this.debouncedQuery.status() !== 'resolved') return;
      const q = this.debouncedQuery.value();
      if (q === untracked(this.urlQuery)) return;
      untracked(
        () => void this.router.navigate([], { relativeTo: this.route, queryParams: { q: q || null } }),
      );
    });
  }
}
