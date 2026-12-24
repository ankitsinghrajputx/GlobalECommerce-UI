import { createFeature, createReducer, createSelector, on } from '@ngrx/store';
import { AuthActions } from '../../../core/store/auth/auth.actions';
import { Product } from '../../models/product';
import { ProductsActions } from './products.actions';

const PAGE_WINDOW_SIZE = 5;

export interface ProductsState {
  // List
  items: Product[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  searchTerm: string;
  loading: boolean;
  error: string | null;

  // Details
  selectedProduct: Product | null;
  detailsLoading: boolean;
  detailsNotFound: boolean;

  // Create / edit modals (only one is open at a time, so they share saving/formError)
  showAddModal: boolean;
  editingProduct: Product | null;
  saving: boolean;
  formError: string | null;

  // Delete confirmation
  deletingProduct: Product | null;
  deleting: boolean;
  deleteError: string | null;
}

export const initialProductsState: ProductsState = {
  items: [],
  totalCount: 0,
  pageNumber: 1,
  pageSize: 12,
  searchTerm: '',
  loading: false,
  error: null,

  selectedProduct: null,
  detailsLoading: false,
  detailsNotFound: false,

  showAddModal: false,
  editingProduct: null,
  saving: false,
  formError: null,

  deletingProduct: null,
  deleting: false,
  deleteError: null,
};

export const productsFeature = createFeature({
  name: 'products',
  reducer: createReducer(
    initialProductsState,

    // List / query
    on(ProductsActions.searchChanged, (state, { searchTerm }) => ({
      ...state,
      searchTerm,
      pageNumber: 1,
    })),
    on(ProductsActions.searchCleared, (state) => ({ ...state, searchTerm: '', pageNumber: 1 })),
    on(ProductsActions.pageChanged, (state, { pageNumber }) => ({ ...state, pageNumber })),
    on(ProductsActions.pageSizeChanged, (state, { pageSize }) => ({
      ...state,
      pageSize,
      pageNumber: 1,
    })),

    on(ProductsActions.loadProducts, (state) => ({ ...state, loading: true, error: null })),
    on(ProductsActions.loadProductsSuccess, (state, { result }) => ({
      ...state,
      items: result.items,
      totalCount: result.totalCount,
      loading: false,
    })),
    on(ProductsActions.loadProductsFailure, (state, { error }) => ({
      ...state,
      loading: false,
      error,
    })),

    // Details
    on(ProductsActions.loadProduct, (state) => ({
      ...state,
      selectedProduct: null,
      detailsLoading: true,
      detailsNotFound: false,
    })),
    on(ProductsActions.loadProductSuccess, (state, { product }) => ({
      ...state,
      selectedProduct: product,
      detailsLoading: false,
    })),
    on(ProductsActions.loadProductFailure, (state) => ({
      ...state,
      detailsLoading: false,
      detailsNotFound: true,
    })),

    // Create
    on(ProductsActions.openAddModal, (state) => ({
      ...state,
      showAddModal: true,
      formError: null,
    })),
    on(ProductsActions.closeAddModal, (state) =>
      state.saving ? state : { ...state, showAddModal: false }
    ),
    on(ProductsActions.createProduct, ProductsActions.updateProduct, (state) => ({
      ...state,
      saving: true,
      formError: null,
    })),
    on(ProductsActions.createProductSuccess, (state) => ({
      ...state,
      saving: false,
      showAddModal: false,
      pageNumber: 1,
    })),
    on(
      ProductsActions.createProductFailure,
      ProductsActions.updateProductFailure,
      (state, { error }) => ({ ...state, saving: false, formError: error })
    ),

    // Edit
    on(ProductsActions.openEditModal, (state, { product }) => ({
      ...state,
      editingProduct: product,
      formError: null,
    })),
    on(ProductsActions.closeEditModal, (state) =>
      state.saving ? state : { ...state, editingProduct: null }
    ),
    on(ProductsActions.updateProductSuccess, (state, { product }) => ({
      ...state,
      saving: false,
      editingProduct: null,
      selectedProduct: state.selectedProduct?.id === product.id ? product : state.selectedProduct,
    })),

    // Delete
    on(ProductsActions.confirmDelete, (state, { product }) => ({
      ...state,
      deletingProduct: product,
      deleteError: null,
    })),
    on(ProductsActions.cancelDelete, (state) =>
      state.deleting ? state : { ...state, deletingProduct: null }
    ),
    on(ProductsActions.deleteProduct, (state) => ({ ...state, deleting: true, deleteError: null })),
    on(ProductsActions.deleteProductSuccess, (state) => ({
      ...state,
      deleting: false,
      deletingProduct: null,
      // Step back a page when the last item on a non-first page was removed.
      pageNumber:
        state.items.length === 1 && state.pageNumber > 1 ? state.pageNumber - 1 : state.pageNumber,
    })),
    on(ProductsActions.deleteProductFailure, (state, { error }) => ({
      ...state,
      deleting: false,
      deleteError: error,
    })),

    on(AuthActions.logout, () => initialProductsState)
  ),
  extraSelectors: ({ selectTotalCount, selectPageSize, selectPageNumber, selectSearchTerm }) => {
    const selectTotalPages = createSelector(selectTotalCount, selectPageSize, (total, size) =>
      Math.max(1, Math.ceil(total / size))
    );

    return {
      selectTotalPages,

      selectQuery: createSelector(
        selectPageNumber,
        selectPageSize,
        selectSearchTerm,
        (pageNumber, pageSize, searchTerm) => ({ pageNumber, pageSize, searchTerm: searchTerm.trim() })
      ),

      selectRangeStart: createSelector(
        selectTotalCount,
        selectPageNumber,
        selectPageSize,
        (total, page, size) => (total === 0 ? 0 : (page - 1) * size + 1)
      ),

      selectRangeEnd: createSelector(
        selectTotalCount,
        selectPageNumber,
        selectPageSize,
        (total, page, size) => Math.min(page * size, total)
      ),

      selectPageNumbers: createSelector(selectTotalPages, selectPageNumber, (total, current) => {
        let start = Math.max(1, current - Math.floor(PAGE_WINDOW_SIZE / 2));
        const end = Math.min(total, start + PAGE_WINDOW_SIZE - 1);
        start = Math.max(1, end - PAGE_WINDOW_SIZE + 1);

        const pages: number[] = [];
        for (let page = start; page <= end; page++) pages.push(page);
        return pages;
      }),
    };
  },
});
