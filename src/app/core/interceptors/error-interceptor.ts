import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { catchError, filter, switchMap, take, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { AuthActions } from '../store/auth/auth.actions';
import { selectRefreshToken } from '../store/auth/auth.reducer';

function withToken(req: HttpRequest<unknown>, token: string) {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const store = inject(Store);

  const isAuthEndpoint =
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/register') ||
    req.url.includes('/auth/refresh-token') ||
    req.url.includes('/auth/revoke-token');

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || isAuthEndpoint) {
        return throwError(() => error);
      }

      const refreshToken = store.selectSignal(selectRefreshToken)();

      if (!refreshToken) {
        store.dispatch(AuthActions.logout());
        return throwError(() => error);
      }

      // Another request already triggered a refresh — wait for it instead of firing another.
      if (authService.isRefreshing) {
        return authService.refreshedToken$.pipe(
          filter((token): token is string => token !== null),
          take(1),
          switchMap((token) => next(withToken(req, token)))
        );
      }

      authService.isRefreshing = true;
      authService.refreshedToken$.next(null);

      return authService.refreshAccessToken(refreshToken).pipe(
        switchMap((auth) => {
          authService.isRefreshing = false;
          store.dispatch(AuthActions.tokenRefreshed({ auth }));
          authService.refreshedToken$.next(auth.token);
          return next(withToken(req, auth.token));
        }),
        catchError((refreshError) => {
          authService.isRefreshing = false;
          store.dispatch(AuthActions.logout());
          return throwError(() => refreshError);
        })
      );
    })
  );
};
