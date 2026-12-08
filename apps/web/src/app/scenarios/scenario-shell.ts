import { Component, computed, input } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BUILDS, CURRENT_BUILD, result, VERDICTS } from '../results/results';
import { scenario } from './scenarios';

/**
 * The layout every scenario shares: its title and last result, a collapsed description with
 * links, the controls it projects, and the outlet its pages render into.
 */
@Component({
  selector: 'app-scenario-shell',
  imports: [RouterOutlet],
  template: `
    <header class="head">
      <div class="tags">
        <span class="ui-chip ui-chip--brand">{{ info().id }}</span>
        <span class="ui-eyebrow">{{ info().library }}</span>
      </div>
      <div class="title-row">
        <h1>{{ info().title }}</h1>
        @if (current(); as r) {
          <span class="ui-verdict" [attr.data-verdict]="r.verdict" [title]="verdicts[r.verdict].hint">
            <span class="ui-mark ui-mark--round" aria-hidden="true">{{ verdicts[r.verdict].icon }}</span>
            {{ verdicts[r.verdict].label }}
            <small>{{ r.ok }}/{{ r.total }} · {{ build }}</small>
          </span>
        }
      </div>
      @if (current(); as r) {
        <!-- One line: the scenario's pages must stay above the fold. The full meaning is under How it works. -->
        <p class="verdict-note">
          <strong>{{ r.ok }} of {{ r.total }} steps as expected:</strong> {{ verdicts[r.verdict].hint }}.
        </p>
      }
    </header>

    <!--
      Collapsed, so the scenario's controls and pages stay near the top of the viewport: Chrome
      only reports a soft navigation when the new content paints on screen.
    -->
    <details class="about">
      <summary>How it works, and where the pattern comes from</summary>
      <div class="about-body">
        <p>{{ info().description }}</p>
        @if (current(); as r) {
          <p class="label">What “{{ verdicts[r.verdict].label }}” means</p>
          <p>{{ verdicts[r.verdict].meaning }}</p>
        }
        @if (info().links?.length) {
          <p class="label">Same pattern in the wild</p>
          <ul class="links">
            @for (link of info().links; track link.url) {
              <li><a [href]="link.url" target="_blank" rel="noopener">{{ link.label }} ↗</a></li>
            }
          </ul>
        }
        <p class="label">Last matrix run, per build</p>
        <ul class="builds">
          @for (b of builds(); track b.build) {
            <li [class.this]="b.build === build">
              <span class="build">{{ b.build }}</span>
              @if (b.result; as r) {
                <span class="steps">
                  @for (step of r.steps; track $index) {
                    <span class="ui-mark" [attr.data-verdict]="step" [title]="verdicts[step].label">{{
                      verdicts[step].icon
                    }}</span>
                  }
                </span>
                <span class="score">{{ r.ok }}/{{ r.total }}</span>
              } @else {
                <span class="score">not run</span>
              }
            </li>
          }
        </ul>
      </div>
    </details>

    <section class="controls ui-panel ui-controls" aria-label="Controls">
      <p class="try">
        <span class="ui-eyebrow">Try it</span>
        {{
          info().instructions ??
            'Click between the pages. Each click should add one entry to the soft navigations panel.'
        }}
      </p>
      <nav class="pb-row tabs">
        <ng-content />
      </nav>
    </section>

    <router-outlet />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      margin-bottom: var(--space-4);
    }
    .tags {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-bottom: var(--space-2);
    }
    .verdict-note {
      margin: var(--space-1) 0 0;
      font-size: 0.875rem;
      line-height: 1.25rem;
      color: var(--color-neutral-600);
    }
    .verdict-note strong {
      color: var(--color-neutral-800);
      font-weight: 600;
    }
    .title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2) var(--space-4);
    }
    h1 {
      margin: 0;
      font-size: 1.625rem;
      line-height: 2.125rem;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: var(--color-text-heading);
    }
    .about {
      font-size: 0.875rem;
      line-height: 1.375rem;
    }
    .about summary {
      cursor: pointer;
      width: fit-content;
      color: var(--color-brand-hover);
      font-weight: 500;
    }
    .about-body {
      margin-top: var(--space-3);
      padding: var(--space-4) var(--space-5);
      border-left: 2px solid var(--color-primary-200);
      background: var(--color-surface);
      border-radius: 0 var(--radius-lg) var(--radius-lg) 0;
      color: var(--color-text);
    }
    .about-body p {
      margin: 0 0 var(--space-3);
      max-width: 44rem;
    }
    .label {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--color-text-muted);
    }
    .links,
    .builds {
      margin: 0 0 var(--space-4);
      padding: 0;
      list-style: none;
    }
    .links {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-1) var(--space-4);
    }
    .links a {
      color: var(--color-brand-hover);
    }
    .builds {
      display: grid;
      gap: var(--space-1-5);
      margin: 0;
    }
    .builds li {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      font-family: var(--font-mono);
      font-size: 0.75rem;
    }
    .build {
      width: var(--space-40);
      color: var(--color-text-muted);
    }
    .this .build {
      color: var(--color-primary-700);
      font-weight: 600;
    }
    .steps {
      display: flex;
      gap: var(--space-1);
    }
    .score {
      color: var(--color-text-muted);
    }
    .controls {
      padding: var(--space-4) var(--space-5);
    }
    .try {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--space-1) var(--space-3);
      margin: 0 0 var(--space-3);
      font-size: 0.875rem;
      color: var(--color-text);
    }
    .tabs {
      padding: 0;
      gap: var(--space-2);
    }
  `,
})
export class ScenarioShell {
  /** The scenario's path in SCENARIOS. */
  readonly path = input.required<string>();
  protected readonly info = computed(() => scenario(this.path()));

  protected readonly verdicts = VERDICTS;
  protected readonly build = CURRENT_BUILD;
  protected readonly current = computed(() => result(this.info().id));
  protected readonly builds = computed(() =>
    BUILDS.map((build) => ({ build, result: result(this.info().id, build) })),
  );
}
