"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  applyLocaleToDocument,
  getDictionary,
  persistLocale,
  readStoredLocale,
  translate,
  type Locale,
  type TranslationDictionary,
  type TranslationKey,
  type TranslationParams,
} from "@/lib/i18n";

interface LocaleContextValue {
  readonly locale: Locale;
  readonly dict: TranslationDictionary;
  readonly setLocale: (locale: Locale) => void;
  readonly toggleLocale: () => void;
  readonly t: (key: TranslationKey, params?: TranslationParams) => string;
  readonly isMounted: boolean;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

const localeListeners = new Set<() => void>();

function notifyLocaleListeners(): void {
  for (const listener of localeListeners) {
    listener();
  }
}

function subscribeLocale(listener: () => void): () => void {
  localeListeners.add(listener);

  function handleStorage(event: StorageEvent) {
    if (event.key === LOCALE_STORAGE_KEY) {
      listener();
    }
  }

  window.addEventListener("storage", handleStorage);
  return () => {
    localeListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getLocaleSnapshot(): Locale {
  return readStoredLocale();
}

function getLocaleServerSnapshot(): Locale {
  return DEFAULT_LOCALE;
}

function subscribeHydrated(): () => void {
  return () => {};
}

export function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    getLocaleServerSnapshot,
  );
  const isMounted = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false,
  );

  useEffect(() => {
    applyLocaleToDocument(locale);
  }, [locale]);

  const setLocale = useCallback((nextLocale: Locale) => {
    persistLocale(nextLocale);
    applyLocaleToDocument(nextLocale);
    notifyLocaleListeners();
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "id" ? "en" : "id");
  }, [locale, setLocale]);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) =>
      translate(locale, key, params),
    [locale],
  );

  const dict = useMemo(() => getDictionary(locale), [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      dict,
      setLocale,
      toggleLocale,
      t,
      isMounted,
    }),
    [locale, dict, setLocale, toggleLocale, t, isMounted],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale harus dipanggil di dalam <LocaleProvider>.");
  }
  return ctx;
}
