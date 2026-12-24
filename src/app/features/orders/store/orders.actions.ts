import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Order } from '../../models/order';
import { PaymentInput } from '../../models/payment';

export const OrdersActions = createActionGroup({
  source: 'Orders',
  events: {
    // Place an order; for online methods the effect pays it straight away.
    'Checkout': props<{ addressId: string; payment: PaymentInput }>(),
    'Checkout Success': props<{ order: Order }>(),
    'Checkout Failure': props<{ error: string }>(),

    'Buy Now': props<{ productId: string; quantity: number; addressId: string; payment: PaymentInput }>(),
    'Buy Now Success': props<{ order: Order }>(),
    'Buy Now Failure': props<{ error: string }>(),

    /** The order exists but its online payment was declined (or could not be completed). */
    'Payment Failed': props<{ order: Order; fromCheckout: boolean }>(),

    // Retry payment / cancel from the order page.
    'Pay Order': props<{ orderId: string; payment: PaymentInput }>(),
    'Pay Order Success': props<{ order: Order }>(),
    'Pay Order Failure': props<{ error: string }>(),

    'Cancel Order': props<{ orderId: string }>(),
    'Cancel Order Success': props<{ order: Order }>(),
    'Cancel Order Failure': props<{ error: string }>(),

    'Clear Place Error': emptyProps(),

    'Load Orders': emptyProps(),
    'Load Orders Success': props<{ orders: Order[] }>(),
    'Load Orders Failure': props<{ error: string }>(),

    'Load Order': props<{ id: string }>(),
    'Load Order Success': props<{ order: Order }>(),
    'Load Order Failure': props<{ error: string }>(),
  },
});
