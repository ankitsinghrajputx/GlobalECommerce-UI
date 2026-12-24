import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Address, AddressInput } from '../../../models/address';
import { AddressesActions } from '../../store/addresses.actions';
import { addressesFeature } from '../../store/addresses.reducer';
import { AddressForm } from '../address-form/address-form';

type Mode = { kind: 'list' } | { kind: 'add' } | { kind: 'edit'; address: Address };

/**
 * Checkout step: pick a saved delivery address, or add / edit / remove one.
 * The chosen address lives in the store (addresses.selectedAddressId) so the checkout page can use it.
 */
@Component({
  selector: 'app-address-section',
  imports: [AddressForm],
  templateUrl: './address-section.html',
  styleUrl: './address-section.scss',
})
export class AddressSection implements OnInit {
  private store = inject(Store);

  addresses = this.store.selectSignal(addressesFeature.selectAddresses);
  loaded = this.store.selectSignal(addressesFeature.selectLoaded);
  loadError = this.store.selectSignal(addressesFeature.selectLoadError);
  saving = this.store.selectSignal(addressesFeature.selectSaving);
  formError = this.store.selectSignal(addressesFeature.selectFormError);
  deletingId = this.store.selectSignal(addressesFeature.selectDeletingId);
  selectedId = this.store.selectSignal(addressesFeature.selectSelectedAddressId);

  private mode = signal<Mode>({ kind: 'list' });

  /** With no saved addresses the add form is the only thing to show. */
  showAddForm = computed(() => this.mode().kind === 'add' || (this.loaded() && this.addresses().length === 0));
  editing = computed(() => {
    const mode = this.mode();
    return mode.kind === 'edit' ? mode.address : null;
  });

  constructor() {
    // Return to the list once a save succeeds.
    inject(Actions)
      .pipe(ofType(AddressesActions.addAddressSuccess, AddressesActions.updateAddressSuccess), takeUntilDestroyed())
      .subscribe(() => this.mode.set({ kind: 'list' }));
  }

  ngOnInit(): void {
    this.store.dispatch(AddressesActions.loadAddresses());
  }

  select(address: Address): void {
    this.store.dispatch(AddressesActions.selectAddress({ id: address.id }));
  }

  startAdd(): void {
    this.store.dispatch(AddressesActions.clearFormError());
    this.mode.set({ kind: 'add' });
  }

  startEdit(address: Address, event: Event): void {
    event.stopPropagation();
    this.store.dispatch(AddressesActions.clearFormError());
    this.mode.set({ kind: 'edit', address });
  }

  remove(address: Address, event: Event): void {
    event.stopPropagation();
    if (!confirm(`Remove the address for ${address.fullName} (${address.city})?`)) return;
    this.store.dispatch(AddressesActions.deleteAddress({ id: address.id }));
  }

  cancelForm(): void {
    this.mode.set({ kind: 'list' });
  }

  saveNew(address: AddressInput): void {
    this.store.dispatch(AddressesActions.addAddress({ address }));
  }

  saveEdit(id: string, address: AddressInput): void {
    this.store.dispatch(AddressesActions.updateAddress({ id, address }));
  }

  retry(): void {
    this.store.dispatch(AddressesActions.loadAddresses());
  }
}
