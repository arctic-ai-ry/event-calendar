import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOCALE,
  applyLocale,
  detectInitialLocale,
  formatDateTime,
  getMessages,
} from '../lib/i18n';
import { en } from '../locales/en';
import { fi } from '../locales/fi';

describe('event-calendar localization', () => {
  it('maintains exact key parity and non-empty strings between en and fi', () => {
    const enKeys = Object.keys(en).sort();
    const fiKeys = Object.keys(fi).sort();

    expect(fiKeys).toEqual(enKeys);
    for (const key of enKeys) {
      expect(en[key as keyof typeof en].trim().length).toBeGreaterThan(0);
      expect(fi[key as keyof typeof fi].trim().length).toBeGreaterThan(0);
    }
  });

  it('returns the matching dictionary from getMessages', () => {
    expect(getMessages('en').appTitle).toBe(en.appTitle);
    expect(getMessages('fi').appTitle).toBe(fi.appTitle);
  });

  it('prefers saved locale, then browser language prefix, then en default', () => {
    expect(detectInitialLocale('fi', ['en-US'])).toBe('fi');
    expect(detectInitialLocale(null, ['fi-FI', 'en-US'])).toBe('fi');
    expect(detectInitialLocale('sv', ['de-DE'])).toBe(DEFAULT_LOCALE);
  });

  it('updates document.documentElement.lang when applyLocale is called', () => {
    applyLocale('fi');
    expect(document.documentElement.lang).toBe('fi');
    applyLocale('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('formats ISO timestamps via Intl.DateTimeFormat in Europe/Helsinki', () => {
    const fiFormatted = formatDateTime('2027-01-28T15:00:00Z', 'fi');
    const enFormatted = formatDateTime('2027-01-28T15:00:00Z', 'en');

    expect(fiFormatted).toContain('17');
    expect(enFormatted).toContain('17');
    expect(formatDateTime('invalid', 'en')).toBe('invalid');
  });
});
