import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { PAGES } from '../scenario-routes';
import { ScenarioShell } from '../scenario-shell';

/**
 * A radio group bound to a FormControl, as in the RadioControlValueAccessor docs: every radio has
 * the same formControlName. Clicking a radio fires change; the
 * RadioControlValueAccessor sets the control's value, and its valueChanges subscription calls
 * router.navigate() to that page, all synchronously in the click's task.
 */
@Component({
  selector: 'app-radio-scenario',
  imports: [ScenarioShell, ReactiveFormsModule],
  template: `
    <app-scenario-shell path="forms-radio-navigate">
      <fieldset class="pb-row group" [formGroup]="form">
        <legend class="pb-field-label">Show page</legend>
        @for (page of pages; track page) {
          <label class="pb-row option">
            <input
              type="radio"
              name="page"
              [value]="page"
              formControlName="page"
              [attr.data-testid]="'nav-' + page"
            />
            Page {{ page.toUpperCase() }}
          </label>
        }
      </fieldset>
    </app-scenario-shell>
  `,
  styles: `
    .group {
      margin: 0;
      padding: 0;
      border: none;
    }
    .option {
      padding: 0;
      gap: var(--space-2);
    }
  `,
})
export class RadioScenario {
  protected readonly pages = PAGES;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly form = new FormGroup({
    page: new FormControl<string>(this.route.snapshot.firstChild?.data['page'] ?? PAGES[0], {
      nonNullable: true,
    }),
  });

  constructor() {
    this.form.controls.page.valueChanges.pipe(takeUntilDestroyed()).subscribe((page) => {
      void this.router.navigate([page], { relativeTo: this.route });
    });
  }
}
