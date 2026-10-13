import { createFeature, createReducer, createSelector, on } from '@ngrx/store';
import { User } from '../../models/auth';
import { AuthService } from '../../services/auth.service';
import { AuthActions } from './auth.actions';

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;
}

function initialState(): AuthState {
  return {
    ...AuthService.readStoredSession(),
    loading: false,
    error: null,
  };
}

export const authFeature = createFeature({
  name: 'auth',
  reducer: createReducer(
    initialState(),

    on(AuthActions.login, AuthActions.register, (state) => ({
      ...state,
      loading: true,
      error: null,
    })),

    on(
      AuthActions.loginSuccess,
      AuthActions.registerSuccess,
      AuthActions.tokenRefreshed,
      (state, { auth }) => ({
        ...state,
        user: auth.user,
        token: auth.token,
        refreshToken: auth.refreshToken,
        loading: false,
        error: null,
      })
    ),

    on(AuthActions.loginFailure, AuthActions.registerFailure, (state, { error }) => ({
      ...state,
      loading: false,
      error,
    })),

    on(AuthActions.clearError, (state) => ({ ...state, error: null })),

    on(AuthActions.logout, () => ({
      user: null,
      token: null,
      refreshToken: null,
      loading: false,
      error: null,
    }))
  ),
  extraSelectors: ({ selectToken }) => ({
    selectIsAuthenticated: createSelector(selectToken, (token) => !!token),
  }),
});

export const {
  selectUser,
  selectToken,
  selectRefreshToken,
  selectLoading: selectAuthLoading,
  selectError: selectAuthError,
  selectIsAuthenticated,
} = authFeature;
