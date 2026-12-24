import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { createActionGroup, createFeature, createReducer, on, props } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';
import { catchError, map, mergeMap, of, switchMap, tap } from 'rxjs';
import { AuthActions } from '../../../core/store/auth/auth.actions';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { Order, PagedResult } from '../../models/order';
import { ReturnRequest } from '../../models/return';
import { AdminListQuery, AdminService, FulfillmentStep, ReturnStep } from '../services/admin.service';

// ---------------------------------------------------------------- actions

export const AdminActions = createActionGroup({
  source: 'Admin',
  events: {
    'Load Orders': props<{ query: AdminListQuery }>(),
    'Load Orders Success': props<{ page: PagedResult<Order> }>(),
    'Load Orders Failure': props<{ error: string }>(),

    'Advance Order': props<{ orderId: string; step: FulfillmentStep }>(),
    'Advance Order Success': props<{ order: Order }>(),
    'Advance Order Failure': props<{ orderId: string; error: string }>(),

    'Load Returns': props<{ query: AdminListQuery }>(),
    'Load Returns Success': props<{ page: PagedResult<ReturnRequest> }>(),
    'Load Returns Failure': props<{ error: string }>(),

    'Process Return': props<{ returnId: string; step: ReturnStep; rejectionReason?: string }>(),
    'Process Return Success': props<{ returnRequest: ReturnRequest }>(),
    'Process Return Failure': props<{ returnId: string; error: string }>(),
  },
});

// ---------------------------------------------------------------- state

interface ListState<T> {
  page: PagedResult<T> | null;
  query: AdminListQuery;
  loading: boolean;
  error: string | null;
}

export interface AdminState {
  orders: ListState<Order>;
  returns: ListState<ReturnRequest>;
  /** Orders / returns with an action in flight (their buttons show progress). */
  busyIds: string[];
}

const defaultQuery: AdminListQuery = { status: null, search: '', pageNumber: 1, pageSize: 10 };

const initialState: AdminState = {
  orders: { page: null, query: defaultQuery, loading: false, error: null },
  returns: { page: null, query: defaultQuery, loading: false, error: null },
  busyIds: [],
};

function replaceInPage<T extends { id: string }>(page: PagedResult<T> | null, item: T): PagedResult<T> | null {
  return page ? { ...page, items: page.items.map((x) => (x.id === item.id ? item : x)) } : page;
}

const withoutId = (ids: string[], id: string) => ids.filter((x) => x !== id);

export const adminFeature = createFeature({
  name: 'admin',
  reducer: createReducer(
    initialState,

    on(AdminActions.loadOrders, (s, { query }) => ({ ...s, orders: { ...s.orders, query, loading: true, error: null } })),
    on(AdminActions.loadOrdersSuccess, (s, { page }) => ({ ...s, orders: { ...s.orders, page, loading: false } })),
    on(AdminActions.loadOrdersFailure, (s, { error }) => ({ ...s, orders: { ...s.orders, loading: false, error } })),

    on(AdminActions.advanceOrder, (s, { orderId }) => ({ ...s, busyIds: [...s.busyIds, orderId] })),
    on(AdminActions.advanceOrderSuccess, (s, { order }) => ({
      ...s,
      busyIds: withoutId(s.busyIds, order.id),
      orders: { ...s.orders, page: replaceInPage(s.orders.page, order) },
    })),
    on(AdminActions.advanceOrderFailure, (s, { orderId }) => ({ ...s, busyIds: withoutId(s.busyIds, orderId) })),

    on(AdminActions.loadReturns, (s, { query }) => ({ ...s, returns: { ...s.returns, query, loading: true, error: null } })),
    on(AdminActions.loadReturnsSuccess, (s, { page }) => ({ ...s, returns: { ...s.returns, page, loading: false } })),
    on(AdminActions.loadReturnsFailure, (s, { error }) => ({ ...s, returns: { ...s.returns, loading: false, error } })),

    on(AdminActions.processReturn, (s, { returnId }) => ({ ...s, busyIds: [...s.busyIds, returnId] })),
    on(AdminActions.processReturnSuccess, (s, { returnRequest }) => ({
      ...s,
      busyIds: withoutId(s.busyIds, returnRequest.id),
      returns: { ...s.returns, page: replaceInPage(s.returns.page, returnRequest) },
    })),
    on(AdminActions.processReturnFailure, (s, { returnId }) => ({ ...s, busyIds: withoutId(s.busyIds, returnId) })),

    on(AuthActions.logout, () => initialState)
  ),
});

// ---------------------------------------------------------------- effects

export const loadOrders = createEffect(
  (actions$ = inject(Actions), api = inject(AdminService)) =>
    actions$.pipe(
      ofType(AdminActions.loadOrders),
      switchMap(({ query }) =>
        api.getOrders(query).pipe(
          map((page) => AdminActions.loadOrdersSuccess({ page })),
          catchError((e) => of(AdminActions.loadOrdersFailure({ error: apiErrorMessage(e, 'Could not load orders.') })))
        )
      )
    ),
  { functional: true }
);

// mergeMap: different orders can be advanced at the same time.
export const advanceOrder = createEffect(
  (actions$ = inject(Actions), api = inject(AdminService)) =>
    actions$.pipe(
      ofType(AdminActions.advanceOrder),
      mergeMap(({ orderId, step }) =>
        api.advanceOrder(orderId, step).pipe(
          map((order) => AdminActions.advanceOrderSuccess({ order })),
          catchError((e) => of(AdminActions.advanceOrderFailure({ orderId, error: apiErrorMessage(e, 'Could not update the order.') })))
        )
      )
    ),
  { functional: true }
);

export const loadReturns = createEffect(
  (actions$ = inject(Actions), api = inject(AdminService)) =>
    actions$.pipe(
      ofType(AdminActions.loadReturns),
      switchMap(({ query }) =>
        api.getReturns(query).pipe(
          map((page) => AdminActions.loadReturnsSuccess({ page })),
          catchError((e) => of(AdminActions.loadReturnsFailure({ error: apiErrorMessage(e, 'Could not load returns.') })))
        )
      )
    ),
  { functional: true }
);

export const processReturn = createEffect(
  (actions$ = inject(Actions), api = inject(AdminService)) =>
    actions$.pipe(
      ofType(AdminActions.processReturn),
      mergeMap(({ returnId, step, rejectionReason }) =>
        api.processReturn(returnId, step, rejectionReason).pipe(
          map((returnRequest) => AdminActions.processReturnSuccess({ returnRequest })),
          catchError((e) => of(AdminActions.processReturnFailure({ returnId, error: apiErrorMessage(e, 'Could not update the return.') })))
        )
      )
    ),
  { functional: true }
);

export const adminToasts = createEffect(
  (actions$ = inject(Actions), toastr = inject(ToastrService)) =>
    actions$.pipe(
      ofType(
        AdminActions.advanceOrderSuccess,
        AdminActions.advanceOrderFailure,
        AdminActions.processReturnSuccess,
        AdminActions.processReturnFailure
      ),
      tap((action) => {
        switch (action.type) {
          case AdminActions.advanceOrderSuccess.type:
            toastr.success(`${action.order.orderNumber} → ${action.order.status.replace(/([a-z])([A-Z])/g, '$1 $2')}`, 'Order Updated');
            break;
          case AdminActions.processReturnSuccess.type:
            if (action.returnRequest.refundFailureReason) {
              toastr.warning(`Picked up, but the refund failed: ${action.returnRequest.refundFailureReason}`, action.returnRequest.returnNumber);
            } else {
              toastr.success(`${action.returnRequest.returnNumber} → ${action.returnRequest.status.replace(/([a-z])([A-Z])/g, '$1 $2')}`, 'Return Updated');
            }
            break;
          default:
            toastr.error(action.error, 'Admin');
        }
      })
    ),
  { functional: true, dispatch: false }
);

/** Effects registered with provideEffects (this file also exports actions/feature, which are not effects). */
export const adminEffects = { loadOrders, advanceOrder, loadReturns, processReturn, adminToasts };
