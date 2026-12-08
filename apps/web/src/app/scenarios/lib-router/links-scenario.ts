import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { PAGES } from '../scenario-routes';
import { ScenarioShell } from '../scenario-shell';

/** Options a LinksScenario route passes in its data. */
export interface LinksOptions {
  /** Render each routerLink on a <button> instead of an <a>. */
  button?: boolean;
  /** Segments before the page, e.g. ['old'] to link to a path that redirects. */
  prefix?: string[];
  /** Add an in-page Back button that calls Location.back(). */
  back?: boolean;
  /**
   * Highlight the current page's link with routerLinkActive. Off by default: the class change
   * repaints the link's text, which Chrome counts as the navigation's contentful paint, so it
   * would hide when the page's own content paints.
   */
  active?: boolean;
}

/**
 * A routerLink per page, nothing between the interaction and the router's own navigation. The
 * route's data says which scenario it is and whether the links are buttons, point at a prefixed
 * (redirecting) path, highlight the active page, or come with a Back button that calls
 * Location.back(), which is history.back(): the router navigates later, from the popstate event.
 */
@Component({
  selector: 'app-links-scenario',
  imports: [ScenarioShell, RouterLink, RouterLinkActive],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        @if (options.button) {
          <button
            type="button"
            class="pb-btn pb-btn-ghost"
            [routerLink]="[...prefix, page]"
            [routerLinkActive]="activeClass"
            [attr.data-testid]="'nav-' + page"
          >
            Page {{ page.toUpperCase() }}
          </button>
        } @else {
          <a
            class="pb-btn pb-btn-ghost"
            [routerLink]="[...prefix, page]"
            [routerLinkActive]="activeClass"
            [attr.data-testid]="'nav-' + page"
            >{{ prefix.length ? 'Old link to page' : 'Page' }} {{ page.toUpperCase() }}</a
          >
        }
      }
      @if (options.back) {
        <button type="button" class="pb-btn pb-btn-primary" data-testid="back" (click)="location.back()">
          ← Back
        </button>
      }
    </app-scenario-shell>
  `,
  styles: `
    .active {
      --btn-bg: var(--color-primary-100);
      --btn-color: var(--color-primary-700);
    }
  `,
})
export class LinksScenario {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  protected readonly path: string = this.data['scenario'];
  protected readonly options: LinksOptions = this.data;
  protected readonly prefix = this.options.prefix ?? [];
  protected readonly activeClass = this.options.active ? 'active' : [];
  protected readonly pages = PAGES;
  protected readonly location = inject(Location);
}
