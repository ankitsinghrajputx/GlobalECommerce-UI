import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

/**
 * "Fly to cart" effect: a copy of the product image arcs from where the user clicked into the navbar
 * cart icon (marked with `data-cart-target`). Purely visual — skipped when reduced motion is preferred
 * or the elements can't be found.
 */
@Injectable({ providedIn: 'root' })
export class CartFlyService {
  private document = inject(DOCUMENT);

  fly(source: Element | null | undefined): void {
    const target = this.document.querySelector('[data-cart-target]');
    const view = this.document.defaultView;

    if (!source || !target || !view || view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    if (from.width === 0 || to.width === 0) return;

    // Start as a square thumbnail centred on the source so tall/wide images look the same.
    const size = Math.min(from.width, from.height, 160);
    const startX = from.left + from.width / 2 - size / 2;
    const startY = from.top + from.height / 2 - size / 2;
    const endX = to.left + to.width / 2 - size / 2;
    const endY = to.top + to.height / 2 - size / 2;

    const clone = source.cloneNode(true) as HTMLElement;
    Object.assign(clone.style, {
      position: 'fixed',
      left: `${startX}px`,
      top: `${startY}px`,
      width: `${size}px`,
      height: `${size}px`,
      margin: '0',
      borderRadius: '0.75rem',
      overflow: 'hidden',
      zIndex: '2000',
      pointerEvents: 'none',
      boxShadow: '0 12px 28px rgba(16, 24, 40, 0.28)',
      willChange: 'transform, opacity',
    });
    this.document.body.appendChild(clone);

    const dx = endX - startX;
    const dy = endY - startY;

    // Two-stage path: lift up first, then dive into the cart — reads as an arc.
    const animation = clone.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90}px) scale(0.55)`, opacity: 0.95, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.12)`, opacity: 0.4 },
      ],
      { duration: 700, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' }
    );

    animation.onfinish = () => clone.remove();
    animation.oncancel = () => clone.remove();
  }
}
