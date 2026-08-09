import { Component, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Product } from '../../../models/product';
import { ProductService } from '../../services/products';

@Component({
  selector: 'app-product-edit',
  imports: [CommonModule, FormsModule],
  templateUrl: './product-edit.html',
  styleUrl: './product-edit.scss',
})
export class ProductEdit implements OnInit {
  @Input({ required: true }) product!: Product;

  @Output() closed = new EventEmitter<void>();
  @Output() updated = new EventEmitter<void>();

  saving = signal(false);
  formError = signal<string | null>(null);

  editableProduct!: Product;

  constructor(
    private productService: ProductService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.editableProduct = { ...this.product };
  }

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

    this.productService.updateProduct(this.editableProduct).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastr.success(`"${this.editableProduct.name}" was updated successfully.`, 'Product Updated');
        this.updated.emit();
      },
      error: (error) => {
        this.saving.set(false);
        const message = error?.error?.message || 'Failed to update product. Please try again.';
        this.formError.set(message);
        this.toastr.error(message, 'Update Failed');
      },
    });
  }
}
