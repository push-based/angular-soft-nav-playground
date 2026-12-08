import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { signalStore, type, withState } from '@ngrx/signals';
import { eventGroup, Events, injectDispatch, on, withEventHandlers, withReducer } from '@ngrx/signals/events';
import { mapResponse } from '@ngrx/operators';
import { exhaustMap, tap } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';

export const savePageEvents = eventGroup({
  source: 'Save Page',
  events: {
    saveClicked: type<string>(),
  },
});

export const saveApiEvents = eventGroup({
  source: 'Save API',
  events: {
    savedSuccess: type<string>(),
    savedFailure: type<string>(),
  },
});

/**
 * N5. The SignalStore Events plugin, as its docs lay it out: a reducer for state, one event
 * handler that calls the API and maps the response to a success or failure event (dispatched
 * automatically), and another that reacts to the success event, here by navigating.
 */
export const SaveEventsStore = signalStore(
  withState({ saving: false }),
  withReducer(
    on(savePageEvents.saveClicked, () => ({ saving: true })),
    on(saveApiEvents.savedSuccess, saveApiEvents.savedFailure, () => ({ saving: false })),
  ),
  withEventHandlers(
    (_store, events = inject(Events), http = inject(HttpClient), router = inject(Router)) => ({
      save$: events.on(savePageEvents.saveClicked).pipe(
        exhaustMap(({ payload: url }) =>
          http.get('/api/slow?ms=300').pipe(
            mapResponse({
              next: () => saveApiEvents.savedSuccess(url),
              error: (error: { message: string }) => saveApiEvents.savedFailure(error.message),
            }),
          ),
        ),
      ),
      navigateOnSaved$: events
        .on(saveApiEvents.savedSuccess)
        .pipe(tap(({ payload: url }) => void router.navigateByUrl(url))),
    }),
  ),
);

/**
 * The click dispatches saveClicked with injectDispatch. The store's `saving` flag isn't rendered,
 * so, as in scenario 3, the only DOM change is the next page.
 */
@Component({
  selector: 'app-ngrx-events-scenario',
  imports: [ScenarioShell],
  providers: [SaveEventsStore],
  template: `
    <app-scenario-shell path="ngrx-signal-store-events">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="dispatch.saveClicked('/scenarios/ngrx-signal-store-events/' + page)"
        >
          Save, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class StoreEventsScenario {
  protected readonly pages = ['a', 'b', 'c'];
  protected readonly dispatch = injectDispatch(savePageEvents);
  /** Injected so the store, and with it its event handlers, exists. */
  protected readonly store = inject(SaveEventsStore);
}
