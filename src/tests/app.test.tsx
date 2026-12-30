import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

describe('App (Event Calendar)', () => {
  it('renders calendar heading, tier badge, and only approved events in the public list', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Event Calendar/i })).toBeInTheDocument();
    expect(screen.getByText(/tier: sandbox/i)).toBeInTheDocument();

    const publicList = screen.getByTestId('public-events');
    expect(within(publicList).getByText(/Arctic AI Opening Meetup/i)).toBeInTheDocument();
    expect(within(publicList).queryByText(/Open Data Lightning Talks/i)).not.toBeInTheDocument();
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

  it('submits a valid external event into the pending queue and shows confirmation banner', () => {
    render(<App />);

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

    fireEvent.click(screen.getByRole('button', { name: /Submit event/i }));

    expect(
      screen.getAllByRole('status').some((el) => /pending review/i.test(el.textContent ?? '')),
    ).toBe(true);

    const publicList = screen.getByTestId('public-events');
    expect(within(publicList).queryByText('Community Vision Hack Night')).not.toBeInTheDocument();

    const queue = screen.getByTestId('moderation-queue');
    expect(within(queue).getByText('Community Vision Hack Night')).toBeInTheDocument();
  });

  it('shows validation errors for invalid submission such as javascript: URL', () => {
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

    fireEvent.click(screen.getByRole('button', { name: /Submit event/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/url/i);
  });

  it('lets a reviewer approve a pending event so it moves to the public calendar', () => {
    render(<App />);

    const queue = screen.getByTestId('moderation-queue');
    const pendingCard = within(queue)
      .getByText(/Open Data Lightning Talks/i)
      .closest('article');
    expect(pendingCard).not.toBeNull();
    if (!pendingCard) return;

    fireEvent.click(within(pendingCard).getByRole('button', { name: /Approve/i }));

    const publicList = screen.getByTestId('public-events');
    expect(within(publicList).getByText(/Open Data Lightning Talks/i)).toBeInTheDocument();
  });
});
