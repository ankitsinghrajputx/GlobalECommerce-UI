import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response';
import { CreateReturnInput, ReturnRequest } from '../../models/return';

@Injectable({ providedIn: 'root' })
export class ReturnService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.orderUrl}/returns`;

  getMyReturns(): Observable<ReturnRequest[]> {
    return this.http.get<ApiResponse<ReturnRequest[]>>(this.apiUrl).pipe(map((r) => r.data));
  }

  getReturn(id: string): Observable<ReturnRequest> {
    return this.http.get<ApiResponse<ReturnRequest>>(`${this.apiUrl}/${id}`).pipe(map((r) => r.data));
  }

  create(input: CreateReturnInput): Observable<ReturnRequest> {
    return this.http.post<ApiResponse<ReturnRequest>>(this.apiUrl, input).pipe(map((r) => r.data));
  }

  cancel(id: string): Observable<ReturnRequest> {
    return this.http.post<ApiResponse<ReturnRequest>>(`${this.apiUrl}/${id}/cancel`, {}).pipe(map((r) => r.data));
  }
}
