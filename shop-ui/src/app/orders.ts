import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Store } from './store';
import { errorText } from './storage';

@Component({ selector: 'app-orders', imports: [CurrencyPipe, DatePipe], template: `
<h1>My orders</h1>
@if (message()) { <p role="alert">{{ message() }}</p> }
@for (o of orders(); track o._id) {
  <div class="order">
    <div class="row"><span>{{ o.createdAt | date:'medium' }}</span><strong>{{ o.status }}</strong></div>
    @for (i of o.items; track $index) {
      <div class="row"><span>{{ i.name }} {{ i.size }} × {{ i.qty }}</span><span>{{ i.price * i.qty | currency:'INR':'symbol':'1.0-0' }}</span></div>
    }
    <p>Deliver to: {{ o.address }}</p>
    <p>Payment: {{ o.paymentMethod }} ({{ o.paymentStatus }})</p>
    <p><strong>Total {{ o.total | currency:'INR':'symbol':'1.0-0' }}</strong></p>
    @if (o.status === 'Placed') { <button (click)="cancel(o._id)">Cancel order</button> }
  </div>
} @empty { <p>No orders yet.</p> }` })
export class Orders {
  private http = inject(HttpClient);
  private store = inject(Store);
  orders = signal<any[]>([]);
  message = signal('');
  private error = (e: any) => this.message.set(errorText(e));
  constructor() { this.load(); }
  load() { this.http.get<any[]>('/api/orders/mine').subscribe({ next: o => this.orders.set(o), error: this.error }); }
  cancel(id: string) {
    if (confirm('Cancel this order?'))
      this.http.post(`/api/orders/${id}/cancel`, {}).subscribe({ next: () => { this.load(); this.store.load(); }, error: this.error });
  }
}
