import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Navigate } from '@ngxs/router-plugin';
import { Actions, ofActionDispatched, Store } from '@ngxs/store';
import { debounceTime, map } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';

const OPERATORS = [
  'auditTime', 'bufferTime', 'combineLatest', 'concatMap', 'debounceTime', 'delay',
  'distinctUntilChanged', 'exhaustMap', 'filter', 'first', 'interval', 'map', 'mergeMap',
  'observeOn', 'sampleTime', 'shareReplay', 'switchMap', 'takeUntil', 'throttleTime', 'timer',
  'windowTime', 'withLatestFrom',
];

/**
 * As in ngxs.io "Debouncing Actions", the action is defined next to the component and has no
 * handler: it only exists to be debounced on the Actions stream.
 */
class SearchOperators {
  static readonly type = '[Operators] Search';
  constructor(public readonly title: string) {}
}

/**
 * X5. ngxs.io "Debouncing Actions": every keystroke dispatches SearchOperators; the component
 * listens with ofActionDispatched → map → debounceTime → takeUntilDestroyed and dispatches the
 * next action. Here that action is the router plugin's Navigate to ?q=, so the query lives in the
 * URL and the results render from it, like scenario 6a.
 */
@Component({
  selector: 'app-ngxs-search-scenario',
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
          (input)="search($any($event.target).value)"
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
    .results {
      columns: 3 12rem;
      margin: 0;
      padding-left: var(--space-5);
    }
  `,
})
export class NgxsSearchScenario {
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(Store);
  protected readonly path: string = this.route.snapshot.data['scenario'];

  protected readonly query = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('q') ?? '')),
    { requireSync: true },
  );
  protected readonly results = computed(() =>
    OPERATORS.filter((op) => op.toLowerCase().includes(this.query().toLowerCase())),
  );

  constructor() {
    inject(Actions)
      .pipe(
        ofActionDispatched(SearchOperators),
        map((action: SearchOperators) => action.title),
        debounceTime(300),
        takeUntilDestroyed(),
      )
      .subscribe((title) => {
        this.store.dispatch(new Navigate([], { q: title || null }, { relativeTo: this.route }));
      });
  }

  protected search(title: string): void {
    this.store.dispatch(new SearchOperators(title));
  }
}
