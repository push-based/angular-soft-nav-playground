import { isPlatformBrowser } from '@angular/common';
import { Component, inject, PLATFORM_ID } from '@angular/core';
import { RxLet } from '@rx-angular/template/let';
import { interval, map, NEVER } from 'rxjs';

/**
 * Keeps RxAngular's scheduler busy, like a dashboard with live prices or a clock: a value that
 * re-renders through rxLet every 50 ms.
 */
@Component({
  selector: 'app-live-ticker',
  imports: [RxLet],
  template: `
    <p class="text-body-sm ticker">
      Live ticker (rxLet, every 50 ms):
      <code *rxLet="value$; let v; strategy: 'normal'">{{ v }}</code>
    </p>
  `,
  styles: `
    .ticker {
      color: var(--color-text-muted);
    }
  `,
})
export class LiveTicker {
  // Browser only: on the server under zone.js, a never-ending interval keeps the app from ever
  // becoming stable, so prerendering would time out.
  protected readonly value$ = isPlatformBrowser(inject(PLATFORM_ID))
    ? interval(50).pipe(map((n) => (100 + Math.sin(n / 10) * 5).toFixed(2)))
    : NEVER;
}
