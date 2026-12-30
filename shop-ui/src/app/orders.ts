import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer } from '@angular/platform-browser';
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
    @if (o.status === 'Shipped' && o.courier?.at) {
      <p>Delivery location, updated {{ o.courier.at | date:'shortTime' }}</p>
      <iframe [src]="map(o.courier)" title="Delivery location" width="100%" height="260" loading="lazy"></iframe>
    }
    @if (o.status === 'Placed') { <button (click)="cancel(o._id)">Cancel order</button> }
  </div>
} @empty { <p>No orders yet.</p> }` })
export class Orders {
  private http = inject(HttpClient);
  private store = inject(Store);
  orders = signal<any[]>([]);
  message = signal('');
  private error = (e: any) => this.message.set(errorText(e));
  private sanitizer = inject(DomSanitizer);
  private maps = new Map<string, any>();
  constructor() {
    this.load();
    const timer = setInterval(() => this.load(), 15000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
  // Cached, so the map reloads only when the position changes
  map({ lat, lng }: { lat: number; lng: number }) {
    const url = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - .01},${lat - .01},${lng + .01},${lat + .01}&marker=${+lat},${+lng}`;
    if (!this.maps.has(url)) this.maps.set(url, this.sanitizer.bypassSecurityTrustResourceUrl(url));
    return this.maps.get(url);
  }
  load() { this.http.get<any[]>('/api/orders/mine').subscribe({ next: o => this.orders.set(o), error: this.error }); }
  cancel(id: string) {
    if (confirm('Cancel this order?'))
      this.http.post(`/api/orders/${id}/cancel`, {}).subscribe({ next: () => { this.load(); this.store.load(); }, error: this.error });
  }
}
