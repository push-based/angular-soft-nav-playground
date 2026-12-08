import { Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, map, type OperatorFunction, Subject } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';

const OPERATORS = [
  'auditTime', 'bufferTime', 'combineLatest', 'concatMap', 'debounceTime', 'delay',
  'distinctUntilChanged', 'exhaustMap', 'filter', 'first', 'interval', 'map', 'mergeMap',
  'observeOn', 'sampleTime', 'shareReplay', 'switchMap', 'takeUntil', 'throttleTime', 'timer',
  'windowTime', 'withLatestFrom',
];

/**
 * 6a and 6b. A search box whose query lives in the URL (?q=), like most filter and search UIs.
 * Each keystroke goes into a Subject; 6a debounces it with debounceTime(300) before calling
 * router.navigate(), 6b navigates on every keystroke. The results list renders from the URL.
 */
@Component({
  selector: 'app-search-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      <label class="pb-field">
        <span class="pb-field-label">Search RxJS operators</span>
        <input
          class="pb-input"
          data-testid="search"
          autocomplete="off"
          [value]="query()"
          (input)="typed$.next($any($event.target).value)"
        />
      </label>
    </app-scenario-shell>

    <p class="text-body-sm muted" data-testid="result-count">
      {{ results().length }} results for “{{ query() }}”
    </p>
    <ul class="results">
      @for (op of results(); track op) {
        <li class="pb-card-body"><code>{{ op }}</code></li>
      }
    </ul>
  `,
  styles: `
    .muted {
      color: var(--color-text-muted);
    }
  `,
})
export class SearchScenario {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  /** From route data: 'search-debounced' or 'search-every-key'. */
  protected readonly path: string = this.route.snapshot.data['scenario'];
  private readonly debounceMs: number = this.route.snapshot.data['debounceMs'];

  protected readonly typed$ = new Subject<string>();
  protected readonly query = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('q') ?? '')),
    { requireSync: true },
  );
  protected readonly results = computed(() =>
    OPERATORS.filter((op) => op.toLowerCase().includes(this.query().toLowerCase())),
  );

  // #region snippet: search-debounced, search-every-key
  constructor() {
    const debounce: OperatorFunction<string, string> =
      this.debounceMs > 0 ? debounceTime(this.debounceMs) : (source) => source; // snippet: highlight
    this.typed$
      .pipe(debounce, distinctUntilChanged(), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((q) => {
        void this.router.navigate([], { relativeTo: this.route, queryParams: { q: q || null } }); // snippet: highlight
      });
  }
  // #endregion
}
