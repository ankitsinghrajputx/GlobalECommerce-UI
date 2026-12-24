import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { CartItem } from '../../../models/cart';
import { CartActions } from '../../store/cart.actions';
import { cartFeature } from '../../store/cart.reducer';

const MAX_QUANTITY = 100;

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink, ProductImage],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class CartPage implements OnInit {
  private store = inject(Store);

  readonly maxQuantity = MAX_QUANTITY;

  items = this.store.selectSignal(cartFeature.selectItems);
  totalQuantity = this.store.selectSignal(cartFeature.selectTotalQuantity);
  subtotal = this.store.selectSignal(cartFeature.selectSubtotal);
  isEmpty = this.store.selectSignal(cartFeature.selectIsEmpty);
  loaded = this.store.selectSignal(cartFeature.selectLoaded);
  loading = this.store.selectSignal(cartFeature.selectLoading);
  clearing = this.store.selectSignal(cartFeature.selectClearing);
  pendingProductIds = this.store.selectSignal(cartFeature.selectPendingProductIds);

  ngOnInit(): void {
    // Refresh so prices/stock edits made elsewhere are reflected.
    this.store.dispatch(CartActions.loadCart());
  }

  isPending(productId: string): boolean {
    return this.pendingProductIds().includes(productId);
  }

  changeQuantity(item: CartItem, delta: number): void {
    const quantity = item.quantity + delta;
    if (quantity < 1 || quantity > MAX_QUANTITY) return;

    this.store.dispatch(CartActions.updateQuantity({ productId: item.productId, quantity }));
  }

  remove(item: CartItem): void {
    this.store.dispatch(CartActions.removeItem({ productId: item.productId }));
  }

  clear(): void {
    this.store.dispatch(CartActions.clearCart());
  }
}
