import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response';
import { Cart } from '../../models/cart';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.orderUrl}/cart`;

  getCart(): Observable<Cart> {
    return this.http.get<ApiResponse<Cart>>(this.apiUrl).pipe(map((response) => response.data));
  }

  addItem(productId: string, quantity: number): Observable<Cart> {
    return this.http
      .post<ApiResponse<Cart>>(`${this.apiUrl}/items`, { productId, quantity })
      .pipe(map((response) => response.data));
  }

  updateItem(productId: string, quantity: number): Observable<Cart> {
    return this.http
      .put<ApiResponse<Cart>>(`${this.apiUrl}/items/${productId}`, { productId, quantity })
      .pipe(map((response) => response.data));
  }

  removeItem(productId: string): Observable<Cart> {
    return this.http
      .delete<ApiResponse<Cart>>(`${this.apiUrl}/items/${productId}`)
      .pipe(map((response) => response.data));
  }

  clear(): Observable<Cart> {
    return this.http.delete<ApiResponse<Cart>>(this.apiUrl).pipe(map((response) => response.data));
  }
}
