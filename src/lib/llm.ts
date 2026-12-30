/**
 * Model-agnostic OpenAI-compatible LLM wrapper.
 *
 * Configuration is read purely from environment variables (`LLM_BASE_URL`,
 * `LLM_MODEL`, `LLM_API_KEY`, `LLM_MODE`). No vendor-specific model names or
 * provider endpoints are hardcoded.
 *
 * When `LLM_API_KEY` is missing or `LLM_MODE=mock`, the wrapper runs in
 * deterministic mock mode so local UI prototyping and PR CI stay at $0.
 *
 * SECURITY: Never expose real `LLM_API_KEY` values in client-side `VITE_*`
 * browser bundles. Run live LLM calls on the server (`server/index.ts` -> `/api/generate`).
 */

export type LlmMode = 'mock' | 'live';

export interface LlmConfig {
  /** OpenAI-compatible base URL (required in `'live'` mode). */
  baseUrl?: string;
  /** Target model identifier configured via `LLM_MODEL` (required in `'live'` mode). */
  model: string;
  /** API key for live requests. Leave empty to use deterministic mock mode. */
  apiKey?: string;
  /** Force `'mock'` or `'live'` mode. Defaults to `'mock'` if no API key is configured. */
  mode: LlmMode;
}

export interface LlmResult {
  /** Generated text content. */
  text: string;
  /** Model identifier used to generate the response. */
  model: string;
  /** Whether the response came from deterministic mock mode or a live API. */
  mode: LlmMode;
}

export interface ChatCompletionClient {
  chat: {
    completions: {
      create(params: {
        model: string;
        messages: Array<{ role: 'user'; content: string }>;
      }): Promise<{
        choices: Array<{ message?: { content?: string | null } }>;
      }>;
    };
  };
}

export const DEFAULT_MOCK_MODEL = 'mock-model';

/**
 * Resolves LLM configuration from environment variables with safe mock defaults.
 * Vendor endpoints and model names are never hardcoded for live mode.
 */
export function resolveLlmConfig(
  overrides: Partial<LlmConfig> = {},
  env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {},
): LlmConfig {
  const baseUrl = overrides.baseUrl || env.LLM_BASE_URL || undefined;
  const apiKey = overrides.apiKey ?? (env.LLM_API_KEY || undefined);
  const envMode = env.LLM_MODE?.toLowerCase();

  let mode: LlmMode;
  if (overrides.mode) {
    mode = overrides.mode;
  } else if (envMode === 'mock') {
    mode = 'mock';
  } else if (envMode === 'live' || apiKey) {
    mode = 'live';
  } else {
    mode = 'mock';
  }

  const configuredModel = overrides.model || env.LLM_MODEL || '';
  const model = configuredModel || (mode === 'mock' ? DEFAULT_MOCK_MODEL : '');

  return { baseUrl, model, apiKey, mode };
}

/**
 * Builds a deterministic mock response for zero-cost CI and offline prototyping.
 */
export function buildMockResponse(prompt: string, model: string): LlmResult {
  const normalized = prompt.trim().replace(/\s+/g, ' ');
  return {
    text: `[mock:${model}] Received synthetic prompt (${normalized.length} chars): "${normalized}"`,
    model,
    mode: 'mock',
  };
}

/**
 * Generates text using either deterministic mock mode or an OpenAI-compatible endpoint.
 * Accepts an optional `client` injection for unit/contract testing without network calls.
 */
export async function generateText(
  prompt: string,
  overrides: Partial<LlmConfig> = {},
  injectedClient?: ChatCompletionClient,
): Promise<LlmResult> {
  const trimmed = prompt.trim();
  if (!trimmed) {
    throw new Error('Prompt must not be empty.');
  }

  const config = resolveLlmConfig(overrides);

  if (config.mode === 'mock') {
    return buildMockResponse(trimmed, config.model);
  }

  if (!config.apiKey) {
    throw new Error('LLM_API_KEY is required when running in live mode.');
  }

  if (!config.model) {
    throw new Error('LLM_MODEL is required when running in live mode.');
  }

  if (!injectedClient && !config.baseUrl) {
    throw new Error('LLM_BASE_URL is required when running in live mode.');
  }

  if (!injectedClient && typeof window !== 'undefined') {
    throw new Error(
      'Live LLM calls are blocked in browser code to protect API keys. Proxy requests through /api/generate on the server or use mock mode.',
    );
  }

  let client: ChatCompletionClient;
  if (injectedClient) {
    client = injectedClient;
  } else {
    const { default: OpenAI } = await import('openai');
    client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl,
    });
  }

  const response = await client.chat.completions.create({
    model: config.model,
    messages: [{ role: 'user', content: trimmed }],
  });

  const content = response.choices[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('LLM provider returned an empty response.');
  }

  return {
    text: content,
    model: config.model,
    mode: 'live',
  };
}
