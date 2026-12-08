import { Component } from '@angular/core';

/**
 * A loading placeholder with no text: grey bars in a card. Background colors and borders are not
 * contentful paints, so Chrome shouldn't count this as the soft navigation's paint.
 */
@Component({
  selector: 'app-skeleton-card',
  template: `
    <div class="pb-card skeleton" aria-busy="true" aria-label="Loading" data-testid="skeleton">
      <div class="bar title"></div>
      <div class="bar"></div>
      <div class="bar short"></div>
    </div>
  `,
  styles: `
    .skeleton {
      max-width: 36rem;
    }
    .bar {
      height: var(--space-4);
      border-radius: var(--radius-sm);
      background: var(--color-neutral-200);
    }
    .title {
      width: 40%;
      height: var(--space-6);
    }
    .short {
      width: 60%;
    }
  `,
})
export class SkeletonCard {}
