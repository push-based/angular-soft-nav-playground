import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { ORDERS, PLACE_ORDER } from './operations';

/**
 * G1 and G2. The click calls apollo.mutate(PlaceOrder) and navigates in the subscribe callback.
 * With `refetchQueries` (route data, G2), the page also watches the Orders query, and the mutation
 * refetches it by name with awaitRefetchQueries, so the Observable emits only after the list has
 * been refetched.
 */
@Component({
  selector: 'app-apollo-mutate-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="order(page)">
          Order, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
    @if (orderCount; as count) {
      <p class="text-body-sm muted">Recent orders: {{ count() }}</p>
    }
  `,
  styles: `
    .muted {
      color: var(--color-text-muted);
    }
  `,
})
export class ApolloMutateScenario {
  private readonly route = inject(ActivatedRoute);
  /** From route data: 'apollo-mutate' or 'apollo-mutate-refetch-queries'. */
  protected readonly path: string = this.route.snapshot.data['scenario'];
  private readonly refetchQueries: boolean = this.route.snapshot.data['refetchQueries'];
  protected readonly pages = ['a', 'b', 'c'];
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);

  /** G2 only: the active Orders query that the mutation refetches. */
  protected readonly orderCount = this.refetchQueries
    ? toSignal(
        this.apollo
          .watchQuery({ query: ORDERS })
          .valueChanges.pipe(map(({ data }) => data?.orders?.length ?? 0)),
        { initialValue: 0 },
      )
    : null;

  protected order(page: string): void {
    this.apollo
      .mutate({
        mutation: PLACE_ORDER,
        ...(this.refetchQueries && { refetchQueries: ['Orders'], awaitRefetchQueries: true }),
      })
      .subscribe({
        next: () => void this.router.navigate([page], { relativeTo: this.route }),
        error: (error) => console.error('there was an error sending the mutation', error),
      });
  }
}
