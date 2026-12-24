import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ImagePicker } from '../../components/image-picker/image-picker';
import { Store } from '@ngrx/store';
import { Product } from '../../../models/product';
import { ProductsActions } from '../../store/products.actions';
import { productsFeature } from '../../store/products.reducer';

@Component({
  selector: 'app-product-edit',
  imports: [CommonModule, FormsModule, ImagePicker],
  templateUrl: './product-edit.html',
  styleUrl: './product-edit.scss',
})
export class ProductEdit implements OnInit {
  private store = inject(Store);

  @Input({ required: true }) product!: Product;

  saving = this.store.selectSignal(productsFeature.selectSaving);
  formError = this.store.selectSignal(productsFeature.selectFormError);

  /** Local working copy so form edits don't mutate the (frozen) store object. */
  editableProduct!: Product;

  ngOnInit(): void {
    this.editableProduct = { ...this.product };
  }

  close(): void {
    this.store.dispatch(ProductsActions.closeEditModal());
  }

  save(form: NgForm): void {
    if (form.invalid) {
      Object.values(form.controls).forEach((control) => control.markAsTouched());
      return;
    }

    this.store.dispatch(ProductsActions.updateProduct({ product: { ...this.editableProduct } }));
  }
}
