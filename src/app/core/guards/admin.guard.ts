import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectUser } from '../store/auth/auth.reducer';

/** Back-office pages: Admin role only (the API enforces this too). */
export const adminGuard: CanActivateFn = () => {
  const user = inject(Store).selectSignal(selectUser)();
  return user?.role === 'Admin' ? true : inject(Router).createUrlTree(['/products']);
};
