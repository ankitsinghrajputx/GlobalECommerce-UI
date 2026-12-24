import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Cart } from '../../models/cart';

export const CartActions = createActionGroup({
  source: 'Cart',
  events: {
    'Load Cart': emptyProps(),
    'Load Cart Success': props<{ cart: Cart }>(),
    'Load Cart Failure': props<{ error: string }>(),

    'Add Item': props<{ productId: string; productName: string; quantity: number }>(),
    'Add Item Success': props<{ cart: Cart; productId: string; productName: string }>(),
    'Add Item Failure': props<{ productId: string; error: string }>(),

    'Update Quantity': props<{ productId: string; quantity: number }>(),
    'Update Quantity Success': props<{ cart: Cart; productId: string }>(),
    'Update Quantity Failure': props<{ productId: string; error: string }>(),

    'Remove Item': props<{ productId: string }>(),
    'Remove Item Success': props<{ cart: Cart; productId: string }>(),
    'Remove Item Failure': props<{ productId: string; error: string }>(),

    'Clear Cart': emptyProps(),
    'Clear Cart Success': props<{ cart: Cart }>(),
    'Clear Cart Failure': props<{ error: string }>(),
  },
});
