import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** A routerLink per page, relative to the scenario's route. */
@Component({
  selector: 'app-scenario-links',
  imports: [RouterLink, RouterLinkActive],
  template: `
    @for (page of pages(); track page) {
      <a
        class="pb-btn pb-btn-ghost"
        [routerLink]="page"
        routerLinkActive="active"
        [attr.data-testid]="'nav-' + page"
        >Page {{ page.toUpperCase() }}</a
      >
    }
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class ScenarioLinks {
  readonly pages = input<string[]>(['a', 'b', 'c']);
}
