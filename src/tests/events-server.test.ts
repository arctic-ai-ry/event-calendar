import { describe, expect, it } from 'vitest';
import { createEventsHandler } from '../../server/events-handler';
import type { CalendarEvent } from '../lib/events';

const SEED_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-2',
    title: 'Second Approved Event',
    summary: 'Later synthetic AI demo day.',
    startsAt: '2027-05-10T15:00:00Z',
    location: 'Online',
    organizer: 'Arctic AI ry',
    isExternal: false,
    url: 'https://example.org/second',
    tags: ['demo'],
    status: 'approved',
  },
  {
    id: 'evt-1',
    title: 'First Approved Event',
    summary: 'Earlier synthetic AI meetup.',
    startsAt: '2027-02-10T17:00:00Z',
    location: 'Helsinki',
    organizer: 'Arctic AI ry',
    isExternal: false,
    url: 'https://example.org/first',
    tags: ['meetup'],
    status: 'approved',
  },
  {
    id: 'evt-pending',
    title: 'Hidden Pending Submission',
    summary: 'Should not appear on GET /api/events.',
    startsAt: '2027-01-15T17:00:00Z',
    location: 'Tampere',
    organizer: 'External Partner',
    isExternal: true,
    url: 'https://example.org/pending',
    tags: ['meetup'],
    status: 'pending',
  },
];

describe('createEventsHandler', () => {
  it('GET /api/events returns only approved events sorted chronologically', async () => {
    const handler = createEventsHandler(SEED_EVENTS);
    const res = await handler({ method: 'GET', path: '/api/events' });

    expect(res.status).toBe(200);
    expect('events' in res.body && res.body.events.map((e) => e.id)).toEqual(['evt-1', 'evt-2']);
  });

  it('POST /api/events forces status pending even if payload sends status approved', async () => {
    const handler = createEventsHandler(SEED_EVENTS);
    const res = await handler({
      method: 'POST',
      path: '/api/events',
      body: JSON.stringify({
        title: 'External Community Hackathon',
        summary: 'Weekend hackathon for open-source AI tools.',
        startsAt: '2027-03-01T09:00:00Z',
        location: 'Oulu',
        organizer: 'Outside Org',
        isExternal: true,
        url: 'https://example.org/hackathon',
        tags: ['hackathon'],
        status: 'approved',
      }),
    });

    expect(res.status).toBe(201);
    if ('event' in res.body) {
      expect(res.body.event.status).toBe('pending');
      expect(res.body.event.isExternal).toBe(true);
    }

    const listRes = await handler({ method: 'GET', path: '/api/events' });
    expect('events' in listRes.body && listRes.body.events.map((e) => e.id)).toEqual([
      'evt-1',
      'evt-2',
    ]);
  });

  it('POST /api/events rejects invalid JSON, javascript: URLs, and oversized bodies', async () => {
    const handler = createEventsHandler([]);

    expect((await handler({ method: 'POST', path: '/api/events', body: '{bad' })).status).toBe(400);

    const badUrl = await handler({
      method: 'POST',
      path: '/api/events',
      body: JSON.stringify({
        title: 'Bad URL Event',
        summary: 'Attempts unsafe scheme.',
        startsAt: '2027-03-01T09:00:00Z',
        location: 'Online',
        organizer: 'External Org',
        url: 'javascript:alert(1)',
      }),
    });
    expect(badUrl.status).toBe(400);

    const tooLarge = await handler({
      method: 'POST',
      path: '/api/events',
      body: JSON.stringify({ title: 'a'.repeat(33_000) }),
    });
    expect(tooLarge.status).toBe(413);
  });

  it('returns 404 for unknown routes and 405 for unsupported methods', async () => {
    const handler = createEventsHandler([]);
    expect((await handler({ method: 'GET', path: '/api/unknown' })).status).toBe(404);
    expect((await handler({ method: 'DELETE', path: '/api/events' })).status).toBe(405);
  });

  it('PATCH /api/events/:id/status approves a pending event so it appears on GET /api/events', async () => {
    const handler = createEventsHandler(SEED_EVENTS);

    const approve = await handler({
      method: 'PATCH',
      path: '/api/events/evt-pending/status',
      body: JSON.stringify({ status: 'approved' }),
    });
    expect(approve.status).toBe(200);
    expect('event' in approve.body && approve.body.event.status).toBe('approved');

    const listRes = await handler({ method: 'GET', path: '/api/events' });
    expect('events' in listRes.body && listRes.body.events.map((e) => e.id)).toEqual([
      'evt-pending',
      'evt-1',
      'evt-2',
    ]);
  });

  it('PATCH /api/events/:id/status returns 400 for invalid status and 404 for unknown id', async () => {
    const handler = createEventsHandler(SEED_EVENTS);

    const badStatus = await handler({
      method: 'PATCH',
      path: '/api/events/evt-pending/status',
      body: JSON.stringify({ status: 'published' }),
    });
    expect(badStatus.status).toBe(400);

    const missing = await handler({
      method: 'PATCH',
      path: '/api/events/does-not-exist/status',
      body: JSON.stringify({ status: 'rejected' }),
    });
    expect(missing.status).toBe(404);
  });

  it('PATCH /api/events/:id/status returns 403 when allowModeration is false', async () => {
    const handler = createEventsHandler(SEED_EVENTS, { allowModeration: false });

    const res = await handler({
      method: 'PATCH',
      path: '/api/events/evt-pending/status',
      body: JSON.stringify({ status: 'approved' }),
    });
    expect(res.status).toBe(403);
    expect('error' in res.body && res.body.error).toMatch(/Google Calendar/i);
  });
});
