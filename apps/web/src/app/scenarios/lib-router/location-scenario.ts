import { Location } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PageCard } from '../page-card';
import { PAGES } from '../scenario-routes';
import { ScenarioShell } from '../scenario-shell';

/** How a LocationScenario changes the URL. */
export type UrlChange = 'go' | 'replaceState' | 'pushState';

/**
 * Changes the URL without the router. The (click) handler writes the URL synchronously, with
 * Location.go(), Location.replaceState() or a raw history.pushState() (the route's `change` data),
 * then sets a signal the page renders from. The router never navigates; it only read the page from
 * the URL on the first load.
 */
@Component({
  selector: 'app-location-scenario',
  imports: [ScenarioShell, PageCard],
  template: `
    <app-scenario-shell [path]="path">
      @for (p of pages; track p) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + p"
          (click)="go(p)"
        >
          Page {{ p.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
    <app-page-card [page]="page()" [note]="'URL changed with ' + label + ', the router never ran.'" />
  `,
})
export class LocationScenario {
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  protected readonly path: string = this.route.snapshot.data['scenario'];
  private readonly change: UrlChange = this.route.snapshot.data['change'];
  protected readonly label = {
    go: 'Location.go()',
    replaceState: 'Location.replaceState()',
    pushState: 'history.pushState()',
  }[this.change];
  protected readonly pages = PAGES;
  protected readonly page = signal(this.route.snapshot.paramMap.get('page') ?? 'a');

  protected go(page: string): void {
    const url = `/scenarios/${this.path}/${page}`;
    if (this.change === 'go') this.location.go(url);
    else if (this.change === 'replaceState') this.location.replaceState(url);
    else history.pushState(null, '', url);
    this.page.set(page);
  }
}
