import { afterNextRender, Component, DestroyRef, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ScenarioShell } from '../scenario-shell';
import { type Hop, HOPS } from './hops';

/**
 * P1–P26 and their b variants. The (click) handler takes one async hop, chosen by route data
 * (`via`, a key of HOPS), and router.navigate() runs at the end of it: in the click's task for
 * `sync`, in a microtask, timer, frame, message, I/O callback or poll tick for the others. Hops
 * that need something set up first (a channel, a worker, a poll) prepare it once in the browser,
 * before any click.
 */
@Component({
  selector: 'app-hop-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="go(page)"
        >
          Page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class HopScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  /** From route data: 'async-<via>'. */
  protected readonly path: string = this.route.snapshot.data['scenario'];
  private readonly entry = HOPS[this.route.snapshot.data['via'] as string];
  private hop: Hop | undefined = typeof this.entry === 'function' ? this.entry : undefined;

  constructor() {
    const destroyRef = inject(DestroyRef);
    // In the browser only: prepared hops use channels, workers, IndexedDB and timers.
    afterNextRender(() => {
      if (typeof this.entry === 'function') return;
      const { hop, stop } = this.entry.prepare();
      this.hop = hop;
      destroyRef.onDestroy(stop);
    });
  }

  protected go(page: string): void {
    this.hop?.(() => void this.router.navigate([page], { relativeTo: this.route }));
  }
}
