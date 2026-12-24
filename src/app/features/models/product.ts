export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  sku: string;
  isActive: boolean;
  /** Absolute URL, or an /uploads/... path for images uploaded through the API. */
  imageUrl?: string | null;
}
