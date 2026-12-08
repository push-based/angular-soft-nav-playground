import { httpResource } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PageCard } from '../page-card';
import { SkeletonCard } from './skeleton-card';

interface Slow {
  servedAt: string;
}

/**
 * A page that loads its own data. The router activates it straight away; its httpResource()
 * requests /api/slow (500 ms) and the template shows a placeholder until the response is in:
 * "Loading page B…" text, or, with `skeleton` in the route's data, grey bars with no text.
 */
@Component({
  selector: 'app-loading-page',
  imports: [PageCard, SkeletonCard],
  template: `
    @if (details.hasValue()) {
      <app-page-card [page]="page" [note]="'Loaded from /api/slow at ' + details.value().servedAt + '.'" />
    } @else if (skeleton) {
      <app-skeleton-card />
    } @else {
      <article class="pb-card loading" aria-busy="true">
        <p class="pb-card-body">Loading page {{ page.toUpperCase() }}…</p>
      </article>
    }
  `,
  styles: `
    .loading {
      max-width: 36rem;
    }
  `,
})
export class LoadingPage {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  protected readonly page: string = this.data['page'];
  protected readonly skeleton: boolean = this.data['skeleton'] ?? false;
  protected readonly details = httpResource<Slow>(() => ({
    url: '/api/slow',
    params: { ms: 500, page: this.page },
  }));
}
