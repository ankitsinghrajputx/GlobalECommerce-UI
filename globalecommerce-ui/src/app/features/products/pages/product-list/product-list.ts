import { Component, OnInit, computed, signal } from '@angular/core';
import { Product } from '../../../models/product';
import { ProductService } from '../../services/products';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ProductCreate } from '../product-create/product-create';
import { ProductEdit } from '../product-edit/product-edit';
import { AuthService } from '../../../../core/services/auth.service';

const SEARCH_DEBOUNCE_MS = 350;

@Component({
  selector: 'app-product-list',
  imports: [CommonModule, FormsModule, RouterLink, ProductCreate, ProductEdit],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList implements OnInit {
  products = signal<Product[]>([]);

  searchTerm = '';
  loading = signal(false);

  pageNumber = signal(1);
  pageSize = signal(10);
  totalCount = signal(0);
  totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize())));

  rangeStart = computed(() =>
    this.totalCount() === 0 ? 0 : (this.pageNumber() - 1) * this.pageSize() + 1
  );
  rangeEnd = computed(() => Math.min(this.pageNumber() * this.pageSize(), this.totalCount()));

  pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.pageNumber();
    const windowSize = 5;

    let start = Math.max(1, current - Math.floor(windowSize / 2));
    const end = Math.min(total, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);

    const pages: number[] = [];
    for (let page = start; page <= end; page++) pages.push(page);
    return pages;
  });

  showAddModal = signal(false);
  editingProduct = signal<Product | null>(null);

  deletingProduct = signal<Product | null>(null);
  deleting = signal(false);
  deleteError = signal<string | null>(null);

  private searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private productService: ProductService,
    private route: ActivatedRoute,
    private router: Router,
    public authService: AuthService,
    private toastr: ToastrService
  ) {
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  ngOnInit(): void {
    this.loadProducts();
    this.openEditFromQueryParam();
  }

  loadProducts(): void {
    this.loading.set(true);

    this.productService
      .getProducts(this.pageNumber(), this.pageSize(), this.searchTerm.trim())
      .subscribe({
        next: (response) => {
          this.products.set(response.data.items);
          this.totalCount.set(response.data.totalCount);
          this.loading.set(false);
        },
        error: (error) => {
          console.error('ERROR:', error);
          this.loading.set(false);
        },
      });
  }

  onSearch(): void {
    if (this.searchDebounceTimer) {
      clearTimeout(this.searchDebounceTimer);
    }

    this.searchDebounceTimer = setTimeout(() => {
      this.pageNumber.set(1);
      this.loadProducts();
    }, SEARCH_DEBOUNCE_MS);
  }

  clearSearch(): void {
    if (this.searchDebounceTimer) {
      clearTimeout(this.searchDebounceTimer);
    }

    this.searchTerm = '';
    this.pageNumber.set(1);
    this.loadProducts();
  }

  changePageSize(size: number): void {
    this.pageSize.set(size);
    this.pageNumber.set(1);
    this.loadProducts();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.pageNumber()) return;

    this.pageNumber.set(page);
    this.loadProducts();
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
    this.showAddModal.set(true);
  }

  closeAddModal(): void {
    this.showAddModal.set(false);
  }

  onProductCreated(): void {
    this.showAddModal.set(false);
    this.pageNumber.set(1);
    this.loadProducts();
  }

  // Edit product

  openEditModal(product: Product): void {
    this.editingProduct.set(product);
  }

  closeEditModal(): void {
    this.editingProduct.set(null);
  }

  onProductUpdated(): void {
    this.editingProduct.set(null);
    this.loadProducts();
  }

  private openEditFromQueryParam(): void {
    const editId = this.route.snapshot.queryParamMap.get('edit');
    if (!editId) return;

    this.productService.getProduct(editId).subscribe({
      next: (response) => this.openEditModal(response.data),
      error: () => {},
    });

    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  // Delete product

  confirmDelete(product: Product): void {
    this.deleteError.set(null);
    this.deletingProduct.set(product);
  }

  cancelDelete(): void {
    if (this.deleting()) return;
    this.deletingProduct.set(null);
  }

  deleteConfirmed(): void {
    const product = this.deletingProduct();
    if (!product) return;

    this.deleting.set(true);
    this.deleteError.set(null);

    this.productService.deleteProduct(product.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deletingProduct.set(null);
        this.toastr.success(`"${product.name}" was deleted successfully.`, 'Product Deleted');

        if (this.products().length === 1 && this.pageNumber() > 1) {
          this.pageNumber.set(this.pageNumber() - 1);
        }

        this.loadProducts();
      },
      error: (error) => {
        this.deleting.set(false);
        const message = error?.error?.message || 'Failed to delete product. Please try again.';
        this.deleteError.set(message);
        this.toastr.error(message, 'Delete Failed');
      },
    });
  }
}
