import type { CalendarEvent, EventInput, EventQuery, EventStatus } from './events';

const SERVER_UNREACHABLE_MESSAGE =
  'Could not reach /api/events. Start the local API with `npm run dev:api`.';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const isJson = res.headers.get('content-type')?.includes('application/json') ?? false;
  const data = isJson ? ((await res.json()) as T & { error?: string }) : null;

  if (!res.ok || !data) {
    throw new Error(data?.error || SERVER_UNREACHABLE_MESSAGE);
  }

  return data;
}

/**
 * Fetches approved upcoming events from `GET /api/events`.
 */
export async function fetchPublicEvents(query: EventQuery = {}): Promise<CalendarEvent[]> {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set('q', query.search.trim());
  if (query.tag?.trim()) params.set('tag', query.tag.trim());
  if (query.locationType && query.locationType !== 'all') {
    params.set('locationType', query.locationType);
  }

  const suffix = params.toString();
  const endpoint = suffix ? `/api/events?${suffix}` : '/api/events';

  let res: Response;
  try {
    res = await fetch(endpoint, { method: 'GET' });
  } catch {
    throw new Error(SERVER_UNREACHABLE_MESSAGE);
  }

  const data = await parseJsonResponse<{ events: CalendarEvent[] }>(res);
  return data.events;
}

/**
 * Submits a new event proposal to `POST /api/events`.
 * The server always forces `status: 'pending'` for new submissions.
 */
export async function submitEventRequest(input: EventInput): Promise<CalendarEvent> {
  let res: Response;
  try {
    res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error(SERVER_UNREACHABLE_MESSAGE);
  }

  const data = await parseJsonResponse<{ event: CalendarEvent }>(res);
  return data.event;
}

/**
 * Updates an event's moderation status via `PATCH /api/events/:id/status`.
 */
export async function updateEventStatusRequest(
  id: string,
  status: EventStatus,
): Promise<CalendarEvent> {
  let res: Response;
  try {
    res = await fetch(`/api/events/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  } catch {
    throw new Error(SERVER_UNREACHABLE_MESSAGE);
  }

  const data = await parseJsonResponse<{ event: CalendarEvent }>(res);
  return data.event;
}
