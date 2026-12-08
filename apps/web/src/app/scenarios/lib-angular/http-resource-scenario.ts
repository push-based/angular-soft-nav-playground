import { httpResource } from '@angular/common/http';
import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ScenarioShell } from '../scenario-shell';

interface Slow {
  ok: boolean;
  servedAt: string;
}

/**
 * A2. Load, then route: the click sets the id an httpResource() is keyed by. The resource
 * requests /api/slow from its own effect, and a second effect navigates once the response is in.
 * Clicking the page that is already loaded calls reload() instead. Like scenario 3, nothing on
 * the page shows the loading state, so the only DOM change is the next page.
 */
@Component({
  selector: 'app-http-resource-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="angular-http-resource">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="open(page)"
        >
          Load, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class HttpResourceScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Undefined until the first click, so nothing loads while rendering (or prerendering). */
  private readonly selected = signal<string | undefined>(undefined);
  private readonly details = httpResource<Slow>(() => {
    const page = this.selected();
    return page ? { url: '/api/slow', params: { ms: 300, page } } : undefined;
  });

  constructor() {
    effect(() => {
      if (!this.details.hasValue()) return;
      this.details.value(); // A new response object per load, so the effect runs after each one.
      const page = untracked(this.selected);
      if (page) untracked(() => void this.router.navigate([page], { relativeTo: this.route }));
    });
  }

  protected open(page: string): void {
    if (this.selected() === page) this.details.reload();
    else this.selected.set(page);
  }
}
