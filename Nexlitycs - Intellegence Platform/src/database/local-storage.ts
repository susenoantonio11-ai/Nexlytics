/**
 * LocalStorage wrapper - typed, namespaced, with JSON serialization.
 * Used for client-side persistence: token, dataset cache, user preferences.
 */
const NAMESPACE = "nexlytics:";

export class LocalStore {
  static get<T>(key: string, fallback: T | null = null): T | null {
    if (typeof localStorage === "undefined") return fallback;
    try {
      const raw = localStorage.getItem(NAMESPACE + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  static set<T>(key: string, value: T): void {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(NAMESPACE + key, JSON.stringify(value));
  }

  static remove(key: string): void {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(NAMESPACE + key);
  }

  static clear(): void {
    if (typeof localStorage === "undefined") return;
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(NAMESPACE));
    keys.forEach((k) => localStorage.removeItem(k));
  }
}
