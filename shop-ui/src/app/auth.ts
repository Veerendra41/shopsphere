import { Injectable, inject, signal } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { read, write } from './storage';

interface User { name: string; role: string; token: string; }

@Injectable({ providedIn: 'root' })
export class Auth {
  user = signal<User | null>(read('user', null));
  set(user: User | null) { this.user.set(user); write('user', user); }
}
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth), router = inject(Router), token = auth.user()?.token;
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(request).pipe(catchError(e => {
    if (e.status === 401 && token) { auth.set(null); router.navigate(['/login']); }
    return throwError(() => e);
  }));
};
// The server checks permissions too; guards only control which pages open
export const authGuard: CanActivateFn = () => !!inject(Auth).user() || inject(Router).createUrlTree(['/login']);
export const adminGuard: CanActivateFn = () => inject(Auth).user()?.role === 'admin' || inject(Router).createUrlTree(['/']);
