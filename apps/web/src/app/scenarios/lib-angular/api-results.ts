import { Component, computed, input } from '@angular/core';

const APIS = [
  '@defer', '@for', '@if', '@switch', 'afterNextRender', 'afterRenderEffect', 'computed',
  'debounce', 'debounced', 'effect', 'form', 'httpResource', 'input', 'linkedSignal', 'model',
  'output', 'resource', 'rxResource', 'signal', 'submit', 'takeUntilDestroyed', 'toObservable',
  'toSignal', 'untracked', 'validateHttp', 'viewChild',
];

/** The results of A3 and A4's search box: Angular APIs matching the query in the URL. */
@Component({
  selector: 'app-api-results',
  template: `
    <p class="text-body-sm muted" data-testid="result-count">
      {{ results().length }} results for “{{ query() }}”
    </p>
    <ul class="results">
      @for (api of results(); track api) {
        <li class="pb-card-body"><code>{{ api }}</code></li>
      }
    </ul>
  `,
  styles: `
    .muted {
      color: var(--color-text-muted);
    }
    .results {
      columns: 3 12rem;
      margin: 0;
      padding-left: var(--space-5);
    }
  `,
})
export class ApiResults {
  /** The query as the URL has it. */
  readonly query = input.required<string>();
  protected readonly results = computed(() =>
    APIS.filter((api) => api.toLowerCase().includes(this.query().toLowerCase())),
  );
}
