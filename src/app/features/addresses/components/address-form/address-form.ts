import { Component, OnInit, input, output } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Address, AddressInput, AddressLabel, INDIAN_STATES } from '../../../models/address';

/** Add / edit form for a delivery address. Emits the entered values; saving is handled by the parent. */
@Component({
  selector: 'app-address-form',
  imports: [FormsModule],
  templateUrl: './address-form.html',
  styleUrl: './address-form.scss',
})
export class AddressForm implements OnInit {
  /** Address being edited; omit to add a new one. */
  address = input<Address | null>(null);
  saving = input(false);
  error = input<string | null>(null);
  /** Whether the user can cancel (false when they have no saved address yet). */
  cancellable = input(true);

  save = output<AddressInput>();
  cancel = output<void>();

  readonly states = INDIAN_STATES;
  readonly labels: AddressLabel[] = ['Home', 'Work', 'Other'];

  model: AddressInput = {
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    landmark: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    label: 'Home',
    isDefault: false,
  };

  get isEdit(): boolean {
    return !!this.address();
  }

  ngOnInit(): void {
    const existing = this.address();
    if (existing) {
      const { id, ...fields } = existing;
      this.model = { ...this.model, ...fields, label: (existing.label as AddressLabel) || 'Home' };
    }
  }

  submit(form: NgForm): void {
    if (form.invalid) {
      Object.values(form.controls).forEach((control) => control.markAsTouched());
      return;
    }

    this.save.emit({
      ...this.model,
      phone: this.model.phone.replace(/\s+/g, ''),
      line2: this.model.line2?.trim() || null,
      landmark: this.model.landmark?.trim() || null,
    });
  }
}
