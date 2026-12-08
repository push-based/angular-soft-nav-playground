import { Component } from '@angular/core';

/** The dimensions the scenario matrix will cover. Scenarios aren't built yet. */
const DIMENSIONS = [
  { id: 'A', title: 'Change detection', body: 'zone.js and zoneless.' },
  {
    id: 'B',
    title: 'What triggers the navigation',
    body: 'Router, signals, NgRx, NGXS, RxAngular, TanStack Query and native Observable.',
  },
  {
    id: 'C',
    title: 'Between the click and navigate()',
    body: 'Sync, microtask, timers started by the click, timers that already ran, polling, rAF and HTTP.',
  },
  {
    id: 'D',
    title: 'Router internals',
    body: 'Lazy routes, async guards and resolvers, urlUpdateStrategy and view transitions.',
  },
  {
    id: 'E',
    title: 'Rendering mode',
    body: 'CSR, SSR with hydration, event replay and incremental hydration.',
  },
];

@Component({
  selector: 'app-home',
  template: `
    <p class="text-subtitle eyebrow">Soft navigations</p>
    <h1 class="text-hero-title">Which Angular navigations does Chrome see?</h1>
    <p class="text-lead lead">
      A playground for the patterns that can hide a soft navigation from Chrome, when the code that
      calls <code>navigate()</code> no longer runs in a task that started from the user's click.
    </p>

    <ul class="dimensions">
      @for (d of dimensions; track d.id) {
        <li class="pb-card">
          <p class="text-subtitle eyebrow">{{ d.id }}</p>
          <h2 class="pb-card-title">{{ d.title }}</h2>
          <p class="pb-card-body">{{ d.body }}</p>
        </li>
      }
    </ul>
  `,
  styles: `
    h1 {
      margin: 0;
      color: var(--color-text-heading);
    }
    .eyebrow {
      margin: 0 0 var(--space-2);
      color: var(--color-brand);
    }
    .lead {
      max-width: 44rem;
      margin: var(--space-4) 0 var(--space-12);
      color: var(--color-text-muted);
    }
    .dimensions {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
      gap: var(--space-6);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .dimensions .pb-card {
      max-width: none;
    }
  `,
})
export class Home {
  protected readonly dimensions = DIMENSIONS;
}
