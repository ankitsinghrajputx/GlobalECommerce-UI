import { Component, OnInit, inject } from '@angular/core';
import { Product } from '../../../models/product';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductCreate } from '../product-create/product-create';
import { ProductEdit } from '../product-edit/product-edit';
import { AuthActions } from '../../../../core/store/auth/auth.actions';
import { selectUser } from '../../../../core/store/auth/auth.reducer';
import { ProductsActions } from '../../store/products.actions';
import { productsFeature } from '../../store/products.reducer';

@Component({
  selector: 'app-product-list',
  imports: [CommonModule, FormsModule, RouterLink, ProductCreate, ProductEdit],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  currentUser = this.store.selectSignal(selectUser);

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

  logout(): void {
    this.store.dispatch(AuthActions.logout());
  }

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

  stockBadgeClass(stock: number): string {
    if (stock <= 0) return 'stock-out';
    if (stock <= 10) return 'stock-low';
    return 'stock-ok';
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
