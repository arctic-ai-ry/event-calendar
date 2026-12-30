import { describe, expect, it } from 'vitest';
import { generateCalendarIcs, generateEventIcs, getIcsFilename } from '../lib/ics';
import type { CalendarEvent } from '../lib/events';

const BASE_EVENT: CalendarEvent = {
  id: 'evt-ics-1',
  title: 'Arctic AI Meetup',
  summary: 'Talks and networking for builders.',
  startsAt: '2027-02-15T16:00:00Z',
  endsAt: '2027-02-15T18:30:00Z',
  location: 'Helsinki',
  organizer: 'Arctic AI ry',
  isExternal: false,
  url: 'https://example.org/events/arctic-ai-meetup',
  tags: ['meetup'],
  status: 'approved',
};

describe('ics generator', () => {
  it('generates a valid RFC 5545 VCALENDAR with CRLF line endings for one event', () => {
    const ics = generateEventIcs(BASE_EVENT);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('UID:evt-ics-1@arctic-ai-event-calendar\r\n');
    expect(ics).toContain('DTSTART:20270215T160000Z\r\n');
    expect(ics).toContain('DTEND:20270215T183000Z\r\n');
    expect(ics).toContain('SUMMARY:Arctic AI Meetup\r\n');
    expect(ics).toContain('LOCATION:Helsinki\r\n');
    expect(ics).toContain('URL:https://example.org/events/arctic-ai-meetup\r\n');
    expect(ics).toContain('END:VEVENT\r\n');
  });

  it('defaults DTEND to one hour after DTSTART when endsAt is omitted', () => {
    const { endsAt: _omit, ...withoutEnd } = BASE_EVENT;
    const ics = generateEventIcs(withoutEnd);
    expect(ics).toContain('DTSTART:20270215T160000Z\r\n');
    expect(ics).toContain('DTEND:20270215T170000Z\r\n');
  });

  it('escapes RFC 5545 delimiters and prevents CRLF injection from untrusted text', () => {
    const untrusted: CalendarEvent = {
      ...BASE_EVENT,
      id: 'evt-unsafe',
      title: 'Title, with; semi\\colon\r\nINJECTED:VALUE',
      summary: 'Line 1\nLine 2\r\nATTENDEE:mailto:evil@example.org',
      location: 'Oulu, Finland',
    };

    const ics = generateEventIcs(untrusted);
    expect(ics).toContain('SUMMARY:Title\\, with\\; semi\\\\colon\\nINJECTED:VALUE\r\n');
    expect(ics).toContain('DESCRIPTION:Line 1\\nLine 2\\nATTENDEE:mailto:evil@example.org\r\n');
    expect(ics).toContain('LOCATION:Oulu\\, Finland\r\n');
    expect(ics).not.toContain('\r\nINJECTED:VALUE');
    expect(ics).not.toContain('\r\nATTENDEE:');
  });

  it('generateCalendarIcs exports only approved events', () => {
    const events: CalendarEvent[] = [
      BASE_EVENT,
      { ...BASE_EVENT, id: 'evt-pending', title: 'Hidden Pending', status: 'pending' },
      { ...BASE_EVENT, id: 'evt-rejected', title: 'Hidden Rejected', status: 'rejected' },
    ];

    const ics = generateCalendarIcs(events);
    expect(ics).toContain('UID:evt-ics-1@arctic-ai-event-calendar');
    expect(ics).not.toContain('evt-pending');
    expect(ics).not.toContain('evt-rejected');
  });

  it('getIcsFilename sanitizes event titles into safe .ics filenames', () => {
    expect(getIcsFilename('Arctic AI: Meetup / Helsinki!')).toBe('arctic-ai-meetup-helsinki.ics');
    expect(getIcsFilename('   ')).toBe('arctic-ai-event.ics');
  });
});
