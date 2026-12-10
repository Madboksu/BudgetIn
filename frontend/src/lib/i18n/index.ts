import { DEFAULT_LOCALE, type Locale } from "./config";
import { enDictionary } from "./dictionaries/en";
import { idDictionary, type TranslationDictionary } from "./dictionaries/id";

export * from "./config";
export type { TranslationDictionary };

const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  id: idDictionary,
  en: enDictionary,
};

type DotPaths<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : DotPaths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type TranslationKey = DotPaths<TranslationDictionary>;
export type TranslationParams = Record<string, string | number>;

export function getDictionary(locale: Locale): TranslationDictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

export function formatMessage(
  template: string,
  params?: TranslationParams,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  params?: TranslationParams,
): string {
  const dict = getDictionary(locale);
  const segments = key.split(".");
  let current: unknown = dict;

  for (const segment of segments) {
    if (
      typeof current === "object" &&
      current !== null &&
      segment in current
    ) {
      current = (current as Record<string, unknown>)[segment];
    } else {
      return key;
    }
  }

  if (typeof current !== "string") return key;
  return formatMessage(current, params);
}
