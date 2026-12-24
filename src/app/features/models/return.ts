import { ShippingAddress } from './address';

export type ReturnStatus = 'Requested' | 'Approved' | 'Rejected' | 'PickedUp' | 'Refunded' | 'Cancelled';

export type ReturnReason =
  | 'Damaged'
  | 'Defective'
  | 'WrongItem'
  | 'NotAsDescribed'
  | 'SizeOrFit'
  | 'NoLongerNeeded'
  | 'Other';

export type RefundMethod = 'OriginalPayment' | 'Upi' | 'BankTransfer';

export interface ReturnItem {
  orderItemId: string;
  productId: string;
  productName: string;
  sku: string;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  lineRefund: number;
}

export interface ReturnRequest {
  id: string;
  returnNumber: string;
  orderId: string;
  orderNumber: string;
  status: ReturnStatus;
  reason: ReturnReason;
  comments?: string | null;
  refundAmount: number;
  refundMethod: RefundMethod;
  refundDestination: string;
  refundReference?: string | null;
  refundFailureReason?: string | null;
  rejectionReason?: string | null;
  createdOn: string;
  approvedOn?: string | null;
  rejectedOn?: string | null;
  pickedUpOn?: string | null;
  refundedOn?: string | null;
  cancelledOn?: string | null;
  pickupAddress?: ShippingAddress | null;
  totalQuantity: number;
  items: ReturnItem[];
}

/** Body of POST /api/returns. */
export interface CreateReturnInput {
  orderId: string;
  items: { orderItemId: string; quantity: number }[];
  reason: ReturnReason;
  comments?: string | null;
  refundMethod?: RefundMethod | null;
  upiId?: string | null;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
  bankIfsc?: string | null;
}

export const RETURN_REASONS: { value: ReturnReason; label: string; needsDetails: boolean }[] = [
  { value: 'Damaged', label: 'Item arrived damaged', needsDetails: true },
  { value: 'Defective', label: 'Item is defective / not working', needsDetails: true },
  { value: 'WrongItem', label: 'Received a different item', needsDetails: false },
  { value: 'NotAsDescribed', label: 'Item not as described', needsDetails: false },
  { value: 'SizeOrFit', label: 'Size or fit issue', needsDetails: false },
  { value: 'NoLongerNeeded', label: 'No longer needed', needsDetails: false },
  { value: 'Other', label: 'Other reason', needsDetails: true },
];

export const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  Requested: 'Return requested',
  Approved: 'Approved — pickup scheduled',
  Rejected: 'Rejected',
  PickedUp: 'Picked up — refund processing',
  Refunded: 'Refunded',
  Cancelled: 'Cancelled',
};

export function returnReasonLabel(reason: ReturnReason): string {
  return RETURN_REASONS.find((r) => r.value === reason)?.label ?? reason;
}
