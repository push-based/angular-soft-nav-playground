import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

/**
 * A page a scenario navigates to. Its content differs per page, so every navigation changes the
 * DOM and paints, which Chrome needs before it reports a soft navigation.
 */
@Component({
  selector: 'app-scenario-page',
  template: `
    <article class="pb-card page">
      <h2 class="text-title" data-testid="page-title">Page {{ name().toUpperCase() }}</h2>
      <p class="pb-card-body">
        Rendered by the router for <code>{{ name() }}</code>. If Chrome attributed this navigation to
        the click, the panel shows an entry ending in <code>/{{ name() }}</code>.
      </p>
      @if (resolved(); as r) {
        <p class="pb-card-body">Resolved from <code>/api/slow</code> at {{ r.servedAt }}.</p>
      }
    </article>
  `,
  styles: `
    .page {
      max-width: 36rem;
    }
    h2 {
      margin: 0;
      color: var(--color-text-heading);
    }
  `,
})
export class ScenarioPage {
  private readonly data = toSignal(inject(ActivatedRoute).data, { requireSync: true });
  protected readonly name = () => this.data()['page'] as string;
  protected readonly resolved = () => this.data()['resolved'] as { servedAt: string } | undefined;
}
