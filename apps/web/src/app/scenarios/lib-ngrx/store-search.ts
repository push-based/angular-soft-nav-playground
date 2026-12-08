import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { debounceTime, distinctUntilChanged, pipe, switchMap, tap } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';

/**
 * N4. The docs' BookSearchStore: `updateQuery` patches the query, and `loadByQuery`, an rxMethod
 * fed by the query signal, runs debounceTime(300) → distinctUntilChanged() → switchMap(search).
 * The one addition is the URL sync a real search page has: after the debounce, the store writes
 * the query to ?q= with router.navigate().
 */
export const ApiSearchStore = signalStore(
  withState({ query: '', searched: '', results: [] as string[] }),
  withMethods(
    (
      store,
      http = inject(HttpClient),
      router = inject(Router),
      route = inject(ActivatedRoute),
    ) => ({
      updateQuery(query: string): void {
        patchState(store, { query });
      },
      loadByQuery: rxMethod<string>(
        pipe(
          debounceTime(300),
          distinctUntilChanged(),
          tap((query) => {
            patchState(store, { searched: query });
            void router.navigate([], { relativeTo: route, queryParams: { q: query || null } });
          }),
          switchMap((query) =>
            http.get<string[]>(`/api/ngrx/search?q=${encodeURIComponent(query)}`).pipe(
              tapResponse({
                next: (results) => patchState(store, { results }),
                error: console.error,
              }),
            ),
          ),
        ),
      ),
    }),
  ),
);

/** The search page: the input writes to the store; the results render from the store. */
@Component({
  selector: 'app-ngrx-store-search-scenario',
  imports: [ScenarioShell],
  providers: [ApiSearchStore],
  template: `
    <app-scenario-shell path="ngrx-signal-store-search">
      <label class="pb-field">
        <span class="pb-field-label">Search NgRx APIs</span>
        <input
          class="pb-input"
          data-testid="search"
          autocomplete="off"
          [value]="store.query()"
          (input)="store.updateQuery($any($event.target).value)"
        />
      </label>
    </app-scenario-shell>

    <p class="text-body-sm muted" data-testid="result-count">
      {{ store.results().length }} results for “{{ store.searched() }}”
    </p>
    <ul class="results">
      @for (api of store.results(); track api) {
        <li class="pb-card-body"><code>{{ api }}</code></li>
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
export class StoreSearchScenario {
  protected readonly store = inject(ApiSearchStore);

  constructor() {
    this.store.updateQuery(inject(ActivatedRoute).snapshot.queryParamMap.get('q') ?? '');
    // Browser only: the search requests /api/ngrx/search, which prerendering can't reach.
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      // 👇 As in the docs: re-search whenever the query signal changes.
      this.store.loadByQuery(this.store.query);
    }
  }
}
