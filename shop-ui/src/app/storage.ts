export function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
  catch { return fallback; }
}
export function write(key: string, value: unknown) { localStorage.setItem(key, JSON.stringify(value)); }
export const errorText = (e: any): string => e.error?.message || 'Cannot reach the server';
