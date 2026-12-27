import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment'
import { ApiResponse } from '../../../core/models/api-response';
import { PagedResult } from '../../../core/models/paged-result';
import { Product } from '../../models/product';

@Injectable({
  providedIn: 'root',
})
export class ProductService {

   private apiUrl = `${environment.productUrl}/products`;

  constructor(private http: HttpClient) {}

  getProducts(
    pageNumber: number,
    pageSize: number,
    searchTerm?: string
  ): Observable<ApiResponse<PagedResult<Product>>> {
    let params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);

    if (searchTerm) {
      params = params.set('searchTerm', searchTerm);
    }

    return this.http.get<ApiResponse<PagedResult<Product>>>(this.apiUrl, { params });
  }

  getProduct(id: string): Observable<ApiResponse<Product>> {
    return this.http.get<ApiResponse<Product>>(`${this.apiUrl}/${id}`);
  }

  createProduct(product: Omit<Product, 'id' | 'isActive'>): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(this.apiUrl, product);
  }

  updateProduct(product: Product): Observable<ApiResponse<string>> {
    return this.http.put<ApiResponse<string>>(
      `${this.apiUrl}/${product.id}`,
      product
    );
  }

  /** Uploads an image file and returns its stored path (to save as the product's imageUrl). */
  uploadImage(file: File): Observable<string> {
    const form = new FormData();
    form.append('file', file);

    return this.http
      .post<ApiResponse<string>>(`${this.apiUrl}/images`, form)
      .pipe(map((response) => response.data));
  }

  deleteProduct(id: string): Observable<ApiResponse<string>> {
    return this.http.delete<ApiResponse<string>>(
      `${this.apiUrl}/${id}`
    );
  }
}
