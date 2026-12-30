import { describe, expect, it } from 'vitest';
import {
  createEventRecord,
  filterPublicEvents,
  validateEventInput,
  type CalendarEvent,
} from '../lib/events';

const VALID_INPUT = {
  title: 'Nordic AI Safety Meetup',
  summary: 'Lightning talks and discussion on practical evaluation of language models.',
  startsAt: '2027-02-15T16:00:00Z',
  endsAt: '2027-02-15T18:30:00Z',
  location: 'Helsinki',
  organizer: 'Synthetic AI Guild',
  isExternal: true,
  url: 'https://example.org/nordic-ai-meetup',
  tags: ['safety', 'llm', 'meetup'],
};

describe('validateEventInput', () => {
  it('accepts a valid external event submission and normalizes fields', () => {
    const result = validateEventInput({
      ...VALID_INPUT,
      title: '  Nordic AI Safety Meetup  ',
      tags: 'Safety, LLM, safety,  ',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.title).toBe('Nordic AI Safety Meetup');
      expect(result.data.tags).toEqual(['safety', 'llm']);
      expect(result.data.isExternal).toBe(true);
    }
  });

  it('rejects blank title, summary, location, or organizer', () => {
    const result = validateEventInput({
      ...VALID_INPUT,
      title: '   ',
      summary: '',
      location: ' ',
      organizer: '',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => /title/i.test(e))).toBe(true);
      expect(result.errors.some((e) => /summary/i.test(e))).toBe(true);
      expect(result.errors.some((e) => /location/i.test(e))).toBe(true);
      expect(result.errors.some((e) => /organizer/i.test(e))).toBe(true);
    }
  });

  it('rejects unsafe or invalid URL schemes such as javascript:', () => {
    const jsUrl = validateEventInput({ ...VALID_INPUT, url: 'javascript:alert(1)' });
    expect(jsUrl.ok).toBe(false);
    if (!jsUrl.ok) {
      expect(jsUrl.errors.some((e) => /url/i.test(e))).toBe(true);
    }

    const dataUrl = validateEventInput({ ...VALID_INPUT, url: 'data:text/html,<script>' });
    expect(dataUrl.ok).toBe(false);
  });

  it('rejects endsAt earlier than startsAt and invalid dates', () => {
    const reversed = validateEventInput({
      ...VALID_INPUT,
      startsAt: '2027-03-10T18:00:00Z',
      endsAt: '2027-03-10T17:00:00Z',
    });
    expect(reversed.ok).toBe(false);
    if (!reversed.ok) {
      expect(reversed.errors.some((e) => /end/i.test(e))).toBe(true);
    }

    const invalidStart = validateEventInput({ ...VALID_INPUT, startsAt: 'not-a-date' });
    expect(invalidStart.ok).toBe(false);
  });
});

describe('createEventRecord', () => {
  it('always creates new submissions with status pending', () => {
    const validated = validateEventInput({
      ...VALID_INPUT,
      status: 'approved',
    });
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const record = createEventRecord(validated.data, 'evt-100');
    expect(record.id).toBe('evt-100');
    expect(record.status).toBe('pending');
  });
});

describe('filterPublicEvents', () => {
  const sampleEvents: CalendarEvent[] = [
    {
      ...VALID_INPUT,
      id: 'evt-later',
      title: 'Later Approved Workshop',
      startsAt: '2027-04-01T14:00:00Z',
      location: 'Online',
      tags: ['workshop', 'agents'],
      status: 'approved',
    },
    {
      ...VALID_INPUT,
      id: 'evt-pending',
      title: 'Pending External Talk',
      startsAt: '2027-01-20T14:00:00Z',
      status: 'pending',
    },
    {
      ...VALID_INPUT,
      id: 'evt-rejected',
      title: 'Rejected Event',
      startsAt: '2027-01-25T14:00:00Z',
      status: 'rejected',
    },
    {
      ...VALID_INPUT,
      id: 'evt-soon',
      title: 'Soon Approved Meetup',
      startsAt: '2027-02-01T17:00:00Z',
      location: 'Oulu',
      tags: ['meetup', 'rag'],
      status: 'approved',
    },
  ];

  it('returns only approved events sorted chronologically by startsAt', () => {
    const publicEvents = filterPublicEvents(sampleEvents);
    expect(publicEvents.map((e) => e.id)).toEqual(['evt-soon', 'evt-later']);
  });

  it('filters approved events by search query, tag, and location type', () => {
    expect(filterPublicEvents(sampleEvents, { search: 'oulu' }).map((e) => e.id)).toEqual([
      'evt-soon',
    ]);
    expect(filterPublicEvents(sampleEvents, { tag: 'agents' }).map((e) => e.id)).toEqual([
      'evt-later',
    ]);
    expect(filterPublicEvents(sampleEvents, { locationType: 'online' }).map((e) => e.id)).toEqual([
      'evt-later',
    ]);
    expect(
      filterPublicEvents(sampleEvents, { locationType: 'in-person' }).map((e) => e.id),
    ).toEqual(['evt-soon']);
  });
});
