import { describe, expect, it, vi } from 'vitest';
import { handleGenerateRequest } from '../../server/handler';
import type { ChatCompletionClient } from '../lib/llm';

describe('handleGenerateRequest', () => {
  it('returns 200 with deterministic mock output for valid POST /api/generate', async () => {
    const res = await handleGenerateRequest(
      {
        method: 'POST',
        path: '/api/generate',
        body: JSON.stringify({ prompt: 'Hello from server handler' }),
      },
      { mode: 'mock' },
    );

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      mode: 'mock',
      model: 'mock-model',
    });
  });

  it('returns 404 for unknown routes and 405 for non-POST methods', async () => {
    const notFound = await handleGenerateRequest({ method: 'POST', path: '/api/other' });
    expect(notFound.status).toBe(404);

    const wrongMethod = await handleGenerateRequest({ method: 'GET', path: '/api/generate' });
    expect(wrongMethod.status).toBe(405);
  });

  it('returns 400 for invalid JSON or empty prompt', async () => {
    const badJson = await handleGenerateRequest({
      method: 'POST',
      path: '/api/generate',
      body: '{invalid',
    });
    expect(badJson.status).toBe(400);

    const emptyPrompt = await handleGenerateRequest({
      method: 'POST',
      path: '/api/generate',
      body: JSON.stringify({ prompt: '   ' }),
    });
    expect(emptyPrompt.status).toBe(400);
  });

  it('returns 413 when payload exceeds the size limit', async () => {
    const oversized = await handleGenerateRequest({
      method: 'POST',
      path: '/api/generate',
      body: JSON.stringify({ prompt: 'a'.repeat(33_000) }),
    });
    expect(oversized.status).toBe(413);
  });

  it('proxies live requests through the injected server client', async () => {
    const mockClient: ChatCompletionClient = {
      chat: {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [{ message: { content: 'Server live reply' } }],
          }),
        },
      },
    };

    const res = await handleGenerateRequest(
      {
        method: 'POST',
        path: '/api/generate',
        body: JSON.stringify({ prompt: 'Synthetic server test' }),
      },
      { mode: 'live', model: 'test-model', apiKey: 'sk-synthetic-test' },
      mockClient,
    );

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      text: 'Server live reply',
      model: 'test-model',
      mode: 'live',
    });
  });
});
