import { createFeature, createReducer, on } from '@ngrx/store';
import { AuthActions } from '../../../core/store/auth/auth.actions';
import { Order } from '../../models/order';
import { OrdersActions } from './orders.actions';

export interface OrdersState {
  orders: Order[];
  /** True once the full list has come from the server; until then `orders` may be partial. */
  listLoaded: boolean;
  listLoading: boolean;
  listError: string | null;

  selectedOrder: Order | null;
  detailsLoading: boolean;
  detailsNotFound: boolean;

  /** Checkout / buy-now in progress (including the online payment step). */
  placing: boolean;
  placeError: string | null;

  /** Retrying payment / cancelling from the order page. */
  paying: boolean;
  cancelling: boolean;
  orderActionError: string | null;

  /** Briefly true after an online payment succeeds at checkout: shows the success check-mark. */
  paymentSucceeded: boolean;
}

export const initialOrdersState: OrdersState = {
  orders: [],
  listLoaded: false,
  listLoading: false,
  listError: null,

  selectedOrder: null,
  detailsLoading: false,
  detailsNotFound: false,

  placing: false,
  placeError: null,

  paying: false,
  cancelling: false,
  orderActionError: null,

  paymentSucceeded: false,
};

/** Shows the latest version of an order; only merges into a list we already hold in full. */
function withOrder(state: OrdersState, order: Order): Partial<OrdersState> {
  return {
    selectedOrder: order,
    orders: state.listLoaded ? [order, ...state.orders.filter((o) => o.id !== order.id)] : state.orders,
  };
}

export const ordersFeature = createFeature({
  name: 'orders',
  reducer: createReducer(
    initialOrdersState,

    on(OrdersActions.checkout, OrdersActions.buyNow, (state) => ({
      ...state,
      placing: true,
      placeError: null,
      paymentSucceeded: false,
    })),
    on(OrdersActions.checkoutSuccess, OrdersActions.buyNowSuccess, (state, { order }) => ({
      ...state,
      ...withOrder(state, order),
      placing: false,
      paymentSucceeded: order.paymentStatus === 'Paid',
    })),
    on(OrdersActions.checkoutFailure, OrdersActions.buyNowFailure, (state, { error }) => ({
      ...state,
      placing: false,
      placeError: error,
    })),
    on(OrdersActions.paymentFailed, (state, { order }) => ({
      ...state,
      ...withOrder(state, order),
      placing: false,
      paying: false,
    })),
    on(OrdersActions.clearPlaceError, (state) => ({ ...state, placeError: null })),

    on(OrdersActions.payOrder, (state) => ({ ...state, paying: true, orderActionError: null })),
    on(OrdersActions.payOrderSuccess, (state, { order }) => ({ ...state, ...withOrder(state, order), paying: false })),
    on(OrdersActions.payOrderFailure, (state, { error }) => ({ ...state, paying: false, orderActionError: error })),

    on(OrdersActions.cancelOrder, (state) => ({ ...state, cancelling: true, orderActionError: null })),
    on(OrdersActions.cancelOrderSuccess, (state, { order }) => ({ ...state, ...withOrder(state, order), cancelling: false })),
    on(OrdersActions.cancelOrderFailure, (state, { error }) => ({ ...state, cancelling: false, orderActionError: error })),

    on(OrdersActions.loadOrders, (state) => ({ ...state, listLoading: true, listError: null })),
    on(OrdersActions.loadOrdersSuccess, (state, { orders }) => ({
      ...state,
      orders,
      listLoaded: true,
      listLoading: false,
    })),
    on(OrdersActions.loadOrdersFailure, (state, { error }) => ({
      ...state,
      listLoading: false,
      listError: error,
    })),

    on(OrdersActions.loadOrder, (state, { id }) => ({
      ...state,
      // Keep a just-placed order on screen instead of flashing a spinner.
      selectedOrder: state.selectedOrder?.id === id ? state.selectedOrder : null,
      detailsLoading: state.selectedOrder?.id !== id,
      detailsNotFound: false,
      orderActionError: null,
      paymentSucceeded: false,
    })),
    on(OrdersActions.loadOrderSuccess, (state, { order }) => ({
      ...state,
      selectedOrder: order,
      detailsLoading: false,
    })),
    on(OrdersActions.loadOrderFailure, (state) => ({
      ...state,
      detailsLoading: false,
      detailsNotFound: true,
    })),

    on(AuthActions.logout, () => initialOrdersState)
  ),
});
