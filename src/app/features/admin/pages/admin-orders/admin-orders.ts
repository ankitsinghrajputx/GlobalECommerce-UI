import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { ORDER_STATUS_LABELS, Order, OrderStatus } from '../../../models/order';
import { PAYMENT_METHOD_LABELS } from '../../../models/payment';
import { FulfillmentStep } from '../../services/admin.service';
import { AdminActions, adminFeature } from '../../store/admin.store';

interface NextStep {
  step: FulfillmentStep;
  label: string;
}

/** Back office: all orders, with the next fulfilment step for each (Ship → Out for delivery → Delivered). */
@Component({
  selector: 'app-admin-orders',
  imports: [CurrencyPipe, DatePipe, FormsModule],
  templateUrl: './admin-orders.html',
  styleUrl: './admin-orders.scss',
})
export class AdminOrders implements OnInit {
  private store = inject(Store);

  readonly filters: { value: OrderStatus | null; label: string }[] = [
    { value: null, label: 'All' },
    { value: 'Placed', label: 'To ship' },
    { value: 'Shipped', label: 'Shipped' },
    { value: 'OutForDelivery', label: 'Out for delivery' },
    { value: 'Delivered', label: 'Delivered' },
    { value: 'PendingPayment', label: 'Awaiting payment' },
    { value: 'Cancelled', label: 'Cancelled' },
  ];

  list = this.store.selectSignal(adminFeature.selectOrders);
  busyIds = this.store.selectSignal(adminFeature.selectBusyIds);

  search = signal('');
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  readonly statusLabel = (s: OrderStatus) => ORDER_STATUS_LABELS[s] ?? s;
  readonly methodLabel = (o: Order) => (o.paymentMethod ? PAYMENT_METHOD_LABELS[o.paymentMethod] : '—');

  ngOnInit(): void {
    const current = this.list().query;
    this.search.set(current.search ?? '');
    this.load({ ...current });
  }

  setFilter(status: OrderStatus | null): void {
    this.load({ ...this.list().query, status, pageNumber: 1 });
  }

  onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load({ ...this.list().query, search: value, pageNumber: 1 }), 350);
  }

  goToPage(pageNumber: number): void {
    this.load({ ...this.list().query, pageNumber });
  }

  nextStep(order: Order): NextStep | null {
    switch (order.status) {
      case 'Placed':
        return { step: 'ship', label: 'Ship order' };
      case 'Shipped':
        return { step: 'out-for-delivery', label: 'Out for delivery' };
      case 'OutForDelivery':
        return { step: 'deliver', label: 'Mark delivered' };
      default:
        return null;
    }
  }

  advance(order: Order, step: FulfillmentStep): void {
    this.store.dispatch(AdminActions.advanceOrder({ orderId: order.id, step }));
  }

  isBusy(id: string): boolean {
    return this.busyIds().includes(id);
  }

  private load(query: { status?: string | null; search?: string | null; pageNumber: number; pageSize: number }): void {
    this.store.dispatch(AdminActions.loadOrders({ query }));
  }
}
