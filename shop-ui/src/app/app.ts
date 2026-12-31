import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { Auth } from './auth';
import { Store } from './store';
import { LocationPicker } from './location';

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet, LocationPicker], template: `
<header>
  <a class="brand" routerLink="/">ShopSphere</a>
  <input type="search" placeholder="Search products" aria-label="Search products" (input)="find($any($event.target).value)">
  <app-location />
  <nav>
    @if (auth.user(); as u) {
      @if (u.role === 'admin') { <a routerLink="/admin">Admin</a> }
      <a routerLink="/orders">My orders</a><a routerLink="/rewards">★ Star Points</a><button (click)="logout()">Log out {{ u.name }}</button>
    } @else { <a routerLink="/login">Log in</a> }
    <a routerLink="/wishlist">Wishlist ({{ store.saved().length }})</a>
    <a routerLink="/cart">Cart ({{ store.count() }})</a>
  </nav>
</header>
<main>
  @if (store.message()) { <p role="alert">{{ store.message() }}</p> }
  <router-outlet />
</main>
<div class="toast" role="status" [class.show]="store.toast()">{{ store.toast() }}</div>
<footer>
  <div><h4>SHOP</h4><a routerLink="/">All products</a><a routerLink="/wishlist">Wishlist</a><a routerLink="/cart">Cart</a></div>
  <div><h4>MY ACCOUNT</h4><a routerLink="/orders">My orders</a><a routerLink="/rewards">Rewards</a><a routerLink="/login">Log in</a></div>
  <div><h4>HELP</h4><span>Cash on delivery available</span><span>Online payments are demo only</span><span>Cancel before shipping</span></div>
  <div><h4>HELP DESK</h4><a href="mailto:support@example.com">support@example.com</a><span>Mon to Sat, 10 am to 6 pm</span></div>
  <div><h4>ADDRESS</h4><span>ShopSphere</span><span>Vijayawada, Andhra Pradesh</span><span>India</span></div>
  <small>© 2026 ShopSphere. A portfolio project.</small>
</footer>` })
export class App {
  auth = inject(Auth);
  store = inject(Store);
  private router = inject(Router);
  find(text: string) { this.store.search.set(text); this.router.navigate(['/']); }
  logout() { this.auth.set(null); this.router.navigate(['/']); }
}
