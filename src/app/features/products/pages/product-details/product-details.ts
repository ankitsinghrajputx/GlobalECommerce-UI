import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductsActions } from '../../store/products.actions';
import { productsFeature } from '../../store/products.reducer';

@Component({
  selector: 'app-product-details',
  imports: [CommonModule, RouterLink],
  templateUrl: './product-details.html',
  styleUrl: './product-details.scss',
})
export class ProductDetails implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);

  product = this.store.selectSignal(productsFeature.selectSelectedProduct);
  loading = this.store.selectSignal(productsFeature.selectDetailsLoading);
  notFound = this.store.selectSignal(productsFeature.selectDetailsNotFound);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.store.dispatch(ProductsActions.loadProductFailure({ error: 'Missing product id.' }));
      return;
    }

    this.store.dispatch(ProductsActions.loadProduct({ id }));
  }

  stockBadgeClass(stock: number): string {
    if (stock <= 0) return 'stock-out';
    if (stock <= 10) return 'stock-low';
    return 'stock-ok';
  }
}
