export type Locale = 'en' | 'fi';

export interface Translations {
  appTitle: string;
  appSubtitle: string;
  navAriaLabel: string;
  langAriaLabel: string;
  navCalendar: string;
  navSubmit: string;
  navReview: string;
  tierBadge: string;
  sourceLabel: string;
  sourceLocal: string;
  sourceApi: string;
  publishedLabel: string;
  pendingLabel: string;
  sandboxBannerTitle: string;
  sandboxBannerBody: string;
  apiErrorTitle: string;
  apiSyncFallbackError: string;
  apiSubmitFallbackError: string;
  apiStatusFallbackError: string;
  eventsTitle: string;
  eventsSubtitle: string;
  exportIcs: string;
  syncApi: string;
  syncing: string;
  filterSearchLabel: string;
  filterSearchPlaceholder: string;
  filterTagLabel: string;
  filterTagAll: string;
  filterFormatLabel: string;
  filterFormatAll: string;
  filterFormatInPerson: string;
  filterFormatOnline: string;
  noMatchingEvents: string;
  externalBadge: string;
  eventDetails: string;
  opensInNewTab: string;
  downloadIcs: string;
  submitTitle: string;
  submitSubtitle: string;
  validationErrorTitle: string;
  submissionSuccessTitle: string;
  submissionSuccessBody: (title: string) => string;
  fieldTitle: string;
  fieldTitlePlaceholder: string;
  fieldSummary: string;
  fieldSummaryPlaceholder: string;
  fieldStartsAt: string;
  fieldEndsAt: string;
  fieldLocation: string;
  fieldLocationPlaceholder: string;
  fieldOrganizer: string;
  fieldOrganizerPlaceholder: string;
  fieldUrl: string;
  fieldUrlPlaceholder: string;
  fieldTags: string;
  fieldTagsPlaceholder: string;
  fieldExternal: string;
  submitButton: string;
  reviewTitle: string;
  reviewSubtitle: string;
  noPendingEvents: string;
  approveButton: string;
  rejectButton: string;
}

const EN: Translations = {
  appTitle: 'Arctic AI Event Calendar',
  appSubtitle: 'Event calendar for AI events — open for Arctic AI ry and external organizers.',
  navAriaLabel: 'Calendar views',
  langAriaLabel: 'Language',
  navCalendar: 'Calendar',
  navSubmit: 'Submit event',
  navReview: 'Review queue',
  tierBadge: 'tier: sandbox',
  sourceLabel: 'source',
  sourceLocal: 'local',
  sourceApi: 'api',
  publishedLabel: 'published',
  pendingLabel: 'pending',
  sandboxBannerTitle: 'Synthetic Sandbox Data & Moderation',
  sandboxBannerBody:
    'All events below are synthetic fixtures with no real PII. New external submissions enter the pending queue and require reviewer approval before appearing in the public calendar.',
  apiErrorTitle: 'API sync failed',
  apiSyncFallbackError: 'Failed to reach /api/events.',
  apiSubmitFallbackError: 'Failed to sync submission to API.',
  apiStatusFallbackError: 'Failed to update event status on API.',
  eventsTitle: 'Upcoming AI Events',
  eventsSubtitle: 'Browse upcoming AI events sorted chronologically.',
  exportIcs: 'Export .ics',
  syncApi: 'Sync /api/events',
  syncing: 'Syncing…',
  filterSearchLabel: 'Search events',
  filterSearchPlaceholder: 'Title, city, organizer...',
  filterTagLabel: 'Tag',
  filterTagAll: 'All tags',
  filterFormatLabel: 'Format',
  filterFormatAll: 'All formats',
  filterFormatInPerson: 'In-person',
  filterFormatOnline: 'Online',
  noMatchingEvents: 'No events match the current filters.',
  externalBadge: 'external',
  eventDetails: 'Event details',
  opensInNewTab: 'opens in a new tab',
  downloadIcs: 'Download .ics',
  submitTitle: 'Submit an Event',
  submitSubtitle: 'External and internal organizers can propose an AI event for review.',
  validationErrorTitle: 'Please fix the submission errors',
  submissionSuccessTitle: 'Submission received',
  submissionSuccessBody: (title: string) =>
    `"${title}" submitted and is pending review before publication.`,
  fieldTitle: 'Event title',
  fieldTitlePlaceholder: 'e.g. Nordic AI Safety Meetup',
  fieldSummary: 'Summary',
  fieldSummaryPlaceholder: 'Short description of the event...',
  fieldStartsAt: 'Starts at (local time)',
  fieldEndsAt: 'Ends at (local time, optional)',
  fieldLocation: 'Location',
  fieldLocationPlaceholder: 'City/venue or Online',
  fieldOrganizer: 'Organizer',
  fieldOrganizerPlaceholder: 'Organization or community name',
  fieldUrl: 'Event URL',
  fieldUrlPlaceholder: 'https://example.org/event',
  fieldTags: 'Tags (comma-separated)',
  fieldTagsPlaceholder: 'meetup, workshop, rag',
  fieldExternal: 'External submission (outside Arctic AI ry)',
  submitButton: 'Submit for review',
  reviewTitle: 'Moderation Queue (Sandbox)',
  reviewSubtitle: 'Review pending submissions before they appear in the public calendar.',
  noPendingEvents: 'No pending submissions right now.',
  approveButton: 'Approve',
  rejectButton: 'Reject',
};

const FI: Translations = {
  appTitle: 'Arctic AI Tapahtumakalenteri',
  appSubtitle:
    'Tapahtumakalenteri tekoälytapahtumille — avoin Arctic AI ry:lle ja ulkopuolisille järjestäjille.',
  navAriaLabel: 'Kalenterinäkymät',
  langAriaLabel: 'Kieli',
  navCalendar: 'Kalenteri',
  navSubmit: 'Ilmoita tapahtuma',
  navReview: 'Tarkistusjono',
  tierBadge: 'taso: sandbox',
  sourceLabel: 'lähde',
  sourceLocal: 'paikallinen',
  sourceApi: 'api',
  publishedLabel: 'julkaistu',
  pendingLabel: 'odottaa',
  sandboxBannerTitle: 'Synteettinen sandbox-data ja moderointi',
  sandboxBannerBody:
    'Alla olevat tapahtumat ovat synteettistä testidataa ilman henkilötietoja. Uudet ulkoiset ehdotukset menevät tarkistusjonoon ja vaativat hyväksynnän ennen julkaisua.',
  apiErrorTitle: 'API-synkronointi epäonnistui',
  apiSyncFallbackError: 'Yhteys osoitteeseen /api/events epäonnistui.',
  apiSubmitFallbackError: 'Tapahtuman lähettäminen API:iin epäonnistui.',
  apiStatusFallbackError: 'Tapahtuman tilan päivitys API:ssa epäonnistui.',
  eventsTitle: 'Tulevat tekoälytapahtumat',
  eventsSubtitle: 'Selaa tulevia tekoälytapahtumia aikajärjestyksessä.',
  exportIcs: 'Vie .ics',
  syncApi: 'Synkronoi /api/events',
  syncing: 'Synkronoidaan…',
  filterSearchLabel: 'Hae tapahtumia',
  filterSearchPlaceholder: 'Otsikko, paikkakunta, järjestäjä...',
  filterTagLabel: 'Tunniste',
  filterTagAll: 'Kaikki tunnisteet',
  filterFormatLabel: 'Muoto',
  filterFormatAll: 'Kaikki muodot',
  filterFormatInPerson: 'Läsnä',
  filterFormatOnline: 'Etä',
  noMatchingEvents: 'Nykyisillä suodattimilla ei löytynyt tapahtumia.',
  externalBadge: 'ulkoinen',
  eventDetails: 'Tapahtuman tiedot',
  opensInNewTab: 'avautuu uuteen välilehteen',
  downloadIcs: 'Lataa .ics',
  submitTitle: 'Ilmoita tapahtuma',
  submitSubtitle: 'Ulkopuoliset ja yhdistyksen järjestäjät voivat ehdottaa tekoälytapahtumaa.',
  validationErrorTitle: 'Korjaa lomakkeen virheet',
  submissionSuccessTitle: 'Ehdotus vastaanotettu',
  submissionSuccessBody: (title: string) =>
    `"${title}" on lähetetty ja odottaa tarkistusta ennen julkaisua.`,
  fieldTitle: 'Tapahtuman nimi',
  fieldTitlePlaceholder: 'esim. Pohjoismainen tekoälytapaaminen',
  fieldSummary: 'Kuvaus',
  fieldSummaryPlaceholder: 'Lyhyt kuvaus tapahtumasta...',
  fieldStartsAt: 'Alkaa (paikallinen aika)',
  fieldEndsAt: 'Päättyy (paikallinen aika, valinnainen)',
  fieldLocation: 'Paikka',
  fieldLocationPlaceholder: 'Kaupunki/tila tai Etä',
  fieldOrganizer: 'Järjestäjä',
  fieldOrganizerPlaceholder: 'Organisaation tai yhteisön nimi',
  fieldUrl: 'Tapahtuman verkko-osoite',
  fieldUrlPlaceholder: 'https://example.org/event',
  fieldTags: 'Tunnisteet (pilkulla eroteltuna)',
  fieldTagsPlaceholder: 'meetup, workshop, rag',
  fieldExternal: 'Ulkoinen tapahtuma (Arctic AI ry:n ulkopuolinen)',
  submitButton: 'Lähetä tarkistettavaksi',
  reviewTitle: 'Tarkistusjono (Sandbox)',
  reviewSubtitle: 'Tarkista odottavat tapahtumaehdotukset ennen julkaisua kalenterissa.',
  noPendingEvents: 'Ei odottavia tapahtumaehdotuksia juuri nyt.',
  approveButton: 'Hyväksy',
  rejectButton: 'Hylkää',
};

const DICTIONARIES: Record<Locale, Translations> = { en: EN, fi: FI };

function normalizeLocale(value: string | null | undefined): Locale | null {
  if (!value) return null;
  const lower = value.trim().toLowerCase();
  if (lower === 'fi' || lower.startsWith('fi-')) return 'fi';
  if (lower === 'en' || lower.startsWith('en-')) return 'en';
  return null;
}

const DEFAULT_TIMEZONE = 'Europe/Helsinki';

function parseQueryParams(search: string): URLSearchParams {
  const normalized = search.replace(/^\?/, '').replace(/\?/g, '&');
  return new URLSearchParams(normalized);
}

/**
 * Resolves the active locale from the `?lang=` query parameter (e.g. `?lang=en`),
 * falling back to `htmlLang` and finally `'fi'` to match arcai.fi.
 */
export function resolveLocale(search = '', htmlLang = ''): Locale {
  const params = parseQueryParams(search);
  return normalizeLocale(params.get('lang')) ?? normalizeLocale(htmlLang) ?? 'fi';
}

/**
 * Returns `true` when `?embed=1` or `?embed=true` is present so the host
 * website (e.g. arcai.fi) can provide its own header, navigation, and language switcher.
 */
export function resolveEmbedMode(search = ''): boolean {
  const value = parseQueryParams(search).get('embed')?.trim().toLowerCase();
  return value === '1' || value === 'true';
}

/**
 * Formats an event's start date into square date-badge parts (`day` and `monthYear`)
 * in `Europe/Helsinki` timezone.
 */
export function formatEventDateParts(
  iso: string,
  locale: Locale,
): { day: string; monthYear: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { day: '—', monthYear: '' };
  }

  const day = new Intl.DateTimeFormat(locale === 'fi' ? 'fi-FI' : 'en-US', {
    day: 'numeric',
    timeZone: DEFAULT_TIMEZONE,
  }).format(date);

  const month = new Intl.DateTimeFormat(locale === 'fi' ? 'fi-FI' : 'en-US', {
    month: 'short',
    timeZone: DEFAULT_TIMEZONE,
  })
    .format(date)
    .replace(/\.$/, '');

  const year = new Intl.DateTimeFormat(locale === 'fi' ? 'fi-FI' : 'en-US', {
    year: 'numeric',
    timeZone: DEFAULT_TIMEZONE,
  }).format(date);

  return { day, monthYear: `${locale === 'fi' ? month.toLowerCase() : month} ${year}` };
}

function formatHelsinkiTime(date: Date, locale: Locale): string {
  const formatted = new Intl.DateTimeFormat(locale === 'fi' ? 'fi-FI' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: DEFAULT_TIMEZONE,
  }).format(date);

  return locale === 'fi' ? formatted.replace(':', '.') : formatted;
}

/**
 * Formats an event date and optional end time in `Europe/Helsinki` timezone
 * following `arcai.fi` conventions (e.g. `to 28. tammikuuta 2027, klo 19.00–21.30`).
 */
export function formatEventDateRange(
  startsAt: string,
  endsAt: string | undefined,
  locale: Locale,
): string {
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return startsAt;

  const end = endsAt ? new Date(endsAt) : null;
  const hasValidEnd = end !== null && !Number.isNaN(end.getTime());

  const dateText = new Intl.DateTimeFormat(locale === 'fi' ? 'fi-FI' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: locale === 'fi' ? 'long' : 'short',
    year: 'numeric',
    timeZone: DEFAULT_TIMEZONE,
  }).format(start);

  const startTime = formatHelsinkiTime(start, locale);
  const timeText = hasValidEnd ? `${startTime}–${formatHelsinkiTime(end, locale)}` : startTime;

  return locale === 'fi' ? `${dateText}, klo ${timeText}` : `${dateText} · ${timeText}`;
}

/**
 * Returns the complete translation dictionary for the given locale.
 */
export function getTranslations(locale: Locale): Translations {
  return DICTIONARIES[locale];
}

const VALIDATION_ERROR_FI: Record<string, string> = {
  'Event submission must be an object.': 'Tapahtumaehdotuksen muoto on virheellinen.',
  'Event title is required.': 'Tapahtuman nimi on pakollinen.',
  'Event summary is required.': 'Tapahtuman kuvaus on pakollinen.',
  'Start date/time must be a valid date.': 'Alkamisajan on oltava kelvollinen päivämäärä ja aika.',
  'End date/time must be a valid date.': 'Päättymisajan on oltava kelvollinen päivämäärä ja aika.',
  'End date/time must not be before start date/time.':
    'Päättymisaika ei voi olla ennen alkamisaikaa.',
  'Location is required.': 'Paikka on pakollinen.',
  'Organizer name is required.': 'Järjestäjän nimi on pakollinen.',
  'Event URL must start with https:// or http://.':
    'Tapahtuman verkko-osoitteen täytyy alkaa https:// tai http://.',
};

const MAX_LENGTH_PATTERNS: Array<{ pattern: RegExp; fiLabel: string }> = [
  { pattern: /^Event title must be at most (\d+) characters\.$/, fiLabel: 'Tapahtuman nimi' },
  { pattern: /^Event summary must be at most (\d+) characters\.$/, fiLabel: 'Tapahtuman kuvaus' },
  { pattern: /^Location must be at most (\d+) characters\.$/, fiLabel: 'Paikka' },
  { pattern: /^Organizer name must be at most (\d+) characters\.$/, fiLabel: 'Järjestäjän nimi' },
];

/**
 * Translates validation error messages returned by `validateEventInput()` into Finnish
 * when `locale` is `'fi'`.
 */
export function translateValidationError(message: string, locale: Locale): string {
  if (locale !== 'fi') return message;

  const exact = VALIDATION_ERROR_FI[message];
  if (exact) return exact;

  for (const { pattern, fiLabel } of MAX_LENGTH_PATTERNS) {
    const match = message.match(pattern);
    if (match?.[1]) {
      return `${fiLabel} saa olla enintään ${match[1]} merkkiä.`;
    }
  }

  return message;
}
