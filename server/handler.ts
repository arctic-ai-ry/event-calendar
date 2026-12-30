import {
  generateText,
  type ChatCompletionClient,
  type LlmConfig,
  type LlmResult,
} from '../src/lib/llm.ts';

export interface ApiRequest {
  method: string;
  path: string;
  body?: string;
}

export interface ApiResponse {
  status: number;
  body: LlmResult | { error: string };
}

const MAX_BODY_BYTES = 32_768;

/**
 * Framework-free handler for `POST /api/generate`.
 *
 * Keeps `LLM_API_KEY` strictly on the server so browser bundles never ship secrets.
 * Works in zero-cost mock mode when `LLM_API_KEY` is unset or `LLM_MODE=mock`.
 */
export async function handleGenerateRequest(
  req: ApiRequest,
  overrides: Partial<LlmConfig> = {},
  injectedClient?: ChatCompletionClient,
): Promise<ApiResponse> {
  if (req.path !== '/api/generate') {
    return { status: 404, body: { error: 'Not found.' } };
  }

  if (req.method !== 'POST') {
    return { status: 405, body: { error: 'Method not allowed. Use POST.' } };
  }

  const rawBody = req.body ?? '';
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return { status: 413, body: { error: 'Request payload too large.' } };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return { status: 400, body: { error: 'Request body must be valid JSON.' } };
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    typeof (parsed as { prompt?: unknown }).prompt !== 'string'
  ) {
    return { status: 400, body: { error: 'JSON body must include a string "prompt" field.' } };
  }

  const prompt = (parsed as { prompt: string }).prompt;
  if (!prompt.trim()) {
    return { status: 400, body: { error: 'Prompt must not be empty.' } };
  }

  try {
    const result = await generateText(prompt, overrides, injectedClient);
    return { status: 200, body: result };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected LLM error.';
    return { status: 500, body: { error: message } };
  }
}
