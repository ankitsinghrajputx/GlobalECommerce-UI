import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/api-response';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models/auth';

const TOKEN_KEY = 'gec_auth_token';
const REFRESH_TOKEN_KEY = 'gec_auth_refresh_token';
const USER_KEY = 'gec_auth_user';

export interface StoredSession {
  token: string | null;
  refreshToken: string | null;
  user: User | null;
}

/**
 * Stateless auth API + session persistence. Session state itself lives in the NgRx auth feature.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = `${environment.authApiUrl}/auth`;

  /** Coordinates concurrent 401s during a token refresh so only one refresh call is in flight. */
  isRefreshing = false;
  refreshedToken$ = new BehaviorSubject<string | null>(null);

  constructor(private http: HttpClient) {}

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/login`, request)
      .pipe(map((response) => response.data));
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/register`, request)
      .pipe(map((response) => response.data));
  }

  refreshAccessToken(refreshToken: string): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/refresh-token`, { refreshToken })
      .pipe(map((response) => response.data));
  }

  revokeToken(refreshToken: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/revoke-token`, { refreshToken });
  }

  persistSession(auth: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(REFRESH_TOKEN_KEY, auth.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  static readStoredSession(): StoredSession {
    const rawUser = localStorage.getItem(USER_KEY);

    return {
      token: localStorage.getItem(TOKEN_KEY),
      refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
      user: rawUser ? JSON.parse(rawUser) : null,
    };
  }
}
