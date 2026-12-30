import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

describe('App', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders starter heading, badges, and mock mode banner', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Arctic AI Starter App/i })).toBeInTheDocument();
    expect(screen.getByText(/tier: sandbox/i)).toBeInTheDocument();
    expect(screen.getByText(/mode: mock/i)).toBeInTheDocument();
  });

  it('runs a deterministic mock prompt and displays output', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Run mock prompt/i }));

    await waitFor(() => {
      expect(screen.getByTestId('llm-output')).toHaveTextContent(/mock:/i);
    });
  });

  it('shows validation error when submitting an empty prompt', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Clear/i }));
    fireEvent.click(screen.getByRole('button', { name: /Run mock prompt/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/empty/i);
    });
  });

  it('sends prompt through /api/generate and updates mode/model badges', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ text: 'Proxied server reply', model: 'custom-model', mode: 'live' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Send via \/api\/generate/i }));

    await waitFor(() => {
      expect(screen.getByTestId('llm-output')).toHaveTextContent('Proxied server reply');
    });
    expect(screen.getByText(/mode: live/i)).toBeInTheDocument();
    expect(screen.getByText('custom-model')).toBeInTheDocument();
  });

  it('shows a helpful error when /api/generate proxy returns non-JSON 500', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 500 }));

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Send via \/api\/generate/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/npm run dev:api/i);
    });
  });
});
