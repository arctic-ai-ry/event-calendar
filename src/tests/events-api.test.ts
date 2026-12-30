import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchPublicEvents, submitEventRequest, updateEventStatusRequest } from '../lib/events-api';
import type { CalendarEvent } from '../lib/events';

const SAMPLE_EVENT: CalendarEvent = {
  id: 'evt-1',
  title: 'Synthetic API Meetup',
  summary: 'Testing browser-to-server events contract.',
  startsAt: '2027-02-15T16:00:00.000Z',
  location: 'Helsinki',
  organizer: 'Arctic AI ry',
  isExternal: false,
  url: 'https://example.org/events/synthetic-api-meetup',
  tags: ['meetup'],
  status: 'approved',
};

describe('events-api client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetchPublicEvents sends query parameters and returns events list', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ events: [SAMPLE_EVENT] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const events = await fetchPublicEvents({
      search: 'meetup',
      tag: 'ai',
      locationType: 'in-person',
    });

    expect(events).toEqual([SAMPLE_EVENT]);
    const calledUrl = String(fetchSpy.mock.calls[0]?.[0]);
    expect(calledUrl).toContain('/api/events?');
    expect(calledUrl).toContain('q=meetup');
    expect(calledUrl).toContain('tag=ai');
    expect(calledUrl).toContain('locationType=in-person');
  });

  it('submitEventRequest posts JSON and returns created pending event', async () => {
    const pendingEvent: CalendarEvent = { ...SAMPLE_EVENT, id: 'evt-2', status: 'pending' };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ event: pendingEvent }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const created = await submitEventRequest({
      title: pendingEvent.title,
      summary: pendingEvent.summary,
      startsAt: pendingEvent.startsAt,
      location: pendingEvent.location,
      organizer: pendingEvent.organizer,
      isExternal: true,
      url: pendingEvent.url,
      tags: pendingEvent.tags,
    });

    expect(created.status).toBe('pending');
    expect(created.id).toBe('evt-2');
  });

  it('throws clear errors on validation 400 and non-JSON 500 responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Event URL must start with https:// or http://.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(
      submitEventRequest({
        title: 'Bad',
        summary: 'Bad URL',
        startsAt: '2027-02-15T16:00:00Z',
        location: 'Online',
        organizer: 'Test',
        url: 'javascript:alert(1)',
      }),
    ).rejects.toThrow(/https:\/\//i);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('', { status: 500 }));
    await expect(fetchPublicEvents()).rejects.toThrow(/npm run dev:api/i);
  });

  it('updateEventStatusRequest sends PATCH to /api/events/:id/status', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ event: { ...SAMPLE_EVENT, status: 'approved' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const updated = await updateEventStatusRequest('evt-1', 'approved');
    expect(updated.status).toBe('approved');
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/events/evt-1/status',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });
});
