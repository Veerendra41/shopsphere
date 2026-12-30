import { Component, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { errorText } from './storage';

@Component({ selector: 'app-forgot', imports: [RouterLink], template: `
<div class="stack">
  <h1>{{ token() ? 'Set a new password' : 'Forgot password' }}</h1>
  @if (message()) { <p role="status">{{ message() }}</p> }
  <input #v [type]="token() ? 'password' : 'email'" [placeholder]="token() ? 'New password (8+ characters)' : 'Email'" aria-label="Email or new password">
  <button class="primary" (click)="send(v.value)">{{ token() ? 'Change password' : 'Send reset link' }}</button>
  <a routerLink="/login">Back to log in</a>
</div>` })
export class Forgot {
  private http = inject(HttpClient);
  token = input<string>();
  message = signal('');
  send(value: string) {
    const token = this.token();
    this.http.post<any>(`/api/auth/${token ? 'reset' : 'forgot'}`, token ? { token, password: value } : { email: value })
      .subscribe({ next: r => this.message.set(r.message), error: e => this.message.set(errorText(e)) });
  }
}
