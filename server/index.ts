import { createServer, type IncomingMessage } from 'node:http';
import { INITIAL_SYNTHETIC_EVENTS } from '../src/lib/events.ts';
import { resolveEventStoreFromEnv } from './event-store.ts';
import { createEventsHandler } from './events-handler.ts';
import { handleGenerateRequest } from './handler.ts';

const DEFAULT_PORT = 8787;
const MAX_BODY_BYTES = 32_768;

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let overflow = false;

    req.on('data', (chunk: Buffer) => {
      if (overflow) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES + 1) {
        overflow = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (overflow) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        return;
      }
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

const port = Number(process.env.API_PORT || DEFAULT_PORT);
const eventStore = resolveEventStoreFromEnv(process.env, INITIAL_SYNTHETIC_EVENTS);
const allowApiModeration =
  process.env.ALLOW_API_MODERATION === 'true' ||
  (process.env.EVENT_STORE !== 'google-calendar' && process.env.NODE_ENV !== 'production');
const handleEventsRequest = createEventsHandler(eventStore, {
  allowModeration: allowApiModeration,
});

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  let body = '';

  if (req.method === 'POST' || req.method === 'PATCH') {
    try {
      body = await readBody(req);
    } catch (err) {
      const tooLarge = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE';
      res.writeHead(tooLarge ? 413 : 400, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: tooLarge ? 'Request payload too large.' : 'Failed to read request body.',
        }),
      );
      return;
    }
  }

  const response =
    url.pathname === '/api/events' || url.pathname.startsWith('/api/events/')
      ? await handleEventsRequest({
          method: req.method ?? 'GET',
          path: `${url.pathname}${url.search}`,
          body,
        })
      : await handleGenerateRequest({
          method: req.method ?? 'GET',
          path: url.pathname,
          body,
        });

  res.writeHead(response.status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(response.body));
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Starter API listening on http://127.0.0.1:${port}/api/generate`);
});
