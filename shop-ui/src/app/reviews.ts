import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Auth } from './auth';
import { Store } from './store';
import { errorText } from './storage';

@Component({ selector: 'app-reviews', imports: [DatePipe], template: `
<h2>Ratings and reviews</h2>
@if (auth.user()) {
  <div class="stack">
    <select #r aria-label="Stars">@for (n of [5, 4, 3, 2, 1]; track n) { <option [value]="n">{{ n }} stars</option> }</select>
    <textarea #c maxlength="500" placeholder="Your review" aria-label="Your review"></textarea>
    <button class="primary" (click)="save(r.value, c.value)">Submit review</button>
    @if (message()) { <p role="status">{{ message() }}</p> }
  </div>
}
@for (x of list(); track x._id) {
  <div class="row"><strong>★ {{ x.rating }} · {{ x.name }}</strong><small>{{ x.createdAt | date:'mediumDate' }}</small><span>{{ x.comment }}</span></div>
} @empty { <p>No reviews yet.</p> }` })
export class Reviews implements OnInit {
  auth = inject(Auth);
  private store = inject(Store);
  private http = inject(HttpClient);
  productId = input.required<string>();
  list = signal<any[]>([]);
  message = signal('');
  ngOnInit() { this.load(); }
  private url() { return `/api/products/${this.productId()}/reviews`; }
  load() { this.http.get<any[]>(this.url()).subscribe({ next: l => this.list.set(l), error: e => this.message.set(errorText(e)) }); }
  save(rating: string, comment: string) {
    this.http.post<any>(this.url(), { rating: Number(rating), comment }).subscribe({
      next: r => { this.message.set(r.message); this.load(); this.store.load(); },
      error: e => this.message.set(errorText(e)) });
  }
}
