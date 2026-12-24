import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { ReturnRequest, ReturnStatus, returnReasonLabel } from '../../../models/return';
import { ReturnStep } from '../../services/admin.service';
import { AdminActions, adminFeature } from '../../store/admin.store';

const STATUS_TEXT: Record<ReturnStatus, string> = {
  Requested: 'Awaiting review',
  Approved: 'Pickup scheduled',
  Rejected: 'Rejected',
  PickedUp: 'Refund pending',
  Refunded: 'Refunded',
  Cancelled: 'Cancelled by customer',
};

/** Back office: review return requests, confirm pickup (restocks + refunds) and retry failed refunds. */
@Component({
  selector: 'app-admin-returns',
  imports: [CurrencyPipe, DatePipe, FormsModule, ProductImage],
  templateUrl: './admin-returns.html',
  styleUrl: './admin-returns.scss',
})
export class AdminReturns implements OnInit {
  private store = inject(Store);

  readonly filters: { value: ReturnStatus | null; label: string }[] = [
    { value: 'Requested', label: 'To review' },
    { value: 'Approved', label: 'Pickup scheduled' },
    { value: 'PickedUp', label: 'Refund pending' },
    { value: 'Refunded', label: 'Refunded' },
    { value: 'Rejected', label: 'Rejected' },
    { value: null, label: 'All' },
  ];

  list = this.store.selectSignal(adminFeature.selectReturns);
  busyIds = this.store.selectSignal(adminFeature.selectBusyIds);

  search = signal('');
  /** Return currently showing the "reject" reason box. */
  rejectingId = signal<string | null>(null);
  rejectReason = signal('');

  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  readonly statusText = (s: ReturnStatus) => STATUS_TEXT[s];
  readonly reasonLabel = returnReasonLabel;

  ngOnInit(): void {
    const current = this.list().query;
    this.search.set(current.search ?? '');
    // Default to the work queue on first visit.
    this.load(this.list().page ? { ...current } : { ...current, status: 'Requested' });
  }

  setFilter(status: ReturnStatus | null): void {
    this.load({ ...this.list().query, status, pageNumber: 1 });
  }

  onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load({ ...this.list().query, search: value, pageNumber: 1 }), 350);
  }

  goToPage(pageNumber: number): void {
    this.load({ ...this.list().query, pageNumber });
  }

  act(r: ReturnRequest, step: ReturnStep): void {
    if (step === 'complete-pickup' &&
        !confirm(`Confirm the items for ${r.returnNumber} were collected? This restocks them and refunds ${r.refundAmount} INR to ${r.refundDestination}.`)) {
      return;
    }
    this.store.dispatch(AdminActions.processReturn({ returnId: r.id, step }));
  }

  startReject(r: ReturnRequest): void {
    this.rejectingId.set(r.id);
    this.rejectReason.set('');
  }

  confirmReject(r: ReturnRequest): void {
    const reason = this.rejectReason().trim();
    if (reason.length < 5) return;
    this.store.dispatch(AdminActions.processReturn({ returnId: r.id, step: 'reject', rejectionReason: reason }));
    this.rejectingId.set(null);
  }

  isBusy(id: string): boolean {
    return this.busyIds().includes(id);
  }

  private load(query: { status?: string | null; search?: string | null; pageNumber: number; pageSize: number }): void {
    this.store.dispatch(AdminActions.loadReturns({ query }));
  }
}
