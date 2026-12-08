import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { PAGES } from '../scenario-routes';
import { ScenarioShell } from '../scenario-shell';

/**
 * A side panel in a named outlet. Each link is a routerLink with
 * [{ outlets: { panel: [page] } }], so the router navigates from the click to
 * /scenarios/router-named-outlet/(panel:b) and renders the page in <router-outlet name="panel">,
 * leaving the primary outlet alone.
 */
@Component({
  selector: 'app-named-outlet-scenario',
  imports: [ScenarioShell, RouterLink, RouterOutlet],
  template: `
    <app-scenario-shell path="router-named-outlet">
      @for (page of pages; track page) {
        <a
          class="pb-btn pb-btn-ghost"
          [routerLink]="[{ outlets: { panel: [page] } }]"
          [attr.data-testid]="'panel-' + page"
          >Open panel {{ page.toUpperCase() }}</a
        >
      }
    </app-scenario-shell>
    <aside aria-label="Panel">
      <router-outlet name="panel" />
    </aside>
  `,
})
export class NamedOutletScenario {
  protected readonly pages = PAGES;
}
