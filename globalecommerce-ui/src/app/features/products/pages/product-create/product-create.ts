import { Component, EventEmitter, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Product } from '../../../models/product';
import { ProductService } from '../../services/products';

type NewProduct = Omit<Product, 'id' | 'isActive'>;

@Component({
  selector: 'app-product-create',
  imports: [CommonModule, FormsModule],
  templateUrl: './product-create.html',
  styleUrl: './product-create.scss',
})
export class ProductCreate {
  @Output() closed = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  saving = signal(false);
  formError = signal<string | null>(null);

  newProduct: NewProduct = this.emptyProduct();

  constructor(
    private productService: ProductService,
    private toastr: ToastrService
  ) {}

  close(): void {
    if (this.saving()) return;
    this.closed.emit();
  }

  save(form: NgForm): void {
    if (form.invalid) {
      Object.values(form.controls).forEach((control) => control.markAsTouched());
      return;
    }

    this.saving.set(true);
    this.formError.set(null);

    this.productService.createProduct(this.newProduct).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastr.success(`"${this.newProduct.name}" was created successfully.`, 'Product Created');
        this.created.emit();
      },
      error: (error) => {
        this.saving.set(false);
        const message = error?.error?.message || 'Failed to create product. Please try again.';
        this.formError.set(message);
        this.toastr.error(message, 'Create Failed');
      },
    });
  }

  private emptyProduct(): NewProduct {
    return { name: '', description: '', price: 0, stock: 0, sku: '' };
  }
}
