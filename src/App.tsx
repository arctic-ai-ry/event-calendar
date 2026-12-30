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
import { downloadIcsFile, generateCalendarIcs, generateEventIcs, getIcsFilename } from './lib/ics';

type AppView = 'calendar' | 'submit' | 'review';

const INPUT_CLASS =
  'w-full rounded-none border border-border bg-surface-muted px-3 py-2 font-sans text-sm text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring';

function formatEventDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}

function parseViewFromHash(hash: string): AppView {
  if (hash === '#submit') return 'submit';
  if (hash === '#review') return 'review';
  return 'calendar';
}

/**
 * Arctic AI Event Calendar UI (sandbox milestone).
 *
 * Separates public event viewing (`#calendar` / default), external event
 * submission (`#submit`), and moderation review (`#review`) into distinct views.
 */
export function App() {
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
  const [submissionNotice, setSubmissionNotice] = useState<string | null>(null);
  const [apiSource, setApiSource] = useState<'local' | 'api'>('local');
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    function handleHashChange() {
      setActiveView(parseViewFromHash(window.location.hash));
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  function navigateTo(view: AppView) {
    setActiveView(view);
    if (typeof window !== 'undefined') {
      window.location.hash = view === 'calendar' ? '' : `#${view}`;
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
    setSubmissionNotice(null);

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
    setSubmissionNotice(`"${record.title}" submitted and is pending review before publication.`);

    if (apiSource === 'api') {
      void submitEventRequest(validation.data)
        .then((saved) => {
          setEvents((current) => current.map((item) => (item.id === record.id ? saved : item)));
        })
        .catch((err) => {
          setApiError(err instanceof Error ? err.message : 'Failed to sync submission to API.');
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
        setApiError(err instanceof Error ? err.message : 'Failed to update event status on API.');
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
      setApiError(err instanceof Error ? err.message : 'Failed to reach /api/events.');
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-[960px] flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="arcai-title m-0 text-[clamp(1.75rem,3.2vw,2.5rem)]">
              Arctic AI Event Calendar
            </h1>
            <p className="mt-1 mb-0 text-sm text-text-muted">
              Tapahtumakalenteri tekoälytapahtumille — open for Arctic AI ry and external
              organizers.
            </p>
          </div>
          {activeView !== 'calendar' && (
            <div className="flex flex-wrap gap-2">
              <Badge tone="info">tier: sandbox</Badge>
              <Badge tone={apiSource === 'api' ? 'success' : 'neutral'}>source: {apiSource}</Badge>
              <Badge tone="success">{publicEvents.length} published</Badge>
              <Badge tone="warning">{pendingEvents.length} pending</Badge>
            </div>
          )}
        </div>
        <div className="arcai-gradient-line" aria-hidden="true" />
        <nav className="flex flex-wrap gap-2" aria-label="Calendar views">
          <Button
            type="button"
            variant={activeView === 'calendar' ? 'primary' : 'secondary'}
            aria-current={activeView === 'calendar' ? 'page' : undefined}
            onClick={() => navigateTo('calendar')}
          >
            Calendar
          </Button>
          <Button
            type="button"
            variant={activeView === 'submit' ? 'primary' : 'secondary'}
            aria-current={activeView === 'submit' ? 'page' : undefined}
            onClick={() => navigateTo('submit')}
          >
            Submit event
          </Button>
          <Button
            type="button"
            variant={activeView === 'review' ? 'primary' : 'secondary'}
            aria-current={activeView === 'review' ? 'page' : undefined}
            onClick={() => navigateTo('review')}
          >
            {activeView === 'calendar' ? 'Review queue' : `Review queue (${pendingEvents.length})`}
          </Button>
        </nav>
      </header>

      {activeView !== 'calendar' && (
        <StatusBanner tone="info" title="Synthetic Sandbox Data & Moderation">
          All events below are synthetic fixtures with no real PII. New external submissions enter
          the pending queue and require reviewer approval before appearing in the public calendar.
        </StatusBanner>
      )}

      {apiError && (
        <StatusBanner tone="danger" title="API sync failed">
          {apiError}
        </StatusBanner>
      )}

      {activeView === 'calendar' && (
        <Card
          title="Upcoming AI Events"
          subtitle="Browse upcoming AI events sorted chronologically."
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
                Export .ics
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isSyncing}
                onClick={() => void handleSyncFromApi()}
              >
                {isSyncing ? 'Syncing…' : 'Sync /api/events'}
              </Button>
            </div>
          }
        >
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-text-muted">
              Search events
              <input
                id="filter-search"
                name="search"
                type="search"
                className={INPUT_CLASS}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Title, city, organizer..."
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-text-muted">
              Tag
              <select
                id="filter-tag"
                name="tag"
                className={INPUT_CLASS}
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
              >
                <option value="">All tags</option>
                {availableTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-text-muted">
              Format
              <select
                id="filter-format"
                name="locationType"
                className={INPUT_CLASS}
                value={locationType}
                onChange={(e) => setLocationType(e.target.value as LocationFilter)}
              >
                <option value="all">All formats</option>
                <option value="in-person">In-person</option>
                <option value="online">Online</option>
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-3" data-testid="public-events">
            {publicEvents.length === 0 ? (
              <p className="m-0 border border-border bg-surface-muted p-4 text-sm text-text-muted">
                No approved events match the current filters.
              </p>
            ) : (
              publicEvents.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-2 border border-border bg-surface-muted p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="m-0 text-base font-semibold">{item.title}</h3>
                      <p className="mt-1 mb-0 text-xs text-text-muted">
                        {formatEventDate(item.startsAt)} · {item.location} · {item.organizer}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {item.isExternal && <Badge tone="info">external</Badge>}
                      {item.tags.map((tag) => (
                        <Badge key={tag} tone="neutral">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <p className="m-0 text-sm">{item.summary}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-semibold underline"
                    >
                      Event details
                    </a>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        downloadIcsFile(generateEventIcs(item), getIcsFilename(item.title))
                      }
                    >
                      Download .ics
                    </Button>
                  </div>
                </article>
              ))
            )}
          </div>
        </Card>
      )}

      {activeView === 'submit' && (
        <Card
          title="Submit an Event"
          subtitle="External and internal organizers can propose an AI event for review."
        >
          {formErrors.length > 0 && (
            <div className="mb-4">
              <StatusBanner tone="danger" title="Please fix the submission errors">
                <ul className="m-0 list-disc pl-4">
                  {formErrors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </StatusBanner>
            </div>
          )}

          {submissionNotice && (
            <div className="mb-4">
              <StatusBanner tone="success" title="Submission received">
                {submissionNotice}
              </StatusBanner>
            </div>
          )}

          <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
            <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
              Event title
              <input
                id="event-title"
                name="title"
                type="text"
                className={INPUT_CLASS}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Nordic AI Safety Meetup"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
              Summary
              <textarea
                id="event-summary"
                name="summary"
                className={`${INPUT_CLASS} min-h-20 resize-y`}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Short description of the event..."
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              Starts at (local time)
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
              Ends at (local time, optional)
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
              Location
              <input
                id="event-location"
                name="location"
                type="text"
                className={INPUT_CLASS}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City/venue or Online"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              Organizer
              <input
                id="event-organizer"
                name="organizer"
                type="text"
                className={INPUT_CLASS}
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="Organization or community name"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              Event URL
              <input
                id="event-url"
                name="url"
                type="url"
                className={INPUT_CLASS}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.org/event"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              Tags (comma-separated)
              <input
                id="event-tags"
                name="tags"
                type="text"
                className={INPUT_CLASS}
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="meetup, workshop, rag"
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
              External submission (outside Arctic AI ry)
            </label>

            <div className="sm:col-span-2">
              <Button type="submit">Submit for review</Button>
            </div>
          </form>
        </Card>
      )}

      {activeView === 'review' && (
        <Card
          title="Moderation Queue (Sandbox)"
          subtitle="Review pending submissions before they appear in the public calendar."
        >
          <div className="flex flex-col gap-3" data-testid="moderation-queue">
            {pendingEvents.length === 0 ? (
              <p className="m-0 text-sm text-text-muted">No pending submissions right now.</p>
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
                        {formatEventDate(item.startsAt)} · {item.location} · {item.organizer}
                      </p>
                    </div>
                    <Badge tone="warning">pending</Badge>
                  </div>
                  <p className="m-0 text-sm">{item.summary}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => updateEventStatus(item.id, 'approved')}
                    >
                      Approve
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => updateEventStatus(item.id, 'rejected')}
                    >
                      Reject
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
