import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { Store } from './store';

import { Insights } from './insights';

@Component({
  selector: 'app-admin',
  imports: [FormsModule, Insights],
  template: `
    <h1>Admin dashboard</h1>
    <app-insights />
    @if (message()) { <p role="alert">{{ message() }}</p> }
    <p>{{ products().length }} products, {{ orders().length }} orders</p>

    <h2>{{ form._id ? 'Edit product' : 'Add product' }}</h2>
    <div class="stack">
      <input [(ngModel)]="form.name" placeholder="Name" aria-label="Name">
      <input [(ngModel)]="form.category" placeholder="Category" aria-label="Category">
      <label>Price <input type="number" min="0" [(ngModel)]="form.price"></label>
      <label>Stock <input type="number" min="0" [(ngModel)]="form.stock"></label>
      <input [(ngModel)]="form.image" placeholder="Image URL" aria-label="Image URL">
      <textarea [(ngModel)]="form.description" placeholder="Description" aria-label="Description"></textarea>
      <button class="primary" (click)="save()">Save product</button>
      <button (click)="reset()">Clear</button>
    </div>

    <h2>Products</h2>
    @for (p of products(); track p._id) {
      <div class="row">
        <span>{{ p.name }} (₹{{ p.price }}, stock {{ p.stock }})</span>
        <span><button (click)="edit(p)">Edit</button> <button (click)="remove(p)">Delete</button></span>
      </div>
    }

    <h2>Orders</h2>
    @for (o of orders(); track o._id) {
      <div class="row">
        <span>{{ o.user?.name }}, ₹{{ o.total }}, {{ o.address }} | {{ o.paymentMethod }}: {{ o.paymentStatus }} | @for (i of o.items; track $index) { {{ i.name }} {{ i.size }} x{{ i.qty }}; }</span>
        @if (o.status === 'Shipped') { <button (click)="share(o._id)">{{ tracking() === o._id ? 'Stop sharing' : 'Share live location' }}</button> }
        <select [ngModel]="o.status" (ngModelChange)="setStatus(o._id, $event)" aria-label="Order status">
          @for (s of statuses; track s) { <option [value]="s">{{ s }}</option> }
        </select>
      </div>
    } @empty { <p>No orders yet.</p> }
  `
})
export class Admin implements OnInit {
  private http = inject(HttpClient);
  private store = inject(Store);
  products = signal<any[]>([]);
  orders = signal<any[]>([]);
  message = signal('');
  statuses = ['Placed', 'Shipped', 'Delivered', 'Cancelled'];
  form: any = {};

  ngOnInit() { this.load(); }
  tracking = signal('');
  private watch?: number;
  private sent = 0;
  share(id: string) {
    const same = this.tracking() === id;
    this.ngOnDestroy();
    if (same) return;
    this.tracking.set(id);
    this.sent = 0;
    this.watch = navigator.geolocation.watchPosition(({ coords }) => {
      if (Date.now() - this.sent < 10000) return;
      this.sent = Date.now();
      this.http.post(`/api/orders/${id}/location`, { lat: coords.latitude, lng: coords.longitude })
        .subscribe({ error: e => { this.error(e); this.ngOnDestroy(); } });
    }, () => { this.message.set('Location not shared'); this.ngOnDestroy(); }, { enableHighAccuracy: true });
  }
  ngOnDestroy() {
    if (this.watch !== undefined) navigator.geolocation.clearWatch(this.watch);
    this.watch = undefined;
    this.tracking.set('');
  }
  private options() { return {}; }
  private error = (e: any) => this.message.set(e.error?.message || 'Cannot reach the server');
  private done = () => { this.message.set(''); this.reset(); this.load(); this.store.load(); };

  load() {
    this.http.get<any[]>('/api/products').subscribe({ next: p => this.products.set(p), error: this.error });
    this.http.get<any[]>('/api/orders', this.options()).subscribe({ next: o => this.orders.set(o), error: this.error });
  }
  reset() { this.form = {}; }
  edit(p: any) { this.form = { ...p }; scrollTo(0, 0); }
  save() {
    const request = this.form._id
      ? this.http.put(`/api/products/${this.form._id}`, this.form, this.options())
      : this.http.post('/api/products', this.form, this.options());
    request.subscribe({ next: this.done, error: this.error });
  }
  remove(p: any) {
    if (confirm(`Delete ${p.name}?`))
      this.http.delete(`/api/products/${p._id}`, this.options()).subscribe({ next: this.done, error: this.error });
  }
  setStatus(id: string, status: string) {
    this.http.patch(`/api/orders/${id}`, { status }, this.options()).subscribe({ next: this.done, error: e => { this.error(e); this.load(); } });
  }
}
