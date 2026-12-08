import { afterNextRender, Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { SoftNavLog } from './soft-nav-log';

/** A live list of the soft navigations Chrome has reported for this page. */
@Component({
  selector: 'app-soft-nav-panel',
  imports: [DecimalPipe],
  template: `
    <div class="head">
      <p class="text-subtitle title">Soft navigations</p>
      @if (log.entries().length) {
        <button type="button" class="pb-btn pb-btn-tertiary" (click)="log.clear()">Clear</button>
      }
    </div>
    @switch (log.supported()) {
      @case (null) {
        <p class="pb-card-body">Waiting for the app to start in the browser.</p>
      }
      @case (false) {
        <p class="pb-card-body warn">
          This browser doesn't report <code>soft-navigation</code> entries.
        </p>
      }
      @default {
        @if (log.entries().length === 0) {
          <p class="pb-card-body">None reported yet.</p>
        }
        <ol class="entries">
          @for (entry of log.entries(); track $index) {
            <li class="pb-card-body">
              <code>{{ path(entry.name) }}</code>
              <span class="time">{{ entry.startTime | number: '1.0-0' }} ms</span>
            </li>
          }
        </ol>
      }
    }
  `,
  styles: `
    :host {
      position: fixed;
      right: var(--space-5);
      bottom: var(--space-5);
      width: 18rem;
      max-height: 50vh;
      overflow: auto;
      padding: var(--space-4) var(--space-5);
      background: var(--color-surface);
      border: 1px solid var(--color-neutral-200);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-md);
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .title {
      margin: 0;
      color: var(--color-brand);
    }
    .warn {
      color: var(--color-error-700);
    }
    .entries {
      margin: var(--space-2) 0 0;
      padding-left: var(--space-5);
    }
    .entries li {
      padding: var(--space-1) 0;
    }
    .time {
      float: right;
      color: var(--color-text-muted);
    }
  `,
})
export class SoftNavPanel {
  protected readonly log = inject(SoftNavLog);

  constructor() {
    afterNextRender(() => this.log.start());
  }

  protected path(url: string): string {
    return new URL(url).pathname;
  }
}
