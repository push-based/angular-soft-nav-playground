import { Component, computed, input } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { scenario } from './scenarios';

/**
 * The layout every scenario shares: its title and description, the navigation it projects, and
 * the outlet its pages render into.
 */
@Component({
  selector: 'app-scenario-shell',
  imports: [RouterOutlet],
  template: `
    <p class="text-subtitle eyebrow">Scenario {{ info().id }}</p>
    <h1 class="text-section-title">{{ info().title }}</h1>
    <p class="text-body muted">{{ info().description }}</p>
    <p class="text-body-sm muted">
      {{
        info().instructions ??
          'Click between the pages. Each click should add one entry to the soft navigations panel.'
      }}
    </p>
    @if (info().links?.length) {
      <p class="text-body-sm muted">Same pattern in the wild:</p>
      <ul class="links text-body-sm">
        @for (link of info().links; track link.url) {
          <li><a [href]="link.url" target="_blank" rel="noopener">{{ link.label }}</a></li>
        }
      </ul>
    }

    <nav class="pb-row tabs">
      <ng-content />
    </nav>

    <router-outlet />
  `,
  styles: `
    h1 {
      margin: 0;
      color: var(--color-text-heading);
    }
    .eyebrow {
      margin: 0 0 var(--space-2);
      color: var(--color-brand);
    }
    .muted {
      max-width: 44rem;
      color: var(--color-text-muted);
    }
    .links {
      margin: 0;
      padding-left: var(--space-5);
    }
    .links a {
      color: var(--color-brand-hover);
    }
    .tabs {
      padding: var(--space-4) 0;
    }
  `,
})
export class ScenarioShell {
  /** The scenario's path in SCENARIOS. */
  readonly path = input.required<string>();
  protected readonly info = computed(() => scenario(this.path()));
}
