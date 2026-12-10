export const SUPPORTED_LOCALES = ["id", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_STORAGE_KEY = "budgetin:locale";
export const LOCALE_COOKIE_KEY = "budgetin_locale";

export function isLocale(value: unknown): value is Locale {
  return value === "id" || value === "en";
}

export function readStoredLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // Ignore localStorage access errors
  }

  if (typeof document !== "undefined") {
    try {
      const cookies = document.cookie.split(";");
      for (const part of cookies) {
        const trimmed = part.trim();
        if (trimmed.startsWith(`${LOCALE_COOKIE_KEY}=`)) {
          const raw = decodeURIComponent(
            trimmed.slice(LOCALE_COOKIE_KEY.length + 1),
          );
          if (isLocale(raw)) return raw;
        }
      }
    } catch {
      // Ignore cookie access errors
    }
  }

  return DEFAULT_LOCALE;
}

export function persistLocale(locale: Locale): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage errors
    }
  }

  if (typeof document !== "undefined") {
    try {
      const oneYearInSeconds = 60 * 60 * 24 * 365;
      document.cookie = `${LOCALE_COOKIE_KEY}=${encodeURIComponent(locale)}; path=/; max-age=${oneYearInSeconds}; SameSite=Lax`;
    } catch {
      // Ignore cookie errors
    }
  }
}

export function applyLocaleToDocument(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
}

export function getLocaleInitScript(): string {
  return `(function(){try{var k=${JSON.stringify(LOCALE_STORAGE_KEY)};var s=localStorage.getItem(k);if(s==="id"||s==="en"){document.documentElement.lang=s;}}catch(e){}})();`;
}
