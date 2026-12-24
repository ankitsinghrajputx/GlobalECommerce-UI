import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Store } from '@ngrx/store';
import { AuthActions } from '../../../core/store/auth/auth.actions';
import { selectUser } from '../../../core/store/auth/auth.reducer';
import { cartFeature } from '../../../features/cart/store/cart.reducer';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
  host: {
    '[class.scrolled]': 'scrolled()',
    '(window:scroll)': 'onScroll()',
  },
})
export class Navbar {
  private store = inject(Store);

  user = this.store.selectSignal(selectUser);
  cartCount = this.store.selectSignal(cartFeature.selectTotalQuantity);
  isAdmin = computed(() => this.user()?.role === 'Admin');

  /** True for a moment after the cart count goes up: pops the badge and wiggles the icon. */
  bump = signal(false);
  scrolled = signal(false);

  private previousCount: number | null = null;
  private bumpTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect(() => {
      const count = this.cartCount();
      untracked(() => {
        if (this.previousCount !== null && count > this.previousCount) this.playBump();
        this.previousCount = count;
      });
    });
  }

  onScroll(): void {
    const scrolled = window.scrollY > 4;
    if (scrolled !== this.scrolled()) this.scrolled.set(scrolled);
  }

  logout(): void {
    this.store.dispatch(AuthActions.logout());
  }

  private playBump(): void {
    // Restart the animation even if the previous bump is still running (rapid adds).
    clearTimeout(this.bumpTimer);
    this.bump.set(false);
    requestAnimationFrame(() => {
      this.bump.set(true);
      this.bumpTimer = setTimeout(() => this.bump.set(false), 650);
    });
  }
}
