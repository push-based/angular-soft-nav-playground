import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { PageCard } from '../page-card';
import { PAGES } from '../scenario-routes';
import { ScenarioShell } from '../scenario-shell';

/**
 * Tabs whose selection lives in the query string. Each tab is a routerLink to the current route
 * with [queryParams]="{ tab }"; with `merge` in the route's data it also sets
 * queryParamsHandling="merge", so another param (?view=) survives. The content renders from
 * queryParamMap. The router navigates from the click, like any routerLink; only the query changes,
 * so no component is created or destroyed.
 */
@Component({
  selector: 'app-query-tabs-scenario',
  imports: [ScenarioShell, PageCard, RouterLink, RouterLinkActive],
  template: `
    <app-scenario-shell [path]="path">
      <div class="pb-row tabs" role="tablist">
        @for (page of pages; track page) {
          <a
            class="pb-btn pb-btn-ghost"
            role="tab"
            [routerLink]="[]"
            [queryParams]="{ tab: page }"
            [queryParamsHandling]="merge ? 'merge' : null"
            routerLinkActive="active"
            [routerLinkActiveOptions]="activeOptions"
            [attr.data-testid]="'nav-' + page"
            >Tab {{ page.toUpperCase() }}</a
          >
        }
      </div>
      @if (merge) {
        <div class="pb-row tabs">
          @for (v of views; track v) {
            <a
              class="pb-btn pb-btn-tertiary"
              [routerLink]="[]"
              [queryParams]="{ view: v }"
              queryParamsHandling="merge"
              [attr.data-testid]="'view-' + v"
              >{{ v === view() ? '●' : '○' }} {{ v }} view</a
            >
          }
        </div>
      }
    </app-scenario-shell>
    <app-page-card [page]="tab()" [note]="merge ? 'View: ' + view() + ', kept by queryParamsHandling: merge.' : undefined" />
  `,
  styles: `
    .tabs {
      padding: 0;
    }
    .active {
      --btn-bg: var(--color-primary-100);
      --btn-color: var(--color-primary-700);
    }
  `,
})
export class QueryTabsScenario {
  private readonly route = inject(ActivatedRoute);
  protected readonly path: string = this.route.snapshot.data['scenario'];
  protected readonly merge: boolean = this.route.snapshot.data['merge'] ?? false;
  protected readonly pages = PAGES;
  protected readonly views = ['list', 'grid'];
  protected readonly activeOptions = {
    paths: 'exact',
    queryParams: 'subset',
    matrixParams: 'ignored',
    fragment: 'ignored',
  } as const;

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly tab = computed(() => this.params().get('tab') ?? 'a');
  protected readonly view = computed(() => this.params().get('view') ?? 'list');
}
