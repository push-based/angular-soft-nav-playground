import { afterRenderEffect, Component, type ElementRef, inject, viewChild } from '@angular/core';
import { ScenarioLinks } from '../scenario-links';
import { ScenarioShell } from '../scenario-shell';
import { LeaveDialog } from './leave-dialog';

/**
 * routerLinks to pages behind a canDeactivate guard that asks first. The click starts the
 * navigation; the guard opens an in-page <dialog> and returns a promise. The navigation waits
 * until a second click, on Leave, resolves it, and only then does the URL change and the next page
 * render. Stay resolves false and cancels the navigation.
 */
@Component({
  selector: 'app-can-deactivate-scenario',
  imports: [ScenarioShell, ScenarioLinks],
  template: `
    <app-scenario-shell path="router-can-deactivate-dialog"><app-scenario-links /></app-scenario-shell>
    <dialog #dialog class="pb-card leave" (cancel)="$event.preventDefault(); leave.answer(false)">
      <p class="pb-card-title">Leave this page?</p>
      <p class="pb-card-body">Changes you made on this page will be lost.</p>
      <div class="pb-row actions">
        <button type="button" class="pb-btn pb-btn-ghost" data-testid="cancel" (click)="leave.answer(false)">
          Stay
        </button>
        <button type="button" class="pb-btn pb-btn-primary" data-testid="confirm" (click)="leave.answer(true)">
          Leave
        </button>
      </div>
    </dialog>
  `,
  styles: `
    .leave {
      max-width: 24rem;
    }
    /* .pb-card sets display, which would otherwise show the dialog while it's closed. */
    .leave:not([open]) {
      display: none;
    }
    .actions {
      padding: 0;
      justify-content: flex-end;
    }
  `,
})
export class CanDeactivateScenario {
  protected readonly leave = inject(LeaveDialog);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // Browser only: afterRenderEffect never runs on the server.
    afterRenderEffect(() => {
      const el = this.dialog().nativeElement;
      if (this.leave.open() && !el.open) el.showModal();
      else if (!this.leave.open() && el.open) el.close();
    });
  }
}
