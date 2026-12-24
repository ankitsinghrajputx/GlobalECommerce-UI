import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { RETURN_STATUS_LABELS, ReturnStatus } from '../../../models/return';
import { ReturnsActions, returnsFeature } from '../../store/returns.store';

@Component({
  selector: 'app-return-list',
  imports: [CurrencyPipe, DatePipe, RouterLink, ProductImage],
  templateUrl: './return-list.html',
  styleUrl: './return-list.scss',
})
export class ReturnList implements OnInit {
  private store = inject(Store);

  returns = this.store.selectSignal(returnsFeature.selectReturns);
  loaded = this.store.selectSignal(returnsFeature.selectListLoaded);
  loading = this.store.selectSignal(returnsFeature.selectListLoading);
  error = this.store.selectSignal(returnsFeature.selectListError);

  readonly statusLabel = (s: ReturnStatus) => RETURN_STATUS_LABELS[s];

  ngOnInit(): void {
    this.store.dispatch(ReturnsActions.loadReturns());
  }
}
