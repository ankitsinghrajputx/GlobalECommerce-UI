export type PaymentMethod = 'CashOnDelivery' | 'Upi' | 'Card' | 'NetBanking';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Voided';

export type CardNetwork = 'Visa' | 'Mastercard' | 'RuPay' | 'Amex';

/**
 * What is sent to the API for a payment. Card payments carry only the network and last 4 digits:
 * the full card number never leaves the browser.
 */
export interface PaymentInput {
  method: PaymentMethod;
  upiId?: string;
  cardNetwork?: CardNetwork;
  cardLast4?: string;
  bankCode?: string;
}

export const BANKS: { code: string; name: string }[] = [
  { code: 'SBI', name: 'State Bank of India' },
  { code: 'HDFC', name: 'HDFC Bank' },
  { code: 'ICICI', name: 'ICICI Bank' },
  { code: 'AXIS', name: 'Axis Bank' },
  { code: 'KOTAK', name: 'Kotak Mahindra Bank' },
  { code: 'PNB', name: 'Punjab National Bank' },
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CashOnDelivery: 'Cash on Delivery',
  Upi: 'UPI',
  Card: 'Credit / Debit Card',
  NetBanking: 'Net Banking',
};

export function isOnlineMethod(method: PaymentMethod | null | undefined): boolean {
  return !!method && method !== 'CashOnDelivery';
}
