import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { OrderItem } from '../../../models/order';
import { RETURN_REASONS, RefundMethod, ReturnReason } from '../../../models/return';
import { OrdersActions } from '../../../orders/store/orders.actions';
import { ordersFeature } from '../../../orders/store/orders.reducer';
import { ReturnsActions, returnsFeature } from '../../store/returns.store';

/**
 * "Return items" page for a delivered order: choose items and quantities, a reason, and (for cash-on-delivery
 * orders) where the refund should go. Pickup is from the order's delivery address.
 */
@Component({
  selector: 'app-return-request',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, ProductImage],
  templateUrl: './return-request.html',
  styleUrl: './return-request.scss',
})
export class ReturnRequestPage implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);

  readonly reasons = RETURN_REASONS;

  order = this.store.selectSignal(ordersFeature.selectSelectedOrder);
  loading = this.store.selectSignal(ordersFeature.selectDetailsLoading);
  notFound = this.store.selectSignal(ordersFeature.selectDetailsNotFound);
  submitting = this.store.selectSignal(returnsFeature.selectSubmitting);
  submitError = this.store.selectSignal(returnsFeature.selectSubmitError);

  /** Selected quantity per order line (0 = not returning). */
  quantities = signal<Record<string, number>>({});
  reason = signal<ReturnReason | null>(null);
  comments = signal('');

  refundMethod = signal<RefundMethod>('Upi');
  upiId = signal('');
  bankAccountName = signal('');
  bankAccountNumber = signal('');
  bankIfsc = signal('');

  submitted = signal(false);

  returnableItems = computed(() => (this.order()?.items ?? []).filter((i) => i.returnableQuantity > 0));
  paidOnline = computed(() => {
    const method = this.order()?.paymentMethod;
    return !!method && method !== 'CashOnDelivery';
  });

  selectedLines = computed(() =>
    this.returnableItems()
      .map((item) => ({ item, quantity: this.quantities()[item.id] ?? 0 }))
      .filter((line) => line.quantity > 0)
  );
  refundTotal = computed(() => this.selectedLines().reduce((sum, l) => sum + l.item.unitPrice * l.quantity, 0));

  needsDetails = computed(() => RETURN_REASONS.find((r) => r.value === this.reason())?.needsDetails ?? false);

  // Validation (mirrors the API rules so problems show before submitting).
  itemsError = computed(() => (this.selectedLines().length ? null : 'Select at least one item to return.'));
  reasonError = computed(() => (this.reason() ? null : 'Choose a reason for the return.'));
  commentsError = computed(() =>
    this.needsDetails() && this.comments().trim().length < 10 ? 'Please describe the problem (at least 10 characters).' : null
  );
  refundError = computed(() => {
    if (this.paidOnline()) return null;
    if (this.refundMethod() === 'Upi') {
      return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(this.upiId().trim()) ? null : 'Enter a valid UPI ID, e.g. name@okaxis.';
    }
    if (!this.bankAccountName().trim()) return 'Enter the account holder name.';
    if (!/^\d{9,18}$/.test(this.bankAccountNumber())) return 'Enter a valid account number (9-18 digits).';
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(this.bankIfsc())) return 'Enter a valid IFSC code, e.g. HDFC0001234.';
    return null;
  });
  valid = computed(() => !this.itemsError() && !this.reasonError() && !this.commentsError() && !this.refundError());

  ngOnInit(): void {
    this.store.dispatch(ReturnsActions.clearSubmitError());
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.store.dispatch(OrdersActions.loadOrder({ id }));
  }

  isSelected(item: OrderItem): boolean {
    return (this.quantities()[item.id] ?? 0) > 0;
  }

  toggle(item: OrderItem): void {
    this.setQuantity(item, this.isSelected(item) ? 0 : item.returnableQuantity);
  }

  setQuantity(item: OrderItem, quantity: number): void {
    const clamped = Math.max(0, Math.min(quantity, item.returnableQuantity));
    this.quantities.update((q) => ({ ...q, [item.id]: clamped }));
  }

  onIfscInput(value: string): void {
    this.bankIfsc.set(value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11));
  }

  onAccountInput(value: string): void {
    this.bankAccountNumber.set(value.replace(/\D/g, '').slice(0, 18));
  }

  submit(): void {
    this.submitted.set(true);
    const order = this.order();
    if (!order || !this.valid() || this.submitting()) return;

    const cod = !this.paidOnline();
    this.store.dispatch(
      ReturnsActions.createReturn({
        input: {
          orderId: order.id,
          items: this.selectedLines().map((l) => ({ orderItemId: l.item.id, quantity: l.quantity })),
          reason: this.reason()!,
          comments: this.comments().trim() || null,
          refundMethod: cod ? this.refundMethod() : 'OriginalPayment',
          upiId: cod && this.refundMethod() === 'Upi' ? this.upiId().trim() : null,
          bankAccountName: cod && this.refundMethod() === 'BankTransfer' ? this.bankAccountName().trim() : null,
          bankAccountNumber: cod && this.refundMethod() === 'BankTransfer' ? this.bankAccountNumber() : null,
          bankIfsc: cod && this.refundMethod() === 'BankTransfer' ? this.bankIfsc() : null,
        },
      })
    );
  }
}
