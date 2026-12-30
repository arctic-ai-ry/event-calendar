import { randomUUID } from 'node:crypto';
import {
  createEventRecord,
  filterPublicEvents,
  validateEventInput,
  type CalendarEvent,
  type EventStatus,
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
const STATUS_ROUTE_PATTERN = /^\/api\/events\/([^/]+)\/status$/;
const VALID_STATUSES = new Set<EventStatus>(['pending', 'approved', 'rejected']);

function parseLocationFilter(value: string | null): LocationFilter {
  if (value === 'online' || value === 'in-person') {
    return value;
  }
  return 'all';
}

function isValidEventStatus(value: unknown): value is EventStatus {
  return typeof value === 'string' && VALID_STATUSES.has(value as EventStatus);
}

/**
 * Framework-free handler for `/api/events` routes:
 * - `GET /api/events` — returns only `approved` events sorted chronologically.
 * - `POST /api/events` — validates and creates new submissions with `status: 'pending'`.
 * - `PATCH /api/events/:id/status` — updates moderation status (`pending` | `approved` | `rejected`).
 */
export function createEventsHandler(initialEvents: CalendarEvent[] = []) {
  const store: CalendarEvent[] = initialEvents.map((event) => ({
    ...event,
    tags: [...event.tags],
  }));

  return function handleEventsRequest(req: ApiRequest): EventsApiResponse {
    const parsedUrl = new URL(req.path, 'http://localhost');
    const statusMatch = parsedUrl.pathname.match(STATUS_ROUTE_PATTERN);

    if (statusMatch) {
      if (req.method !== 'PATCH') {
        return { status: 405, body: { error: 'Method not allowed. Use PATCH.' } };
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

      const nextStatus =
        typeof parsed === 'object' && parsed !== null
          ? (parsed as { status?: unknown }).status
          : undefined;
      if (!isValidEventStatus(nextStatus)) {
        return {
          status: 400,
          body: { error: 'Status must be one of "pending", "approved", or "rejected".' },
        };
      }

      const eventId = decodeURIComponent(statusMatch[1] ?? '');
      const target = store.find((event) => event.id === eventId);
      if (!target) {
        return { status: 404, body: { error: 'Event not found.' } };
      }

      target.status = nextStatus;
      return { status: 200, body: { event: { ...target, tags: [...target.tags] } } };
    }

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
