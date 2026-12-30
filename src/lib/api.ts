import type { LlmResult } from './llm';

export type GenerationTarget = 'mock' | 'server';

export const DEFAULT_MOCK_MODEL = 'mock-model';

const SERVER_UNREACHABLE_MESSAGE =
  'Could not reach /api/generate. Start the local API with `npm run dev:api`.';

/**
 * Browser-safe client for running either deterministic mock generation or
 * calling the server-side `/api/generate` endpoint.
 *
 * Keeps `openai` and `LLM_API_KEY` completely out of the browser bundle.
 */
export async function requestGeneration(
  prompt: string,
  target: GenerationTarget,
): Promise<LlmResult> {
  const trimmed = prompt.trim();
  if (!trimmed) {
    throw new Error('Prompt must not be empty.');
  }

  if (target === 'mock') {
    const normalized = trimmed.replace(/\s+/g, ' ');
    return {
      text: `[mock:${DEFAULT_MOCK_MODEL}] Received synthetic prompt (${normalized.length} chars): "${normalized}"`,
      model: DEFAULT_MOCK_MODEL,
      mode: 'mock',
    };
  }

  let res: Response;
  try {
    res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: trimmed }),
    });
  } catch {
    throw new Error(SERVER_UNREACHABLE_MESSAGE);
  }

  const isJson = res.headers.get('content-type')?.includes('application/json') ?? false;
  const data = isJson ? ((await res.json()) as LlmResult & { error?: string }) : null;

  if (!res.ok || !data) {
    throw new Error(data?.error || SERVER_UNREACHABLE_MESSAGE);
  }

  return data;
}
