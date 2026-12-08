import { Component, computed, input } from '@angular/core';

/** Accent per page, so each navigation looks different at a glance. */
const ACCENTS = ['violet', 'red', 'navy', 'blue'] as const;

/** The visible content of a scenario page. Different per page, so every navigation paints. */
@Component({
  selector: 'app-page-card',
  template: `
    <article class="page" [attr.data-accent]="accent()">
      <div class="tile" aria-hidden="true">{{ monogram() }}</div>
      <div class="body">
        <p class="route">route · <code>{{ page() }}</code></p>
        <h2 data-testid="page-title">Page {{ page().toUpperCase() }}</h2>
        <p class="text">
          Rendered for <code>{{ page() }}</code>. If Chrome attributed this navigation to the click,
          the panel shows an entry ending in <code>/{{ page() }}</code>.
        </p>
        @if (note(); as n) {
          <p class="note">{{ n }}</p>
        }
      </div>
    </article>
  `,
  styles: `
    .page {
      --accent: var(--color-primary-600);
      --accent-soft: var(--color-primary-50);
      --accent-line: var(--color-primary-200);
      display: flex;
      gap: var(--space-5);
      max-width: 36rem;
      padding: var(--space-5);
      background: var(--color-surface);
      border: 1px solid var(--color-neutral-200);
      border-top: 3px solid var(--accent);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-sm);
    }
    [data-accent='red'] {
      --accent: var(--color-secondary-600);
      --accent-soft: var(--color-secondary-50);
      --accent-line: var(--color-secondary-200);
    }
    [data-accent='navy'] {
      --accent: var(--color-brand-navy);
      --accent-soft: var(--color-primary-100);
      --accent-line: var(--color-primary-300);
    }
    [data-accent='blue'] {
      --accent: var(--color-info-600);
      --accent-soft: var(--color-info-50);
      --accent-line: var(--color-info-200);
    }
    .tile {
      display: grid;
      place-items: center;
      flex: none;
      width: var(--space-20);
      height: var(--space-20);
      border-radius: var(--radius-xl);
      background: var(--accent-soft);
      box-shadow: inset 0 0 0 1px var(--accent-line);
      color: var(--accent);
      font-size: 2.5rem;
      font-weight: 600;
      letter-spacing: -0.04em;
    }
    .body {
      min-width: 0;
    }
    .route {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 0.75rem;
      color: var(--color-text-muted);
    }
    h2 {
      margin: var(--space-0-5) 0 var(--space-2);
      font-size: 1.375rem;
      line-height: 1.75rem;
      font-weight: 600;
      color: var(--color-text-heading);
    }
    .text,
    .note {
      margin: 0;
      font-size: 0.875rem;
      line-height: 1.375rem;
      color: var(--color-text);
    }
    .note {
      margin-top: var(--space-2);
      color: var(--color-text-muted);
    }
    @media (max-width: 30rem) {
      .tile {
        width: var(--space-14);
        height: var(--space-14);
        font-size: 1.75rem;
      }
    }
  `,
})
export class PageCard {
  readonly page = input.required<string>();
  readonly note = input<string>();

  protected readonly monogram = computed(() => this.page().slice(0, 2).toUpperCase());
  protected readonly accent = computed(() => {
    const p = this.page().toLowerCase();
    return ACCENTS[(p.charCodeAt(0) - 97 + ACCENTS.length * 10) % ACCENTS.length];
  });
}
