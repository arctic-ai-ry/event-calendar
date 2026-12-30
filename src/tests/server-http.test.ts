import { spawn, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const testsDir = dirname(fileURLToPath(import.meta.url));
const serverEntry = join(testsDir, '..', '..', 'server', 'index.ts');

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const addr = probe.address();
      if (!addr || typeof addr === 'string') {
        probe.close(() => reject(new Error('Could not determine free port')));
        return;
      }
      probe.close(() => resolve(addr.port));
    });
  });
}

function startServer(port: number): Promise<ChildProcess> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [serverEntry], {
      env: { ...process.env, API_PORT: String(port), LLM_API_KEY: '', LLM_MODE: 'mock' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const timeout = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error('Timed out waiting for starter API server to start'));
    }, 5_000);

    child.stdout?.on('data', (chunk: Buffer) => {
      if (chunk.toString('utf8').includes('Starter API listening')) {
        clearTimeout(timeout);
        resolve(child);
      }
    });

    child.once('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });

    child.once('exit', (code) => {
      clearTimeout(timeout);
      if (code !== null && code !== 0) {
        reject(new Error(`Starter API server exited early with code ${code}`));
      }
    });
  });
}

describe('server/index.ts HTTP integration', () => {
  let port = 0;
  let child: ChildProcess | undefined;

  beforeAll(async () => {
    port = await getFreePort();
    child = await startServer(port);
  });

  afterAll(() => {
    child?.kill('SIGTERM');
  });

  it('serves POST /api/generate in deterministic mock mode', async () => {
    const res = await fetch(`http://127.0.0.1:${port}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'HTTP integration ping' }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toMatchObject({ mode: 'mock', model: 'mock-model' });
    expect(data.text).toContain('HTTP integration ping');
  });

  it('returns 405 JSON for GET /api/generate', async () => {
    const res = await fetch(`http://127.0.0.1:${port}/api/generate`, { method: 'GET' });
    expect(res.status).toBe(405);
    const data = await res.json();
    expect(data.error).toMatch(/POST/i);
  });

  it('flushes a 413 JSON response cleanly for oversized payloads', async () => {
    const res = await fetch(`http://127.0.0.1:${port}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'a'.repeat(35_000) }),
    });
    expect(res.status).toBe(413);
    const data = await res.json();
    expect(data.error).toMatch(/too large/i);
  });
});
