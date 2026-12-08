import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { nativeObservable, supportsWhen, type WithWhen } from './native-observable';

const API = [
  'Observable()', 'addTeardown', 'catch', 'complete', 'drop', 'error', 'every', 'filter',
  'finally', 'find', 'first', 'flatMap', 'forEach', 'from', 'inspect', 'last', 'map', 'next',
  'reduce', 'signal', 'some', 'subscribe', 'switchMap', 'take', 'takeUntil', 'toArray', 'when',
];

/**
 * NO9 and NO16. A search box whose query lives in the URL (?q=); the results render from the URL.
 *
 * - NO9 (`mode: 'debounce'`): input.when('input').switchMap(value => new Observable(debounce 300))
 *   → navigate(). Each keystroke's input event subscribes a fresh inner Observable whose
 *   setTimeout starts in that keystroke's task; switchMap aborts the previous one, and its
 *   addTeardown() clears the previous timer. navigate() runs in the last keystroke's timer.
 * - NO16 (`mode: 'enter'`): input.when('keydown').filter(Enter) → navigate(), synchronously in
 *   the Enter keydown's dispatch.
 */
@Component({
  selector: 'app-native-search-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      <label class="pb-field">
        <span class="pb-field-label">Search the Observable API</span>
        <input #box class="pb-input" data-testid="search" autocomplete="off" [value]="query()" />
      </label>
    </app-scenario-shell>

    @if (unsupported()) {
      <p class="text-body-sm warning">This browser has no EventTarget.prototype.when().</p>
    }
    <p class="text-body-sm muted" data-testid="result-count">
      {{ results().length }} results for “{{ query() }}”
    </p>
    <ul class="results">
      @for (name of results(); track name) {
        <li class="pb-card-body"><code>{{ name }}</code></li>
      }
    </ul>
  `,
  styles: `
    .muted {
      color: var(--color-text-muted);
    }
    .warning {
      color: var(--color-error-600);
    }
    .results {
      columns: 3 12rem;
      margin: 0;
      padding-left: var(--space-5);
    }
  `,
})
export class NativeSearchScenario {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly path: string = this.route.snapshot.data['scenario'];
  private readonly mode: 'debounce' | 'enter' = this.route.snapshot.data['mode'];
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  protected readonly unsupported = signal(false);

  protected readonly query = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('q') ?? '')),
    { requireSync: true },
  );
  protected readonly results = computed(() =>
    API.filter((name) => name.toLowerCase().includes(this.query().toLowerCase())),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const input = this.box().nativeElement;
      if (!supportsWhen(input)) {
        this.unsupported.set(true);
        return;
      }
      const controller = new AbortController();
      destroyRef.onDestroy(() => controller.abort());
      const queries = this.mode === 'debounce' ? debounced(input, 300) : onEnter(input);
      queries
        .filter((q) => q !== untracked(this.query))
        .subscribe(
          (q) =>
            void this.router.navigate([], { relativeTo: this.route, queryParams: { q: q || null } }),
          { signal: controller.signal },
        );
    });
  }
}

/** NO9: the value once typing pauses for `ms`, debounced with the Observable constructor. */
function debounced(input: WithWhen & HTMLInputElement, ms: number) {
  const Observable = nativeObservable();
  return input.when('input').switchMap(
    () =>
      new Observable<string>((subscriber) => {
        const value = input.value;
        const id = setTimeout(() => {
          subscriber.next(value);
          subscriber.complete();
        }, ms);
        subscriber.addTeardown(() => clearTimeout(id));
      }),
  );
}

/** NO16: the value when Enter is pressed (not while an IME is composing). */
function onEnter(input: WithWhen & HTMLInputElement) {
  return input
    .when<KeyboardEvent>('keydown')
    .filter((event) => event.key === 'Enter' && !event.isComposing)
    .map(() => input.value);
}
