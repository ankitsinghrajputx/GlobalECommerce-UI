import { Routes } from '@angular/router';
import { ProductList } from './features/products/pages/product-list/product-list';
import { ProductDetails } from './features/products/pages/product-details/product-details';
import { Login } from './features/auth/pages/login/login';
import { Register } from './features/auth/pages/register/register';
import { CartPage } from './features/cart/pages/cart/cart';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

// Browsing pages load eagerly; checkout, orders, returns and the admin back office are lazy-loaded
// so they don't weigh down the first page load.
export const routes: Routes = [

    { path: '', redirectTo: 'products', pathMatch: 'full' },

    { path: 'login', component: Login, canActivate: [guestGuard] },

    { path: 'register', component: Register, canActivate: [guestGuard] },

    { path: 'products', component: ProductList, canActivate: [authGuard] },

    { path: 'products/:id', component: ProductDetails, canActivate: [authGuard] },

    { path: 'cart', component: CartPage, canActivate: [authGuard] },

    {
        path: 'checkout',
        canActivate: [authGuard],
        loadComponent: () => import('./features/orders/pages/checkout/checkout').then((m) => m.Checkout),
    },

    {
        path: 'orders',
        canActivate: [authGuard],
        loadComponent: () => import('./features/orders/pages/order-list/order-list').then((m) => m.OrderList),
    },

    {
        path: 'orders/:id',
        canActivate: [authGuard],
        loadComponent: () => import('./features/orders/pages/order-details/order-details').then((m) => m.OrderDetails),
    },

    {
        path: 'orders/:id/return',
        canActivate: [authGuard],
        loadComponent: () => import('./features/returns/pages/return-request/return-request').then((m) => m.ReturnRequestPage),
    },

    {
        path: 'returns',
        canActivate: [authGuard],
        loadComponent: () => import('./features/returns/pages/return-list/return-list').then((m) => m.ReturnList),
    },

    {
        path: 'returns/:id',
        canActivate: [authGuard],
        loadComponent: () => import('./features/returns/pages/return-details/return-details').then((m) => m.ReturnDetails),
    },

    {
        path: 'admin/orders',
        canActivate: [authGuard, adminGuard],
        loadComponent: () => import('./features/admin/pages/admin-orders/admin-orders').then((m) => m.AdminOrders),
    },

    {
        path: 'admin/returns',
        canActivate: [authGuard, adminGuard],
        loadComponent: () => import('./features/admin/pages/admin-returns/admin-returns').then((m) => m.AdminReturns),
    },

    { path: '**', redirectTo: 'products' }

];
