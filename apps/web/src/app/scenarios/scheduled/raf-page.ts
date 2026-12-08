import { isPlatformBrowser } from '@angular/common';
import { Component, inject, PLATFORM_ID } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { animationFrameScheduler, identity, map, observeOn } from 'rxjs';
import { PageCard } from '../page-card';

/**
 * 7a. The page's content arrives through observeOn(animationFrameScheduler), so the router
 * inserts an empty element and the text only renders in a later animation frame. The server has
 * no requestAnimationFrame, so it renders straight away.
 */
@Component({
  selector: 'app-raf-page',
  imports: [PageCard],
  template: `
    @if (page(); as p) {
      <app-page-card [page]="p" note="Rendered from observeOn(animationFrameScheduler)." />
    }
  `,
})
export class RafPage {
  protected readonly page = toSignal(
    inject(ActivatedRoute).data.pipe(
      map((data) => data['page'] as string),
      isPlatformBrowser(inject(PLATFORM_ID)) ? observeOn(animationFrameScheduler) : identity,
    ),
  );
}
