import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { errorText } from './storage';

@Component({ selector: 'app-forgot', imports: [RouterLink], template: `
<div class="stack">
  <h1>Reset password</h1>
  @if (message()) { <p role="status">{{ message() }}</p> }
  <input #email type="email" placeholder="Registered email" aria-label="Email" [readOnly]="sent()">
  @if (!sent()) {
    <button class="primary" [disabled]="busy()" (click)="send(email.value)">Send OTP</button>
  } @else {
    <input #otp inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="6-digit OTP" aria-label="OTP">
    <input #pass type="password" placeholder="New password (8+ characters)" aria-label="New password">
    <button class="primary" [disabled]="busy()" (click)="reset(email.value, otp.value, pass.value)">Change password</button>
    <button (click)="sent.set(false)">Send a new OTP</button>
  }
  <a routerLink="/login">Back to log in</a>
</div>` })
export class Forgot {
  private http = inject(HttpClient);
  sent = signal(false);
  busy = signal(false);
  message = signal('');
  private post(path: string, body: object, done: () => void) {
    this.busy.set(true);
    this.http.post<any>(`/api/auth/${path}`, body).subscribe({
      next: r => { this.busy.set(false); this.message.set(r.message); done(); },
      error: e => { this.busy.set(false); this.message.set(errorText(e)); } });
  }
  send(email: string) {
    if (!email.includes('@')) return this.message.set('Enter your email');
    this.post('forgot', { email: email.trim() }, () => this.sent.set(true));
  }
  reset(email: string, otp: string, password: string) {
    this.post('reset', { email: email.trim(), otp: otp.trim(), password }, () => {});
  }
}
