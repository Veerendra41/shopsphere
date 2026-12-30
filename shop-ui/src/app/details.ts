import { Component, computed, inject, input, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from './store';
import { Reviews } from './reviews';

@Component({ selector: 'app-details', imports: [CurrencyPipe, RouterLink, Reviews], template: `
@if (product(); as p) {
  <section class="detail">
    <img [src]="p.image" [alt]="p.name">
    <div>
      <h1>{{ p.name }}</h1><p>{{ p.description }}</p>
      <h2>{{ p.price | currency:'INR':'symbol':'1.0-0' }}</h2>
      @if (store.sizes(p).length) {
        <p>Select size</p>
        <div class="filters sizes">
          @for (s of store.sizes(p); track s) { <button [class.active]="size() === s" (click)="size.set(s)">{{ s }}</button> }
        </div>
      }
      <button class="primary" [disabled]="!p.stock || (store.sizes(p).length > 0 && !size())" (click)="store.change(p, 1, size())">
        {{ p.stock ? 'Add to cart' : 'Out of stock' }}</button>
      <a routerLink="/">Back to products</a>
    </div>
  </section>
  <app-reviews [productId]="p._id" />
} @else { <p>Product not available.</p> }` })
export class Details {
  store = inject(Store);
  id = input.required<string>();
  size = signal('');
  product = computed(() => this.store.products().find(p => p._id === this.id()));
}
