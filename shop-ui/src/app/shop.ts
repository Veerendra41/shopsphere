import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from './store';

@Component({ selector: 'app-shop', imports: [CurrencyPipe, RouterLink], template: `
<section class="hero"><h1>New season essentials</h1><p>Fashion, electronics and home picks.</p></section>
<div class="filters">
  @for (c of categories(); track c) { <button [class.active]="c === category()" (click)="category.set(c)">{{ c }}</button> }
</div>
<select class="sort" (change)="sort.set($any($event.target).value)" aria-label="Sort products">
  <option value="">Sort: Featured</option><option value="low">Price: Low to high</option><option value="high">Price: High to low</option>
</select>
@if (store.loading()) {
  <div class="grid" aria-busy="true" aria-label="Loading products">
    @for (n of [1, 2, 3, 4, 5, 6, 7, 8]; track n) { <div class="skeleton"></div> }
  </div>
}
<div class="grid">
  @for (p of visible(); track p._id) {
    <article>
      <button class="wish" (click)="store.toggleWish(p._id)" [attr.aria-pressed]="store.wishlist().includes(p._id)"
              [attr.aria-label]="'Wishlist ' + p.name">{{ store.wishlist().includes(p._id) ? '♥' : '♡' }}</button>
      <a [routerLink]="['/product', p._id]"><img [src]="p.image" [alt]="p.name" loading="lazy" width="800" height="1000"></a>
      <h3>{{ p.name }}</h3>
      <small>{{ p.reviews ? '★ ' + p.rating + ' (' + p.reviews + ')' : 'No ratings yet' }}</small>
      <p>{{ p.price | currency:'INR':'symbol':'1.0-0' }}</p>
      @if (store.sizes(p).length) { <a class="primary" [routerLink]="['/product', p._id]">Add to cart</a> }
      @else { <button class="primary" [disabled]="!p.stock" (click)="store.change(p, 1)">{{ p.stock ? 'Add to cart' : 'Out of stock' }}</button> }
    </article>
  } @empty { @if (!store.loading()) { <p>No products found.</p> } }
</div>` })
export class Shop {
  store = inject(Store);
  category = signal('All');
  sort = signal('');
  categories = computed(() => {
    const order = ['Electronics', 'Home', 'Fashion', 'Accessories'];
    const rank = (c: string) => (order.indexOf(c) + 1) || 99;
    return ['All', ...[...new Set(this.store.products().map(p => p.category))].sort((a, b) => rank(a) - rank(b))];
  });
  visible = computed(() => this.store.products()
    .filter(p => (this.category() === 'All' || p.category === this.category()) &&
      p.name.toLowerCase().includes(this.store.search().toLowerCase()))
    .sort((a, b) => this.sort() === 'low' ? a.price - b.price : this.sort() === 'high' ? b.price - a.price : 0));
}
