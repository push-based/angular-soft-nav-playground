import { afterNextRender, Component, computed, ElementRef, inject, Injector, output, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, take } from 'rxjs';
import { CURRENT_BUILD, result, tally, VERDICTS, type Verdict } from '../results/results';
import { SCENARIOS } from './scenarios';

/**
 * Every scenario, grouped by library, flagging the ones Chrome didn't detect in this build. Static apart from the
 * filter: it never re-renders on navigation, so it can't add a paint Chrome would credit to a click.
 */
@Component({
  selector: 'app-scenario-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="search">
      <input
        class="pb-input"
        type="search"
        placeholder="Filter {{ total }} scenarios"
        aria-label="Filter scenarios"
        autocomplete="off"
        [value]="query()"
        (input)="query.set($any($event.target).value)"
      />
      <p class="legend">
        Flags show the last run in the {{ build }} build:
        @for (v of flags; track v) {
          <span class="key" [title]="verdicts[v].hint">
            <span class="ui-mark ui-mark--round" [attr.data-verdict]="v" aria-hidden="true">{{ verdicts[v].icon }}</span>
            {{ verdicts[v].label.toLowerCase() }}
          </span>
        }
        <span class="key">no flag: detected</span>
      </p>
    </div>
    @for (group of groups(); track group.library) {
      <section>
        <h2 class="ui-eyebrow group">
          {{ group.library }} <span class="count">{{ group.items.length }}</span>
        </h2>
        <ul>
          @for (s of group.items; track s.path) {
            <li>
              <a
                class="item"
                [routerLink]="'/scenarios/' + s.path"
                routerLinkActive="current"
                [title]="s.id + ' · ' + s.title + (s.verdict ? ' — ' + verdicts[s.verdict].label : '')"
                (click)="picked.emit()"
              >
                <span class="ui-id">{{ s.id }}</span>
                <span class="title">{{ s.title }}</span>
                @if (s.verdict && s.verdict !== 'pass') {
                  <span class="ui-mark ui-mark--round flag" [attr.data-verdict]="s.verdict">{{
                    verdicts[s.verdict].icon
                  }}</span>
                }
              </a>
            </li>
          }
        </ul>
      </section>
    } @empty {
      <p class="none">No scenario matches “{{ query() }}”.</p>
    }
  `,
  styles: `
    :host {
      display: block;
      padding-bottom: var(--space-6);
    }
    .search {
      position: sticky;
      top: 0;
      z-index: 1;
      padding: var(--space-4);
      background: var(--color-surface);
    }
    .pb-input {
      width: 100%;
      box-sizing: border-box;
      font-size: 0.875rem;
      padding: var(--space-1-5) var(--space-3);
    }
    .group {
      display: flex;
      justify-content: space-between;
      padding: var(--space-4) var(--space-5) var(--space-1-5);
      color: var(--color-neutral-500);
    }
    .count {
      font-weight: 500;
      color: var(--color-neutral-400);
    }
    ul {
      margin: 0;
      padding: 0 var(--space-2);
      list-style: none;
    }
    .item {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-1-5) var(--space-3);
      border-radius: var(--radius-md);
      color: var(--color-neutral-700);
      font-size: 0.8125rem;
      line-height: 1.25rem;
      text-decoration: none;
    }
    .item:hover {
      background: var(--color-neutral-50);
      color: var(--color-neutral-900);
    }
    .item.current {
      background: var(--color-primary-50);
      color: var(--color-primary-800);
      font-weight: 500;
    }
    .item.current .ui-id {
      color: var(--color-primary-600);
    }
    .ui-id {
      min-width: var(--space-9);
    }
    .title {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .flag {
      width: var(--space-4);
      height: var(--space-4);
      font-size: 0.625rem;
    }
    .legend {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-1) var(--space-3);
      margin: var(--space-2) 0 0;
      font-size: 0.75rem;
      line-height: 1rem;
      color: var(--color-text-muted);
    }
    .legend .key {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
    }
    .none {
      padding: 0 var(--space-5);
      font-size: 0.875rem;
      color: var(--color-text-muted);
    }
  `,
})
export class ScenarioNav {
  /** A scenario was picked, so the drawer can close on narrow screens. */
  readonly picked = output();

  constructor() {
    // On a deep link, bring the open scenario into view once the first navigation (page load, not
    // a click) has finished. Scrolls only the list's own box, never the window, so the scenario's
    // content stays where the matrix expects it.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const injector = inject(Injector);
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        take(1),
      )
      .subscribe(() =>
        afterNextRender(
          () => {
            const box = host.parentElement;
            const current = host.querySelector<HTMLElement>('.current');
            if (box && current) box.scrollTop = current.offsetTop - box.clientHeight / 2;
          },
          { injector },
        ),
      );
  }

  protected readonly verdicts = VERDICTS;
  protected readonly build = CURRENT_BUILD;
  /** The flags this build's sidebar can show: missed and wrong, plus any others that occur. */
  protected readonly flags = (['missed', 'wrong', 'offscreen', 'stuck'] as Verdict[]).filter(
    (v) => v === 'missed' || v === 'wrong' || tally()[v] > 0,
  );
  protected readonly total = SCENARIOS.length;
  protected readonly query = signal('');

  protected readonly groups = computed(() => {
    const q = this.query().trim().toLowerCase();
    const items = SCENARIOS.filter(
      (s) => !q || `${s.id} ${s.title} ${s.library} ${s.path}`.toLowerCase().includes(q),
    ).map((s) => ({ ...s, verdict: result(s.id)?.verdict }));
    return [...new Set(items.map((s) => s.library))].map((library) => ({
      library,
      items: items.filter((s) => s.library === library),
    }));
  });
}
