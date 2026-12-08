import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { createActionGroup, props, Store } from '@ngrx/store';
import { catchError, exhaustMap, map, of, tap } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';

export const LoginPageActions = createActionGroup({
  source: 'Login Page',
  events: {
    Login: props<{ returnUrl: string }>(),
  },
});

export const AuthApiActions = createActionGroup({
  source: 'Auth API',
  events: {
    'Login Success': props<{ returnUrl: string }>(),
    'Login Failure': props<{ error: string }>(),
  },
});

/** N6. The docs' login$ effect: exhaustMap the API call, map to Login Success or Failure. */
export const login = createEffect(
  (actions$ = inject(Actions), http = inject(HttpClient)) =>
    actions$.pipe(
      ofType(LoginPageActions.login),
      exhaustMap(({ returnUrl }) =>
        http.get('/api/slow?ms=300').pipe(
          map(() => AuthApiActions.loginSuccess({ returnUrl })),
          catchError((error: { message: string }) =>
            of(AuthApiActions.loginFailure({ error: error.message })),
          ),
        ),
      ),
    ),
  { functional: true },
);

/** The example app's loginSuccess$: a non-dispatching effect that navigates. */
export const loginSuccess = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthApiActions.loginSuccess),
      tap(({ returnUrl }) => void router.navigateByUrl(returnUrl)),
    ),
  { functional: true, dispatch: false },
);

export const loginEffects = { login, loginSuccess };

/** The click dispatches Login; the effects call the API and navigate. */
@Component({
  selector: 'app-ngrx-effects-login-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell path="ngrx-effects-login">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          (click)="logIn(page)"
        >
          Log in, then page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class EffectsLoginScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly store = inject(Store);

  protected logIn(page: string): void {
    this.store.dispatch(
      LoginPageActions.login({ returnUrl: `/scenarios/ngrx-effects-login/${page}` }),
    );
  }
}
