import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PAGES } from '../scenario-routes';
import { ScenarioShell } from '../scenario-shell';

/**
 * A Reactive Forms form submitted with (ngSubmit). The browser fires submit in the same task as
 * the click on a submit button (F1), or as the Enter keydown in the text field (F2, implicit
 * submission). The handler saves through HttpClient (/api/slow, 300 ms) and then calls
 * router.navigate(): to the clicked button's page (SubmitEvent.submitter) in F1, to the next page
 * in F2, which has one "Save and continue" button.
 */
@Component({
  selector: 'app-reactive-submit-scenario',
  imports: [ScenarioShell, ReactiveFormsModule],
  template: `
    <app-scenario-shell [path]="path">
      <form class="pb-row form" [formGroup]="profile" (ngSubmit)="save($event)">
        <label class="pb-field">
          <span class="pb-field-label">Name</span>
          <input class="pb-input" formControlName="name" data-testid="name" autocomplete="off" />
        </label>
        @if (enter) {
          <button type="submit" class="pb-btn pb-btn-primary" data-testid="next">Save and continue</button>
        } @else {
          @for (page of pages; track page) {
            <button
              type="submit"
              class="pb-btn pb-btn-ghost"
              [value]="page"
              [attr.data-testid]="'nav-' + page"
            >
              Save, then page {{ page.toUpperCase() }}
            </button>
          }
        }
      </form>
    </app-scenario-shell>
  `,
  styles: `
    .form {
      padding: 0;
      align-items: flex-end;
    }
  `,
})
export class ReactiveSubmitScenario {
  protected readonly pages = PAGES;
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly path: string = this.route.snapshot.data['scenario'];
  protected readonly enter: boolean = this.route.snapshot.data['enter'] ?? false;

  protected readonly profile = new FormGroup({
    name: new FormControl('Ada Lovelace', { nonNullable: true, validators: Validators.required }),
  });

  protected async save(event: Event): Promise<void> {
    if (this.profile.invalid) return;
    const page = this.enter ? this.nextPage() : (event as SubmitEvent).submitter?.getAttribute('value');
    if (!page) return;
    await firstValueFrom(this.http.get('/api/slow', { params: { ms: 300, ...this.profile.getRawValue() } }));
    await this.router.navigate([page], { relativeTo: this.route });
  }

  private nextPage(): string {
    const current: string = this.route.firstChild?.snapshot.data['page'] ?? PAGES[0];
    return PAGES[(PAGES.indexOf(current) + 1) % PAGES.length];
  }
}
