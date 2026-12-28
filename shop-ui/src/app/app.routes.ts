import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './auth';
import { Admin } from './admin';
import { Shop } from './shop';
import { Details } from './details';
import { Cart } from './cart';
import { Wishlist } from './wishlist';
import { Login } from './login';
import { Orders } from './orders';

export const routes: Routes = [
  { path: '', component: Shop },
  { path: 'product/:id', component: Details },
  { path: 'cart', component: Cart },
  { path: 'wishlist', component: Wishlist },
  { path: 'login', component: Login },
  { path: 'orders', component: Orders, canActivate: [authGuard] },
  { path: 'admin', component: Admin, canActivate: [adminGuard] },
  { path: '**', redirectTo: '' }
];
