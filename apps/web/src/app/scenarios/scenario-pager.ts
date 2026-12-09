import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { neighbours } from './pairs';

/**
 * Links to the scenarios before and after this one in the sidebar's order, below the scenario's
 * code. Static for a scenario, so it never repaints on a navigation inside it.
 */
@Component({
  selector: 'app-scenario-pager',
  imports: [RouterLink],
  template: `
    <nav class="pager" aria-label="Previous and next scenario">
      @if (around().previous; as s) {
        <a class="pb-btn pb-btn-ghost" [routerLink]="'/scenarios/' + s.path" rel="prev">
          <span aria-hidden="true">←</span>
          <span class="ui-id">{{ s.id }}</span>
          <span class="title">{{ s.title }}</span>
        </a>
      }
      @if (around().next; as s) {
        <a class="pb-btn pb-btn-ghost next" [routerLink]="'/scenarios/' + s.path" rel="next">
          <span class="ui-id">{{ s.id }}</span>
          <span class="title">{{ s.title }}</span>
          <span aria-hidden="true">→</span>
        </a>
      }
    </nav>
  `,
  styles: `
    .pager {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      margin-top: var(--space-8);
    }
    a {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      min-width: 0;
      /* Both links on one line: the cap includes the button's padding and border. */
      box-sizing: border-box;
      max-width: calc(50% - var(--space-1-5));
      font-size: 0.875rem;
    }
    .next {
      margin-left: auto;
    }
    .ui-id {
      flex: none;
      min-width: 0;
    }
    .title {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
})
export class ScenarioPager {
  /** The scenario's path in SCENARIOS. */
  readonly path = input.required<string>();
  protected readonly around = computed(() => neighbours(this.path()));
}
