import { HttpClient } from '@angular/common/http';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Navigate } from '@ngxs/router-plugin';
import { Action, Actions, ofActionSuccessful, State, type StateContext } from '@ngxs/store';
import { firstValueFrom, mergeMap, tap } from 'rxjs';

/** What /api/slow answers. */
interface Slow {
  servedAt: string;
}

const SLOW_URL = '/api/slow?ms=300';

/** X2. The handler requests /api/slow, then dispatches the router plugin's Navigate. */
export class SubmitOrder {
  static readonly type = '[Checkout] Submit order';
  constructor(public readonly path: string[]) {}
}

/** X3. An async/await handler; the component navigates when dispatch() completes. */
export class SaveDraft {
  static readonly type = '[Checkout] Save draft';
}

/** X4. The handler requests /api/slow; a root Actions listener navigates on SUCCESSFUL. */
export class PlaceOrder {
  static readonly type = '[Checkout] Place order';
  constructor(public readonly url: string) {}
}

export interface CheckoutStateModel {
  savedAt: string | null;
}

@State<CheckoutStateModel>({ name: 'ngxsCheckout', defaults: { savedAt: null } })
@Injectable()
export class CheckoutState {
  private readonly http = inject(HttpClient);

  /**
   * X2. ngxs.io "Dispatching Actions From Actions" (async example): return the HTTP Observable,
   * patch the state in tap(), then mergeMap() to ctx.dispatch() — here the router plugin's
   * Navigate, so the action completes when the navigation does.
   */
  @Action(SubmitOrder)
  submitOrder(ctx: StateContext<CheckoutStateModel>, { path }: SubmitOrder) {
    return this.http.get<Slow>(SLOW_URL).pipe(
      tap(({ servedAt }) => ctx.patchState({ savedAt: servedAt })),
      mergeMap(() => ctx.dispatch(new Navigate(path))),
    );
  }

  /**
   * X3. ngxs.io "Async Actions", the Promise version: an async handler awaits the request, so
   * NGXS completes the action (and the component's dispatch() Observable) when the Promise
   * resolves.
   */
  @Action(SaveDraft)
  async saveDraft(ctx: StateContext<CheckoutStateModel>) {
    const { servedAt } = await firstValueFrom(this.http.get<Slow>(SLOW_URL));
    ctx.patchState({ savedAt: servedAt });
  }

  /** X4. A plain async handler: return the HTTP Observable and patch the state in tap(). */
  @Action(PlaceOrder)
  placeOrder(ctx: StateContext<CheckoutStateModel>) {
    return this.http
      .get<Slow>(SLOW_URL)
      .pipe(tap(({ servedAt }) => ctx.patchState({ savedAt: servedAt })));
  }
}

/**
 * X4. ngxs.io "Actions Stream": a root service, created by an environment initializer at app
 * start, that listens to the Actions stream and tells the router to navigate. Like the docs'
 * RouteHandler, but on ofActionSuccessful (the docs' cart example), so it fires when the HTTP
 * handler completes. Its subscription exists long before the click.
 */
@Injectable({ providedIn: 'root' })
export class CheckoutNavigator {
  constructor() {
    const router = inject(Router);
    inject(Actions)
      .pipe(ofActionSuccessful(PlaceOrder), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(({ url }) => void router.navigateByUrl(url));
  }
}
