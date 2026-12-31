import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { errorText, read, write } from './storage';

export interface Product { _id: string; name: string; category: string; price: number; stock: number; image: string; description: string; rating?: number; reviews?: number; }
export interface Line { product: Product; qty: number; size: string; }

@Injectable({ providedIn: 'root' })
export class Store {
  private http = inject(HttpClient);
  products = signal<Product[]>([]);
  message = signal('');
  loading = signal(true);
  toast = signal('');
  private timer?: ReturnType<typeof setTimeout>;
  notify(text: string) {
    clearTimeout(this.timer);
    this.toast.set(text);
    this.timer = setTimeout(() => this.toast.set(''), 2500);
  }
  search = signal('');
  cart = signal<Line[]>(read('cart', []));
  wishlist = signal<string[]>(read('wishlist', []));
  count = computed(() => this.cart().reduce((n, l) => n + l.qty, 0));
  total = computed(() => this.cart().reduce((n, l) => n + l.qty * l.product.price, 0));
  saved = computed(() => this.products().filter(p => this.wishlist().includes(p._id)));

  constructor() {
    effect(() => write('cart', this.cart()));
    effect(() => write('wishlist', this.wishlist()));
    this.load();
  }
  load() {
    this.http.get<Product[]>('/api/products').subscribe({
      next: p => { this.products.set(p); this.message.set(''); this.loading.set(false); },
      error: e => { this.message.set(errorText(e)); this.loading.set(false); } });
  }
  sizes(p: Product): string[] {
    if (p.category.trim().toLowerCase() !== 'fashion') return [];
    return /sneaker|shoe/i.test(p.name) ? ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'] : ['S', 'M', 'L', 'XL', 'XXL'];
  }
  change(product: Product, step: number, size = '') {
    const before = this.count();
    this.updateCart(product, step, size);
    if (step > 0) this.notify(this.count() > before ? `${product.name} added to cart` : 'No more stock available');
  }
  private updateCart(product: Product, step: number, size: string) {
    this.cart.update(lines => {
      const same = (l: Line) => l.product._id === product._id && (l.size || '') === size;
      const inCart = lines.filter(l => l.product._id === product._id).reduce((n, l) => n + l.qty, 0);
      if (step > 0 && inCart >= product.stock) return lines;
      const qty = (lines.find(same)?.qty || 0) + step;
      if (qty < 1) return lines.filter(l => !same(l));
      return lines.some(same) ? lines.map(l => same(l) ? { product, qty, size } : l) : [...lines, { product, qty, size }];
    });
  }
  toggleWish(id: string) { this.notify(this.wishlist().includes(id) ? 'Removed from wishlist' : 'Saved to wishlist'); this.wishlist.update(ids => ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]); }
}
