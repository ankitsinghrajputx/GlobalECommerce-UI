import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response';
import { Address, AddressInput } from '../../models/address';

@Injectable({
  providedIn: 'root',
})
export class AddressService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.orderUrl}/addresses`;

  getMyAddresses(): Observable<Address[]> {
    return this.http.get<ApiResponse<Address[]>>(this.apiUrl).pipe(map((r) => r.data));
  }

  add(address: AddressInput): Observable<Address> {
    return this.http.post<ApiResponse<Address>>(this.apiUrl, address).pipe(map((r) => r.data));
  }

  update(id: string, address: AddressInput): Observable<Address> {
    return this.http
      .put<ApiResponse<Address>>(`${this.apiUrl}/${id}`, { id, ...address })
      .pipe(map((r) => r.data));
  }

  setDefault(id: string): Observable<Address> {
    return this.http.put<ApiResponse<Address>>(`${this.apiUrl}/${id}/default`, {}).pipe(map((r) => r.data));
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
