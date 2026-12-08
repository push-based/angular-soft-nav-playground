import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { exhaustMap, filter, pipe } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';

/**
 * N1 and N2. A SignalStore whose `saveThenGo` rxMethod requests /api/slow and navigates in
 * tapResponse's `next`, like the docs' "Handling API Calls" example. The chain is the same for
 * both; only what feeds it differs.
 */
export const SaveStore = signalStore(
  withState({ target: null as string | null }),
  withMethods((store, http = inject(HttpClient), router = inject(Router)) => ({
    /** N2: the click only updates state. */
    setTarget(target: string): void {
      patchState(store, { target });
    },
    // #region snippet: ngrx-rx-method-call
    saveThenGo: rxMethod<string | null>(
      pipe(
        filter((url): url is string => url !== null),
        exhaustMap((url) => // snippet: highlight
          http.get('/api/slow?ms=300').pipe(
            tapResponse({
              next: () => void router.navigateByUrl(url), // snippet: highlight
              error: console.error,
            }),
          ),
        ),
      ),
    ),
    // #endregion
  })),
);

/**
 * N1 calls the rxMethod with a static value from the click handler. N2 calls it once, in the
 * constructor, with the store's `target` signal, and the click only patches `target`: rxMethod
 * watches the signal with an Angular effect(), so the chain runs when that effect does.
 */
@Component({
  selector: 'app-ngrx-rx-method-scenario',
  imports: [ScenarioShell],
  providers: [SaveStore],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="save(page)"
        >
          Save, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class RxMethodScenario {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  /** From route data: 'ngrx-rx-method-call' or 'ngrx-rx-method-signal'. */
  protected readonly path: string = this.data['scenario'];
  private readonly input: 'value' | 'signal' = this.data['input'];
  protected readonly pages = ['a', 'b', 'c'];
  private readonly store = inject(SaveStore);

  constructor() {
    if (this.input === 'signal') this.store.saveThenGo(this.store.target);
  }

  // #region snippet: ngrx-rx-method-call
  protected save(page: string): void {
    const url = `/scenarios/${this.path}/${page}`;
    if (this.input === 'signal') this.store.setTarget(url);
    else this.store.saveThenGo(url); // snippet: highlight
  }
  // #endregion
}
