import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { PagedResult } from '../../../core/models/paged-result';
import { Product } from '../../models/product';

export type NewProduct = Omit<Product, 'id' | 'isActive'>;

export const ProductsActions = createActionGroup({
  source: 'Products',
  events: {
    // List / query
    'Enter List Page': emptyProps(),
    'Search Changed': props<{ searchTerm: string }>(),
    'Search Cleared': emptyProps(),
    'Page Changed': props<{ pageNumber: number }>(),
    'Page Size Changed': props<{ pageSize: number }>(),

    'Load Products': emptyProps(),
    'Load Products Success': props<{ result: PagedResult<Product> }>(),
    'Load Products Failure': props<{ error: string }>(),

    // Details
    'Load Product': props<{ id: string }>(),
    'Load Product Success': props<{ product: Product }>(),
    'Load Product Failure': props<{ error: string }>(),

    // Create
    'Open Add Modal': emptyProps(),
    'Close Add Modal': emptyProps(),
    'Create Product': props<{ product: NewProduct }>(),
    'Create Product Success': props<{ product: NewProduct }>(),
    'Create Product Failure': props<{ error: string }>(),

    // Edit
    'Open Edit Modal': props<{ product: Product }>(),
    'Open Edit Modal By Id': props<{ id: string }>(),
    'Close Edit Modal': emptyProps(),
    'Update Product': props<{ product: Product }>(),
    'Update Product Success': props<{ product: Product }>(),
    'Update Product Failure': props<{ error: string }>(),

    // Delete
    'Confirm Delete': props<{ product: Product }>(),
    'Cancel Delete': emptyProps(),
    'Delete Product': emptyProps(),
    'Delete Product Success': props<{ product: Product }>(),
    'Delete Product Failure': props<{ error: string }>(),
  },
});
