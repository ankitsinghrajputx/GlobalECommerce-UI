import { createFeature, createReducer, createSelector, on } from '@ngrx/store';
import { AuthActions } from '../../../core/store/auth/auth.actions';
import { Cart } from '../../models/cart';
import { OrdersActions } from '../../orders/store/orders.actions';
import { CartActions } from './cart.actions';

export interface CartState {
  cart: Cart;
  loaded: boolean;
  loading: boolean;
  clearing: boolean;
  /** Products with an add/update/remove request in flight, so their buttons can show progress. */
  pendingProductIds: string[];
  error: string | null;
}

const emptyCart: Cart = { items: [], totalQuantity: 0, subtotal: 0 };

export const initialCartState: CartState = {
  cart: emptyCart,
  loaded: false,
  loading: false,
  clearing: false,
  pendingProductIds: [],
  error: null,
};

const withPending = (ids: string[], id: string) => (ids.includes(id) ? ids : [...ids, id]);
const withoutPending = (ids: string[], id: string) => ids.filter((x) => x !== id);

export const cartFeature = createFeature({
  name: 'cart',
  reducer: createReducer(
    initialCartState,

    on(CartActions.loadCart, (state) => ({ ...state, loading: true, error: null })),
    on(CartActions.loadCartSuccess, (state, { cart }) => ({
      ...state,
      cart,
      loaded: true,
      loading: false,
    })),
    on(CartActions.loadCartFailure, (state, { error }) => ({ ...state, loading: false, error })),

    on(
      CartActions.addItem,
      CartActions.updateQuantity,
      CartActions.removeItem,
      (state, { productId }) => ({
        ...state,
        pendingProductIds: withPending(state.pendingProductIds, productId),
        error: null,
      })
    ),
    on(
      CartActions.addItemSuccess,
      CartActions.updateQuantitySuccess,
      CartActions.removeItemSuccess,
      (state, { cart, productId }) => ({
        ...state,
        cart,
        loaded: true,
        pendingProductIds: withoutPending(state.pendingProductIds, productId),
      })
    ),
    on(
      CartActions.addItemFailure,
      CartActions.updateQuantityFailure,
      CartActions.removeItemFailure,
      (state, { productId, error }) => ({
        ...state,
        pendingProductIds: withoutPending(state.pendingProductIds, productId),
        error,
      })
    ),

    on(CartActions.clearCart, (state) => ({ ...state, clearing: true, error: null })),
    on(CartActions.clearCartSuccess, (state, { cart }) => ({ ...state, cart, clearing: false })),
    on(CartActions.clearCartFailure, (state, { error }) => ({ ...state, clearing: false, error })),

    // The server empties the cart as part of checkout.
    on(OrdersActions.checkoutSuccess, (state) => ({ ...state, cart: emptyCart })),

    on(AuthActions.logout, () => initialCartState)
  ),
  extraSelectors: ({ selectCart }) => ({
    selectItems: createSelector(selectCart, (cart) => cart.items),
    selectTotalQuantity: createSelector(selectCart, (cart) => cart.totalQuantity),
    selectSubtotal: createSelector(selectCart, (cart) => cart.subtotal),
    selectIsEmpty: createSelector(selectCart, (cart) => cart.items.length === 0),
  }),
});
