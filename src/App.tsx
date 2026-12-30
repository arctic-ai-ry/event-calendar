import { useEffect, useMemo, useState, type SubmitEvent } from 'react';
import { Badge, Button, Card, StatusBanner } from '@arctic-ai-ry/ui';
import {
  INITIAL_SYNTHETIC_EVENTS,
  createEventRecord,
  filterPublicEvents,
  validateEventInput,
  type CalendarEvent,
  type EventStatus,
  type LocationFilter,
} from './lib/events';
import { fetchPublicEvents, submitEventRequest, updateEventStatusRequest } from './lib/events-api';
import {
  formatEventDateParts,
  formatEventDateRange,
  getTranslations,
  resolveEmbedMode,
  resolveLocale,
  translateValidationError,
  type Locale,
} from './lib/i18n';
import { downloadIcsFile, generateCalendarIcs, generateEventIcs, getIcsFilename } from './lib/ics';

type AppView = 'calendar' | 'submit' | 'review';

const INPUT_CLASS =
  'w-full rounded-none border border-border bg-surface-muted px-3 py-2 font-sans text-sm text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring';

const SHOW_REVIEW_UI =
  import.meta.env.VITE_ENABLE_REVIEW_UI === 'true' ||
  (import.meta.env.VITE_ENABLE_REVIEW_UI !== 'false' &&
    (import.meta.env.DEV || import.meta.env.MODE === 'test'));

function parseViewFromHash(hash: string): AppView {
  if (hash === '#submit') return 'submit';
  if (hash === '#review' && SHOW_REVIEW_UI) return 'review';
  return 'calendar';
}

/**
 * Arctic AI Event Calendar UI (sandbox milestone).
 *
 * Separates public event viewing (`/`), external event submission (`#submit`),
 * and moderation review (`#review`), localized in English (`?lang=en`) and
 * Finnish (`?lang=fi`).
 */
export function App() {
  const [locale, setLocale] = useState<Locale>(() =>
    typeof window === 'undefined'
      ? 'fi'
      : resolveLocale(window.location.search, document.documentElement.lang),
  );
  const [isEmbed, setIsEmbed] = useState<boolean>(() =>
    typeof window === 'undefined' ? false : resolveEmbedMode(window.location.search),
  );
  const t = getTranslations(locale);

  const [activeView, setActiveView] = useState<AppView>(() =>
    typeof window === 'undefined' ? 'calendar' : parseViewFromHash(window.location.hash),
  );
  const [events, setEvents] = useState<CalendarEvent[]>(INITIAL_SYNTHETIC_EVENTS);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [locationType, setLocationType] = useState<LocationFilter>('all');

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [location, setLocation] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [url, setUrl] = useState('');
  const [tags, setTags] = useState('');
  const [isExternal, setIsExternal] = useState(true);

  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);
  const [apiSource, setApiSource] = useState<'local' | 'api'>('local');
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.appTitle;
  }, [locale, t.appTitle]);

  useEffect(() => {
    function handleHashChange() {
      setActiveView(parseViewFromHash(window.location.hash));
    }

    function handlePopState() {
      setLocale(resolveLocale(window.location.search, document.documentElement.lang));
      setIsEmbed(resolveEmbedMode(window.location.search));
      setActiveView(parseViewFromHash(window.location.hash));
    }

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  function navigateTo(view: AppView) {
    setActiveView(view);
    if (typeof window !== 'undefined') {
      window.location.hash = view === 'calendar' ? '' : `#${view}`;
    }
  }

  function switchLocale(nextLocale: Locale) {
    setLocale(nextLocale);
    if (typeof window !== 'undefined') {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('lang', nextLocale);
      window.history.replaceState(null, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
    }
  }

  const publicEvents = useMemo(
    () => filterPublicEvents(events, { search, tag: selectedTag, locationType }),
    [events, search, selectedTag, locationType],
  );

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const event of events) {
      if (event.status !== 'approved') continue;
      for (const tag of event.tags) tagSet.add(tag);
    }
    return [...tagSet].sort();
  }, [events]);

  const pendingEvents = useMemo(
    () =>
      events
        .filter((event) => event.status === 'pending')
        .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
    [events],
  );

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedTitle(null);

    const validation = validateEventInput({
      title,
      summary,
      startsAt,
      endsAt: endsAt || undefined,
      location,
      organizer,
      isExternal,
      url,
      tags,
    });

    if (!validation.ok) {
      setFormErrors(validation.errors);
      return;
    }

    const record = createEventRecord(validation.data, `evt-${Date.now()}`);
    setEvents((current) => [...current, record]);
    setFormErrors([]);
    setSubmittedTitle(record.title);

    if (apiSource === 'api') {
      void submitEventRequest(validation.data)
        .then((saved) => {
          setEvents((current) => current.map((item) => (item.id === record.id ? saved : item)));
        })
        .catch((err) => {
          setApiError(err instanceof Error ? err.message : t.apiSubmitFallbackError);
        });
    }

    setTitle('');
    setSummary('');
    setStartsAt('');
    setEndsAt('');
    setLocation('');
    setOrganizer('');
    setUrl('');
    setTags('');
    setIsExternal(true);
  }

  function updateEventStatus(id: string, status: EventStatus) {
    setEvents((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
    if (apiSource === 'api') {
      void updateEventStatusRequest(id, status).catch((err) => {
        setApiError(err instanceof Error ? err.message : t.apiStatusFallbackError);
      });
    }
  }

  async function handleSyncFromApi() {
    setApiError(null);
    setIsSyncing(true);
    try {
      const serverEvents = await fetchPublicEvents();
      setEvents((current) => {
        const pendingOrRejected = current.filter((item) => item.status !== 'approved');
        return [...serverEvents, ...pendingOrRejected];
      });
      setApiSource('api');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : t.apiSyncFallbackError);
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <main
      className={
        isEmbed
          ? 'mx-auto flex max-w-[1152px] flex-col gap-6'
          : 'mx-auto flex max-w-[1152px] flex-col gap-6 px-4 py-8 sm:px-6'
      }
    >
      {!isEmbed && (
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="arcai-title m-0 text-[clamp(2.25rem,5.5vw,4.25rem)] font-black leading-[0.95] tracking-[-0.012em] uppercase">
                {t.appTitle}
              </h1>
              <p className="mt-2 mb-0 max-w-[60ch] text-base text-text-muted">{t.appSubtitle}</p>
            </div>
            <div className="flex gap-1" role="group" aria-label={t.langAriaLabel}>
              <Button
                type="button"
                size="sm"
                variant={locale === 'en' ? 'primary' : 'secondary'}
                aria-pressed={locale === 'en'}
                onClick={() => switchLocale('en')}
              >
                EN
              </Button>
              <Button
                type="button"
                size="sm"
                variant={locale === 'fi' ? 'primary' : 'secondary'}
                aria-pressed={locale === 'fi'}
                onClick={() => switchLocale('fi')}
              >
                FI
              </Button>
            </div>
          </div>
          <div className="arcai-gradient-line" aria-hidden="true" />
          <nav className="flex flex-wrap gap-2" aria-label={t.navAriaLabel}>
            <Button
              type="button"
              variant={activeView === 'calendar' ? 'primary' : 'secondary'}
              aria-current={activeView === 'calendar' ? 'page' : undefined}
              onClick={() => navigateTo('calendar')}
            >
              {t.navCalendar}
            </Button>
            <Button
              type="button"
              variant={activeView === 'submit' ? 'primary' : 'secondary'}
              aria-current={activeView === 'submit' ? 'page' : undefined}
              onClick={() => navigateTo('submit')}
            >
              {t.navSubmit}
            </Button>
            {SHOW_REVIEW_UI && (
              <Button
                type="button"
                variant={activeView === 'review' ? 'primary' : 'secondary'}
                aria-current={activeView === 'review' ? 'page' : undefined}
                onClick={() => navigateTo('review')}
              >
                {activeView === 'calendar'
                  ? t.navReview
                  : `${t.navReview} (${pendingEvents.length})`}
              </Button>
            )}
          </nav>
          {activeView !== 'calendar' && (
            <div className="flex flex-wrap gap-2">
              <Badge tone="info">{t.tierBadge}</Badge>
              <Badge tone={apiSource === 'api' ? 'success' : 'neutral'}>
                {t.sourceLabel}: {apiSource === 'api' ? t.sourceApi : t.sourceLocal}
              </Badge>
              <Badge tone="success">
                {publicEvents.length} {t.publishedLabel}
              </Badge>
              <Badge tone="warning">
                {pendingEvents.length} {t.pendingLabel}
              </Badge>
            </div>
          )}
        </header>
      )}

      {!isEmbed && activeView !== 'calendar' && (
        <StatusBanner tone="info" title={t.sandboxBannerTitle}>
          {t.sandboxBannerBody}
        </StatusBanner>
      )}

      {apiError && (
        <StatusBanner tone="danger" title={t.apiErrorTitle}>
          {apiError}
        </StatusBanner>
      )}

      {activeView === 'calendar' && (
        <Card
          title={t.eventsTitle}
          subtitle={t.eventsSubtitle}
          headerAside={
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={publicEvents.length === 0}
                onClick={() =>
                  downloadIcsFile(generateCalendarIcs(publicEvents), 'arctic-ai-events.ics')
                }
              >
                {t.exportIcs}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isSyncing}
                onClick={() => void handleSyncFromApi()}
              >
                {isSyncing ? t.syncing : t.syncApi}
              </Button>
            </div>
          }
        >
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-text-muted">
              {t.filterSearchLabel}
              <input
                id="filter-search"
                name="search"
                type="search"
                className={INPUT_CLASS}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.filterSearchPlaceholder}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-text-muted">
              {t.filterTagLabel}
              <select
                id="filter-tag"
                name="tag"
                className={INPUT_CLASS}
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
              >
                <option value="">{t.filterTagAll}</option>
                {availableTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-text-muted">
              {t.filterFormatLabel}
              <select
                id="filter-format"
                name="locationType"
                className={INPUT_CLASS}
                value={locationType}
                onChange={(e) => setLocationType(e.target.value as LocationFilter)}
              >
                <option value="all">{t.filterFormatAll}</option>
                <option value="in-person">{t.filterFormatInPerson}</option>
                <option value="online">{t.filterFormatOnline}</option>
              </select>
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2" data-testid="public-events">
            {publicEvents.length === 0 ? (
              <p className="m-0 border border-border bg-surface-muted p-4 text-sm text-text-muted md:col-span-2">
                {t.noMatchingEvents}
              </p>
            ) : (
              publicEvents.map((item) => {
                const dateParts = formatEventDateParts(item.startsAt, locale);
                return (
                  <article
                    key={item.id}
                    className="flex flex-col gap-3 border border-border bg-surface p-6"
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className="flex w-[68px] shrink-0 flex-col items-center justify-center border-2 border-text bg-surface px-1 py-2 text-center leading-none"
                        aria-hidden="true"
                      >
                        <span className="text-[1.75rem] font-bold">{dateParts.day}</span>
                        <span className="mt-1 text-[0.75rem] font-medium text-text-muted">
                          {dateParts.monthYear}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="m-0 text-[1.375rem] font-semibold leading-tight tracking-[-0.01em]">
                          {item.title}
                        </h3>
                        <p className="mt-1 mb-0 text-sm text-text-muted">
                          {formatEventDateRange(item.startsAt, item.endsAt, locale)} ·{' '}
                          {item.location} · {item.organizer}
                        </p>
                      </div>
                    </div>
                    <p className="m-0 text-sm leading-relaxed">{item.summary}</p>
                    {(item.isExternal || item.tags.length > 0) && (
                      <div className="flex flex-wrap gap-1">
                        {item.isExternal && <Badge tone="info">{t.externalBadge}</Badge>}
                        {item.tags.map((tag) => (
                          <Badge key={tag} tone="neutral">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold no-underline hover:underline"
                      >
                        {t.eventDetails} →<span className="sr-only"> ({t.opensInNewTab})</span>
                      </a>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          downloadIcsFile(generateEventIcs(item), getIcsFilename(item.title))
                        }
                      >
                        {t.downloadIcs}
                      </Button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </Card>
      )}

      {activeView === 'submit' && (
        <Card title={t.submitTitle} subtitle={t.submitSubtitle}>
          {formErrors.length > 0 && (
            <div className="mb-4">
              <StatusBanner tone="danger" title={t.validationErrorTitle}>
                <ul className="m-0 list-disc pl-4">
                  {formErrors.map((err) => (
                    <li key={err}>{translateValidationError(err, locale)}</li>
                  ))}
                </ul>
              </StatusBanner>
            </div>
          )}

          {submittedTitle && (
            <div className="mb-4">
              <StatusBanner tone="success" title={t.submissionSuccessTitle}>
                {t.submissionSuccessBody(submittedTitle)}
              </StatusBanner>
            </div>
          )}

          <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
            <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
              {t.fieldTitle}
              <input
                id="event-title"
                name="title"
                type="text"
                className={INPUT_CLASS}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.fieldTitlePlaceholder}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
              {t.fieldSummary}
              <textarea
                id="event-summary"
                name="summary"
                className={`${INPUT_CLASS} min-h-20 resize-y`}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder={t.fieldSummaryPlaceholder}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.fieldStartsAt}
              <input
                id="event-starts-at"
                name="startsAt"
                type="datetime-local"
                className={INPUT_CLASS}
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.fieldEndsAt}
              <input
                id="event-ends-at"
                name="endsAt"
                type="datetime-local"
                className={INPUT_CLASS}
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.fieldLocation}
              <input
                id="event-location"
                name="location"
                type="text"
                className={INPUT_CLASS}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t.fieldLocationPlaceholder}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.fieldOrganizer}
              <input
                id="event-organizer"
                name="organizer"
                type="text"
                className={INPUT_CLASS}
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder={t.fieldOrganizerPlaceholder}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.fieldUrl}
              <input
                id="event-url"
                name="url"
                type="url"
                className={INPUT_CLASS}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={t.fieldUrlPlaceholder}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.fieldTags}
              <input
                id="event-tags"
                name="tags"
                type="text"
                className={INPUT_CLASS}
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder={t.fieldTagsPlaceholder}
              />
            </label>

            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
              <input
                id="event-is-external"
                name="isExternal"
                type="checkbox"
                checked={isExternal}
                onChange={(e) => setIsExternal(e.target.checked)}
              />
              {t.fieldExternal}
            </label>

            <div className="sm:col-span-2">
              <Button type="submit">{t.submitButton}</Button>
            </div>
          </form>
        </Card>
      )}

      {activeView === 'review' && SHOW_REVIEW_UI && (
        <Card title={t.reviewTitle} subtitle={t.reviewSubtitle}>
          <div className="flex flex-col gap-3" data-testid="moderation-queue">
            {pendingEvents.length === 0 ? (
              <p className="m-0 text-sm text-text-muted">{t.noPendingEvents}</p>
            ) : (
              pendingEvents.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-2 border border-border bg-surface-muted p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="m-0 text-base font-semibold">{item.title}</h3>
                      <p className="mt-1 mb-0 text-xs text-text-muted">
                        {formatEventDateRange(item.startsAt, item.endsAt, locale)} · {item.location}{' '}
                        · {item.organizer}
                      </p>
                    </div>
                    <Badge tone="warning">{t.pendingLabel}</Badge>
                  </div>
                  <p className="m-0 text-sm">{item.summary}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => updateEventStatus(item.id, 'approved')}
                    >
                      {t.approveButton}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => updateEventStatus(item.id, 'rejected')}
                    >
                      {t.rejectButton}
                    </Button>
                  </div>
                </article>
              ))
            )}
          </div>
        </Card>
      )}
    </main>
  );
}
