import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { ToastrService } from 'ngx-toastr';
import { Observable, catchError, concatMap, exhaustMap, map, of, switchMap, tap, timer } from 'rxjs';
import { Action } from '@ngrx/store';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { CartActions } from '../../cart/store/cart.actions';
import { Order } from '../../models/order';
import { PaymentInput } from '../../models/payment';
import { OrderService } from '../services/order.service';
import { OrdersActions } from './orders.actions';

/** How long the "Payment successful" check-mark shows before navigating to the order. */
const SUCCESS_ANIMATION_MS = 900;

/**
 * Places an order, then — for online methods, which come back as PendingPayment — pays it straight away.
 * A declined (or failed) payment yields Payment Failed: the order exists and can be paid again or cancelled.
 */
function placeAndPay(
  orderService: OrderService,
  place$: Observable<Order>,
  payment: PaymentInput,
  fromCheckout: boolean,
  success: (order: Order) => Action,
  failure: (error: string) => Action
): Observable<Action> {
  return place$.pipe(
    switchMap((order) => {
      if (order.status !== 'PendingPayment') return of(success(order));

      return orderService.pay(order.id, payment).pipe(
        map((paid) => (paid.paymentStatus === 'Paid' ? success(paid) : OrdersActions.paymentFailed({ order: paid, fromCheckout }))),
        catchError((error) =>
          of(
            OrdersActions.paymentFailed({
              order: {
                ...order,
                paymentStatus: 'Failed',
                paymentFailureReason: apiErrorMessage(error, 'The payment could not be completed. Please try again.'),
              },
              fromCheckout,
            })
          )
        )
      );
    }),
    catchError((error) => of(failure(apiErrorMessage(error, 'Could not place your order.'))))
  );
}

// exhaustMap on both: a double-click on "Place order" must never create two orders.
export const checkout = createEffect(
  (actions$ = inject(Actions), orderService = inject(OrderService)) =>
    actions$.pipe(
      ofType(OrdersActions.checkout),
      exhaustMap(({ addressId, payment }) =>
        placeAndPay(
          orderService,
          orderService.checkout(addressId, payment.method),
          payment,
          true,
          (order) => OrdersActions.checkoutSuccess({ order }),
          (error) => OrdersActions.checkoutFailure({ error })
        )
      )
    ),
  { functional: true }
);

export const buyNow = createEffect(
  (actions$ = inject(Actions), orderService = inject(OrderService)) =>
    actions$.pipe(
      ofType(OrdersActions.buyNow),
      exhaustMap(({ productId, quantity, addressId, payment }) =>
        placeAndPay(
          orderService,
          orderService.buyNow(productId, quantity, addressId, payment.method),
          payment,
          false,
          (order) => OrdersActions.buyNowSuccess({ order }),
          (error) => OrdersActions.buyNowFailure({ error })
        )
      )
    ),
  { functional: true }
);

/**
 * A failed checkout usually means stock or prices moved; after a declined payment the server has already
 * turned the cart into the (unpaid) order. Either way, refresh the cart so the badge is right.
 */
export const reloadCartAfterCheckoutIssue = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(OrdersActions.checkoutFailure, OrdersActions.paymentFailed),
      map(() => CartActions.loadCart())
    ),
  { functional: true }
);

export const orderPlaced = createEffect(
  (actions$ = inject(Actions), router = inject(Router), toastr = inject(ToastrService)) =>
    actions$.pipe(
      ofType(OrdersActions.checkoutSuccess, OrdersActions.buyNowSuccess),
      // After an online payment, let the success check-mark play before leaving checkout.
      concatMap((action) => timer(action.order.paymentStatus === 'Paid' ? SUCCESS_ANIMATION_MS : 0).pipe(map(() => action))),
      tap(({ order }) => {
        toastr.success(
          order.paymentStatus === 'Paid'
            ? `Payment received. Order ${order.orderNumber} has been placed.`
            : `Order ${order.orderNumber} has been placed.`,
          'Order Placed'
        );
        router.navigate(['/orders', order.id], { queryParams: { placed: 1 }, replaceUrl: true });
      })
    ),
  { functional: true, dispatch: false }
);

export const paymentFailed = createEffect(
  (actions$ = inject(Actions), router = inject(Router), toastr = inject(ToastrService)) =>
    actions$.pipe(
      ofType(OrdersActions.paymentFailed),
      tap(({ order }) => {
        toastr.error(order.paymentFailureReason ?? 'Your payment was not completed.', 'Payment Failed');
        router.navigate(['/orders', order.id], { queryParams: { payment: 'failed' }, replaceUrl: true });
      })
    ),
  { functional: true, dispatch: false }
);

export const payOrder = createEffect(
  (actions$ = inject(Actions), orderService = inject(OrderService)) =>
    actions$.pipe(
      ofType(OrdersActions.payOrder),
      exhaustMap(({ orderId, payment }) =>
        orderService.pay(orderId, payment).pipe(
          map((order) =>
            order.paymentStatus === 'Paid'
              ? OrdersActions.payOrderSuccess({ order })
              : OrdersActions.paymentFailed({ order, fromCheckout: false })
          ),
          catchError((error) =>
            of(OrdersActions.payOrderFailure({ error: apiErrorMessage(error, 'The payment could not be completed.') }))
          )
        )
      )
    ),
  { functional: true }
);

export const cancelOrder = createEffect(
  (actions$ = inject(Actions), orderService = inject(OrderService)) =>
    actions$.pipe(
      ofType(OrdersActions.cancelOrder),
      exhaustMap(({ orderId }) =>
        orderService.cancel(orderId).pipe(
          map((order) => OrdersActions.cancelOrderSuccess({ order })),
          catchError((error) =>
            of(OrdersActions.cancelOrderFailure({ error: apiErrorMessage(error, 'Could not cancel the order.') }))
          )
        )
      )
    ),
  { functional: true }
);

export const orderActionToasts = createEffect(
  (actions$ = inject(Actions), toastr = inject(ToastrService)) =>
    actions$.pipe(
      ofType(OrdersActions.payOrderSuccess, OrdersActions.cancelOrderSuccess),
      tap((action) =>
        action.type === OrdersActions.payOrderSuccess.type
          ? toastr.success(`Payment received for ${action.order.orderNumber}.`, 'Payment Successful')
          : toastr.info(`${action.order.orderNumber} was cancelled.`, 'Order Cancelled')
      )
    ),
  { functional: true, dispatch: false }
);

export const loadOrders = createEffect(
  (actions$ = inject(Actions), orderService = inject(OrderService)) =>
    actions$.pipe(
      ofType(OrdersActions.loadOrders),
      switchMap(() =>
        orderService.getMyOrders().pipe(
          map((orders) => OrdersActions.loadOrdersSuccess({ orders })),
          catchError((error) =>
            of(OrdersActions.loadOrdersFailure({ error: apiErrorMessage(error, 'Failed to load your orders.') }))
          )
        )
      )
    ),
  { functional: true }
);

export const loadOrder = createEffect(
  (actions$ = inject(Actions), orderService = inject(OrderService)) =>
    actions$.pipe(
      ofType(OrdersActions.loadOrder),
      switchMap(({ id }) =>
        orderService.getOrder(id).pipe(
          map((order) => OrdersActions.loadOrderSuccess({ order })),
          catchError((error) =>
            of(OrdersActions.loadOrderFailure({ error: apiErrorMessage(error, 'Order not found.') }))
          )
        )
      )
    ),
  { functional: true }
);
