import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DeferredPageA } from './deferred-page-a';
import { DeferredPageB } from './deferred-page-b';
import { DeferredPageC } from './deferred-page-c';
import { SkeletonCard } from './skeleton-card';

/**
 * A page whose content is in a @defer block. The router renders the placeholder (a text-free
 * skeleton) straight away; the trigger then loads the content's chunk and renders it: `on
 * immediate` as soon as the placeholder has rendered, `on idle` (the route's `idle` data) from a
 * requestIdleCallback. Each page has its own chunk, so the first visit to B and C downloads one.
 */
@Component({
  selector: 'app-defer-page',
  imports: [DeferredPageA, DeferredPageB, DeferredPageC, SkeletonCard],
  template: `
    @switch (page) {
      @case ('a') {
        @if (idle) {
          @defer (on idle) {
            <app-deferred-page-a />
          } @placeholder {
            <app-skeleton-card />
          }
        } @else {
          @defer (on immediate) {
            <app-deferred-page-a />
          } @placeholder {
            <app-skeleton-card />
          }
        }
      }
      @case ('b') {
        @if (idle) {
          @defer (on idle) {
            <app-deferred-page-b />
          } @placeholder {
            <app-skeleton-card />
          }
        } @else {
          @defer (on immediate) {
            <app-deferred-page-b />
          } @placeholder {
            <app-skeleton-card />
          }
        }
      }
      @case ('c') {
        @if (idle) {
          @defer (on idle) {
            <app-deferred-page-c />
          } @placeholder {
            <app-skeleton-card />
          }
        } @else {
          @defer (on immediate) {
            <app-deferred-page-c />
          } @placeholder {
            <app-skeleton-card />
          }
        }
      }
    }
  `,
})
export class DeferPage {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  protected readonly page: string = this.data['page'];
  protected readonly idle: boolean = this.data['idle'] ?? false;
}
