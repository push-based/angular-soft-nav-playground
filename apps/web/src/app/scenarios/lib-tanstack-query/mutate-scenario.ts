import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { injectMutation } from '@tanstack/angular-query';
import { lastValueFrom } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { TanstackApi } from './tanstack-api';

/**
 * T1. Place an order, then go to the next page: injectMutation, and the click calls
 * mutate(variables, { onSuccess }) whose onSuccess navigates. The control for this library.
 */
@Component({
  selector: 'app-tanstack-mutate-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="tanstack-mutate">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="order(page)">
          Order, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class TanstackMutateScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly api = inject(TanstackApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly placeOrder = injectMutation(() => ({
    mutationFn: () => lastValueFrom(this.api.placeOrder()),
  }));

  protected order(page: string): void {
    this.placeOrder.mutate(undefined, {
      onSuccess: () => void this.router.navigate([page], { relativeTo: this.route }),
    });
  }
}
