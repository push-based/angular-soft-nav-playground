import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PageCard } from '../page-card';
import { PAGES } from '../scenario-routes';
import { ScenarioShell } from '../scenario-shell';

/**
 * Sections chosen by the URL's fragment. Each link is a routerLink to the current route with
 * fragment="<page>", so the router navigates from the click and only the hash changes; the
 * content renders from ActivatedRoute.fragment.
 */
@Component({
  selector: 'app-fragment-scenario',
  imports: [ScenarioShell, PageCard, RouterLink],
  template: `
    <app-scenario-shell path="router-fragment">
      @for (page of pages; track page) {
        <a
          class="pb-btn pb-btn-ghost"
          [routerLink]="[]"
          [fragment]="page"
          [attr.data-testid]="'nav-' + page"
          >#{{ page }}</a
        >
      }
    </app-scenario-shell>
    <app-page-card [page]="section()" />
  `,
})
export class FragmentScenario {
  protected readonly pages = PAGES;
  private readonly fragment = toSignal(inject(ActivatedRoute).fragment, { requireSync: true });
  protected readonly section = computed(() => this.fragment() || 'a');
}
