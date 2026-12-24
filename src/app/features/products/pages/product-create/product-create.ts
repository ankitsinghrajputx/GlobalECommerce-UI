import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ImagePicker } from '../../components/image-picker/image-picker';
import { Store } from '@ngrx/store';
import { NewProduct, ProductsActions } from '../../store/products.actions';
import { productsFeature } from '../../store/products.reducer';

@Component({
  selector: 'app-product-create',
  imports: [CommonModule, FormsModule, ImagePicker],
  templateUrl: './product-create.html',
  styleUrl: './product-create.scss',
})
export class ProductCreate {
  private store = inject(Store);

  saving = this.store.selectSignal(productsFeature.selectSaving);
  formError = this.store.selectSignal(productsFeature.selectFormError);

  newProduct: NewProduct = this.emptyProduct();

  close(): void {
    this.store.dispatch(ProductsActions.closeAddModal());
  }

  save(form: NgForm): void {
    if (form.invalid) {
      Object.values(form.controls).forEach((control) => control.markAsTouched());
      return;
    }

    this.store.dispatch(ProductsActions.createProduct({ product: { ...this.newProduct } }));
  }

  private emptyProduct(): NewProduct {
    return { name: '', description: '', price: 0, stock: 0, sku: '', imageUrl: null };
  }
}
