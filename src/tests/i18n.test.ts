import { describe, expect, it } from 'vitest';
import { getTranslations, resolveLocale } from '../lib/i18n';

describe('i18n', () => {
  it('resolves locale from ?lang= query parameter case-insensitively', () => {
    expect(resolveLocale('?lang=fi')).toBe('fi');
    expect(resolveLocale('?lang=FI')).toBe('fi');
    expect(resolveLocale('?lang=fi-FI')).toBe('fi');
    expect(resolveLocale('?lang=en')).toBe('en');
    expect(resolveLocale('?foo=bar&lang=fi')).toBe('fi');
    expect(resolveLocale('?lang=en-US')).toBe('en');
  });

  it('falls back to htmlLang and then en for missing or unsupported values', () => {
    expect(resolveLocale('', 'fi')).toBe('fi');
    expect(resolveLocale('?lang=sv', 'fi-FI')).toBe('fi');
    expect(resolveLocale('?lang=sv', 'en')).toBe('en');
    expect(resolveLocale('', '')).toBe('en');
  });

  it('provides complete Finnish and English translation dictionaries', () => {
    const en = getTranslations('en');
    const fi = getTranslations('fi');

    expect(Object.keys(fi).sort()).toEqual(Object.keys(en).sort());
    expect(fi.navCalendar).toBe('Kalenteri');
    expect(en.navCalendar).toBe('Calendar');
  });
});
