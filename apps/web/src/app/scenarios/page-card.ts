import { Component, input } from '@angular/core';

/** The visible content of a scenario page. Different per page, so every navigation paints. */
@Component({
  selector: 'app-page-card',
  template: `
    <article class="pb-card page">
      <h2 class="text-title" data-testid="page-title">Page {{ page().toUpperCase() }}</h2>
      <p class="pb-card-body">
        Rendered for <code>{{ page() }}</code>. If Chrome attributed this navigation to the click,
        the panel shows an entry ending in <code>/{{ page() }}</code>.
      </p>
      @if (note(); as n) {
        <p class="pb-card-body">{{ n }}</p>
      }
    </article>
  `,
  styles: `
    .page {
      max-width: 36rem;
    }
    h2 {
      margin: 0;
      color: var(--color-text-heading);
    }
  `,
})
export class PageCard {
  readonly page = input.required<string>();
  readonly note = input<string>();
}
