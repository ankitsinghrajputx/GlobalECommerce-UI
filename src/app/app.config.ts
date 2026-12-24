import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling, withViewTransitions } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { provideStore, provideState } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';

import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth-interceptor';
import { errorInterceptor } from './core/interceptors/error-interceptor';
import { authFeature } from './core/store/auth/auth.reducer';
import * as authEffects from './core/store/auth/auth.effects';
import { productsFeature } from './features/products/store/products.reducer';
import * as productsEffects from './features/products/store/products.effects';
import { cartFeature } from './features/cart/store/cart.reducer';
import * as cartEffects from './features/cart/store/cart.effects';
import { ordersFeature } from './features/orders/store/orders.reducer';
import * as ordersEffects from './features/orders/store/orders.effects';
import { addressesFeature } from './features/addresses/store/addresses.reducer';
import * as addressesEffects from './features/addresses/store/addresses.effects';
import { returnsEffects, returnsFeature } from './features/returns/store/returns.store';
import { adminEffects, adminFeature } from './features/admin/store/admin.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Native View Transitions API: pages cross-fade instead of swapping abruptly (see styles/_motion.scss).
    provideRouter(
      routes,
      withViewTransitions({ skipInitialTransition: true }),
      // New pages start at the top; Back restores the previous scroll position.
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })
    ),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    provideAnimations(),
    provideToastr({
      timeOut: 3500,
      positionClass: 'toast-top-right',
      preventDuplicates: true,
      closeButton: true,
    }),
    provideStore(),
    provideState(authFeature),
    provideState(productsFeature),
    provideState(cartFeature),
    provideState(ordersFeature),
    provideState(addressesFeature),
    provideState(returnsFeature),
    provideState(adminFeature),
    provideEffects(authEffects, productsEffects, cartEffects, ordersEffects, addressesEffects, returnsEffects, adminEffects),
    provideStoreDevtools({ maxAge: 25, logOnly: !isDevMode() }),
  ]
};
