import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ScenarioLinks } from '../scenario-links';
import { ScenarioShell } from '../scenario-shell';
import { LiveTicker } from './live-ticker';

/**
 * 7a–7c. routerLink navigation, where the page's content renders on a scheduler. 7c adds a live
 * ticker so RxAngular's scheduler is already busy when the click happens.
 */
@Component({
  selector: 'app-scheduled-scenario',
  imports: [ScenarioShell, ScenarioLinks, LiveTicker],
  template: `
    <app-scenario-shell [path]="path">
      <app-scenario-links />
    </app-scenario-shell>
    @if (busy) {
      <app-live-ticker />
    }
  `,
})
export class ScheduledScenario {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  /** From route data: 'render-raf', 'render-rx-let' or 'render-rx-let-busy'. */
  protected readonly path: string = this.data['scenario'];
  protected readonly busy: boolean = this.data['busy'] ?? false;
}
