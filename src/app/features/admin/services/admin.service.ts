import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response';
import { Order, PagedResult } from '../../models/order';
import { ReturnRequest } from '../../models/return';

export type FulfillmentStep = 'ship' | 'out-for-delivery' | 'deliver';
export type ReturnStep = 'approve' | 'reject' | 'complete-pickup' | 'retry-refund';

export interface AdminListQuery {
  status?: string | null;
  search?: string | null;
  pageNumber: number;
  pageSize: number;
}

/** Back-office endpoints (Admin role only). */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.orderUrl}/admin`;

  getOrders(query: AdminListQuery): Observable<PagedResult<Order>> {
    return this.http
      .get<ApiResponse<PagedResult<Order>>>(`${this.apiUrl}/orders`, { params: toParams(query) })
      .pipe(map((r) => r.data));
  }

  advanceOrder(orderId: string, step: FulfillmentStep): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${this.apiUrl}/orders/${orderId}/${step}`, {})
      .pipe(map((r) => r.data));
  }

  getReturns(query: AdminListQuery): Observable<PagedResult<ReturnRequest>> {
    return this.http
      .get<ApiResponse<PagedResult<ReturnRequest>>>(`${this.apiUrl}/returns`, { params: toParams(query) })
      .pipe(map((r) => r.data));
  }

  processReturn(returnId: string, step: ReturnStep, rejectionReason?: string): Observable<ReturnRequest> {
    return this.http
      .post<ApiResponse<ReturnRequest>>(`${this.apiUrl}/returns/${returnId}/${step}`, { rejectionReason: rejectionReason ?? null })
      .pipe(map((r) => r.data));
  }
}

function toParams(query: AdminListQuery): HttpParams {
  let params = new HttpParams().set('pageNumber', query.pageNumber).set('pageSize', query.pageSize);
  if (query.status) params = params.set('status', query.status);
  if (query.search?.trim()) params = params.set('search', query.search.trim());
  return params;
}
