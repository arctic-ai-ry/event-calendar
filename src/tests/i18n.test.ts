import { describe, expect, it } from 'vitest';
import {
  formatEventDateParts,
  formatEventDateRange,
  getTranslations,
  resolveEmbedMode,
  resolveLocale,
  translateValidationError,
} from '../lib/i18n';

describe('i18n', () => {
  it('resolves locale from ?lang= query parameter case-insensitively', () => {
    expect(resolveLocale('?lang=fi')).toBe('fi');
    expect(resolveLocale('?lang=FI')).toBe('fi');
    expect(resolveLocale('?lang=fi-FI')).toBe('fi');
    expect(resolveLocale('?lang=en')).toBe('en');
    expect(resolveLocale('?foo=bar&lang=fi')).toBe('fi');
    expect(resolveLocale('?lang=en-US')).toBe('en');
  });

  it('falls back to htmlLang and then fi for missing or unsupported values', () => {
    expect(resolveLocale('', 'en')).toBe('en');
    expect(resolveLocale('?lang=sv', 'en-US')).toBe('en');
    expect(resolveLocale('?lang=sv', 'fi')).toBe('fi');
    expect(resolveLocale('', '')).toBe('fi');
  });

  it('provides complete Finnish and English translation dictionaries', () => {
    const en = getTranslations('en');
    const fi = getTranslations('fi');

    expect(Object.keys(fi).sort()).toEqual(Object.keys(en).sort());
    expect(fi.navCalendar).toBe('Kalenteri');
    expect(en.navCalendar).toBe('Calendar');
  });

  it('formats date badge parts and localized ranges in Europe/Helsinki', () => {
    const start = '2027-01-28T17:00:00Z';
    const end = '2027-01-28T19:30:00Z';

    const fiParts = formatEventDateParts(start, 'fi');
    expect(fiParts.day).toBe('28');
    expect(fiParts.monthYear).toMatch(/tammi/i);
    expect(fiParts.monthYear).toContain('2027');

    const enParts = formatEventDateParts(start, 'en');
    expect(enParts.day).toBe('28');
    expect(enParts.monthYear).toMatch(/jan/i);
    expect(enParts.monthYear).toContain('2027');

    const fiRange = formatEventDateRange(start, end, 'fi');
    expect(fiRange).toContain('19.00');
    expect(fiRange).toContain('21.30');
    expect(fiRange).toContain('klo');

    const enRange = formatEventDateRange(start, end, 'en');
    expect(enRange).toContain('19:00');
    expect(enRange).toContain('21:30');
  });

  it('translates validation errors into Finnish when locale is fi', () => {
    expect(translateValidationError('Event title is required.', 'fi')).toBe(
      'Tapahtuman nimi on pakollinen.',
    );
    expect(translateValidationError('Event URL must start with https:// or http://.', 'fi')).toBe(
      'Tapahtuman verkko-osoitteen täytyy alkaa https:// tai http://.',
    );
    expect(translateValidationError('Event title must be at most 120 characters.', 'fi')).toBe(
      'Tapahtuman nimi saa olla enintään 120 merkkiä.',
    );
    expect(translateValidationError('Event title is required.', 'en')).toBe(
      'Event title is required.',
    );
  });

  it('handles both & and accidental second ? separators for lang and embed params', () => {
    expect(resolveEmbedMode('?lang=fi&embed=1')).toBe(true);
    expect(resolveEmbedMode('?lang=fi?embed=1')).toBe(true);
    expect(resolveEmbedMode('?embed=1?lang=en')).toBe(true);
    expect(resolveEmbedMode('?lang=fi')).toBe(false);

    expect(resolveLocale('?lang=fi?embed=1')).toBe('fi');
    expect(resolveLocale('?embed=1?lang=en')).toBe('en');
  });
});
