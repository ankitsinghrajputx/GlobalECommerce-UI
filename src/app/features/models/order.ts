import { ShippingAddress } from './address';
import { PaymentMethod, PaymentStatus } from './payment';

export type OrderStatus = 'PendingPayment' | 'Placed' | 'Shipped' | 'OutForDelivery' | 'Delivered' | 'Cancelled';

export interface OrderItem {
  /** Order line id (used when requesting a return). */
  id: string;
  productId: string;
  productName: string;
  sku: string;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  /** Units that can still be returned (only filled on the order details endpoint). */
  returnableQuantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  totalQuantity: number;
  createdOn: string;
  /** Null for orders placed before delivery addresses existed. */
  shippingAddress?: ShippingAddress | null;
  /** Null for orders placed before payment methods existed. */
  paymentMethod?: PaymentMethod | null;
  paymentStatus?: PaymentStatus | null;
  paymentReference?: string | null;
  paymentDetail?: string | null;
  paymentFailureReason?: string | null;
  paidOn?: string | null;

  // Fulfilment
  trackingNumber?: string | null;
  shippedOn?: string | null;
  outForDeliveryOn?: string | null;
  deliveredOn?: string | null;
  cancelledOn?: string | null;
  refundedAmount: number;

  // Returns (order details endpoint only)
  returnWindowEndsOn?: string | null;
  canRequestReturn: boolean;

  items: OrderItem[];
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PendingPayment: 'Awaiting payment',
  Placed: 'Placed',
  Shipped: 'Shipped',
  OutForDelivery: 'Out for delivery',
  Delivered: 'Delivered',
  Cancelled: 'Cancelled',
};

/** Page of results from the admin list endpoints. */
export interface PagedResult<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}
