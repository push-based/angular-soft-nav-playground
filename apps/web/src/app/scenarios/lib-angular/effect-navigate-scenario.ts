import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ScenarioShell } from '../scenario-shell';

/**
 * A1. The click only writes a signal. An effect() syncs that state to the router, the way the
 * docs suggest effects for syncing signal state to imperative APIs. Angular runs the effect later,
 * during the change detection the signal write scheduled, not inside the click handler.
 */
@Component({
  selector: 'app-effect-navigate-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="angular-effect-navigate">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="selected.set({ page })"
        >
          Select page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class EffectNavigateScenario {
  protected readonly pages = ['a', 'b', 'c'];
  /** A new object per click, so selecting the same page again still runs the effect. */
  protected readonly selected = signal<{ page: string } | undefined>(undefined);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  constructor() {
    effect(() => {
      const selected = this.selected();
      if (!selected) return;
      untracked(() => void this.router.navigate([selected.page], { relativeTo: this.route }));
    });
  }
}
