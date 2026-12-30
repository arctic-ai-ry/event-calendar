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

/**
 * Resolves the active locale from the `?lang=` query parameter (e.g. `?lang=fi`),
 * falling back to `htmlLang` and finally `'en'`.
 */
export function resolveLocale(search = '', htmlLang = ''): Locale {
  const params = new URLSearchParams(search);
  return normalizeLocale(params.get('lang')) ?? normalizeLocale(htmlLang) ?? 'en';
}

/**
 * Returns the complete translation dictionary for the given locale.
 */
export function getTranslations(locale: Locale): Translations {
  return DICTIONARIES[locale];
}
