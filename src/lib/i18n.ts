import { en, type Messages } from '../locales/en';
import { fi } from '../locales/fi';

export type Locale = 'en' | 'fi';

export const DEFAULT_LOCALE: Locale = 'en';
export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'fi'];
export const DEFAULT_TIME_ZONE = 'Europe/Helsinki';

const LOCALE_STORAGE_KEY = 'arctic-ai-locale';

const DICTIONARIES: Record<Locale, Messages> = {
  en,
  fi,
};

const INTL_LOCALE_TAG: Record<Locale, string> = {
  en: 'en-GB',
  fi: 'fi-FI',
};

/**
 * Returns `true` when the provided string is a supported locale code.
 */
export function isSupportedLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'fi';
}

/**
 * Returns the typed UI message dictionary for the requested locale.
 */
export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

/**
 * Detects the initial UI locale from an explicit saved value or browser language list,
 * falling back safely to `en`.
 */
export function detectInitialLocale(
  savedLocale?: string | null,
  browserLanguages: readonly string[] = [],
): Locale {
  if (isSupportedLocale(savedLocale)) {
    return savedLocale;
  }

  for (const raw of browserLanguages) {
    const base = raw.trim().toLowerCase().split('-')[0];
    if (isSupportedLocale(base)) {
      return base;
    }
  }

  return DEFAULT_LOCALE;
}

/**
 * Reads a persisted locale from `localStorage` safely (returns `null` when unavailable).
 */
export function readStoredLocale(): string | null {
  try {
    return globalThis.localStorage?.getItem(LOCALE_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

/**
 * Persists the active locale and updates `<html lang>` when running in a browser.
 */
export function applyLocale(locale: Locale): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
  try {
    globalThis.localStorage?.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

/**
 * Formats an ISO-8601 date/time string using built-in `Intl.DateTimeFormat`
 * in the `Europe/Helsinki` timezone by default.
 */
export function formatDateTime(
  isoString: string,
  locale: Locale = DEFAULT_LOCALE,
  timeZone: string = DEFAULT_TIME_ZONE,
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return new Intl.DateTimeFormat(INTL_LOCALE_TAG[locale], {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(date);
}
