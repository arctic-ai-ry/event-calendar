import { createSign, randomUUID } from 'node:crypto';
import type { CalendarEvent, EventStatus } from '../src/lib/events.ts';

/**
 * Persistence boundary for calendar events.
 * Allows swapping between an in-memory synthetic store (default for mock mode & CI)
 * and a Google Calendar two-calendar backend with zero UI changes.
 */
export interface EventStore {
  listPublicEvents(): Promise<CalendarEvent[]>;
  createPendingEvent(data: Omit<CalendarEvent, 'id' | 'status'>): Promise<CalendarEvent>;
  updateEventStatus(id: string, status: EventStatus): Promise<CalendarEvent | null>;
}

/**
 * Subset of the Google Calendar API v3 Event resource used by this app.
 */
export interface GoogleCalendarEventResource {
  id?: string;
  summary?: string;
  description?: string;
  location?: string;
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
  extendedProperties?: {
    shared?: Record<string, string>;
    private?: Record<string, string>;
  };
}

export interface GoogleCalendarConfig {
  publicCalendarId: string;
  pendingCalendarId: string;
  serviceAccountEmail: string;
  serviceAccountPrivateKey: string;
  cacheTtlMs?: number;
}

export interface GoogleCalendarStoreDeps {
  fetchFn?: typeof fetch;
  now?: () => number;
}

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';
const GOOGLE_CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const DEFAULT_CACHE_TTL_MS = 60_000;
const TOKEN_REFRESH_MARGIN_MS = 60_000;
const DEFAULT_DURATION_MS = 60 * 60 * 1_000;
const SAFE_FALLBACK_URL = 'https://example.invalid';

function cloneEvent(event: CalendarEvent): CalendarEvent {
  return { ...event, tags: [...event.tags] };
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizePrivateKey(raw: string): string {
  return raw.replace(/\\n/g, '\n').trim();
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function createServiceAccountJwt(email: string, privateKeyPem: string, nowSec: number): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: email,
      scope: GOOGLE_CALENDAR_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );

  const signingInput = `${header}.${payload}`;
  const signer = createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(privateKeyPem, 'base64url');
  return `${signingInput}.${signature}`;
}

/**
 * Maps an internal `CalendarEvent` into a Google Calendar v3 event resource.
 * App-specific metadata is stored in `extendedProperties.shared` so descriptions stay readable.
 */
export function mapCalendarEventToGoogleResource(
  event: Omit<CalendarEvent, 'id'>,
): GoogleCalendarEventResource {
  const startsAtMs = Date.parse(event.startsAt);
  const endsAtIso =
    event.endsAt ??
    (Number.isNaN(startsAtMs)
      ? event.startsAt
      : new Date(startsAtMs + DEFAULT_DURATION_MS).toISOString());

  return {
    summary: event.title,
    description: event.summary,
    location: event.location,
    start: { dateTime: event.startsAt },
    end: { dateTime: endsAtIso },
    extendedProperties: {
      shared: {
        organizer: event.organizer,
        isExternal: String(event.isExternal),
        url: isSafeHttpUrl(event.url) ? event.url : SAFE_FALLBACK_URL,
        tags: event.tags.join(','),
        status: event.status,
      },
    },
  };
}

/**
 * Maps a Google Calendar v3 event resource back into a `CalendarEvent`.
 * Returns `null` if required fields (`id`, `start`) are missing.
 */
export function mapGoogleResourceToCalendarEvent(
  resource: GoogleCalendarEventResource,
  fallbackStatus: EventStatus,
): CalendarEvent | null {
  const id = resource.id?.trim();
  const startsAtRaw = resource.start?.dateTime ?? resource.start?.date;
  if (!id || !startsAtRaw) {
    return null;
  }

  const startsAtMs = Date.parse(startsAtRaw);
  const startsAt = Number.isNaN(startsAtMs) ? startsAtRaw : new Date(startsAtMs).toISOString();

  const endsAtRaw = resource.end?.dateTime ?? resource.end?.date;
  const endsAtMs = endsAtRaw ? Date.parse(endsAtRaw) : Number.NaN;
  const endsAt =
    !endsAtRaw || Number.isNaN(endsAtMs) ? undefined : new Date(endsAtMs).toISOString();

  const meta = resource.extendedProperties?.shared ?? {};
  const rawUrl = meta.url?.trim() ?? '';
  const url = isSafeHttpUrl(rawUrl) ? rawUrl : SAFE_FALLBACK_URL;
  const tags = (meta.tags ?? '')
    .split(',')
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);

  const event: CalendarEvent = {
    id,
    title: (resource.summary ?? '').trim() || 'Untitled event',
    summary: (resource.description ?? '').trim(),
    startsAt,
    location: (resource.location ?? '').trim() || 'TBA',
    organizer: (meta.organizer ?? '').trim() || 'Unknown organizer',
    isExternal: meta.isExternal === 'true',
    url,
    tags,
    status: fallbackStatus,
  };

  if (endsAt) {
    event.endsAt = endsAt;
  }

  return event;
}

/**
 * In-memory synthetic event store used by default in local dev and CI.
 */
export class InMemoryEventStore implements EventStore {
  private readonly events: CalendarEvent[];

  constructor(initialEvents: CalendarEvent[] = []) {
    this.events = initialEvents.map(cloneEvent);
  }

  async listPublicEvents(): Promise<CalendarEvent[]> {
    return this.events.filter((event) => event.status === 'approved').map(cloneEvent);
  }

  async createPendingEvent(data: Omit<CalendarEvent, 'id' | 'status'>): Promise<CalendarEvent> {
    const event: CalendarEvent = {
      ...data,
      tags: [...data.tags],
      id: `evt-${randomUUID()}`,
      status: 'pending',
    };
    this.events.push(event);
    return cloneEvent(event);
  }

  async updateEventStatus(id: string, status: EventStatus): Promise<CalendarEvent | null> {
    const target = this.events.find((event) => event.id === id);
    if (!target) {
      return null;
    }
    target.status = status;
    return cloneEvent(target);
  }
}

/**
 * Two-calendar Google Workspace backing store (zero extra npm SDKs).
 * - Public calendar holds `approved` events (cached in memory for `cacheTtlMs`).
 * - Pending calendar holds `pending` external submissions for reviewer moderation.
 */
export class GoogleCalendarEventStore implements EventStore {
  private readonly config: GoogleCalendarConfig;
  private readonly privateKeyPem: string;
  private readonly cacheTtlMs: number;
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;

  private cachedToken: { value: string; expiresAtMs: number } | null = null;
  private cachedPublicEvents: { items: CalendarEvent[]; expiresAtMs: number } | null = null;

  constructor(config: GoogleCalendarConfig, deps: GoogleCalendarStoreDeps = {}) {
    this.config = config;
    this.privateKeyPem = normalizePrivateKey(config.serviceAccountPrivateKey);
    this.cacheTtlMs = config.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    this.fetchFn = deps.fetchFn ?? fetch;
    this.now = deps.now ?? (() => Date.now());
  }

  private async getAccessToken(): Promise<string> {
    const nowMs = this.now();
    if (this.cachedToken && nowMs < this.cachedToken.expiresAtMs - TOKEN_REFRESH_MARGIN_MS) {
      return this.cachedToken.value;
    }

    const assertion = createServiceAccountJwt(
      this.config.serviceAccountEmail,
      this.privateKeyPem,
      Math.floor(nowMs / 1000),
    );

    const body = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    });

    const response = await this.fetchFn(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!response.ok) {
      throw new Error(`Failed to obtain Google OAuth token (HTTP ${response.status}).`);
    }

    const data = (await response.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) {
      throw new Error('Google OAuth response did not include an access_token.');
    }

    const expiresInMs = (data.expires_in ?? 3600) * 1000;
    this.cachedToken = {
      value: data.access_token,
      expiresAtMs: nowMs + expiresInMs,
    };
    return data.access_token;
  }

  private calendarEventsUrl(calendarId: string, eventId?: string): string {
    const encodedCal = encodeURIComponent(calendarId);
    const base = `${GOOGLE_CALENDAR_API_BASE}/calendars/${encodedCal}/events`;
    return eventId ? `${base}/${encodeURIComponent(eventId)}` : base;
  }

  private async authorizedFetch(url: string, init: RequestInit = {}): Promise<Response> {
    const token = await this.getAccessToken();
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return this.fetchFn(url, { ...init, headers });
  }

  async listPublicEvents(): Promise<CalendarEvent[]> {
    const nowMs = this.now();
    if (this.cachedPublicEvents && nowMs < this.cachedPublicEvents.expiresAtMs) {
      return this.cachedPublicEvents.items.map(cloneEvent);
    }

    const url = `${this.calendarEventsUrl(this.config.publicCalendarId)}?singleEvents=true&orderBy=startTime`;
    const response = await this.authorizedFetch(url, { method: 'GET' });
    if (!response.ok) {
      throw new Error(`Failed to read public Google Calendar (HTTP ${response.status}).`);
    }

    const data = (await response.json()) as { items?: GoogleCalendarEventResource[] };
    const events = (data.items ?? [])
      .map((item) => mapGoogleResourceToCalendarEvent(item, 'approved'))
      .filter((item): item is CalendarEvent => item !== null);

    this.cachedPublicEvents = {
      items: events,
      expiresAtMs: nowMs + this.cacheTtlMs,
    };
    return events.map(cloneEvent);
  }

  async createPendingEvent(data: Omit<CalendarEvent, 'id' | 'status'>): Promise<CalendarEvent> {
    const payload = mapCalendarEventToGoogleResource({ ...data, status: 'pending' });
    const response = await this.authorizedFetch(
      this.calendarEventsUrl(this.config.pendingCalendarId),
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );

    if (!response.ok) {
      throw new Error(`Failed to write pending Google Calendar event (HTTP ${response.status}).`);
    }

    const created = (await response.json()) as GoogleCalendarEventResource;
    const mapped = mapGoogleResourceToCalendarEvent(created, 'pending');
    if (!mapped) {
      throw new Error('Google Calendar returned an invalid event resource.');
    }
    return mapped;
  }

  async updateEventStatus(id: string, status: EventStatus): Promise<CalendarEvent | null> {
    if (status === 'pending') {
      const getRes = await this.authorizedFetch(
        this.calendarEventsUrl(this.config.pendingCalendarId, id),
        { method: 'GET' },
      );
      if (getRes.status === 404) return null;
      if (!getRes.ok) {
        throw new Error(`Failed to read pending Google Calendar event (HTTP ${getRes.status}).`);
      }
      const existing = (await getRes.json()) as GoogleCalendarEventResource;
      return mapGoogleResourceToCalendarEvent(existing, 'pending');
    }

    if (status === 'rejected') {
      const deleteRes = await this.authorizedFetch(
        this.calendarEventsUrl(this.config.pendingCalendarId, id),
        { method: 'DELETE' },
      );
      if (deleteRes.status === 404) return null;
      if (!deleteRes.ok && deleteRes.status !== 204) {
        throw new Error(
          `Failed to delete rejected Google Calendar event (HTTP ${deleteRes.status}).`,
        );
      }
      return {
        id,
        title: '',
        summary: '',
        startsAt: new Date(this.now()).toISOString(),
        location: '',
        organizer: '',
        isExternal: true,
        url: SAFE_FALLBACK_URL,
        tags: [],
        status: 'rejected',
      };
    }

    // status === 'approved': copy from pending calendar to public calendar, then delete pending
    const getRes = await this.authorizedFetch(
      this.calendarEventsUrl(this.config.pendingCalendarId, id),
      { method: 'GET' },
    );
    if (getRes.status === 404) return null;
    if (!getRes.ok) {
      throw new Error(`Failed to read pending Google Calendar event (HTTP ${getRes.status}).`);
    }

    const pendingResource = (await getRes.json()) as GoogleCalendarEventResource;
    const pendingEvent = mapGoogleResourceToCalendarEvent(pendingResource, 'approved');
    if (!pendingEvent) {
      throw new Error('Pending Google Calendar event is missing required fields.');
    }

    const { id: _ignoredId, ...eventWithoutId } = pendingEvent;
    const createRes = await this.authorizedFetch(
      this.calendarEventsUrl(this.config.publicCalendarId),
      {
        method: 'POST',
        body: JSON.stringify(mapCalendarEventToGoogleResource(eventWithoutId)),
      },
    );
    if (!createRes.ok) {
      throw new Error(
        `Failed to publish approved event to public calendar (HTTP ${createRes.status}).`,
      );
    }

    const published = (await createRes.json()) as GoogleCalendarEventResource;
    const deleteRes = await this.authorizedFetch(
      this.calendarEventsUrl(this.config.pendingCalendarId, id),
      { method: 'DELETE' },
    );
    if (!deleteRes.ok && deleteRes.status !== 204 && deleteRes.status !== 404) {
      throw new Error(
        `Failed to remove approved event from pending calendar (HTTP ${deleteRes.status}).`,
      );
    }

    this.cachedPublicEvents = null;
    return mapGoogleResourceToCalendarEvent(published, 'approved');
  }
}

/**
 * Resolves the configured `EventStore` from environment variables.
 * Defaults to `InMemoryEventStore` when `EVENT_STORE` is unset or `memory`.
 */
export function resolveEventStoreFromEnv(
  env: Record<string, string | undefined>,
  seedEvents: CalendarEvent[] = [],
): EventStore {
  const mode = (env.EVENT_STORE ?? 'memory').trim().toLowerCase();
  if (!mode || mode === 'memory') {
    return new InMemoryEventStore(seedEvents);
  }

  if (mode !== 'google-calendar') {
    throw new Error(
      `Unsupported EVENT_STORE value "${mode}". Expected "memory" or "google-calendar".`,
    );
  }

  const requiredVars = [
    'GOOGLE_CALENDAR_PUBLIC_ID',
    'GOOGLE_CALENDAR_PENDING_ID',
    'GOOGLE_SERVICE_ACCOUNT_EMAIL',
    'GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY',
  ] as const;

  const missing = requiredVars.filter((key) => !env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required Google Calendar environment variables: ${missing.join(', ')}.`,
    );
  }

  const parsedTtl = Number(env.GOOGLE_CALENDAR_CACHE_TTL_MS ?? DEFAULT_CACHE_TTL_MS);
  const cacheTtlMs =
    Number.isFinite(parsedTtl) && parsedTtl >= 0 ? parsedTtl : DEFAULT_CACHE_TTL_MS;

  return new GoogleCalendarEventStore({
    publicCalendarId: env.GOOGLE_CALENDAR_PUBLIC_ID!.trim(),
    pendingCalendarId: env.GOOGLE_CALENDAR_PENDING_ID!.trim(),
    serviceAccountEmail: env.GOOGLE_SERVICE_ACCOUNT_EMAIL!.trim(),
    serviceAccountPrivateKey: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY!,
    cacheTtlMs,
  });
}
