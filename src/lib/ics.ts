import type { CalendarEvent } from './events';

const DEFAULT_DURATION_MS = 60 * 60 * 1000;

function formatIcsUtc(dateMs: number): string {
  return new Date(dateMs)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function buildVEventLines(event: CalendarEvent): string[] {
  const startMs = Date.parse(event.startsAt);
  const parsedEnd = event.endsAt ? Date.parse(event.endsAt) : Number.NaN;
  const endMs =
    !Number.isNaN(parsedEnd) && parsedEnd >= startMs ? parsedEnd : startMs + DEFAULT_DURATION_MS;

  const safeUid = `${event.id.replace(/[^a-zA-Z0-9._-]/g, '')}@arctic-ai-event-calendar`;
  const lines = [
    'BEGIN:VEVENT',
    `UID:${safeUid}`,
    `DTSTAMP:${formatIcsUtc(startMs)}`,
    `DTSTART:${formatIcsUtc(startMs)}`,
    `DTEND:${formatIcsUtc(endMs)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.summary)}`,
    `LOCATION:${escapeIcsText(event.location)}`,
  ];

  if (event.url) {
    lines.push(`URL:${event.url.replace(/[\r\n]/g, '')}`);
  }

  lines.push('END:VEVENT');
  return lines;
}

function wrapCalendar(eventBlocks: string[][]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Arctic AI ry//Event Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...eventBlocks.flat(),
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

/**
 * Generates an RFC 5545 `.ics` file for a single event.
 */
export function generateEventIcs(event: CalendarEvent): string {
  return wrapCalendar([buildVEventLines(event)]);
}

/**
 * Generates an RFC 5545 `.ics` file containing only `approved` events.
 */
export function generateCalendarIcs(events: CalendarEvent[]): string {
  const approved = events.filter((event) => event.status === 'approved');
  return wrapCalendar(approved.map(buildVEventLines));
}

/**
 * Converts an event title into a safe lowercase kebab-case `.ics` filename.
 */
export function getIcsFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);

  return `${slug || 'arctic-ai-event'}.ics`;
}

/**
 * Triggers a client-side download of an `.ics` string.
 */
export function downloadIcsFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(objectUrl);
}
