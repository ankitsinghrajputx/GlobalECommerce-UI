import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { PaymentSelector } from '../../../payments/components/payment-selector/payment-selector';
import { StatusTimeline, TimelineStep } from '../../../../shared/components/status-timeline/status-timeline';
import { ReturnsActions, returnsFeature } from '../../../returns/store/returns.store';
import { RETURN_STATUS_LABELS, ReturnStatus } from '../../../models/return';
import { ORDER_STATUS_LABELS, Order, OrderStatus } from '../../../models/order';
import { PAYMENT_METHOD_LABELS, PaymentInput, PaymentMethod } from '../../../models/payment';
import { OrdersActions } from '../../store/orders.actions';
import { ordersFeature } from '../../store/orders.reducer';

const CONFETTI_COLORS = ['#4f46e5', '#fb641b', '#ff9f00', '#22c55e', '#ec4899', '#06b6d4'];

@Component({
  selector: 'app-order-details',
  imports: [CurrencyPipe, DatePipe, RouterLink, ProductImage, PaymentSelector, StatusTimeline],
  templateUrl: './order-details.html',
  styleUrl: './order-details.scss',
})
export class OrderDetails implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);

  order = this.store.selectSignal(ordersFeature.selectSelectedOrder);
  loading = this.store.selectSignal(ordersFeature.selectDetailsLoading);
  notFound = this.store.selectSignal(ordersFeature.selectDetailsNotFound);
  paying = this.store.selectSignal(ordersFeature.selectPaying);
  cancelling = this.store.selectSignal(ordersFeature.selectCancelling);
  orderActionError = this.store.selectSignal(ordersFeature.selectOrderActionError);

  /** Payment chosen in the "Complete your payment" panel. */
  retryPayment = signal<PaymentInput | null>(null);

  /** Set when we arrive straight from checkout / buy now. */
  justPlaced = false;

  /** Confetti pieces for the "order placed" moment: position, colour, timing and drift. */
  readonly confetti = Array.from({ length: 24 }, (_, i) => ({
    left: (i * 41) % 100,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    delay: (i * 53) % 400,
    drift: ((i * 37) % 120) - 60,
    spin: 360 + ((i * 97) % 540),
  }));

  readonly statusLabel = (status: OrderStatus) => ORDER_STATUS_LABELS[status] ?? status;
  readonly returnStatusLabel = (status: ReturnStatus) => RETURN_STATUS_LABELS[status];

  private allReturns = this.store.selectSignal(returnsFeature.selectReturns);

  /** This order's return requests. */
  orderReturns = computed(() => {
    const id = this.order()?.id;
    return id ? this.allReturns().filter((r) => r.orderId === id) : [];
  });

  /** Ordered → Shipped → Out for delivery → Delivered (empty for unpaid / cancelled orders). */
  trackingSteps = computed<TimelineStep[]>(() => {
    const o = this.order();
    if (!o || o.status === 'PendingPayment' || o.status === 'Cancelled') return [];

    const steps: Omit<TimelineStep, 'state'>[] = [
      { label: 'Ordered', date: o.paidOn && o.paymentMethod !== 'CashOnDelivery' ? o.paidOn : o.createdOn },
      { label: 'Shipped', date: o.shippedOn, note: o.trackingNumber },
      { label: 'Out for delivery', date: o.outForDeliveryOn },
      { label: 'Delivered', date: o.deliveredOn },
    ];
    const firstPending = steps.findIndex((s) => !s.date);
    return steps.map((s, i) => ({ ...s, state: s.date ? 'done' : i === firstPending ? 'current' : 'upcoming' }));
  });
  readonly methodLabel = (method: PaymentMethod) => PAYMENT_METHOD_LABELS[method] ?? method;

  ngOnInit(): void {
    this.justPlaced = this.route.snapshot.queryParamMap.has('placed');

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.store.dispatch(OrdersActions.loadOrderFailure({ error: 'Missing order id.' }));
      return;
    }

    this.store.dispatch(OrdersActions.loadOrder({ id }));
    this.store.dispatch(ReturnsActions.loadReturns());
  }

  paymentBadge(order: Order): { text: string; tone: 'success' | 'warning' | 'danger' | 'muted' } {
    switch (order.paymentStatus) {
      case 'Paid':
        return { text: 'Paid', tone: 'success' };
      case 'Failed':
        return { text: 'Payment failed', tone: 'danger' };
      case 'Voided':
        return { text: 'Not charged', tone: 'muted' };
      default:
        return order.paymentMethod === 'CashOnDelivery'
          ? { text: 'Pay on delivery', tone: 'warning' }
          : { text: 'Awaiting payment', tone: 'warning' };
    }
  }

  pay(orderId: string): void {
    const payment = this.retryPayment();
    if (!payment || this.paying()) return;
    this.store.dispatch(OrdersActions.payOrder({ orderId, payment }));
  }

  cancel(orderId: string, orderNumber: string): void {
    if (this.cancelling()) return;
    if (!confirm(`Cancel order ${orderNumber}? Your reserved items will be released.`)) return;
    this.store.dispatch(OrdersActions.cancelOrder({ orderId }));
  }
}
