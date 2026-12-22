#!/bin/bash
# Run from anywhere. Adds the admin dashboard to shop-ui.
set -e
cd ~/Desktop/shop-sphere/shop-ui/src/app
cp app.ts app.ts.bak
cp app.html app.html.bak

cat > admin.ts <<'EOF'
import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin',
  imports: [FormsModule],
  template: `
    <h1>Admin dashboard</h1>
    @if (message()) { <p role="alert">{{ message() }}</p> }
    <p>{{ products().length }} products, {{ orders().length }} orders</p>

    <h2>{{ form._id ? 'Edit product' : 'Add product' }}</h2>
    <div class="stack">
      <input [(ngModel)]="form.name" placeholder="Name" aria-label="Name">
      <input [(ngModel)]="form.category" placeholder="Category" aria-label="Category">
      <label>Price <input type="number" min="0" [(ngModel)]="form.price"></label>
      <label>Stock <input type="number" min="0" [(ngModel)]="form.stock"></label>
      <input [(ngModel)]="form.image" placeholder="Image URL" aria-label="Image URL">
      <textarea [(ngModel)]="form.description" placeholder="Description" aria-label="Description"></textarea>
      <button class="primary" (click)="save()">Save product</button>
      <button (click)="reset()">Clear</button>
    </div>

    <h2>Products</h2>
    @for (p of products(); track p._id) {
      <div class="row">
        <span>{{ p.name }} (₹{{ p.price }}, stock {{ p.stock }})</span>
        <span><button (click)="edit(p)">Edit</button> <button (click)="remove(p)">Delete</button></span>
      </div>
    }

    <h2>Orders</h2>
    @for (o of orders(); track o._id) {
      <div class="row">
        <span>{{ o.user?.name }}, ₹{{ o.total }}, {{ o.address }}</span>
        <select [ngModel]="o.status" (ngModelChange)="setStatus(o._id, $event)" aria-label="Order status">
          @for (s of statuses; track s) { <option [value]="s">{{ s }}</option> }
        </select>
      </div>
    } @empty { <p>No orders yet.</p> }
  `
})
export class Admin implements OnInit {
  private http = inject(HttpClient);
  token = input.required<string>();
  changed = output<void>();
  products = signal<any[]>([]);
  orders = signal<any[]>([]);
  message = signal('');
  statuses = ['Placed', 'Shipped', 'Delivered', 'Cancelled'];
  form: any = {};

  ngOnInit() { this.load(); }
  private options() { return { headers: { Authorization: `Bearer ${this.token()}` } }; }
  private error = (e: any) => this.message.set(e.error?.message || 'Cannot reach the server');
  private done = () => { this.message.set(''); this.reset(); this.load(); this.changed.emit(); };

  load() {
    this.http.get<any[]>('/api/products').subscribe({ next: p => this.products.set(p), error: this.error });
    this.http.get<any[]>('/api/orders', this.options()).subscribe({ next: o => this.orders.set(o), error: this.error });
  }
  reset() { this.form = {}; }
  edit(p: any) { this.form = { ...p }; scrollTo(0, 0); }
  save() {
    const request = this.form._id
      ? this.http.put(`/api/products/${this.form._id}`, this.form, this.options())
      : this.http.post('/api/products', this.form, this.options());
    request.subscribe({ next: this.done, error: this.error });
  }
  remove(p: any) {
    if (confirm(`Delete ${p.name}?`))
      this.http.delete(`/api/products/${p._id}`, this.options()).subscribe({ next: this.done, error: this.error });
  }
  setStatus(id: string, status: string) {
    this.http.patch(`/api/orders/${id}`, { status }, this.options()).subscribe({ next: this.done, error: this.error });
  }
}
EOF

python3 - <<'EOF'
from pathlib import Path
def patch(file, old, new):
    p = Path(file); s = p.read_text()
    if new in s: return
    if old not in s: raise SystemExit(f'Could not find in {file}: {old}')
    p.write_text(s.replace(old, new))

patch('app.ts', "'login' | 'orders'", "'login' | 'orders' | 'admin'")
patch('app.ts', "{ name: string; token: string }", "{ name: string; role: string; token: string }")
patch('app.ts', "imports: [FormsModule, CurrencyPipe, DatePipe]", "imports: [FormsModule, CurrencyPipe, DatePipe, Admin]")
patch('app.ts', "interface Product", "import { Admin } from './admin';\n\ninterface Product")
patch('app.html', '<button (click)="showOrders()">', '@if (u.role === \'admin\') { <button (click)="go(\'admin\')">Admin</button> }\n      <button (click)="showOrders()">')
patch('app.html', "@case ('orders') {", "@case ('admin') { <app-admin [token]=\"user()!.token\" (changed)=\"load()\" /> }\n    @case ('orders') {")
print('Admin dashboard added')
EOF
