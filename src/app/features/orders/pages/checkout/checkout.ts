import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { cartFeature } from '../../../cart/store/cart.reducer';
import { ProductsActions } from '../../../products/store/products.actions';
import { productsFeature } from '../../../products/store/products.reducer';
import { OrdersActions } from '../../store/orders.actions';
import { ordersFeature } from '../../store/orders.reducer';
import { AddressSection } from '../../../addresses/components/address-section/address-section';
import { addressesFeature } from '../../../addresses/store/addresses.reducer';
import { PaymentSelector } from '../../../payments/components/payment-selector/payment-selector';
import { PAYMENT_METHOD_LABELS, PaymentInput, PaymentMethod, isOnlineMethod } from '../../../models/payment';

const MAX_QUANTITY = 100;

/**
 * Order confirmation step. Two modes:
 *  - /checkout                         → places an order for the whole cart
 *  - /checkout?buyNow=<id>&qty=<n>     → places an order for a single product (Buy Now), cart untouched
 */
@Component({
  selector: 'app-checkout',
  imports: [CurrencyPipe, NgTemplateOutlet, RouterLink, ProductImage, AddressSection, PaymentSelector],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);

  buyNowProductId: string | null = null;
  buyNowQuantity = signal(1);

  // Cart mode
  cartItems = this.store.selectSignal(cartFeature.selectItems);
  cartTotalQuantity = this.store.selectSignal(cartFeature.selectTotalQuantity);
  cartSubtotal = this.store.selectSignal(cartFeature.selectSubtotal);
  cartLoaded = this.store.selectSignal(cartFeature.selectLoaded);
  private cartPendingIds = this.store.selectSignal(cartFeature.selectPendingProductIds);
  cartBusy = computed(() => this.cartPendingIds().length > 0);

  // Buy-now mode
  product = this.store.selectSignal(productsFeature.selectSelectedProduct);
  productLoading = this.store.selectSignal(productsFeature.selectDetailsLoading);
  productNotFound = this.store.selectSignal(productsFeature.selectDetailsNotFound);
  maxBuyNowQuantity = computed(() => Math.min(this.product()?.stock ?? 0, MAX_QUANTITY));
  buyNowAvailable = computed(() => {
    const p = this.product();
    return !!p && p.isActive && p.stock > 0;
  });
  buyNowTotal = computed(() => (this.product()?.price ?? 0) * this.buyNowQuantity());

  selectedAddress = this.store.selectSignal(addressesFeature.selectSelectedAddress);

  /** Complete payment selection from the payment step, or null while incomplete. */
  payment = signal<PaymentInput | null>(null);
  isOnline = computed(() => isOnlineMethod(this.payment()?.method));
  readonly methodLabel = (method: PaymentMethod) => PAYMENT_METHOD_LABELS[method];

  placing = this.store.selectSignal(ordersFeature.selectPlacing);
  placeError = this.store.selectSignal(ordersFeature.selectPlaceError);
  paymentSucceeded = this.store.selectSignal(ordersFeature.selectPaymentSucceeded);

  get isBuyNow(): boolean {
    return !!this.buyNowProductId;
  }

  ngOnInit(): void {
    this.store.dispatch(OrdersActions.clearPlaceError());

    const params = this.route.snapshot.queryParamMap;
    this.buyNowProductId = params.get('buyNow');

    if (this.buyNowProductId) {
      const qty = Number(params.get('qty'));
      this.buyNowQuantity.set(Number.isInteger(qty) && qty > 0 ? Math.min(qty, MAX_QUANTITY) : 1);
      this.store.dispatch(ProductsActions.loadProduct({ id: this.buyNowProductId }));
    }
  }

  changeBuyNowQuantity(delta: number): void {
    const next = this.buyNowQuantity() + delta;
    if (next < 1 || next > this.maxBuyNowQuantity()) return;
    this.buyNowQuantity.set(next);
  }

  placeOrder(): void {
    const addressId = this.selectedAddress()?.id;
    const payment = this.payment();
    if (this.placing() || !addressId || !payment) return;

    if (this.buyNowProductId) {
      this.store.dispatch(
        OrdersActions.buyNow({ productId: this.buyNowProductId, quantity: this.buyNowQuantity(), addressId, payment })
      );
    } else {
      this.store.dispatch(OrdersActions.checkout({ addressId, payment }));
    }
  }
}
