import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Navigate } from '@ngxs/router-plugin';
import { Store } from '@ngxs/store';
import { ScenarioShell } from '../scenario-shell';
import { PlaceOrder, SaveDraft, SubmitOrder } from './checkout.state';

/** Which NGXS pattern the buttons use, from route data. */
export type NgxsMode = 'navigate' | 'action-navigate' | 'dispatch-subscribe' | 'action-successful';

const LABELS: Record<NgxsMode, string> = {
  navigate: 'Navigate to',
  'action-navigate': 'Submit, then',
  'dispatch-subscribe': 'Save, then',
  'action-successful': 'Place order, then',
};

/**
 * X1–X4. Buttons that dispatch NGXS actions; `mode` (route data) picks which documented pattern
 * leads from the click to the navigation.
 */
@Component({
  selector: 'app-ngxs-pages-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button type="button" class="pb-btn pb-btn-ghost" [attr.data-testid]="'nav-' + page" (click)="go(page)">
          {{ label }} page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class NgxsPagesScenario {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  /** From route data: the scenario's path and its mode. */
  protected readonly path: string = this.route.snapshot.data['scenario'];
  private readonly mode: NgxsMode = this.route.snapshot.data['mode'];
  protected readonly label = LABELS[this.mode];
  protected readonly pages = ['a', 'b', 'c'];

  protected go(page: string): void {
    const target = ['/scenarios', this.path, page];
    switch (this.mode) {
      // X1. The router plugin docs: store.dispatch(new Navigate([...])) in a click handler.
      case 'navigate':
        this.store.dispatch(new Navigate(target));
        break;
      // X2. The action handler requests /api/slow, then dispatches Navigate itself.
      case 'action-navigate':
        this.store.dispatch(new SubmitOrder(target));
        break;
      // X3. "Fire and wait": subscribe to dispatch() and navigate once the async action completes.
      case 'dispatch-subscribe':
        this.store
          .dispatch(new SaveDraft())
          .subscribe(() => void this.router.navigate([page], { relativeTo: this.route }));
        break;
      // X4. Only dispatch; CheckoutNavigator (root) navigates on ofActionSuccessful(PlaceOrder).
      case 'action-successful':
        this.store.dispatch(new PlaceOrder(target.join('/')));
        break;
    }
  }
}
