import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';

/**
 * A5. The Signal Forms submission guide's "handling side effects" flow: the click calls
 * submit(form, action); submit() marks fields touched and validates, the action saves through
 * HttpClient (/api/slow), and when submit() resolves true the handler navigates. The fields
 * start valid, and nothing shows the submitting state, so the only DOM change is the next page.
 */
@Component({
  selector: 'app-signal-forms-submit-scenario',
  imports: [ScenarioShell, FormField],
  template: `
    <app-scenario-shell path="angular-signal-forms-submit">
      <div class="pb-stack fields">
        <label class="pb-field">
          <span class="pb-field-label">Name</span>
          <input class="pb-input" [formField]="contactForm.name" />
        </label>
        <label class="pb-field">
          <span class="pb-field-label">Email</span>
          <input class="pb-input" type="email" [formField]="contactForm.email" />
        </label>
        <div class="pb-row">
          @for (page of pages; track page) {
            <button
              type="button"
              class="pb-btn pb-btn-ghost"
              [attr.data-testid]="'nav-' + page"
              (click)="onSave(page)"
            >
              Save, then page {{ page.toUpperCase() }}
            </button>
          }
        </div>
      </div>
    </app-scenario-shell>
  `,
  styles: `
    .fields {
      max-width: 24rem;
    }
  `,
})
export class SignalFormsSubmitScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly contactModel = signal({ name: 'Ada Lovelace', email: 'ada@example.com' });
  protected readonly contactForm = form(this.contactModel, (schemaPath) => {
    required(schemaPath.name);
    required(schemaPath.email);
    email(schemaPath.email);
  });

  protected async onSave(page: string): Promise<void> {
    const success = await submit(this.contactForm, async (field) => {
      await firstValueFrom(this.http.get('/api/slow', { params: { ms: 300, ...field().value() } }));
    });
    if (success) await this.router.navigate([page], { relativeTo: this.route });
  }
}
