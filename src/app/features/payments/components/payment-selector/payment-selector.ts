import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BANKS, CardNetwork, PaymentInput, PaymentMethod } from '../../../models/payment';

interface MethodOption {
  method: PaymentMethod;
  title: string;
  subtitle: string;
}

/** Detects the card network from the leading digits. */
function detectNetwork(digits: string): CardNetwork | null {
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(508|60|65|81|82)/.test(digits)) return 'RuPay';
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  return null;
}

/** Standard Luhn checksum used by all card networks. */
function passesLuhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return digits.length > 0 && sum % 10 === 0;
}

/**
 * Payment method picker (Cash on Delivery, UPI, Card, Net Banking).
 * Emits the selection as a {@link PaymentInput} once it is complete and valid, or null otherwise.
 * Full card numbers, expiry and CVV stay in this component; only network + last 4 digits are emitted.
 */
@Component({
  selector: 'app-payment-selector',
  imports: [FormsModule],
  templateUrl: './payment-selector.html',
  styleUrl: './payment-selector.scss',
})
export class PaymentSelector {
  /** Hide Cash on Delivery (e.g. when retrying an online payment). */
  allowCashOnDelivery = input(true);
  disabled = input(false);

  paymentChange = output<PaymentInput | null>();

  readonly banks = BANKS;

  method = signal<PaymentMethod | null>(null);

  upiId = signal('');
  cardNumber = signal('');
  cardName = signal('');
  cardExpiry = signal('');
  cardCvv = signal('');
  bankCode = signal('');

  /** Which fields the user has left, so errors only show after interaction. */
  touched = signal<Record<string, boolean>>({});

  options = computed<MethodOption[]>(() =>
    [
      { method: 'Upi' as PaymentMethod, title: 'UPI', subtitle: 'Google Pay, PhonePe, Paytm or any UPI app' },
      { method: 'Card' as PaymentMethod, title: 'Credit / Debit Card', subtitle: 'Visa, Mastercard, RuPay, Amex' },
      { method: 'NetBanking' as PaymentMethod, title: 'Net Banking', subtitle: 'All major Indian banks' },
      { method: 'CashOnDelivery' as PaymentMethod, title: 'Cash on Delivery', subtitle: 'Pay with cash or UPI when your order arrives' },
    ].filter((o) => this.allowCashOnDelivery() || o.method !== 'CashOnDelivery')
  );

  cardDigits = computed(() => this.cardNumber().replace(/\D/g, ''));
  cardNetwork = computed(() => detectNetwork(this.cardDigits()));

  upiError = computed(() =>
    /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(this.upiId().trim()) ? null : 'Enter a valid UPI ID, e.g. name@okaxis'
  );

  cardNumberError = computed(() => {
    const digits = this.cardDigits();
    const network = this.cardNetwork();
    if (!network) return 'Enter a valid Visa, Mastercard, RuPay or Amex card number';
    const expectedLength = network === 'Amex' ? 15 : 16;
    if (digits.length !== expectedLength || !passesLuhn(digits)) return 'Card number is invalid';
    return null;
  });

  cardNameError = computed(() => (this.cardName().trim().length >= 2 ? null : 'Enter the name on the card'));

  cardExpiryError = computed(() => {
    const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(this.cardExpiry());
    if (!match) return 'Use MM/YY';
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    if (month < 1 || month > 12) return 'Invalid month';
    const now = new Date();
    const lastValidMonth = year * 12 + month;
    if (lastValidMonth < now.getFullYear() * 12 + now.getMonth() + 1) return 'This card has expired';
    return null;
  });

  cardCvvError = computed(() => {
    const length = this.cardNetwork() === 'Amex' ? 4 : 3;
    return new RegExp(`^\\d{${length}}$`).test(this.cardCvv()) ? null : `Enter the ${length}-digit CVV`;
  });

  bankError = computed(() => (this.bankCode() ? null : 'Choose your bank'));

  /** The complete selection, or null while something is missing or invalid. */
  payment = computed<PaymentInput | null>(() => {
    switch (this.method()) {
      case 'CashOnDelivery':
        return { method: 'CashOnDelivery' };
      case 'Upi':
        return this.upiError() ? null : { method: 'Upi', upiId: this.upiId().trim() };
      case 'Card':
        return this.cardNumberError() || this.cardNameError() || this.cardExpiryError() || this.cardCvvError()
          ? null
          : { method: 'Card', cardNetwork: this.cardNetwork()!, cardLast4: this.cardDigits().slice(-4) };
      case 'NetBanking':
        return this.bankError() ? null : { method: 'NetBanking', bankCode: this.bankCode() };
      default:
        return null;
    }
  });

  constructor() {
    effect(() => this.paymentChange.emit(this.payment()));
  }

  select(method: PaymentMethod): void {
    if (this.disabled()) return;
    this.method.set(method);
  }

  touch(field: string): void {
    this.touched.update((t) => ({ ...t, [field]: true }));
  }

  showError(field: string, error: string | null): boolean {
    return !!error && !!this.touched()[field];
  }

  /** Formats the card number in groups as the user types (4-6-5 for Amex, 4-4-4-4 otherwise). */
  onCardNumberInput(value: string): void {
    const digits = value.replace(/\D/g, '').slice(0, 19);
    const groups = detectNetwork(digits) === 'Amex' ? [4, 6, 5] : [4, 4, 4, 4, 3];
    const parts: string[] = [];
    let index = 0;
    for (const size of groups) {
      if (index >= digits.length) break;
      parts.push(digits.slice(index, index + size));
      index += size;
    }
    this.cardNumber.set(parts.join(' '));
  }

  onExpiryInput(value: string): void {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    this.cardExpiry.set(digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits);
  }

  onCvvInput(value: string): void {
    this.cardCvv.set(value.replace(/\D/g, '').slice(0, 4));
  }
}
