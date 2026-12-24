import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductImage } from '../../../../shared/components/product-image/product-image';
import { OrdersActions } from '../../store/orders.actions';
import { ordersFeature } from '../../store/orders.reducer';
import { ORDER_STATUS_LABELS, OrderStatus } from '../../../models/order';

@Component({
  selector: 'app-order-list',
  imports: [CurrencyPipe, DatePipe, RouterLink, ProductImage],
  templateUrl: './order-list.html',
  styleUrl: './order-list.scss',
})
export class OrderList implements OnInit {
  private store = inject(Store);

  orders = this.store.selectSignal(ordersFeature.selectOrders);
  loaded = this.store.selectSignal(ordersFeature.selectListLoaded);
  loading = this.store.selectSignal(ordersFeature.selectListLoading);
  error = this.store.selectSignal(ordersFeature.selectListError);

  readonly statusLabel = (status: OrderStatus) => ORDER_STATUS_LABELS[status] ?? status;

  ngOnInit(): void {
    this.store.dispatch(OrdersActions.loadOrders());
  }
}
