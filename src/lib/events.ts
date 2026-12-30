export type EventStatus = 'pending' | 'approved' | 'rejected';

export type LocationFilter = 'all' | 'online' | 'in-person';

/**
 * Core event record for the Arctic AI Event Calendar.
 */
export interface CalendarEvent {
  id: string;
  title: string;
  summary: string;
  startsAt: string; // ISO-8601
  endsAt?: string; // ISO-8601
  location: string; // City/venue or "Online"
  organizer: string;
  isExternal: boolean;
  url: string; // https:// or http://
  tags: string[];
  status: EventStatus;
}

/**
 * Untrusted event submission payload (status is always ignored and set server-side).
 */
export interface EventInput {
  title: string;
  summary: string;
  startsAt: string;
  endsAt?: string;
  location: string;
  organizer: string;
  isExternal?: boolean;
  url: string;
  tags?: string[] | string;
}

export interface EventQuery {
  search?: string;
  tag?: string;
  locationType?: LocationFilter;
}

export type ValidationResult =
  | { ok: true; data: Omit<CalendarEvent, 'id' | 'status'> }
  | { ok: false; errors: string[] };

const MAX_TITLE_LENGTH = 120;
const MAX_SUMMARY_LENGTH = 600;
const MAX_LOCATION_LENGTH = 120;
const MAX_ORGANIZER_LENGTH = 100;
const MAX_TAGS = 8;

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isOnlineLocation(location: string): boolean {
  return /\b(online|remote|virtual|stream)\b/i.test(location);
}

function normalizeTags(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw.filter((item): item is string => typeof item === 'string')
    : typeof raw === 'string'
      ? raw.split(',')
      : [];

  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const entry of list) {
    const tag = entry.trim().toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    normalized.push(tag.slice(0, 32));
    if (normalized.length >= MAX_TAGS) break;
  }

  return normalized;
}

/**
 * Validates and normalizes an untrusted event submission payload.
 * Never accepts `status` from input so external submissions cannot self-approve.
 */
export function validateEventInput(input: unknown): ValidationResult {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, errors: ['Event submission must be an object.'] };
  }

  const record = input as Record<string, unknown>;
  const errors: string[] = [];

  const title = typeof record.title === 'string' ? record.title.trim() : '';
  const summary = typeof record.summary === 'string' ? record.summary.trim() : '';
  const startsAtRaw = typeof record.startsAt === 'string' ? record.startsAt.trim() : '';
  const endsAtRaw = typeof record.endsAt === 'string' ? record.endsAt.trim() : '';
  const location = typeof record.location === 'string' ? record.location.trim() : '';
  const organizer = typeof record.organizer === 'string' ? record.organizer.trim() : '';
  const url = typeof record.url === 'string' ? record.url.trim() : '';
  const isExternal = Boolean(record.isExternal);
  const tags = normalizeTags(record.tags);

  if (!title) {
    errors.push('Event title is required.');
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.push(`Event title must be at most ${MAX_TITLE_LENGTH} characters.`);
  }

  if (!summary) {
    errors.push('Event summary is required.');
  } else if (summary.length > MAX_SUMMARY_LENGTH) {
    errors.push(`Event summary must be at most ${MAX_SUMMARY_LENGTH} characters.`);
  }

  const startsAtMs = startsAtRaw ? Date.parse(startsAtRaw) : Number.NaN;
  if (Number.isNaN(startsAtMs)) {
    errors.push('Start date/time must be a valid date.');
  }

  let normalizedEndsAt: string | undefined;
  if (endsAtRaw) {
    const endsAtMs = Date.parse(endsAtRaw);
    if (Number.isNaN(endsAtMs)) {
      errors.push('End date/time must be a valid date.');
    } else if (!Number.isNaN(startsAtMs) && endsAtMs < startsAtMs) {
      errors.push('End date/time must not be before start date/time.');
    } else {
      normalizedEndsAt = new Date(endsAtMs).toISOString();
    }
  }

  if (!location) {
    errors.push('Location is required.');
  } else if (location.length > MAX_LOCATION_LENGTH) {
    errors.push(`Location must be at most ${MAX_LOCATION_LENGTH} characters.`);
  }

  if (!organizer) {
    errors.push('Organizer name is required.');
  } else if (organizer.length > MAX_ORGANIZER_LENGTH) {
    errors.push(`Organizer name must be at most ${MAX_ORGANIZER_LENGTH} characters.`);
  }

  if (!url || !isSafeHttpUrl(url)) {
    errors.push('Event URL must start with https:// or http://.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const data: Omit<CalendarEvent, 'id' | 'status'> = {
    title,
    summary,
    startsAt: new Date(startsAtMs).toISOString(),
    location,
    organizer,
    isExternal,
    url,
    tags,
  };

  if (normalizedEndsAt) {
    data.endsAt = normalizedEndsAt;
  }

  return { ok: true, data };
}

/**
 * Wraps validated event data into a new `pending` record awaiting moderation.
 */
export function createEventRecord(
  data: Omit<CalendarEvent, 'id' | 'status'>,
  id: string,
): CalendarEvent {
  return {
    ...data,
    id,
    status: 'pending',
  };
}

/**
 * Returns only `approved` events sorted chronologically by `startsAt`,
 * optionally filtered by search text, tag, or location format.
 */
export function filterPublicEvents(
  events: CalendarEvent[],
  query: EventQuery = {},
): CalendarEvent[] {
  const search = query.search?.trim().toLowerCase() ?? '';
  const tag = query.tag?.trim().toLowerCase() ?? '';
  const locationType = query.locationType ?? 'all';

  return events
    .filter((event) => event.status === 'approved')
    .filter((event) => {
      if (tag && !event.tags.some((t) => t.toLowerCase() === tag)) {
        return false;
      }

      if (locationType === 'online' && !isOnlineLocation(event.location)) {
        return false;
      }
      if (locationType === 'in-person' && isOnlineLocation(event.location)) {
        return false;
      }

      if (!search) return true;
      const haystack = [
        event.title,
        event.summary,
        event.organizer,
        event.location,
        event.tags.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(search);
    })
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

/**
 * Synthetic seed events used in the sandbox calendar (no real PII).
 */
export const INITIAL_SYNTHETIC_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-opening-meetup',
    title: 'Arctic AI Opening Meetup',
    summary: 'Kickoff evening covering local AI pilots, open tooling, and volunteer projects.',
    startsAt: '2027-01-28T17:00:00Z',
    endsAt: '2027-01-28T19:30:00Z',
    location: 'Helsinki',
    organizer: 'Arctic AI ry',
    isExternal: false,
    url: 'https://example.org/events/arctic-ai-opening-meetup',
    tags: ['meetup', 'community'],
    status: 'approved',
  },
  {
    id: 'evt-prompting-workshop',
    title: 'Practical Prompting Workshop',
    summary: 'Hands-on synthetic exercises for structured outputs and evaluation checklists.',
    startsAt: '2027-02-12T13:00:00Z',
    endsAt: '2027-02-12T16:00:00Z',
    location: 'Oulu',
    organizer: 'Northern ML Guild',
    isExternal: true,
    url: 'https://example.org/events/practical-prompting-workshop',
    tags: ['workshop', 'evals'],
    status: 'approved',
  },
  {
    id: 'evt-rag-clinic',
    title: 'Applied RAG Online Clinic',
    summary: 'Remote Q&A session comparing retrieval strategies for public documentation.',
    startsAt: '2027-03-04T15:00:00Z',
    location: 'Online',
    organizer: 'Arctic AI ry',
    isExternal: false,
    url: 'https://example.org/events/applied-rag-clinic',
    tags: ['rag', 'online'],
    status: 'approved',
  },
  {
    id: 'evt-open-data-talks',
    title: 'Open Data Lightning Talks',
    summary: 'External community submission showcasing open Finnish synthetic datasets.',
    startsAt: '2027-03-18T16:30:00Z',
    location: 'Tampere',
    organizer: 'Open Data Collective',
    isExternal: true,
    url: 'https://example.org/events/open-data-lightning-talks',
    tags: ['data', 'meetup'],
    status: 'pending',
  },
];
