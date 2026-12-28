import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from './store';

@Component({ selector: 'app-wishlist', imports: [RouterLink], template: `
<h1>Your wishlist</h1>
@for (p of store.saved(); track p._id) {
  <div class="row">
    <a [routerLink]="['/product', p._id]">{{ p.name }}</a>
    <span>
      @if (store.sizes(p).length) { <a [routerLink]="['/product', p._id]">Add to cart</a> }
      @else { <button [disabled]="!p.stock" (click)="store.change(p, 1)">Add to cart</button> }
      <button (click)="store.toggleWish(p._id)">Remove</button>
    </span>
  </div>
} @empty { <p>Your wishlist is empty.</p> }` })
export class Wishlist { store = inject(Store); }
