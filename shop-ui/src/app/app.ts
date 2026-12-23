import { Component, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe, DatePipe } from '@angular/common';

function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
  catch { return fallback; }
}

import { Admin } from './admin';

interface Product { _id: string; name: string; category: string; price: number; stock: number; image: string; description: string; }
interface Line { product: Product; qty: number; size: string; }

@Component({ selector: 'app-root', imports: [FormsModule, CurrencyPipe, DatePipe, Admin], templateUrl: './app.html' })
export class App {
  private http = inject(HttpClient);
  view = signal<'shop' | 'cart' | 'wishlist' | 'login' | 'orders' | 'admin'>('shop');
  products = signal<Product[]>([]);
  search = signal('');
  category = signal('All');
  selected = signal<Product | null>(null);
  cart = signal<Line[]>(read('cart', []));
  user = signal<{ name: string; role: string; token: string } | null>(read('user', null));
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
  sort = signal('');
  visible = computed(() => this.products().filter(p =>
    (this.category() === 'All' || p.category === this.category()) &&
    p.name.toLowerCase().includes(this.search().toLowerCase()))
    .sort((a, b) => this.sort() === 'low' ? a.price - b.price : this.sort() === 'high' ? b.price - a.price : 0));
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
  go(view: 'shop' | 'cart' | 'wishlist' | 'login' | 'orders' | 'admin') { this.view.set(view); this.selected.set(null); this.message.set(''); }

  chosen = signal<Record<string, string>>({});
  sizesFor(p: Product): string[] {
    if (p.category.trim().toLowerCase() !== 'fashion') return [];
    return /sneaker|shoe/i.test(p.name) ? ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'] : ['S', 'M', 'L', 'XL', 'XXL'];
  }
  chooseSize(id: string, size: string) { this.chosen.update(c => ({ ...c, [id]: size })); }
  needsSize(p: Product) { return this.sizesFor(p).length > 0 && !this.chosen()[p._id]; }

  change(product: Product, step: number, size = this.chosen()[product._id] || '') {
    this.cart.update(lines => {
      const same = (l: Line) => l.product._id === product._id && (l.size || '') === size;
      const inCart = lines.filter(l => l.product._id === product._id).reduce((n, l) => n + l.qty, 0);
      if (step > 0 && inCart >= product.stock) return lines;
      const qty = (lines.find(same)?.qty || 0) + step;
      if (qty < 1) return lines.filter(l => !same(l));
      return lines.some(same)
        ? lines.map(l => same(l) ? { product, qty, size } : l)
        : [...lines, { product, qty, size }];
    });
  }
  signIn() {
    this.http.post<any>(`/api/auth/${this.registering ? 'register' : 'login'}`, this.form).subscribe({
      next: u => { this.user.set(u); this.form.password = ''; this.go(this.count() ? 'cart' : 'shop'); },
      error: this.error });
  }
  logout() { this.user.set(null); this.orders.set([]); this.go('shop'); }
  busy = signal(false);
  open(p: Product) { this.go('shop'); this.selected.set(p); scrollTo(0, 0); }
  checkout(payment: 'cod' | 'online' = 'cod') {
    if (!this.user()) return this.go('login');
    if (this.busy()) return;
    if (payment === 'online' && !(window as any).Razorpay)
      return this.message.set('Payment window did not load. Check your internet and refresh');
    this.busy.set(true);
    this.message.set('');
    const items = this.cart().map(l => ({ id: l.product._id, qty: l.qty, size: l.size }));
    this.http.post<any>('/api/orders', { items, address: this.address, payment }, this.options()).subscribe({
      next: r => payment === 'online' ? this.pay(r) : this.finish(), error: this.failed });
  }
  private failed = (e: any) => { this.busy.set(false); this.error(e); };
  private finish() { this.busy.set(false); this.cart.set([]); this.load(); this.showOrders(); }
  private pay(r: any) {
    const url = `/api/orders/${r.orderId}`;
    new (window as any).Razorpay({
      key: r.keyId, order_id: r.razorpayOrderId, amount: r.amount, currency: 'INR', name: 'ShopSphere',
      handler: (result: any) => this.http.post(`${url}/verify`, result, this.options())
        .subscribe({ next: () => this.finish(), error: this.failed }),
      modal: { ondismiss: () => this.http.post(`${url}/cancel`, {}, this.options()).subscribe({
        next: () => { this.busy.set(false); this.load(); this.message.set('Payment cancelled. Your cart is still here'); },
        error: this.failed }) }
    }).open();
  }
  cancelOrder(id: string) {
    if (!confirm('Cancel this order?')) return;
    this.http.post(`/api/orders/${id}/cancel`, {}, this.options()).subscribe({
      next: () => { this.load(); this.showOrders(); }, error: this.error });
  }
  showOrders() {
    this.go('orders');
    this.http.get<any[]>('/api/orders/mine', this.options()).subscribe({ next: o => this.orders.set(o), error: this.error });
  }
}
