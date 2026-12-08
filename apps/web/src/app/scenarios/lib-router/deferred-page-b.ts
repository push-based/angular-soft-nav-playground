import { Component } from '@angular/core';
import { PageCard } from '../page-card';

/** Page B's content for RT16, only referenced from a @defer block, so it's in a chunk of its own. */
@Component({
  selector: 'app-deferred-page-b',
  imports: [PageCard],
  template: '<app-page-card page="b" note="Rendered by a @defer block, from a lazy chunk." />',
})
export class DeferredPageB {}
