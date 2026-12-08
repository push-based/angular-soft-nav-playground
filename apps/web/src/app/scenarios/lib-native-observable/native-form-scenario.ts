import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ScenarioShell } from '../scenario-shell';
import { nativeObservable, supportsWhen } from './native-observable';

/**
 * NO14. Observable.from(an iterable): a small filter form whose submit buttons pick the page.
 * form.when('submit') calls preventDefault() in inspect() (the subscriber runs synchronously in
 * the dispatch, so it can), then Observable.from(new FormData(form, submitter)) iterates the
 * form's entries and reduce() folds them into route params. The Promise reduce() returns goes
 * through switchMap; navigate() runs in its reaction, a microtask after the submit event, which
 * the click on the submit button dispatched.
 */
@Component({
  selector: 'app-native-form-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="native-from-iterable">
      <form #form class="pb-row filters">
        <label class="pb-field">
          <span class="pb-field-label">Sort</span>
          <select class="pb-input" name="sort">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        @for (page of pages; track page) {
          <button
            type="submit"
            class="pb-btn pb-btn-ghost"
            name="page"
            [value]="page"
            [attr.data-testid]="'nav-' + page"
          >
            Show page {{ page.toUpperCase() }}
          </button>
        }
      </form>
    </app-scenario-shell>
    @if (unsupported()) {
      <p class="text-body-sm warning">This browser has no EventTarget.prototype.when().</p>
    }
  `,
  styles: `
    .filters {
      padding: 0;
      align-items: flex-end;
    }
    .warning {
      color: var(--color-error-600);
    }
  `,
})
export class NativeFormScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly form = viewChild.required<ElementRef<HTMLFormElement>>('form');
  protected readonly unsupported = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const form = this.form().nativeElement;
      if (!supportsWhen(form)) {
        this.unsupported.set(true);
        return;
      }
      const Observable = nativeObservable();
      const controller = new AbortController();
      destroyRef.onDestroy(() => controller.abort());
      form
        .when<SubmitEvent>('submit')
        .inspect((event) => event.preventDefault())
        .switchMap((event) =>
          Observable.from(new FormData(form, event.submitter) as unknown as Iterable<[string, FormDataEntryValue]>)
            .reduce<Record<string, string>>(
              (params, [name, value]) => ({ ...params, [name]: String(value) }),
              {},
            ),
        )
        .subscribe(
          ({ page, ...queryParams }) =>
            void this.router.navigate([page], { relativeTo: this.route, queryParams }),
          { signal: controller.signal },
        );
    });
  }
}
