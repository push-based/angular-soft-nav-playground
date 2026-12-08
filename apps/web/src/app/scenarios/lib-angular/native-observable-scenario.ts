import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ScenarioShell } from '../scenario-shell';
import { type NativeObservable, supportsWhen } from './native-observable';

/**
 * A6 and A7. The browser's own Observable instead of an Angular (click) binding: one delegated
 * subscription, `host.when('click').map(…).filter(…)`, like the explainer's "track all link
 * clicks within a container" example. A6 navigates in the subscriber; A7 first switchMaps each
 * click to a fetch() of /api/slow, like MDN's switchMap example.
 */
@Component({
  selector: 'app-native-observable-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          [attr.data-page]="page"
        >
          {{ fetchFirst ? 'Fetch, then page' : 'Page' }} {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
    @if (unsupported()) {
      <p class="text-body-sm warning">
        This browser has no EventTarget.prototype.when(), so the buttons do nothing. Use Chrome 135
        or later.
      </p>
    }
  `,
  styles: `
    .warning {
      color: var(--color-error-600);
    }
  `,
})
export class NativeObservableScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  /** From route data: 'angular-native-observable' or 'angular-native-observable-fetch'. */
  protected readonly path: string = this.route.snapshot.data['scenario'];
  protected readonly fetchFirst: boolean = this.route.snapshot.data['fetchFirst'] ?? false;
  protected readonly unsupported = signal(false);

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    // In the browser only, once the (hydrated) buttons are in the DOM.
    afterNextRender(() => {
      if (!supportsWhen(host)) {
        this.unsupported.set(true);
        return;
      }
      const controller = new AbortController();
      destroyRef.onDestroy(() => controller.abort());

      let pages: NativeObservable<string> = host
        .when('click')
        .map((event) => (event.target as Element).closest<HTMLElement>('[data-page]')?.dataset['page'])
        .filter((page): page is string => page !== undefined);

      if (this.fetchFirst) {
        pages = pages.switchMap((page) =>
          fetch('/api/slow?ms=300')
            .then((response) => response.json())
            .then(() => page),
        );
      }

      pages.subscribe(
        (page) => void this.router.navigate([page], { relativeTo: this.route }),
        { signal: controller.signal },
      );
    });
  }
}
