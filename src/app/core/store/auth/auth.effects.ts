import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, tap } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { AuthActions } from './auth.actions';

export const login = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService)) =>
    actions$.pipe(
      ofType(AuthActions.login),
      exhaustMap(({ request, returnUrl }) =>
        authService.login(request).pipe(
          map((auth) => AuthActions.loginSuccess({ auth, returnUrl })),
          catchError((error) =>
            of(
              AuthActions.loginFailure({
                error:
                  error?.error?.message || error?.error?.Message || 'Invalid email or password.',
              })
            )
          )
        )
      )
    ),
  { functional: true }
);

export const register = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService)) =>
    actions$.pipe(
      ofType(AuthActions.register),
      exhaustMap(({ request }) =>
        authService.register(request).pipe(
          map((auth) => AuthActions.registerSuccess({ auth })),
          catchError((error) => {
            const firstValidationError = error?.error?.errors?.[0] || error?.error?.Errors?.[0];

            return of(
              AuthActions.registerFailure({
                error:
                  firstValidationError ||
                  error?.error?.message ||
                  error?.error?.Message ||
                  'Registration failed. Please try again.',
              })
            );
          })
        )
      )
    ),
  { functional: true }
);

export const persistSession = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService)) =>
    actions$.pipe(
      ofType(AuthActions.loginSuccess, AuthActions.registerSuccess, AuthActions.tokenRefreshed),
      tap(({ auth }) => authService.persistSession(auth))
    ),
  { functional: true, dispatch: false }
);

export const redirectAfterLogin = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthActions.loginSuccess),
      tap(({ returnUrl }) => router.navigateByUrl(returnUrl))
    ),
  { functional: true, dispatch: false }
);

export const redirectAfterRegister = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthActions.registerSuccess),
      tap(() => router.navigateByUrl('/products'))
    ),
  { functional: true, dispatch: false }
);

export const logout = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthActions.logout),
      tap(() => {
        // The reducer has already cleared the store; storage still holds the refresh token to revoke.
        const { refreshToken } = AuthService.readStoredSession();

        if (refreshToken) {
          authService.revokeToken(refreshToken).subscribe({ error: () => {} });
        }

        authService.clearSession();
        router.navigate(['/login']);
      })
    ),
  { functional: true, dispatch: false }
);
