import { Component, signal } from '@angular/core';
import { read, write } from './storage';

@Component({ selector: 'app-location', template: `
<button (click)="open.set(!open())">📍 {{ saved() ? saved()!.city + ' ' + saved()!.pin : 'Set location' }}</button>
@if (open()) {
  <div class="place">
    <button (click)="detect()">Use my current location</button>
    <input #c placeholder="City" aria-label="City" [value]="city()" (input)="city.set(c.value)">
    <input #p placeholder="PIN code" aria-label="PIN code" inputmode="numeric" maxlength="6" [value]="pin()" (input)="pin.set(p.value)">
    <button class="primary" (click)="save()">Save</button>
    @if (message()) { <p role="status">{{ message() }}</p> }
  </div>
}` })
export class LocationPicker {
  saved = signal(read<{ city: string; pin: string } | null>('location', null));
  open = signal(false);
  city = signal(this.saved()?.city || '');
  pin = signal(this.saved()?.pin || '');
  message = signal('');

  detect() {
    if (!navigator.geolocation) return this.message.set('Not supported. Enter city and PIN code');
    this.message.set('Finding your location…');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=en`);
        if (!r.ok) throw new Error();
        const d = await r.json();
        this.city.set(d.city || d.locality || '');
        this.pin.set(d.postcode || '');
        this.message.set('Check the details, then Save');
      } catch { this.message.set('Could not find the city. Enter it below'); }
    }, () => this.message.set('Location not shared. Enter city and PIN code'), { timeout: 10000 });
  }
  save() {
    if (!this.city().trim() || !/^[1-9]\d{5}$/.test(this.pin())) return this.message.set('Enter a city and a 6-digit PIN code');
    const value = { city: this.city().trim(), pin: this.pin() };
    write('location', value);
    this.saved.set(value);
    this.open.set(false);
  }
}
