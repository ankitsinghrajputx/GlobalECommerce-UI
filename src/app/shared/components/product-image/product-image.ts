import { Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { environment } from '../../../environments/environment';
import { productCategory } from '../../utils/product-category';

/**
 * Product photo with a graceful fallback: when there is no image (or it fails to load),
 * shows a category-coloured placeholder with an icon guessed from the product name.
 */
@Component({
  selector: 'app-product-image',
  templateUrl: './product-image.html',
  styleUrl: './product-image.scss',
  host: { '[class.compact]': 'compact()' },
})
export class ProductImage {
  private sanitizer = inject(DomSanitizer);

  src = input<string | null | undefined>(null);
  name = input<string>('');
  /** Small thumbnails (cart / orders): hides the category label. */
  compact = input(false);

  private failedSrc = signal<string | null>(null);

  /** Source that has finished loading, so the photo fades in instead of popping. */
  loadedSrc = signal<string | null>(null);

  resolvedSrc = computed(() => {
    const src = this.src()?.trim();
    if (!src) return null;
    // Uploaded images are stored as gateway-relative paths.
    return src.startsWith('/') ? `${environment.assetBaseUrl}${src}` : src;
  });

  showImage = computed(() => {
    const src = this.resolvedSrc();
    return !!src && this.failedSrc() !== src;
  });

  category = computed(() => productCategory(this.name()));

  // Icons are static markup from product-category.ts, never user input.
  iconSvg = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
        `stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${this.category().icon}</svg>`
    )
  );

  onError(): void {
    this.failedSrc.set(this.resolvedSrc());
  }
}
