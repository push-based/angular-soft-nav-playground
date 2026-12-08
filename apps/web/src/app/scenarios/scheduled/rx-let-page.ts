import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RxLet } from '@rx-angular/template/let';
import { map } from 'rxjs';
import { PageCard } from '../page-card';

/**
 * 7b and 7c. The page's content renders through RxAngular's rxLet with the default `normal`
 * strategy: RxAngular's concurrent scheduler runs the render later, from its own MessageChannel
 * task queue, not from the router's change detection.
 */
@Component({
  selector: 'app-rx-let-page',
  imports: [RxLet, PageCard],
  template: `
    <ng-container *rxLet="page$; let page; strategy: 'normal'">
      <app-page-card [page]="page" note="Rendered by rxLet with the normal strategy." />
    </ng-container>
  `,
})
export class RxLetPage {
  protected readonly page$ = inject(ActivatedRoute).data.pipe(map((data) => data['page'] as string));
}
