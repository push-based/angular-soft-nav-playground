import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { rxActions } from '@rx-angular/state/actions';
import { rxEffects } from '@rx-angular/state/effects';
import { exhaustMap, map } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';

/**
 * R1. The control. A declared rxActions channel (`go`) dispatched from the template, and the
 * navigation registered as a side effect with rxEffects, as the RxAngular docs prescribe for
 * Observable-triggered side effects. Everything runs synchronously in the click.
 */
@Component({
  selector: 'app-rx-actions-effects-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="rx-angular-actions-effects">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="actions.go(page)">
          Go to page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class RxActionsEffectsScenario {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly pages = ['a', 'b', 'c'];

  protected readonly actions = rxActions<{ go: string }>();

  private readonly effects = rxEffects(({ register }) => {
    register(this.actions.go$, (page) => void this.router.navigate([page], { relativeTo: this.route }));
  });
}

/**
 * R2. The docs' `on<Key>` binder: actions.onSave(save$ => save$.pipe(exhaustMap(request)), effect).
 * The docs' login example alerts on success; here the side effect navigates, like a redirect
 * after login or save.
 */
@Component({
  selector: 'app-rx-actions-on-binder-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="rx-angular-actions-http">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="actions.save(page)">
          Save, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class RxActionsOnBinderScenario {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly pages = ['a', 'b', 'c'];

  protected readonly actions = rxActions<{ save: string }>();

  private readonly saveEffect = this.actions.onSave(
    (save$) => save$.pipe(exhaustMap((page) => this.http.get('/api/slow?ms=300').pipe(map(() => page)))),
    (page) => void this.router.navigate([page], { relativeTo: this.route }),
  );
}
