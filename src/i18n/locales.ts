export const LOCALES = ["en", "ky", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "locale";
/** Names shown in the language switcher, each in its own language. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", ky: "Кыргызча", ru: "Русский" };

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);
