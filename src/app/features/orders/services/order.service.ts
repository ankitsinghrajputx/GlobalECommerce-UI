import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response';
import { Order } from '../../models/order';
import { PaymentInput, PaymentMethod } from '../../models/payment';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.orderUrl}/orders`;

  getMyOrders(): Observable<Order[]> {
    return this.http.get<ApiResponse<Order[]>>(this.apiUrl).pipe(map((response) => response.data));
  }

  getOrder(id: string): Observable<Order> {
    return this.http
      .get<ApiResponse<Order>>(`${this.apiUrl}/${id}`)
      .pipe(map((response) => response.data));
  }

  /**
   * Places an order for everything in the server-side cart. Cash on delivery is placed immediately;
   * online methods return the order as PendingPayment, to be paid with {@link pay}.
   */
  checkout(addressId: string, paymentMethod: PaymentMethod): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${this.apiUrl}/checkout`, { addressId, paymentMethod })
      .pipe(map((response) => response.data));
  }

  /** Places an order for one product immediately, bypassing the cart. */
  buyNow(productId: string, quantity: number, addressId: string, paymentMethod: PaymentMethod): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${this.apiUrl}/buy-now`, { productId, quantity, addressId, paymentMethod })
      .pipe(map((response) => response.data));
  }

  /** Pays an order awaiting online payment. A decline comes back as paymentStatus 'Failed', not an HTTP error. */
  pay(orderId: string, payment: PaymentInput): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${this.apiUrl}/${orderId}/pay`, payment)
      .pipe(map((response) => response.data));
  }

  /** Cancels an order that is still awaiting payment (its stock is released). */
  cancel(orderId: string): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${this.apiUrl}/${orderId}/cancel`, {})
      .pipe(map((response) => response.data));
  }
}
