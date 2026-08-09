import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, filter, switchMap, take, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

function withToken(req: HttpRequest<unknown>, token: string) {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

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

      if (!authService.refreshTokenValue) {
        authService.logout();
        router.navigate(['/login']);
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

      return authService.refreshAccessToken().pipe(
        switchMap((newToken) => {
          authService.isRefreshing = false;
          authService.refreshedToken$.next(newToken);
          return next(withToken(req, newToken));
        }),
        catchError((refreshError) => {
          authService.isRefreshing = false;
          authService.logout();
          router.navigate(['/login']);
          return throwError(() => refreshError);
        })
      );
    })
  );
};
