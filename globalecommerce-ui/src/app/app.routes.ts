import { Routes } from '@angular/router';
import { ProductList } from './features/products/pages/product-list/product-list';
import { ProductDetails } from './features/products/pages/product-details/product-details';
import { Login } from './features/auth/pages/login/login';
import { Register } from './features/auth/pages/register/register';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [

    { path: '', redirectTo: 'products', pathMatch: 'full' },

    { path: 'login', component: Login, canActivate: [guestGuard] },

    { path: 'register', component: Register, canActivate: [guestGuard] },

    { path: 'products', component: ProductList, canActivate: [authGuard] },

    { path: 'products/:id', component: ProductDetails, canActivate: [authGuard] },

    { path: '**', redirectTo: 'products' }

];
