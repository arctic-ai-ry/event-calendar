import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  GoogleCalendarEventStore,
  InMemoryEventStore,
  mapCalendarEventToGoogleResource,
  mapGoogleResourceToCalendarEvent,
  resolveEventStoreFromEnv,
  type GoogleCalendarEventResource,
} from '../../server/event-store';
import type { CalendarEvent } from '../lib/events';

const { privateKey: TEST_PRIVATE_KEY } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const SAMPLE_EVENT: CalendarEvent = {
  id: 'evt-sample-1',
  title: 'Synthetic AI Meetup',
  summary: 'Community meetup with synthetic test data.',
  startsAt: '2027-04-10T16:00:00.000Z',
  endsAt: '2027-04-10T18:00:00.000Z',
  location: 'Helsinki',
  organizer: 'Arctic AI ry',
  isExternal: true,
  url: 'https://example.org/events/synthetic-ai-meetup',
  tags: ['meetup', 'open-source'],
  status: 'pending',
};

describe('InMemoryEventStore', () => {
  it('lists only approved events and creates pending submissions', async () => {
    const store = new InMemoryEventStore([
      { ...SAMPLE_EVENT, id: 'evt-approved', status: 'approved' },
      { ...SAMPLE_EVENT, id: 'evt-pending', status: 'pending' },
    ]);

    const initial = await store.listPublicEvents();
    expect(initial.map((event) => event.id)).toEqual(['evt-approved']);

    const created = await store.createPendingEvent({
      title: 'New Proposal',
      summary: 'Submitted externally.',
      startsAt: '2027-05-01T14:00:00.000Z',
      location: 'Online',
      organizer: 'Partner Org',
      isExternal: true,
      url: 'https://example.org/proposal',
      tags: ['online'],
    });
    expect(created.status).toBe('pending');
    expect((await store.listPublicEvents()).map((event) => event.id)).toEqual(['evt-approved']);

    const approved = await store.updateEventStatus(created.id, 'approved');
    expect(approved?.status).toBe('approved');
    expect((await store.listPublicEvents()).map((event) => event.id)).toEqual([
      'evt-approved',
      created.id,
    ]);

    expect(await store.updateEventStatus('missing-id', 'rejected')).toBeNull();
  });
});

describe('Google Calendar mapping helpers', () => {
  it('round-trips CalendarEvent through Google Calendar extendedProperties.shared', () => {
    const resource = mapCalendarEventToGoogleResource(SAMPLE_EVENT);
    expect(resource.summary).toBe(SAMPLE_EVENT.title);
    expect(resource.description).toBe(SAMPLE_EVENT.summary);
    expect(resource.location).toBe(SAMPLE_EVENT.location);
    expect(resource.start?.dateTime).toBe(SAMPLE_EVENT.startsAt);
    expect(resource.end?.dateTime).toBe(SAMPLE_EVENT.endsAt);
    expect(resource.extendedProperties?.shared).toMatchObject({
      organizer: 'Arctic AI ry',
      isExternal: 'true',
      url: SAMPLE_EVENT.url,
      tags: 'meetup,open-source',
      status: 'pending',
    });

    const mapped = mapGoogleResourceToCalendarEvent({ ...resource, id: 'gcal-123' }, 'approved');
    expect(mapped).toEqual({
      ...SAMPLE_EVENT,
      id: 'gcal-123',
      status: 'approved',
    });
  });

  it('sanitizes unsafe URLs and defaults missing endsAt to +1h in Google payload', () => {
    const resource = mapCalendarEventToGoogleResource({
      ...SAMPLE_EVENT,
      endsAt: undefined,
    });
    expect(resource.end?.dateTime).toBe('2027-04-10T17:00:00.000Z');

    const unsafe = mapGoogleResourceToCalendarEvent(
      {
        id: 'gcal-unsafe',
        summary: 'Unsafe Link Event',
        description: 'Should drop javascript URL.',
        start: { dateTime: '2027-04-10T16:00:00.000Z' },
        end: { dateTime: '2027-04-10T17:00:00.000Z' },
        extendedProperties: {
          shared: { url: 'javascript:alert(1)', organizer: 'Test Org' },
        },
      },
      'approved',
    );
    expect(unsafe?.url).toBe('https://example.invalid');
  });
});

describe('GoogleCalendarEventStore', () => {
  it('reads public calendar with TTL cache and caches OAuth access token', async () => {
    let nowMs = Date.parse('2027-01-01T10:00:00Z');
    const googleItems: GoogleCalendarEventResource[] = [
      {
        id: 'pub-1',
        summary: 'Public Event One',
        description: 'Approved event in public calendar.',
        location: 'Oulu',
        start: { dateTime: '2027-06-01T15:00:00.000Z' },
        end: { dateTime: '2027-06-01T17:00:00.000Z' },
        extendedProperties: {
          shared: {
            organizer: 'Arctic AI ry',
            isExternal: 'false',
            url: 'https://example.org/pub-1',
            tags: 'meetup',
          },
        },
      },
    ];

    const fetchMock = vi.fn(async (input: string | URL | Request, _init?: RequestInit) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: 'tok-123', expires_in: 3600 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/calendars/public%40group.calendar.google.com/events')) {
        return new Response(JSON.stringify({ items: googleItems }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: 'unexpected url' }), { status: 404 });
    });

    const store = new GoogleCalendarEventStore(
      {
        publicCalendarId: 'public@group.calendar.google.com',
        pendingCalendarId: 'pending@group.calendar.google.com',
        serviceAccountEmail: 'calendar-bot@example.iam.gserviceaccount.com',
        serviceAccountPrivateKey: TEST_PRIVATE_KEY,
        cacheTtlMs: 60_000,
      },
      { fetchFn: fetchMock as typeof fetch, now: () => nowMs },
    );

    const first = await store.listPublicEvents();
    expect(first).toHaveLength(1);
    expect(first[0]?.id).toBe('pub-1');
    expect(first[0]?.status).toBe('approved');
    expect(fetchMock).toHaveBeenCalledTimes(2); // 1 token + 1 list

    // Within TTL cache window: zero extra network calls
    nowMs += 30_000;
    const second = await store.listPublicEvents();
    expect(second).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // After TTL expires: re-fetches events but reuses valid OAuth token
    nowMs += 40_000;
    await store.listPublicEvents();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('writes submissions to pending calendar and moves/deletes on moderation', async () => {
    const calls: Array<{ method: string; url: string; body?: string }> = [];
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      calls.push({ method, url, body: typeof init?.body === 'string' ? init.body : undefined });

      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: 'tok-abc', expires_in: 3600 }), {
          status: 200,
        });
      }
      if (method === 'POST' && url.includes('/calendars/pending-cal/events')) {
        const payload = JSON.parse(String(init?.body)) as GoogleCalendarEventResource;
        return new Response(JSON.stringify({ ...payload, id: 'pend-42' }), { status: 200 });
      }
      if (method === 'GET' && url.includes('/calendars/pending-cal/events/pend-42')) {
        return new Response(
          JSON.stringify({
            id: 'pend-42',
            summary: 'External AI Talk',
            description: 'Pending talk.',
            location: 'Online',
            start: { dateTime: '2027-07-01T14:00:00.000Z' },
            end: { dateTime: '2027-07-01T15:00:00.000Z' },
            extendedProperties: {
              shared: {
                organizer: 'Outside Org',
                isExternal: 'true',
                url: 'https://example.org/talk',
                tags: 'talk',
                status: 'pending',
              },
            },
          }),
          { status: 200 },
        );
      }
      if (method === 'POST' && url.includes('/calendars/public-cal/events')) {
        const payload = JSON.parse(String(init?.body)) as GoogleCalendarEventResource;
        return new Response(JSON.stringify({ ...payload, id: 'pub-99' }), { status: 200 });
      }
      if (method === 'DELETE' && url.includes('/calendars/pending-cal/events/pend-42')) {
        return new Response(null, { status: 204 });
      }
      if (method === 'DELETE' && url.includes('/calendars/pending-cal/events/missing')) {
        return new Response(null, { status: 404 });
      }
      return new Response(JSON.stringify({ error: 'not found' }), { status: 404 });
    });

    const store = new GoogleCalendarEventStore(
      {
        publicCalendarId: 'public-cal',
        pendingCalendarId: 'pending-cal',
        serviceAccountEmail: 'calendar-bot@example.iam.gserviceaccount.com',
        serviceAccountPrivateKey: TEST_PRIVATE_KEY,
      },
      { fetchFn: fetchMock as typeof fetch },
    );

    const created = await store.createPendingEvent({
      title: 'External AI Talk',
      summary: 'Pending talk.',
      startsAt: '2027-07-01T14:00:00.000Z',
      endsAt: '2027-07-01T15:00:00.000Z',
      location: 'Online',
      organizer: 'Outside Org',
      isExternal: true,
      url: 'https://example.org/talk',
      tags: ['talk'],
    });
    expect(created.id).toBe('pend-42');
    expect(created.status).toBe('pending');

    const approved = await store.updateEventStatus('pend-42', 'approved');
    expect(approved?.id).toBe('pub-99');
    expect(approved?.status).toBe('approved');
    expect(
      calls.some(
        (call) => call.method === 'DELETE' && call.url.includes('/pending-cal/events/pend-42'),
      ),
    ).toBe(true);

    expect(await store.updateEventStatus('missing', 'rejected')).toBeNull();
  });
});

describe('resolveEventStoreFromEnv', () => {
  it('defaults to InMemoryEventStore when EVENT_STORE is unset or memory', () => {
    expect(resolveEventStoreFromEnv({})).toBeInstanceOf(InMemoryEventStore);
    expect(resolveEventStoreFromEnv({ EVENT_STORE: 'memory' })).toBeInstanceOf(InMemoryEventStore);
  });

  it('throws clear error when EVENT_STORE=google-calendar is missing credentials', () => {
    expect(() => resolveEventStoreFromEnv({ EVENT_STORE: 'google-calendar' })).toThrow(
      /GOOGLE_CALENDAR_PUBLIC_ID/,
    );
  });
});
