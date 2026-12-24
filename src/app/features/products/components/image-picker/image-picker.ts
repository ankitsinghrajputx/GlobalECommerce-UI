import { Component, ElementRef, inject, input, model, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '../../../../core/utils/api-error';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { ProductService } from '../../services/products';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Product image field: upload a file (stored by ProductService) or paste an image URL.
 * Two-way binds the resulting imageUrl via [(value)].
 */
@Component({
  selector: 'app-image-picker',
  imports: [FormsModule, ProductImage],
  templateUrl: './image-picker.html',
  styleUrl: './image-picker.scss',
})
export class ImagePicker {
  private productService = inject(ProductService);

  value = model<string | null | undefined>(null);
  /** Product name, used for the placeholder preview. */
  productName = input('');
  disabled = input(false);

  uploading = signal(false);
  error = signal<string | null>(null);

  private fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  chooseFile(): void {
    this.fileInput().nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = ''; // allow re-selecting the same file
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      this.error.set('Please choose a JPEG, PNG, WebP or GIF image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      this.error.set('Image must be 5 MB or smaller.');
      return;
    }

    this.error.set(null);
    this.uploading.set(true);

    this.productService.uploadImage(file).subscribe({
      next: (path) => {
        this.uploading.set(false);
        this.value.set(path);
      },
      error: (err) => {
        this.uploading.set(false);
        this.error.set(apiErrorMessage(err, 'Upload failed. Please try again.'));
      },
    });
  }

  onUrlChange(url: string): void {
    this.error.set(null);
    this.value.set(url.trim() || null);
  }

  remove(): void {
    this.error.set(null);
    this.value.set(null);
  }
}
