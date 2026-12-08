import { Component, inject } from '@angular/core';
import { ActivatedRoute, type NavigationBehaviorOptions, Router } from '@angular/router';
import { PAGES } from '../scenario-routes';
import { ScenarioShell } from '../scenario-shell';

/** Options a NavigateScenario route passes in its data. */
export interface NavigateOptions {
  /** `navigateByUrl` with an absolute URL string, or `navigate` with commands (the default). */
  call?: 'navigate' | 'navigateByUrl';
  /** Extras for the call: replaceUrl, skipLocationChange, …. */
  extras?: NavigationBehaviorOptions;
}

/**
 * Buttons whose (click) handler calls the router synchronously: router.navigateByUrl() with an
 * absolute URL, or router.navigate() with the extras from the route's data (replaceUrl,
 * skipLocationChange). Nothing runs between the click and the call.
 */
@Component({
  selector: 'app-navigate-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="go(page)"
        >
          Page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class NavigateScenario {
  protected readonly pages = PAGES;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly path: string = this.route.snapshot.data['scenario'];
  private readonly options: NavigateOptions = this.route.snapshot.data;

  protected go(page: string): void {
    if (this.options.call === 'navigateByUrl') {
      void this.router.navigateByUrl(`/scenarios/${this.path}/${page}`, this.options.extras);
    } else {
      void this.router.navigate([page], { relativeTo: this.route, ...this.options.extras });
    }
  }
}
