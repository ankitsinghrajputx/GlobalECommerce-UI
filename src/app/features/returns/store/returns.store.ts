import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { createActionGroup, createFeature, createReducer, emptyProps, on, props } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';
import { catchError, exhaustMap, map, of, switchMap, tap } from 'rxjs';
import { AuthActions } from '../../../core/store/auth/auth.actions';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { CreateReturnInput, ReturnRequest } from '../../models/return';
import { ReturnService } from '../services/return.service';

// ---------------------------------------------------------------- actions

export const ReturnsActions = createActionGroup({
  source: 'Returns',
  events: {
    'Load Returns': emptyProps(),
    'Load Returns Success': props<{ returns: ReturnRequest[] }>(),
    'Load Returns Failure': props<{ error: string }>(),

    'Load Return': props<{ id: string }>(),
    'Load Return Success': props<{ returnRequest: ReturnRequest }>(),
    'Load Return Failure': props<{ error: string }>(),

    'Create Return': props<{ input: CreateReturnInput }>(),
    'Create Return Success': props<{ returnRequest: ReturnRequest }>(),
    'Create Return Failure': props<{ error: string }>(),

    'Cancel Return': props<{ id: string }>(),
    'Cancel Return Success': props<{ returnRequest: ReturnRequest }>(),
    'Cancel Return Failure': props<{ error: string }>(),

    'Clear Submit Error': emptyProps(),
  },
});

// ---------------------------------------------------------------- state

export interface ReturnsState {
  returns: ReturnRequest[];
  listLoaded: boolean;
  listLoading: boolean;
  listError: string | null;

  selected: ReturnRequest | null;
  detailsLoading: boolean;
  detailsNotFound: boolean;

  submitting: boolean;
  submitError: string | null;
  cancelling: boolean;
}

const initialState: ReturnsState = {
  returns: [],
  listLoaded: false,
  listLoading: false,
  listError: null,
  selected: null,
  detailsLoading: false,
  detailsNotFound: false,
  submitting: false,
  submitError: null,
  cancelling: false,
};

function upsert(list: ReturnRequest[], item: ReturnRequest): ReturnRequest[] {
  return [item, ...list.filter((r) => r.id !== item.id)];
}

export const returnsFeature = createFeature({
  name: 'returns',
  reducer: createReducer(
    initialState,

    on(ReturnsActions.loadReturns, (s) => ({ ...s, listLoading: true, listError: null })),
    on(ReturnsActions.loadReturnsSuccess, (s, { returns }) => ({ ...s, returns, listLoaded: true, listLoading: false })),
    on(ReturnsActions.loadReturnsFailure, (s, { error }) => ({ ...s, listLoading: false, listError: error })),

    on(ReturnsActions.loadReturn, (s, { id }) => ({
      ...s,
      selected: s.selected?.id === id ? s.selected : null,
      detailsLoading: s.selected?.id !== id,
      detailsNotFound: false,
    })),
    on(ReturnsActions.loadReturnSuccess, (s, { returnRequest }) => ({ ...s, selected: returnRequest, detailsLoading: false })),
    on(ReturnsActions.loadReturnFailure, (s) => ({ ...s, detailsLoading: false, detailsNotFound: true })),

    on(ReturnsActions.createReturn, (s) => ({ ...s, submitting: true, submitError: null })),
    on(ReturnsActions.createReturnSuccess, (s, { returnRequest }) => ({
      ...s,
      submitting: false,
      selected: returnRequest,
      returns: s.listLoaded ? upsert(s.returns, returnRequest) : s.returns,
    })),
    on(ReturnsActions.createReturnFailure, (s, { error }) => ({ ...s, submitting: false, submitError: error })),
    on(ReturnsActions.clearSubmitError, (s) => ({ ...s, submitError: null })),

    on(ReturnsActions.cancelReturn, (s) => ({ ...s, cancelling: true })),
    on(ReturnsActions.cancelReturnSuccess, (s, { returnRequest }) => ({
      ...s,
      cancelling: false,
      selected: returnRequest,
      returns: s.returns.map((r) => (r.id === returnRequest.id ? returnRequest : r)),
    })),
    on(ReturnsActions.cancelReturnFailure, (s) => ({ ...s, cancelling: false })),

    on(AuthActions.logout, () => initialState)
  ),
});

// ---------------------------------------------------------------- effects

export const loadReturns = createEffect(
  (actions$ = inject(Actions), api = inject(ReturnService)) =>
    actions$.pipe(
      ofType(ReturnsActions.loadReturns),
      switchMap(() =>
        api.getMyReturns().pipe(
          map((returns) => ReturnsActions.loadReturnsSuccess({ returns })),
          catchError((e) => of(ReturnsActions.loadReturnsFailure({ error: apiErrorMessage(e, 'Could not load your returns.') })))
        )
      )
    ),
  { functional: true }
);

export const loadReturn = createEffect(
  (actions$ = inject(Actions), api = inject(ReturnService)) =>
    actions$.pipe(
      ofType(ReturnsActions.loadReturn),
      switchMap(({ id }) =>
        api.getReturn(id).pipe(
          map((returnRequest) => ReturnsActions.loadReturnSuccess({ returnRequest })),
          catchError((e) => of(ReturnsActions.loadReturnFailure({ error: apiErrorMessage(e, 'Return not found.') })))
        )
      )
    ),
  { functional: true }
);

export const createReturn = createEffect(
  (actions$ = inject(Actions), api = inject(ReturnService)) =>
    actions$.pipe(
      ofType(ReturnsActions.createReturn),
      exhaustMap(({ input }) =>
        api.create(input).pipe(
          map((returnRequest) => ReturnsActions.createReturnSuccess({ returnRequest })),
          catchError((e) => of(ReturnsActions.createReturnFailure({ error: apiErrorMessage(e, 'Could not submit the return request.') })))
        )
      )
    ),
  { functional: true }
);

export const cancelReturn = createEffect(
  (actions$ = inject(Actions), api = inject(ReturnService)) =>
    actions$.pipe(
      ofType(ReturnsActions.cancelReturn),
      exhaustMap(({ id }) =>
        api.cancel(id).pipe(
          map((returnRequest) => ReturnsActions.cancelReturnSuccess({ returnRequest })),
          catchError((e) => of(ReturnsActions.cancelReturnFailure({ error: apiErrorMessage(e, 'Could not cancel the return.') })))
        )
      )
    ),
  { functional: true }
);

export const returnCreated = createEffect(
  (actions$ = inject(Actions), router = inject(Router), toastr = inject(ToastrService)) =>
    actions$.pipe(
      ofType(ReturnsActions.createReturnSuccess),
      tap(({ returnRequest }) => {
        toastr.success(`Return ${returnRequest.returnNumber} requested. We'll confirm pickup soon.`, 'Return Requested');
        router.navigate(['/returns', returnRequest.id], { queryParams: { requested: 1 }, replaceUrl: true });
      })
    ),
  { functional: true, dispatch: false }
);

export const returnToasts = createEffect(
  (actions$ = inject(Actions), toastr = inject(ToastrService)) =>
    actions$.pipe(
      ofType(ReturnsActions.cancelReturnSuccess, ReturnsActions.cancelReturnFailure),
      tap((action) =>
        action.type === ReturnsActions.cancelReturnSuccess.type
          ? toastr.info(`${action.returnRequest.returnNumber} was cancelled.`, 'Return Cancelled')
          : toastr.error(action.error, 'Return')
      )
    ),
  { functional: true, dispatch: false }
);

/** Effects registered with provideEffects (this file also exports actions/feature, which are not effects). */
export const returnsEffects = { loadReturns, loadReturn, createReturn, cancelReturn, returnCreated, returnToasts };
