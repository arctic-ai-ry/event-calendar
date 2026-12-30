import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

describe('App (Event Calendar)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/?lang=en');
    document.documentElement.lang = 'en';
  });

  it('defaults to a clean public calendar view without review or internal status info', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Event Calendar/i })).toBeInTheDocument();

    const publicList = screen.getByTestId('public-events');
    expect(within(publicList).getByText(/Arctic AI Opening Meetup/i)).toBeInTheDocument();
    expect(within(publicList).queryByText(/Open Data Lightning Talks/i)).not.toBeInTheDocument();

    expect(screen.queryByRole('heading', { name: /Submit an Event/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId('moderation-queue')).not.toBeInTheDocument();

    expect(screen.queryByText(/tier: sandbox/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/source: local/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/pending/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Synthetic Sandbox Data & Moderation/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Only approved events/i)).not.toBeInTheDocument();
  });

  it('filters visible public events by search query and location type', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText(/Search events/i), {
      target: { value: 'Workshop' },
    });

    const publicList = screen.getByTestId('public-events');
    expect(within(publicList).getByText(/Practical Prompting Workshop/i)).toBeInTheDocument();
    expect(within(publicList).queryByText(/Arctic AI Opening Meetup/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Search events/i), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Format/i), { target: { value: 'online' } });
    expect(within(publicList).getByText(/Applied RAG Online Clinic/i)).toBeInTheDocument();
    expect(within(publicList).queryByText(/Arctic AI Opening Meetup/i)).not.toBeInTheDocument();
  });

  it('separates event submission into its own view and routes submissions to the review queue', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Submit event/i }));
    expect(screen.queryByTestId('public-events')).not.toBeInTheDocument();
    expect(screen.queryByTestId('moderation-queue')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Event title/i), {
      target: { value: 'Community Vision Hack Night' },
    });
    fireEvent.change(screen.getByLabelText(/Summary/i), {
      target: { value: 'Evening session exploring open vision models.' },
    });
    fireEvent.change(screen.getByLabelText(/Starts at/i), {
      target: { value: '2027-04-20T17:00' },
    });
    fireEvent.change(screen.getByLabelText(/Location/i), {
      target: { value: 'Tampere' },
    });
    fireEvent.change(screen.getByLabelText(/Organizer/i), {
      target: { value: 'Tampere AI Friends' },
    });
    fireEvent.change(screen.getByLabelText(/Event URL/i), {
      target: { value: 'https://example.org/vision-hack' },
    });
    fireEvent.change(screen.getByLabelText(/Tags/i), {
      target: { value: 'vision, community' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit for review/i }));

    expect(
      screen.getAllByRole('status').some((el) => /pending review/i.test(el.textContent ?? '')),
    ).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /Review queue/i }));
    const queue = screen.getByTestId('moderation-queue');
    expect(within(queue).getByText('Community Vision Hack Night')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Calendar$/i }));
    const publicList = screen.getByTestId('public-events');
    expect(within(publicList).queryByText('Community Vision Hack Night')).not.toBeInTheDocument();
  });

  it('shows validation errors for invalid submission such as javascript: URL', () => {
    window.location.hash = '#submit';
    render(<App />);

    fireEvent.change(screen.getByLabelText(/Event title/i), {
      target: { value: 'Unsafe Event' },
    });
    fireEvent.change(screen.getByLabelText(/Summary/i), {
      target: { value: 'Should fail URL validation.' },
    });
    fireEvent.change(screen.getByLabelText(/Starts at/i), {
      target: { value: '2027-04-20T17:00' },
    });
    fireEvent.change(screen.getByLabelText(/Location/i), {
      target: { value: 'Online' },
    });
    fireEvent.change(screen.getByLabelText(/Organizer/i), {
      target: { value: 'Test Org' },
    });
    fireEvent.change(screen.getByLabelText(/Event URL/i), {
      target: { value: 'javascript:alert(1)' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit for review/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/url/i);
  });

  it('opens the review queue view via #review and moves approved events to the calendar view', () => {
    window.location.hash = '#review';
    render(<App />);

    expect(screen.queryByTestId('public-events')).not.toBeInTheDocument();
    const queue = screen.getByTestId('moderation-queue');
    const pendingCard = within(queue)
      .getByText(/Open Data Lightning Talks/i)
      .closest('article');
    expect(pendingCard).not.toBeNull();
    if (!pendingCard) return;

    fireEvent.click(within(pendingCard).getByRole('button', { name: /Approve/i }));

    fireEvent.click(screen.getByRole('button', { name: /^Calendar$/i }));
    const publicList = screen.getByTestId('public-events');
    expect(within(publicList).getByText(/Open Data Lightning Talks/i)).toBeInTheDocument();
  });

  it('defaults to Finnish when no ?lang= parameter or html lang is set', () => {
    window.history.replaceState(null, '', '/');
    document.documentElement.lang = '';
    render(<App />);

    expect(screen.getByRole('heading', { name: /Tapahtumakalenteri/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Kalenteri$/i })).toBeInTheDocument();
    expect(screen.queryByText(/taso: sandbox/i)).not.toBeInTheDocument();
  });

  it('renders square date badges, arrow CTAs, and screen-reader new-tab text on event cards', () => {
    window.history.replaceState(null, '', '/?lang=fi');
    render(<App />);

    const publicList = screen.getByTestId('public-events');
    expect(within(publicList).getAllByText(/Tapahtuman tiedot/i).length).toBeGreaterThan(0);
    expect(within(publicList).getAllByText(/avautuu uuteen välilehteen/i).length).toBeGreaterThan(
      0,
    );
    expect(within(publicList).getByText('28')).toBeInTheDocument();
  });

  it('renders Finnish UI when ?lang=fi query parameter is provided', () => {
    window.history.replaceState(null, '', '/?lang=fi');
    render(<App />);

    expect(screen.getByRole('heading', { name: /Tapahtumakalenteri/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Kalenteri$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ilmoita tapahtuma/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Hae tapahtumia/i)).toBeInTheDocument();
    expect(screen.queryByText(/taso: sandbox/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ilmoita tapahtuma/i }));
    expect(screen.getByRole('heading', { name: /Ilmoita tapahtuma/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Lähetä tarkistettavaksi/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Lähetä tarkistettavaksi/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Tapahtuman nimi on pakollinen/i);
  });

  it('switches language between EN and FI while keeping the active view', () => {
    window.history.replaceState(null, '', '/#review');
    render(<App />);

    expect(screen.getByRole('heading', { name: /Moderation Queue/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^FI$/i }));

    expect(screen.getByRole('heading', { name: /Tarkistusjono/i })).toBeInTheDocument();
    expect(window.location.search).toBe('?lang=fi');
    expect(window.location.hash).toBe('#review');
  });

  it('hides header, nav, and language switcher when ?embed=1 is set', () => {
    window.history.replaceState(null, '', '/?lang=fi&embed=1');
    render(<App />);

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^EN$/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Synteettinen sandbox-data/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('public-events')).toBeInTheDocument();
  });

  it('renders only the submit form when ?lang=fi&embed=1#submit is set', () => {
    window.history.replaceState(null, '', '/?lang=fi&embed=1#submit');
    render(<App />);

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.queryByTestId('public-events')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Ilmoita tapahtuma/i })).toBeInTheDocument();
  });
});
