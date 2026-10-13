import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { concatLatestFrom } from '@ngrx/operators';
import { Store } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';
import { EMPTY, catchError, exhaustMap, map, of, switchMap, tap, timer } from 'rxjs';
import { ProductService } from '../services/products';
import { ProductsActions } from './products.actions';
import { productsFeature } from './products.reducer';

const SEARCH_DEBOUNCE_MS = 350;

function errorMessage(error: any, fallback: string): string {
  return error?.error?.message || fallback;
}

/** Any change to the list query (or the data behind it) reloads the current page. */
export const reloadProducts = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(
        ProductsActions.enterListPage,
        ProductsActions.pageChanged,
        ProductsActions.pageSizeChanged,
        ProductsActions.createProductSuccess,
        ProductsActions.updateProductSuccess,
        ProductsActions.deleteProductSuccess
      ),
      map(() => ProductsActions.loadProducts())
    ),
  { functional: true }
);

/** Typing is debounced; clearing the search cancels any pending debounce and reloads immediately. */
export const searchProducts = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(ProductsActions.searchChanged, ProductsActions.searchCleared),
      switchMap((action) =>
        action.type === ProductsActions.searchCleared.type
          ? of(ProductsActions.loadProducts())
          : timer(SEARCH_DEBOUNCE_MS).pipe(map(() => ProductsActions.loadProducts()))
      )
    ),
  { functional: true }
);

export const loadProducts = createEffect(
  (actions$ = inject(Actions), store = inject(Store), productService = inject(ProductService)) =>
    actions$.pipe(
      ofType(ProductsActions.loadProducts),
      concatLatestFrom(() => store.select(productsFeature.selectQuery)),
      switchMap(([, { pageNumber, pageSize, searchTerm }]) =>
        productService.getProducts(pageNumber, pageSize, searchTerm).pipe(
          map((response) => ProductsActions.loadProductsSuccess({ result: response.data })),
          catchError((error) =>
            of(
              ProductsActions.loadProductsFailure({
                error: errorMessage(error, 'Failed to load products.'),
              })
            )
          )
        )
      )
    ),
  { functional: true }
);

export const loadProduct = createEffect(
  (actions$ = inject(Actions), productService = inject(ProductService)) =>
    actions$.pipe(
      ofType(ProductsActions.loadProduct),
      switchMap(({ id }) =>
        productService.getProduct(id).pipe(
          map((response) => ProductsActions.loadProductSuccess({ product: response.data })),
          catchError((error) =>
            of(
              ProductsActions.loadProductFailure({
                error: errorMessage(error, 'Product not found.'),
              })
            )
          )
        )
      )
    ),
  { functional: true }
);

export const openEditModalById = createEffect(
  (actions$ = inject(Actions), productService = inject(ProductService)) =>
    actions$.pipe(
      ofType(ProductsActions.openEditModalById),
      switchMap(({ id }) =>
        productService.getProduct(id).pipe(
          map((response) => ProductsActions.openEditModal({ product: response.data })),
          catchError(() => EMPTY)
        )
      )
    ),
  { functional: true }
);

export const createProduct = createEffect(
  (actions$ = inject(Actions), productService = inject(ProductService)) =>
    actions$.pipe(
      ofType(ProductsActions.createProduct),
      exhaustMap(({ product }) =>
        productService.createProduct(product).pipe(
          map(() => ProductsActions.createProductSuccess({ product })),
          catchError((error) =>
            of(
              ProductsActions.createProductFailure({
                error: errorMessage(error, 'Failed to create product. Please try again.'),
              })
            )
          )
        )
      )
    ),
  { functional: true }
);

export const updateProduct = createEffect(
  (actions$ = inject(Actions), productService = inject(ProductService)) =>
    actions$.pipe(
      ofType(ProductsActions.updateProduct),
      exhaustMap(({ product }) =>
        productService.updateProduct(product).pipe(
          map(() => ProductsActions.updateProductSuccess({ product })),
          catchError((error) =>
            of(
              ProductsActions.updateProductFailure({
                error: errorMessage(error, 'Failed to update product. Please try again.'),
              })
            )
          )
        )
      )
    ),
  { functional: true }
);

export const deleteProduct = createEffect(
  (actions$ = inject(Actions), store = inject(Store), productService = inject(ProductService)) =>
    actions$.pipe(
      ofType(ProductsActions.deleteProduct),
      concatLatestFrom(() => store.select(productsFeature.selectDeletingProduct)),
      exhaustMap(([, product]) => {
        if (!product) return EMPTY;

        return productService.deleteProduct(product.id).pipe(
          map(() => ProductsActions.deleteProductSuccess({ product })),
          catchError((error) =>
            of(
              ProductsActions.deleteProductFailure({
                error: errorMessage(error, 'Failed to delete product. Please try again.'),
              })
            )
          )
        );
      })
    ),
  { functional: true }
);

export const showToasts = createEffect(
  (actions$ = inject(Actions), toastr = inject(ToastrService)) =>
    actions$.pipe(
      ofType(
        ProductsActions.createProductSuccess,
        ProductsActions.createProductFailure,
        ProductsActions.updateProductSuccess,
        ProductsActions.updateProductFailure,
        ProductsActions.deleteProductSuccess,
        ProductsActions.deleteProductFailure
      ),
      tap((action) => {
        switch (action.type) {
          case ProductsActions.createProductSuccess.type:
            toastr.success(`"${action.product.name}" was created successfully.`, 'Product Created');
            break;
          case ProductsActions.createProductFailure.type:
            toastr.error(action.error, 'Create Failed');
            break;
          case ProductsActions.updateProductSuccess.type:
            toastr.success(`"${action.product.name}" was updated successfully.`, 'Product Updated');
            break;
          case ProductsActions.updateProductFailure.type:
            toastr.error(action.error, 'Update Failed');
            break;
          case ProductsActions.deleteProductSuccess.type:
            toastr.success(`"${action.product.name}" was deleted successfully.`, 'Product Deleted');
            break;
          case ProductsActions.deleteProductFailure.type:
            toastr.error(action.error, 'Delete Failed');
            break;
        }
      })
    ),
  { functional: true, dispatch: false }
);
