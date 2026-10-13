import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { AuthResponse, LoginRequest, RegisterRequest } from '../../models/auth';

export const AuthActions = createActionGroup({
  source: 'Auth',
  events: {
    'Login': props<{ request: LoginRequest; returnUrl: string }>(),
    'Login Success': props<{ auth: AuthResponse; returnUrl: string }>(),
    'Login Failure': props<{ error: string }>(),

    'Register': props<{ request: RegisterRequest }>(),
    'Register Success': props<{ auth: AuthResponse }>(),
    'Register Failure': props<{ error: string }>(),

    'Token Refreshed': props<{ auth: AuthResponse }>(),

    'Logout': emptyProps(),
    'Clear Error': emptyProps(),
  },
});
