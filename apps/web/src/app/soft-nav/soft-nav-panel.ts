import { afterNextRender, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { SoftNavLog, type SoftNavEntry } from './soft-nav-log';

/**
 * A live list of the soft navigations Chrome has reported for this page, newest first. It only
 * renders when the PerformanceObserver fires, after Chrome has made up its mind, so it can never
 * be the paint that gets a navigation detected.
 */
@Component({
  selector: 'app-soft-nav-panel',
  imports: [DecimalPipe],
  // On phones the panel is a bottom sheet, collapsed to the latest entry until it's opened.
  host: { '[class.expanded]': 'expanded()' },
  template: `
    <header class="head">
      <div>
        <p class="kicker">Chrome reports</p>
        <h2 class="title">
          <span class="led title-led" [attr.data-state]="state()"></span>
          Soft navigations
          @if (log.entries().length) {
            <span class="count">{{ log.entries().length }}</span>
          }
        </h2>
      </div>
      <div class="actions">
        @if (log.entries().length) {
          <button type="button" class="clear" (click)="log.clear()">Clear</button>
        }
        <button
          type="button"
          class="ui-sheet-toggle"
          [attr.aria-expanded]="expanded()"
          [attr.aria-label]="expanded() ? 'Collapse the soft navigations panel' : 'Expand the soft navigations panel'"
          (click)="expanded.set(!expanded())"
        >
          {{ expanded() ? '▾' : '▴' }}
        </button>
      </div>
    </header>

    @switch (log.supported()) {
      @case (null) {
        <p class="status" data-state="wait">
          <span class="led" data-state="wait"></span><span>Waiting for the app to start in the browser</span>
        </p>
      }
      @case (false) {
        <p class="status" data-state="off">
          <span class="led" data-state="off"></span>
          <span>Only Chrome reports soft navigations. Open this page in Chrome on desktop or Android.</span>
        </p>
      }
      @default {
        <p class="status" data-state="on">
          <span class="led" data-state="on"></span><span>Observing <code>soft-navigation</code></span>
        </p>
        @if (rows().length === 0) {
          <div class="empty">
            <p>Nothing reported yet.</p>
            <p>Use the scenario's controls. Each navigation Chrome credits to your click shows up here.</p>
          </div>
        }
        <ol class="entries">
          @for (row of rows(); track row.n) {
            <li class="entry">
              <div class="url">
                <span class="n">{{ row.n }}</span>
                <code><span class="base">{{ row.base }}</span>{{ row.rest }}</code>
              </div>
              <dl class="meta">
                @if (row.type) {
                  <div><dt>type</dt><dd>{{ row.type }}</dd></div>
                }
                @if (row.paint !== undefined) {
                  <div><dt>to paint</dt><dd>{{ row.paint | number: '1.0-0' }} ms</dd></div>
                }
                <div><dt>at</dt><dd>{{ row.at | number: '1.0-0' }} ms</dd></div>
                @if (row.interaction !== undefined) {
                  <div><dt>interaction</dt><dd>{{ row.interaction }}</dd></div>
                }
              </dl>
            </li>
          }
        </ol>
      }
    }

    <p class="foot">
      From a <code>PerformanceObserver</code>. The panel renders after Chrome reports, so it can't
      change what Chrome detects.
    </p>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      background: var(--color-neutral-950);
      color: var(--color-neutral-300);
      font-size: 0.8125rem;
      line-height: 1.25rem;
    }
    .head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding: var(--space-5) var(--space-5) var(--space-3);
    }
    .kicker {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 0.6875rem;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--color-primary-300);
    }
    .title {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin: var(--space-0-5) 0 0;
      font-size: 1rem;
      font-weight: 600;
      color: var(--color-neutral-50);
    }
    .count {
      padding: 0 var(--space-2);
      border-radius: var(--radius-full);
      background: var(--color-success-500);
      color: var(--color-neutral-950);
      font-family: var(--font-mono);
      font-size: 0.75rem;
    }
    .actions {
      display: flex;
      gap: var(--space-2);
    }
    .clear {
      appearance: none;
      cursor: pointer;
      padding: var(--space-1) var(--space-2-5);
      border: 1px solid var(--color-neutral-700);
      border-radius: var(--radius-md);
      background: transparent;
      color: var(--color-neutral-300);
      font: inherit;
      font-size: 0.75rem;
    }
    .clear:hover {
      border-color: var(--color-neutral-500);
      color: var(--color-neutral-50);
    }
    .status {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin: 0;
      padding: 0 var(--space-5) var(--space-3);
      border-bottom: 1px solid var(--color-neutral-800);
      color: var(--color-neutral-400);
    }
    .led {
      width: var(--space-2);
      height: var(--space-2);
      border-radius: var(--radius-full);
      background: var(--color-neutral-600);
    }
    .led {
      flex: none;
    }
    .led[data-state='on'] {
      background: var(--color-success-400);
      box-shadow: 0 0 0 3px var(--color-success-900);
    }
    .led[data-state='off'] {
      background: var(--color-error-400);
    }
    code {
      color: var(--color-neutral-100);
    }
    .empty {
      margin: var(--space-4) var(--space-5);
      padding: var(--space-4);
      border: 1px dashed var(--color-neutral-700);
      border-radius: var(--radius-lg);
      color: var(--color-neutral-400);
    }
    .empty p {
      margin: 0;
    }
    .empty p:first-child {
      margin-bottom: var(--space-1);
      color: var(--color-neutral-200);
      font-weight: 500;
    }
    .foot {
      margin: auto 0 0;
      padding: var(--space-3) var(--space-5) var(--space-4);
      border-top: 1px solid var(--color-neutral-800);
      font-size: 0.75rem;
      color: var(--color-neutral-500);
    }
    .foot code {
      color: var(--color-neutral-400);
    }
  `,
})
export class SoftNavPanel {
  protected readonly log = inject(SoftNavLog);

  /** Phones only: whether the bottom sheet shows every entry, or just the latest. */
  protected readonly expanded = signal(false);

  protected readonly state = computed(() => {
    const supported = this.log.supported();
    return supported === null ? 'wait' : supported ? 'on' : 'off';
  });

  /** Entries, newest first, with the URL split into the scenario's base and what changed. */
  protected readonly rows = computed(() =>
    this.log
      .entries()
      .map((entry, i) => toRow(entry, i + 1))
      .reverse(),
  );

  constructor() {
    afterNextRender(() => this.log.start());
  }
}

function toRow(entry: SoftNavEntry, n: number) {
  const url = new URL(entry.name);
  const full = url.pathname + url.search + url.hash;
  const base = url.pathname.match(/^\/scenarios\/[^/]+/)?.[0] ?? '';
  const raw = entry.raw;
  const paintTime = raw['paintTime'];
  return {
    n,
    base,
    rest: full.slice(base.length) || '/',
    at: entry.startTime,
    type: typeof raw['navigationType'] === 'string' ? (raw['navigationType'] as string) : undefined,
    paint: typeof paintTime === 'number' && paintTime > 0 ? paintTime - entry.startTime : undefined,
    interaction: typeof raw['interactionId'] === 'number' ? (raw['interactionId'] as number) : undefined,
  };
}
