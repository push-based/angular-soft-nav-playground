import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QueryClient, injectMutation, injectQuery } from '@tanstack/angular-query';
import { lastValueFrom } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { TanstackApi } from './tanstack-api';

/**
 * T2. The page shows the order list (injectQuery ['orders']). The mutation's onSuccess returns
 * queryClient.invalidateQueries(['orders']), so the mutation only settles once the list has
 * refetched; the click handler awaits mutateAsync() and then navigates.
 */
@Component({
  selector: 'app-tanstack-mutate-async-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="tanstack-mutate-async">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="order(page)">
          Order, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
    <p class="text-body-sm muted">Recent orders: {{ orders.data()?.length ?? 0 }}</p>
  `,
  styles: `
    .muted {
      color: var(--color-text-muted);
    }
  `,
})
export class TanstackMutateAsyncScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly api = inject(TanstackApi);
  private readonly queryClient = inject(QueryClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly orders = injectQuery(() => ({
    queryKey: ['orders'],
    queryFn: () => lastValueFrom(this.api.getOrders()),
  }));

  readonly placeOrder = injectMutation(() => ({
    mutationFn: () => lastValueFrom(this.api.placeOrder()),
    // Returning the promise keeps the mutation pending until the list has refetched.
    onSuccess: () => this.queryClient.invalidateQueries({ queryKey: ['orders'] }),
  }));

  protected async order(page: string): Promise<void> {
    try {
      await this.placeOrder.mutateAsync();
      await this.router.navigate([page], { relativeTo: this.route });
    } catch (error) {
      console.error(error);
    }
  }
}
