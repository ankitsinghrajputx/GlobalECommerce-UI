import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, ROOT_EFFECTS_INIT, createEffect, ofType } from '@ngrx/effects';
import { concatLatestFrom } from '@ngrx/operators';
import { Store } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';
import { catchError, concatMap, filter, map, mergeMap, of, switchMap, take, tap } from 'rxjs';
import { AuthActions } from '../../../core/store/auth/auth.actions';
import { selectIsAuthenticated } from '../../../core/store/auth/auth.reducer';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { CartService } from '../services/cart.service';
import { CartActions } from './cart.actions';

/** Load the cart on startup (restored session) and whenever a user signs in. */
export const loadCartOnSession = createEffect(
  (actions$ = inject(Actions), store = inject(Store)) =>
    actions$.pipe(
      ofType(ROOT_EFFECTS_INIT, AuthActions.loginSuccess, AuthActions.registerSuccess),
      concatLatestFrom(() => store.select(selectIsAuthenticated)),
      filter(([, isAuthenticated]) => isAuthenticated),
      map(() => CartActions.loadCart())
    ),
  { functional: true }
);

export const loadCart = createEffect(
  (actions$ = inject(Actions), cartService = inject(CartService)) =>
    actions$.pipe(
      ofType(CartActions.loadCart),
      switchMap(() =>
        cartService.getCart().pipe(
          map((cart) => CartActions.loadCartSuccess({ cart })),
          catchError((error) =>
            of(CartActions.loadCartFailure({ error: apiErrorMessage(error, 'Failed to load your cart.') }))
          )
        )
      )
    ),
  { functional: true }
);

// mergeMap: adding different products in quick succession should not cancel each other.
export const addItem = createEffect(
  (actions$ = inject(Actions), cartService = inject(CartService)) =>
    actions$.pipe(
      ofType(CartActions.addItem),
      mergeMap(({ productId, productName, quantity }) =>
        cartService.addItem(productId, quantity).pipe(
          map((cart) => CartActions.addItemSuccess({ cart, productId, productName })),
          catchError((error) =>
            of(
              CartActions.addItemFailure({
                productId,
                error: apiErrorMessage(error, 'Could not add the item to your cart.'),
              })
            )
          )
        )
      )
    ),
  { functional: true }
);

// concatMap: quantity changes on the same line must apply in click order.
export const updateQuantity = createEffect(
  (actions$ = inject(Actions), cartService = inject(CartService)) =>
    actions$.pipe(
      ofType(CartActions.updateQuantity),
      concatMap(({ productId, quantity }) =>
        cartService.updateItem(productId, quantity).pipe(
          map((cart) => CartActions.updateQuantitySuccess({ cart, productId })),
          catchError((error) =>
            of(
              CartActions.updateQuantityFailure({
                productId,
                error: apiErrorMessage(error, 'Could not update the quantity.'),
              })
            )
          )
        )
      )
    ),
  { functional: true }
);

export const removeItem = createEffect(
  (actions$ = inject(Actions), cartService = inject(CartService)) =>
    actions$.pipe(
      ofType(CartActions.removeItem),
      concatMap(({ productId }) =>
        cartService.removeItem(productId).pipe(
          map((cart) => CartActions.removeItemSuccess({ cart, productId })),
          catchError((error) =>
            of(
              CartActions.removeItemFailure({
                productId,
                error: apiErrorMessage(error, 'Could not remove the item.'),
              })
            )
          )
        )
      )
    ),
  { functional: true }
);

export const clearCart = createEffect(
  (actions$ = inject(Actions), cartService = inject(CartService)) =>
    actions$.pipe(
      ofType(CartActions.clearCart),
      switchMap(() =>
        cartService.clear().pipe(
          map((cart) => CartActions.clearCartSuccess({ cart })),
          catchError((error) =>
            of(CartActions.clearCartFailure({ error: apiErrorMessage(error, 'Could not clear your cart.') }))
          )
        )
      )
    ),
  { functional: true }
);

export const showAddedToast = createEffect(
  (actions$ = inject(Actions), toastr = inject(ToastrService), router = inject(Router)) =>
    actions$.pipe(
      ofType(CartActions.addItemSuccess),
      tap(({ productName }) => {
        toastr
          .success(`"${productName}" was added to your cart. Click to view cart.`, 'Added to Cart')
          .onTap.pipe(take(1))
          .subscribe(() => router.navigate(['/cart']));
      })
    ),
  { functional: true, dispatch: false }
);

export const showErrorToasts = createEffect(
  (actions$ = inject(Actions), toastr = inject(ToastrService)) =>
    actions$.pipe(
      ofType(
        CartActions.addItemFailure,
        CartActions.updateQuantityFailure,
        CartActions.removeItemFailure,
        CartActions.clearCartFailure
      ),
      tap(({ error }) => toastr.error(error, 'Cart'))
    ),
  { functional: true, dispatch: false }
);
