import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectIsAuthenticated } from '../store/auth/auth.reducer';

export const guestGuard: CanActivateFn = () => {
  const store = inject(Store);
  const router = inject(Router);

  if (!store.selectSignal(selectIsAuthenticated)()) {
    return true;
  }

  return router.createUrlTree(['/products']);
};
