import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { SNIPPETS } from 'virtual:scenario-snippets';

const SOURCE = 'https://github.com/push-based/angular-soft-nav-playground/blob/main/';

/**
 * The scenario's code, below everything the scenario renders: the regions marked
 * `#region snippet: <path>` in its sources (vite/scenario-snippets.ts). Static for a scenario, so
 * it never repaints on a navigation inside it.
 */
@Component({
  selector: 'app-scenario-code',
  template: `
    @if (snippets().length) {
      <section class="ui-code" aria-labelledby="scenario-code-title">
        <header class="ui-code-head">
          <h2 id="scenario-code-title" class="ui-eyebrow">The code</h2>
          <p>From the interaction to <code>navigate()</code>. Highlighted lines decide the result.</p>
        </header>
        @for (s of snippets(); track s.file + s.start) {
          <figure class="ui-code-block">
            <figcaption>
              <code>{{ s.file.replace('apps/web/src/app/scenarios/', '') }}</code>
              <a [href]="s.url" target="_blank" rel="noopener">Lines {{ s.start }}–{{ s.end }} on GitHub ↗</a>
            </figcaption>
            <div class="ui-code-body" [innerHTML]="s.html"></div>
          </figure>
        }
      </section>
    }
  `,
})
export class ScenarioCode {
  /** The scenario's path in SCENARIOS. */
  readonly path = input.required<string>();

  private readonly sanitizer = inject(DomSanitizer);

  protected readonly snippets = computed(() =>
    (SNIPPETS[this.path()] ?? []).map((s) => ({
      ...s,
      url: `${SOURCE}${s.file}#L${s.start}-L${s.end}`,
      // Generated at build time by Shiki from this repository's own sources; Angular's sanitizer
      // would strip the inline color styles.
      html: this.sanitizer.bypassSecurityTrustHtml(s.html),
    })),
  );
}
