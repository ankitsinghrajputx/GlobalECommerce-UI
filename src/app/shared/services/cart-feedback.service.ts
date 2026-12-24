import { Injectable, inject, signal } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { CartActions } from '../../features/cart/store/cart.actions';
import { CartFlyService } from './cart-fly.service';

const ADDED_STATE_MS = 1600;

/**
 * Visual feedback for "Add to Cart": remembers which image the user clicked, then — only once the server
 * confirms the add — flies it into the cart and briefly marks the product as "Added".
 * A failed add (e.g. out of stock) shows no misleading animation.
 */
@Injectable({ providedIn: 'root' })
export class CartFeedbackService {
  private flyer = inject(CartFlyService);
  private sources = new Map<string, Element>();
  private timers = new Map<string, ReturnType<typeof setTimeout>>();

  /** Products that were just added successfully (drives the "✓ Added" button state). */
  readonly justAdded = signal<ReadonlySet<string>>(new Set());

  constructor() {
    const actions$ = inject(Actions);

    actions$.pipe(ofType(CartActions.addItemSuccess)).subscribe(({ productId }) => {
      this.flyer.fly(this.sources.get(productId));
      this.sources.delete(productId);
      this.markAdded(productId);
    });

    actions$.pipe(ofType(CartActions.addItemFailure)).subscribe(({ productId }) => this.sources.delete(productId));
  }

  /** Call when the user clicks "Add to Cart", passing the product image element to fly from. */
  trackSource(productId: string, source: Element | null | undefined): void {
    if (source) this.sources.set(productId, source);
  }

  isJustAdded(productId: string): boolean {
    return this.justAdded().has(productId);
  }

  private markAdded(productId: string): void {
    clearTimeout(this.timers.get(productId));
    this.justAdded.update((ids) => new Set(ids).add(productId));
    this.timers.set(
      productId,
      setTimeout(() => {
        this.justAdded.update((ids) => {
          const next = new Set(ids);
          next.delete(productId);
          return next;
        });
        this.timers.delete(productId);
      }, ADDED_STATE_MS)
    );
  }
}
