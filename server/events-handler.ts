import { randomUUID } from 'node:crypto';
import {
  createEventRecord,
  filterPublicEvents,
  validateEventInput,
  type CalendarEvent,
  type LocationFilter,
} from '../src/lib/events.ts';
import type { ApiRequest } from './handler.ts';

export interface EventsApiResponse {
  status: number;
  body:
    | { events: CalendarEvent[] }
    | { event: CalendarEvent }
    | { error: string; errors?: string[] };
}

const MAX_BODY_BYTES = 32_768;

function parseLocationFilter(value: string | null): LocationFilter {
  if (value === 'online' || value === 'in-person') {
    return value;
  }
  return 'all';
}

/**
 * Framework-free handler for `GET /api/events` and `POST /api/events`.
 *
 * Uses an in-memory store for the sandbox milestone. Public `GET` returns
 * only `approved` events sorted chronologically; `POST` always creates new
 * submissions with `status: 'pending'` regardless of input payload.
 */
export function createEventsHandler(initialEvents: CalendarEvent[] = []) {
  const store: CalendarEvent[] = initialEvents.map((event) => ({
    ...event,
    tags: [...event.tags],
  }));

  return function handleEventsRequest(req: ApiRequest): EventsApiResponse {
    const parsedUrl = new URL(req.path, 'http://localhost');
    if (parsedUrl.pathname !== '/api/events') {
      return { status: 404, body: { error: 'Not found.' } };
    }

    if (req.method === 'GET') {
      const search = parsedUrl.searchParams.get('q') ?? undefined;
      const tag = parsedUrl.searchParams.get('tag') ?? undefined;
      const locationType = parseLocationFilter(parsedUrl.searchParams.get('locationType'));

      const events = filterPublicEvents(store, { search, tag, locationType });
      return { status: 200, body: { events } };
    }

    if (req.method !== 'POST') {
      return { status: 405, body: { error: 'Method not allowed. Use GET or POST.' } };
    }

    const rawBody = req.body ?? '';
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
      return { status: 413, body: { error: 'Request payload too large.' } };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return { status: 400, body: { error: 'Request body must be valid JSON.' } };
    }

    const validation = validateEventInput(parsed);
    if (!validation.ok) {
      return {
        status: 400,
        body: {
          error: validation.errors[0] ?? 'Invalid event submission.',
          errors: validation.errors,
        },
      };
    }

    const event = createEventRecord(validation.data, `evt-${randomUUID()}`);
    store.push(event);
    return { status: 201, body: { event } };
  };
}
