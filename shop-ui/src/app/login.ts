import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from './auth';
import { Store } from './store';
import { errorText } from './storage';

@Component({ selector: 'app-login', imports: [FormsModule, RouterLink], template: `
<div class="stack">
  <h1>{{ registering ? 'Create account' : 'Log in' }}</h1>
  @if (message()) { <p role="alert">{{ message() }}</p> }
  @if (registering) { <input [(ngModel)]="form.name" placeholder="Name" aria-label="Name"> }
  <input type="email" [(ngModel)]="form.email" placeholder="Email" aria-label="Email">
  <input type="password" [(ngModel)]="form.password" placeholder="Password (8+ characters)" aria-label="Password" (keyup.enter)="submit()">
  <button class="primary" (click)="submit()">{{ registering ? 'Create account' : 'Log in' }}</button>
  <button (click)="registering = !registering">{{ registering ? 'I already have an account' : 'Create a new account' }}</button>
  <a routerLink="/forgot">Forgot password?</a>
</div>` })
export class Login {
  private http = inject(HttpClient);
  private router = inject(Router);
  private auth = inject(Auth);
  private store = inject(Store);
  registering = false;
  form = { name: '', email: '', password: '' };
  message = signal('');
  submit() {
    this.http.post<any>(`/api/auth/${this.registering ? 'register' : 'login'}`, this.form).subscribe({
      next: u => { this.auth.set(u); this.router.navigate([this.store.count() ? '/cart' : '/']); },
      error: e => this.message.set(errorText(e)) });
  }
}
