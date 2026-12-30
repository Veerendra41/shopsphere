import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { Auth } from './auth';
import { Store } from './store';
import { errorText, read } from './storage';

@Component({ selector: 'app-cart', imports: [CurrencyPipe, RouterLink], template: `
<h1>Your cart</h1>
@if (message()) { <p role="alert">{{ message() }}</p> }
@for (l of store.cart(); track l.product._id + l.size) {
  <div class="row">
    <span>{{ l.product.name }} {{ l.size }}</span>
    <span><button (click)="store.change(l.product, -1, l.size)" aria-label="Decrease">−</button> {{ l.qty }}
    <button (click)="store.change(l.product, 1, l.size)" aria-label="Increase">+</button></span>
    <span>{{ l.qty * l.product.price | currency:'INR':'symbol':'1.0-0' }}</span>
  </div>
} @empty { <p>Your cart is empty.</p> }
@if (store.count()) {
  <h2>Total {{ store.total() | currency:'INR':'symbol':'1.0-0' }}</h2>
  <div class="stack">
    @if (auth.user()) {
      @if (maxPoints()) {
        <label><input type="checkbox" (change)="redeem.set($any($event.target).checked)"> Use {{ maxPoints() }} ★ Star Points (save ₹{{ maxPoints() }})</label>
        @if (redeem()) { <strong>To pay ₹{{ store.total() - maxPoints() }}</strong> }
      }
      <textarea placeholder="Delivery address" aria-label="Delivery address" (input)="address.set($any($event.target).value)"></textarea>
      <button class="primary" [disabled]="busy() || !address().trim()" (click)="checkout('online')">Pay online</button>
      <button [disabled]="busy() || !address().trim()" (click)="checkout('cod')">Cash on delivery</button>
    } @else { <a class="primary" routerLink="/login">Log in to order</a> }
  </div>
}` })
export class Cart {
  auth = inject(Auth);
  store = inject(Store);
  private http = inject(HttpClient);
  private router = inject(Router);
  address = signal('');
  busy = signal(false);
  message = signal('');

  balance = signal(0);
  redeem = signal(false);
  maxPoints() { return Math.min(this.balance(), Math.floor(this.store.total() * 0.2)); }
  constructor() {
    if (this.auth.user()) this.http.get<any>('/api/rewards').subscribe({ next: r => this.balance.set(r.balance), error: () => {} });
  }
  private fullAddress() {
    const l = read<{ city: string; pin: string } | null>('location', null);
    return l ? `${this.address().trim()}, ${l.city}${l.pin ? ' - ' + l.pin : ''}` : this.address();
  }

  checkout(payment: 'cod' | 'online') {
    if (this.busy()) return;
    if (payment === 'online' && !(window as any).Razorpay) return this.message.set('Payment window did not load. Refresh and try again');
    this.busy.set(true);
    this.message.set('');
    const items = this.store.cart().map(l => ({ id: l.product._id, qty: l.qty, size: l.size }));
    this.http.post<any>('/api/orders', { items, address: this.fullAddress(), payment, points: this.redeem() ? this.maxPoints() : 0 })
      .subscribe({ next: r => payment === 'online' ? this.pay(r) : this.finish(), error: this.failed });
  }
  private failed = (e: any) => { this.busy.set(false); this.message.set(errorText(e)); };
  private finish() { this.store.cart.set([]); this.store.load(); this.router.navigate(['/orders']); }
  private pay(r: any) {
    const url = `/api/orders/${r.orderId}`;
    if (r.demo) {
      const success = confirm('DEMO PAYMENT (no money is charged)\n\nOK = payment success\nCancel = payment failed');
      this.http.post(`${url}/${success ? 'demo-pay' : 'cancel'}`, {}).subscribe({
        next: () => {
          if (success) return this.finish();
          this.busy.set(false); this.store.load(); this.message.set('Payment failed. Your cart is still here');
        }, error: this.failed });
      return;
    }
    new (window as any).Razorpay({
      key: r.keyId, order_id: r.razorpayOrderId, amount: r.amount, currency: 'INR', name: 'ShopSphere',
      handler: (result: any) => this.http.post(`${url}/verify`, result).subscribe({ next: () => this.finish(), error: this.failed }),
      modal: { ondismiss: () => this.http.post(`${url}/cancel`, {}).subscribe({
        next: () => { this.busy.set(false); this.store.load(); this.message.set('Payment cancelled. Your cart is still here'); },
        error: this.failed }) }
    }).open();
  }
}
