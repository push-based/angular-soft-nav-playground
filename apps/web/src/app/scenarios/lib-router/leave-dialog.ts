import { inject, Injectable, signal } from '@angular/core';
import type { CanDeactivateFn } from '@angular/router';

/**
 * The state of RT17's "Leave this page?" dialog. ask() opens it and returns a promise that the
 * dialog's buttons resolve, which is what the canDeactivate guard hands the router.
 */
@Injectable()
export class LeaveDialog {
  readonly open = signal(false);
  private resolve?: (leave: boolean) => void;

  ask(): Promise<boolean> {
    this.resolve?.(false);
    this.open.set(true);
    return new Promise((resolve) => (this.resolve = resolve));
  }

  answer(leave: boolean): void {
    this.open.set(false);
    this.resolve?.(leave);
    this.resolve = undefined;
  }
}

/** Asks before leaving a page, with the in-page dialog rather than window.confirm(). */
export const confirmLeave: CanDeactivateFn<unknown> = () => inject(LeaveDialog).ask();
