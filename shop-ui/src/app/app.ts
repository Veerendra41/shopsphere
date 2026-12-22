import { Component, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe, DatePipe } from '@angular/common';

function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
  catch { return fallback; }
}

interface Product { _id: string; name: string; category: string; price: number; stock: number; image: string; description: string; }
interface Line { product: Product; qty: number; }

@Component({ selector: 'app-root', imports: [FormsModule, CurrencyPipe, DatePipe], templateUrl: './app.html' })
export class App {
  private http = inject(HttpClient);
  view = signal<'shop' | 'cart' | 'wishlist' | 'login' | 'orders'>('shop');
  products = signal<Product[]>([]);
  search = signal('');
  category = signal('All');
  selected = signal<Product | null>(null);
  cart = signal<Line[]>(read('cart', []));
  user = signal<{ name: string; token: string } | null>(read('user', null));
  orders = signal<any[]>([]);
  message = signal('');
  registering = false;
  form = { name: '', email: '', password: '' };
  address = '';

  wishlist = signal<string[]>(read('wishlist', []));
  saved = computed(() => this.products().filter(p => this.wishlist().includes(p._id)));
  toggleWish(id: string) {
    this.wishlist.update(ids => ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]);
  }

  categories = computed(() => ['All', ...new Set(this.products().map(p => p.category))]);
  visible = computed(() => this.products().filter(p =>
    (this.category() === 'All' || p.category === this.category()) &&
    p.name.toLowerCase().includes(this.search().toLowerCase())));
  count = computed(() => this.cart().reduce((s, l) => s + l.qty, 0));
  total = computed(() => this.cart().reduce((s, l) => s + l.qty * l.product.price, 0));

  constructor() {
    effect(() => localStorage.setItem('user', JSON.stringify(this.user())));
    effect(() => localStorage.setItem('cart', JSON.stringify(this.cart())));
    effect(() => localStorage.setItem('wishlist', JSON.stringify(this.wishlist())));
    this.load();
  }
  private options() { return { headers: { Authorization: `Bearer ${this.user()?.token}` } }; }
  private error = (e: any) => {
    if (e.status === 401 && this.user()) { this.user.set(null); this.go('login'); }
    this.message.set(e.error?.message || 'Cannot reach the server');
  };
  load() { this.http.get<Product[]>('/api/products').subscribe({ next: p => this.products.set(p), error: this.error }); }
  go(view: 'shop' | 'cart' | 'wishlist' | 'login' | 'orders') { this.view.set(view); this.selected.set(null); this.message.set(''); }

  change(product: Product, step: number) {
    this.cart.update(lines => {
      const qty = (lines.find(l => l.product._id === product._id)?.qty || 0) + step;
      if (qty > product.stock) return lines;
      if (qty < 1) return lines.filter(l => l.product._id !== product._id);
      return lines.some(l => l.product._id === product._id)
        ? lines.map(l => l.product._id === product._id ? { product, qty } : l)
        : [...lines, { product, qty }];
    });
  }
  signIn() {
    this.http.post<any>(`/api/auth/${this.registering ? 'register' : 'login'}`, this.form).subscribe({
      next: u => { this.user.set(u); this.form.password = ''; this.go(this.count() ? 'cart' : 'shop'); },
      error: this.error });
  }
  logout() { this.user.set(null); this.orders.set([]); this.go('shop'); }
  checkout() {
    if (!this.user()) return this.go('login');
    const items = this.cart().map(l => ({ id: l.product._id, qty: l.qty }));
    this.http.post('/api/orders', { items, address: this.address }, this.options()).subscribe({
      next: () => { this.cart.set([]); this.load(); this.showOrders(); }, error: this.error });
  }
  showOrders() {
    this.go('orders');
    this.http.get<any[]>('/api/orders/mine', this.options()).subscribe({ next: o => this.orders.set(o), error: this.error });
  }
}
