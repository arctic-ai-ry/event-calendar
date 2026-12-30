import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_MOCK_MODEL, requestGeneration } from '../lib/api';

describe('requestGeneration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects empty prompts for both mock and server targets', async () => {
    await expect(requestGeneration('   ', 'mock')).rejects.toThrow(/empty/i);
    await expect(requestGeneration('   ', 'server')).rejects.toThrow(/empty/i);
  });

  it('returns deterministic mock output without calling fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const result = await requestGeneration('  Hello   Arctic AI  ', 'mock');

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result).toEqual({
      text: `[mock:${DEFAULT_MOCK_MODEL}] Received synthetic prompt (15 chars): "Hello Arctic AI"`,
      model: DEFAULT_MOCK_MODEL,
      mode: 'mock',
    });
  });

  it('posts trimmed prompt to /api/generate and returns parsed JSON response', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(
          JSON.stringify({ text: 'Server reply', model: 'custom-model', mode: 'live' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const result = await requestGeneration('  Ping  ', 'server');

    expect(fetchSpy).toHaveBeenCalledWith('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Ping' }),
    });
    expect(result).toEqual({ text: 'Server reply', model: 'custom-model', mode: 'live' });
  });

  it('surfaces a helpful error when fetch rejects on network failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(requestGeneration('Ping', 'server')).rejects.toThrow(/npm run dev:api/i);
  });

  it('surfaces a helpful error on non-JSON 500 responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 500 }));

    await expect(requestGeneration('Ping', 'server')).rejects.toThrow(/npm run dev:api/i);
  });

  it('surfaces server-provided JSON error messages on 4xx/5xx responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'Prompt must not be empty.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(requestGeneration('Ping', 'server')).rejects.toThrow('Prompt must not be empty.');
  });
});
