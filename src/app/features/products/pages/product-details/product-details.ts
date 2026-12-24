import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { CartActions } from '../../../cart/store/cart.actions';
import { cartFeature } from '../../../cart/store/cart.reducer';
import { ProductsActions } from '../../store/products.actions';
import { productsFeature } from '../../store/products.reducer';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { productBrand } from '../../../../shared/utils/product-category';
import { CartFeedbackService } from '../../../../shared/services/cart-feedback.service';

const MAX_QUANTITY = 100;

@Component({
  selector: 'app-product-details',
  imports: [CurrencyPipe, RouterLink, ProductImage],
  templateUrl: './product-details.html',
  styleUrl: './product-details.scss',
})
export class ProductDetails implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cartFeedback = inject(CartFeedbackService);

  product = this.store.selectSignal(productsFeature.selectSelectedProduct);
  loading = this.store.selectSignal(productsFeature.selectDetailsLoading);
  notFound = this.store.selectSignal(productsFeature.selectDetailsNotFound);

  private cartPendingIds = this.store.selectSignal(cartFeature.selectPendingProductIds);

  readonly brand = productBrand;

  quantity = signal(1);
  maxQuantity = computed(() => Math.min(this.product()?.stock ?? 0, MAX_QUANTITY));
  canPurchase = computed(() => {
    const p = this.product();
    return !!p && p.isActive && p.stock > 0;
  });
  justAdded = computed(() => {
    const p = this.product();
    return !!p && this.cartFeedback.isJustAdded(p.id);
  });
  addingToCart = computed(() => {
    const p = this.product();
    return !!p && this.cartPendingIds().includes(p.id);
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.store.dispatch(ProductsActions.loadProductFailure({ error: 'Missing product id.' }));
      return;
    }

    this.store.dispatch(ProductsActions.loadProduct({ id }));
  }

  changeQuantity(delta: number): void {
    const next = this.quantity() + delta;
    if (next < 1 || next > this.maxQuantity()) return;
    this.quantity.set(next);
  }

  /** The product photo flies into the cart icon once the add succeeds. */
  addToCart(image?: Element): void {
    const p = this.product();
    if (!p) return;

    this.cartFeedback.trackSource(p.id, image);

    this.store.dispatch(
      CartActions.addItem({ productId: p.id, productName: p.name, quantity: this.quantity() })
    );
  }

  buyNow(): void {
    const p = this.product();
    if (!p) return;

    this.router.navigate(['/checkout'], { queryParams: { buyNow: p.id, qty: this.quantity() } });
  }
}
