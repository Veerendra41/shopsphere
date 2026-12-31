import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Store } from './store';
import { errorText } from './storage';

@Component({ selector: 'app-insights', template: `
@if (message()) { <p role="alert">{{ message() }}</p> }
@if (data(); as d) {
  <div class="stats">
    <div><small>Delivered order value</small><strong>₹{{ d.revenue }}</strong></div>
    <div><small>Orders to fulfil</small><strong>{{ d.pending }}</strong></div>
    <div><small>Customers</small><strong>{{ d.customers.length }}</strong></div>
    <div><small>Low stock items</small><strong>{{ low().length }}</strong></div>
  </div>
  <h2>Low stock (under 5)</h2>
  @for (p of low(); track p._id) { <div class="row"><span>{{ p.name }}</span><strong>{{ p.stock }} left</strong></div> }
  @empty { <p>All products have enough stock.</p> }
  <h2>Customers</h2>
  @for (c of d.customers; track c._id) {
    <div class="row"><span>{{ c.name }} · {{ c.email }}</span><span>{{ c.orders }} orders · ₹{{ c.spent }} · ★ {{ c.points || 0 }}</span></div>
  } @empty { <p>No customers yet.</p> }
} @else if (!message()) { <p>Loading…</p> }` })
export class Insights {
  private store = inject(Store);
  data = signal<any>(null);
  message = signal('');
  low = computed(() => this.store.products().filter(p => p.stock < 5));
  constructor() {
    inject(HttpClient).get<any>('/api/admin/insights').subscribe({
      next: d => this.data.set(d), error: e => this.message.set(errorText(e)) });
  }
}
