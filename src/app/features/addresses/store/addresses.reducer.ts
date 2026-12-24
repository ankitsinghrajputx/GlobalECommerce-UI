import { createFeature, createReducer, createSelector, on } from '@ngrx/store';
import { AuthActions } from '../../../core/store/auth/auth.actions';
import { Address } from '../../models/address';
import { AddressesActions } from './addresses.actions';

export interface AddressesState {
  addresses: Address[];
  loaded: boolean;
  loading: boolean;
  loadError: string | null;

  /** Add / update in progress, and its validation error. */
  saving: boolean;
  formError: string | null;

  deletingId: string | null;

  /** Delivery address chosen for checkout. */
  selectedAddressId: string | null;
}

export const initialAddressesState: AddressesState = {
  addresses: [],
  loaded: false,
  loading: false,
  loadError: null,
  saving: false,
  formError: null,
  deletingId: null,
  selectedAddressId: null,
};

/** Keeps the current choice if it still exists, otherwise falls back to the default (or first) address. */
function resolveSelection(addresses: Address[], current: string | null): string | null {
  if (current && addresses.some((a) => a.id === current)) return current;
  return (addresses.find((a) => a.isDefault) ?? addresses[0])?.id ?? null;
}

/** Applies a saved address; if it became the default, clears the flag on the others. */
function upsert(addresses: Address[], saved: Address): Address[] {
  const updated = addresses.map((a) =>
    a.id === saved.id ? saved : saved.isDefault && a.isDefault ? { ...a, isDefault: false } : a
  );

  return updated.some((a) => a.id === saved.id) ? updated : [saved, ...updated];
}

export const addressesFeature = createFeature({
  name: 'addresses',
  reducer: createReducer(
    initialAddressesState,

    on(AddressesActions.loadAddresses, (state) => ({ ...state, loading: true, loadError: null })),
    on(AddressesActions.loadAddressesSuccess, (state, { addresses }) => ({
      ...state,
      addresses,
      loaded: true,
      loading: false,
      selectedAddressId: resolveSelection(addresses, state.selectedAddressId),
    })),
    on(AddressesActions.loadAddressesFailure, (state, { error }) => ({
      ...state,
      loading: false,
      loadError: error,
    })),

    on(AddressesActions.addAddress, AddressesActions.updateAddress, (state) => ({
      ...state,
      saving: true,
      formError: null,
    })),
    on(AddressesActions.addAddressSuccess, (state, { address }) => ({
      ...state,
      saving: false,
      addresses: upsert(state.addresses, address),
      // A newly added address is the one the user wants to deliver to.
      selectedAddressId: address.id,
    })),
    on(AddressesActions.updateAddressSuccess, (state, { address }) => ({
      ...state,
      saving: false,
      addresses: upsert(state.addresses, address),
    })),
    on(AddressesActions.addAddressFailure, AddressesActions.updateAddressFailure, (state, { error }) => ({
      ...state,
      saving: false,
      formError: error,
    })),
    on(AddressesActions.clearFormError, (state) => ({ ...state, formError: null })),

    on(AddressesActions.deleteAddress, (state, { id }) => ({ ...state, deletingId: id })),
    on(AddressesActions.deleteAddressSuccess, (state, { id }) => {
      const addresses = state.addresses.filter((a) => a.id !== id);
      return {
        ...state,
        deletingId: null,
        addresses,
        selectedAddressId: resolveSelection(addresses, state.selectedAddressId === id ? null : state.selectedAddressId),
      };
    }),
    on(AddressesActions.deleteAddressFailure, (state) => ({ ...state, deletingId: null })),

    on(AddressesActions.selectAddress, (state, { id }) => ({ ...state, selectedAddressId: id })),

    on(AuthActions.logout, () => initialAddressesState)
  ),
  extraSelectors: ({ selectAddresses, selectSelectedAddressId }) => ({
    selectSelectedAddress: createSelector(
      selectAddresses,
      selectSelectedAddressId,
      (addresses, id) => addresses.find((a) => a.id === id) ?? null
    ),
  }),
});
