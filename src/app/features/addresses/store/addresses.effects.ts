import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { ToastrService } from 'ngx-toastr';
import { catchError, concatMap, exhaustMap, map, mergeMap, of, switchMap, tap } from 'rxjs';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { AddressService } from '../services/address.service';
import { AddressesActions } from './addresses.actions';

export const loadAddresses = createEffect(
  (actions$ = inject(Actions), addressService = inject(AddressService)) =>
    actions$.pipe(
      ofType(AddressesActions.loadAddresses),
      switchMap(() =>
        addressService.getMyAddresses().pipe(
          map((addresses) => AddressesActions.loadAddressesSuccess({ addresses })),
          catchError((error) =>
            of(AddressesActions.loadAddressesFailure({ error: apiErrorMessage(error, 'Could not load your addresses.') }))
          )
        )
      )
    ),
  { functional: true }
);

export const addAddress = createEffect(
  (actions$ = inject(Actions), addressService = inject(AddressService)) =>
    actions$.pipe(
      ofType(AddressesActions.addAddress),
      exhaustMap(({ address }) =>
        addressService.add(address).pipe(
          map((saved) => AddressesActions.addAddressSuccess({ address: saved })),
          catchError((error) =>
            of(AddressesActions.addAddressFailure({ error: apiErrorMessage(error, 'Could not save the address.') }))
          )
        )
      )
    ),
  { functional: true }
);

export const updateAddress = createEffect(
  (actions$ = inject(Actions), addressService = inject(AddressService)) =>
    actions$.pipe(
      ofType(AddressesActions.updateAddress),
      concatMap(({ id, address }) =>
        addressService.update(id, address).pipe(
          map((saved) => AddressesActions.updateAddressSuccess({ address: saved })),
          catchError((error) =>
            of(AddressesActions.updateAddressFailure({ error: apiErrorMessage(error, 'Could not update the address.') }))
          )
        )
      )
    ),
  { functional: true }
);

export const deleteAddress = createEffect(
  (actions$ = inject(Actions), addressService = inject(AddressService)) =>
    actions$.pipe(
      ofType(AddressesActions.deleteAddress),
      mergeMap(({ id }) =>
        addressService.delete(id).pipe(
          map(() => AddressesActions.deleteAddressSuccess({ id })),
          catchError((error) =>
            of(AddressesActions.deleteAddressFailure({ id, error: apiErrorMessage(error, 'Could not delete the address.') }))
          )
        )
      )
    ),
  { functional: true }
);

/** Deleting the default makes the server pick a new one - reload so the "Default" badge is right. */
export const reloadAfterDelete = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(AddressesActions.deleteAddressSuccess),
      map(() => AddressesActions.loadAddresses())
    ),
  { functional: true }
);

export const addressToasts = createEffect(
  (actions$ = inject(Actions), toastr = inject(ToastrService)) =>
    actions$.pipe(
      ofType(
        AddressesActions.addAddressSuccess,
        AddressesActions.updateAddressSuccess,
        AddressesActions.deleteAddressSuccess,
        AddressesActions.deleteAddressFailure
      ),
      tap((action) => {
        switch (action.type) {
          case AddressesActions.addAddressSuccess.type:
            toastr.success('Address saved.', 'Delivery Address');
            break;
          case AddressesActions.updateAddressSuccess.type:
            toastr.success('Address updated.', 'Delivery Address');
            break;
          case AddressesActions.deleteAddressSuccess.type:
            toastr.success('Address removed.', 'Delivery Address');
            break;
          case AddressesActions.deleteAddressFailure.type:
            toastr.error(action.error, 'Delivery Address');
            break;
        }
      })
    ),
  { functional: true, dispatch: false }
);
