import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/api-response';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models/auth';

const TOKEN_KEY = 'gec_auth_token';
const REFRESH_TOKEN_KEY = 'gec_auth_refresh_token';
const USER_KEY = 'gec_auth_user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = `${environment.authApiUrl}/auth`;

  private tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private currentUserSignal = signal<User | null>(this.readStoredUser());

  currentUser = this.currentUserSignal.asReadonly();
  isAuthenticated = computed(() => !!this.tokenSignal());

  /** Coordinates concurrent 401s during a token refresh so only one refresh call is in flight. */
  isRefreshing = false;
  refreshedToken$ = new BehaviorSubject<string | null>(null);

  constructor(private http: HttpClient) {}

  get token(): string | null {
    return this.tokenSignal();
  }

  get refreshTokenValue(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  login(request: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/login`, request)
      .pipe(tap((response) => this.setSession(response.data)));
  }

  register(request: RegisterRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/register`, request)
      .pipe(tap((response) => this.setSession(response.data)));
  }

  refreshAccessToken(): Observable<string> {
    const refreshToken = this.refreshTokenValue;

    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/refresh-token`, { refreshToken })
      .pipe(
        tap((response) => this.setSession(response.data)),
        map((response) => response.data.token)
      );
  }

  logout(): void {
    const refreshToken = this.refreshTokenValue;

    if (refreshToken) {
      this.http.post(`${this.apiUrl}/revoke-token`, { refreshToken }).subscribe({ error: () => {} });
    }

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.tokenSignal.set(null);
    this.currentUserSignal.set(null);
  }

  private setSession(auth: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(REFRESH_TOKEN_KEY, auth.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
    this.tokenSignal.set(auth.token);
    this.currentUserSignal.set(auth.user);
  }

  private readStoredUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);

    return raw ? JSON.parse(raw) : null;
  }
}
