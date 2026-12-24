import { Component, OnInit, computed, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { StatusTimeline, TimelineStep } from '../../../../shared/components/status-timeline/status-timeline';
import { RETURN_STATUS_LABELS, ReturnRequest, ReturnStatus, returnReasonLabel } from '../../../models/return';
import { ReturnsActions, returnsFeature } from '../../store/returns.store';

/** Builds the Requested → Approved → Picked up → Refunded tracker (or a failed end state). */
export function returnTimeline(r: ReturnRequest): TimelineStep[] {
  if (r.status === 'Rejected' || r.status === 'Cancelled') {
    return [
      { label: 'Requested', date: r.createdOn, state: 'done' },
      r.status === 'Rejected'
        ? { label: 'Rejected', date: r.rejectedOn, state: 'failed', note: r.rejectionReason }
        : { label: 'Cancelled', date: r.cancelledOn, state: 'failed' },
    ];
  }

  const steps: Omit<TimelineStep, 'state'>[] = [
    { label: 'Requested', date: r.createdOn },
    { label: 'Approved', date: r.approvedOn },
    { label: 'Picked up', date: r.pickedUpOn },
    { label: 'Refunded', date: r.refundedOn, note: r.refundReference },
  ];
  const firstPending = steps.findIndex((s) => !s.date);
  return steps.map((s, i) => ({
    ...s,
    state: s.date ? 'done' : i === firstPending ? 'current' : 'upcoming',
  }));
}

@Component({
  selector: 'app-return-details',
  imports: [CurrencyPipe, DatePipe, RouterLink, ProductImage, StatusTimeline],
  templateUrl: './return-details.html',
  styleUrl: './return-details.scss',
})
export class ReturnDetails implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);

  returnRequest = this.store.selectSignal(returnsFeature.selectSelected);
  loading = this.store.selectSignal(returnsFeature.selectDetailsLoading);
  notFound = this.store.selectSignal(returnsFeature.selectDetailsNotFound);
  cancelling = this.store.selectSignal(returnsFeature.selectCancelling);

  timeline = computed(() => {
    const r = this.returnRequest();
    return r ? returnTimeline(r) : [];
  });

  justRequested = false;

  readonly statusLabel = (s: ReturnStatus) => RETURN_STATUS_LABELS[s];
  readonly reasonLabel = returnReasonLabel;

  ngOnInit(): void {
    this.justRequested = this.route.snapshot.queryParamMap.has('requested');
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.store.dispatch(ReturnsActions.loadReturn({ id }));
  }

  cancel(r: ReturnRequest): void {
    if (this.cancelling()) return;
    if (!confirm(`Cancel return ${r.returnNumber}? You can request a new one while the return window is open.`)) return;
    this.store.dispatch(ReturnsActions.cancelReturn({ id: r.id }));
  }
}
