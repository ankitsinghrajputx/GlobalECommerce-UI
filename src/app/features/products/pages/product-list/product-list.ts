import { Component, OnInit, computed, inject } from '@angular/core';
import { Product } from '../../../models/product';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductCreate } from '../product-create/product-create';
import { ProductEdit } from '../product-edit/product-edit';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { productBrand } from '../../../../shared/utils/product-category';
import { CartFeedbackService } from '../../../../shared/services/cart-feedback.service';
import { CartActions } from '../../../cart/store/cart.actions';
import { cartFeature } from '../../../cart/store/cart.reducer';
import { ProductsActions } from '../../store/products.actions';
import { productsFeature } from '../../store/products.reducer';

@Component({
  selector: 'app-product-list',
  imports: [CommonModule, FormsModule, RouterLink, ProductCreate, ProductEdit, ProductImage],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cartFeedback = inject(CartFeedbackService);

  private cartPendingIds = this.store.selectSignal(cartFeature.selectPendingProductIds);

  products = this.store.selectSignal(productsFeature.selectItems);
  searchTerm = this.store.selectSignal(productsFeature.selectSearchTerm);
  loading = this.store.selectSignal(productsFeature.selectLoading);

  pageNumber = this.store.selectSignal(productsFeature.selectPageNumber);
  pageSize = this.store.selectSignal(productsFeature.selectPageSize);
  totalCount = this.store.selectSignal(productsFeature.selectTotalCount);
  totalPages = this.store.selectSignal(productsFeature.selectTotalPages);
  rangeStart = this.store.selectSignal(productsFeature.selectRangeStart);
  rangeEnd = this.store.selectSignal(productsFeature.selectRangeEnd);
  pageNumbers = this.store.selectSignal(productsFeature.selectPageNumbers);

  showAddModal = this.store.selectSignal(productsFeature.selectShowAddModal);
  editingProduct = this.store.selectSignal(productsFeature.selectEditingProduct);

  deletingProduct = this.store.selectSignal(productsFeature.selectDeletingProduct);
  deleting = this.store.selectSignal(productsFeature.selectDeleting);
  deleteError = this.store.selectSignal(productsFeature.selectDeleteError);

  /** Placeholder cards shown while a page loads (one per expected product). */
  skeletons = computed(() => Array.from({ length: Math.min(this.pageSize(), 12) }, (_, i) => i));

  readonly brand = productBrand;

  ngOnInit(): void {
    this.store.dispatch(ProductsActions.enterListPage());
    this.openEditFromQueryParam();
  }

  onSearch(searchTerm: string): void {
    this.store.dispatch(ProductsActions.searchChanged({ searchTerm }));
  }

  clearSearch(): void {
    this.store.dispatch(ProductsActions.searchCleared());
  }

  changePageSize(pageSize: number): void {
    this.store.dispatch(ProductsActions.pageSizeChanged({ pageSize }));
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.pageNumber()) return;

    this.store.dispatch(ProductsActions.pageChanged({ pageNumber: page }));
  }

  previousPage(): void {
    this.goToPage(this.pageNumber() - 1);
  }

  nextPage(): void {
    this.goToPage(this.pageNumber() + 1);
  }

  // Purchase

  canPurchase(product: Product): boolean {
    return product.isActive && product.stock > 0;
  }

  isAddingToCart(productId: string): boolean {
    return this.cartPendingIds().includes(productId);
  }

  justAdded(productId: string): boolean {
    return this.cartFeedback.isJustAdded(productId);
  }

  /** `image` is the card's photo — it flies into the cart icon once the add succeeds. */
  addToCart(product: Product, image?: Element): void {
    this.cartFeedback.trackSource(product.id, image);
    this.store.dispatch(
      CartActions.addItem({ productId: product.id, productName: product.name, quantity: 1 })
    );
  }

  buyNow(product: Product): void {
    this.router.navigate(['/checkout'], { queryParams: { buyNow: product.id, qty: 1 } });
  }

  // Add product

  openAddModal(): void {
    this.store.dispatch(ProductsActions.openAddModal());
  }

  // Edit product

  openEditModal(product: Product): void {
    this.store.dispatch(ProductsActions.openEditModal({ product }));
  }

  private openEditFromQueryParam(): void {
    const editId = this.route.snapshot.queryParamMap.get('edit');
    if (!editId) return;

    this.store.dispatch(ProductsActions.openEditModalById({ id: editId }));
    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  // Delete product

  confirmDelete(product: Product): void {
    this.store.dispatch(ProductsActions.confirmDelete({ product }));
  }

  cancelDelete(): void {
    this.store.dispatch(ProductsActions.cancelDelete());
  }

  deleteConfirmed(): void {
    this.store.dispatch(ProductsActions.deleteProduct());
  }
}
