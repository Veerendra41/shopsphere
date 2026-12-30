import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { errorText } from './storage';

@Component({ selector: 'app-rewards', imports: [DatePipe], template: `
<h1>★ Star Points</h1>
@if (message()) { <p role="alert">{{ message() }}</p> }
<h2>Balance: {{ balance() }}</h2>
<p>Earn 1 point per ₹100 after delivery. 1 point = ₹1, up to 20% of an order.</p>
@for (t of history(); track t._id) {
  <div class="row"><span>{{ t.createdAt | date:'mediumDate' }}</span><span>{{ t.reason }}</span><strong>{{ t.points > 0 ? '+' : '' }}{{ t.points }}</strong></div>
} @empty { <p>No points yet. Place an order to start earning.</p> }` })
export class Rewards {
  balance = signal(0);
  history = signal<any[]>([]);
  message = signal('');
  constructor() {
    inject(HttpClient).get<any>('/api/rewards').subscribe({
      next: r => { this.balance.set(r.balance); this.history.set(r.history); },
      error: e => this.message.set(errorText(e)) });
  }
}
