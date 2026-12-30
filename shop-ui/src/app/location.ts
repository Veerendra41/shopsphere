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

  private watch?: number;
  private last?: GeolocationCoordinates;
  constructor() { if (read('live', false)) this.detect(); }

  detect() {
    if (!navigator.geolocation) return this.message.set('Not supported. Enter city and PIN code');
    this.message.set('Finding your location…');
    this.stop();
    write('live', true);
    this.watch = navigator.geolocation.watchPosition(async ({ coords }) => {
      // Look up the city again only after moving about 300 m
      if (this.last && Math.hypot(coords.latitude - this.last.latitude, coords.longitude - this.last.longitude) < 0.003) return;
      this.last = coords;
      try {
        const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=en`);
        if (!r.ok) throw new Error();
        const d = await r.json();
        const city = d.city || d.locality || d.principalSubdivision || '';
        if (!city) throw new Error();
        // The service often has no PIN. Keep the old one only for the same city
        const pin = d.postcode || (this.saved()?.city === city ? this.saved()!.pin : '');
        const value = { city, pin };
        this.city.set(city);
        this.pin.set(pin);
        write('location', value);
        this.saved.set(value);
        this.message.set(pin ? 'Live location is on' : 'Live location is on. Add your PIN and Save');
      } catch { this.last = undefined; this.message.set('Could not find the city. Enter it below'); }
    }, e => this.message.set(e.code === 1 ? 'Location is blocked. Allow it in browser settings'
      : 'Still looking for your location…'), { timeout: 30000, enableHighAccuracy: true });
  }
  private stop() {
    if (this.watch !== undefined) navigator.geolocation.clearWatch(this.watch);
    this.watch = this.last = undefined;
  }
  save() {
    if (!this.city().trim() || !/^[1-9]\d{5}$/.test(this.pin())) return this.message.set('Enter a city and a 6-digit PIN code');
    const value = { city: this.city().trim(), pin: this.pin() };
    this.stop();
    write('live', false);
    write('location', value);
    this.saved.set(value);
    this.open.set(false);
  }
}
