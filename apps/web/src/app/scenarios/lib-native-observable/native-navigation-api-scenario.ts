import { afterNextRender, Component, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PageCard } from '../page-card';
import { ScenarioShell } from '../scenario-shell';
import { isPage, supportsWhen } from './native-observable';

const BASE = '/scenarios/native-navigation-api/';

/** The page a URL under this scenario names, e.g. 'b' for …/native-navigation-api/b. */
const pageIn = (url: string): string | undefined => {
  const { pathname } = new URL(url, 'http://x');
  const page = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : '';
  return ['a', 'b', 'c'].includes(page) ? page : undefined;
};

/**
 * NO19 (experimental). No Angular router push: the page links are plain `<a href>`, and
 * navigation.when('navigate') intercepts the ones inside this scenario with
 * event.intercept({ handler }), the Navigation API's own SPA routing. The browser commits the URL
 * synchronously in the click's dispatch; the handler sets a signal and the page renders from it.
 * The Angular route has a componentless `:page` child, so the router still matches these URLs
 * (reload, back/forward) without rendering anything itself, and every other navigation is
 * left to it.
 */
@Component({
  selector: 'app-native-navigation-api-scenario',
  imports: [ScenarioShell, PageCard],
  template: `
    <app-scenario-shell path="native-navigation-api">
      @for (page of pages; track page) {
        <a
          class="pb-btn pb-btn-ghost"
          [class.active]="current() === page"
          [href]="base + page"
          [attr.data-testid]="'nav-' + page"
          >Page {{ page.toUpperCase() }}</a
        >
      }
    </app-scenario-shell>
    @if (unsupported()) {
      <p class="text-body-sm warning">This browser has no Navigation API with when().</p>
    }
    @if (current(); as page) {
      <app-page-card [page]="page" />
    }
  `,
  styles: `
    .active {
      --btn-bg: var(--color-primary-100);
      --btn-color: var(--color-primary-700);
    }
    .warning {
      color: var(--color-error-600);
    }
  `,
})
export class NativeNavigationApiScenario {
  protected readonly pages = ['a', 'b', 'c'];
  protected readonly base = BASE;
  protected readonly unsupported = signal(false);
  /** The page shown, from the router's URL on the first render, then from intercepted navigations. */
  protected readonly current = signal(pageIn(inject(Router).url) ?? 'a');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const navigation = (globalThis as { navigation?: Navigation }).navigation;
      if (!navigation || !supportsWhen(navigation)) {
        this.unsupported.set(true);
        return;
      }
      const controller = new AbortController();
      destroyRef.onDestroy(() => controller.abort());
      navigation
        .when<NavigateEvent>('navigate')
        .filter((event) => event.canIntercept && !event.hashChange && event.downloadRequest === null)
        .map((event) => ({ event, page: pageIn(event.destination.url) }))
        .filter((nav): nav is { event: NavigateEvent; page: string } => isPage(nav.page))
        .subscribe(
          ({ event, page }) =>
            event.intercept({
              handler: async () => this.current.set(page),
            }),
          { signal: controller.signal },
        );
    });
  }
}
