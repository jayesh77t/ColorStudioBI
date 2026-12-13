// @vitest-environment node
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp, type AppOptions } from './app';
import { validAiTheme } from './testFixtures';
import type { ThemeGenerator } from './gemini';

const ENDPOINT = '/api/ai/generate-theme';

function makeApp(generate: ThemeGenerator | null, overrides: Partial<AppOptions> = {}) {
  return createApp({ generateTheme: generate, isProduction: true, ...overrides });
}

const okGenerator = (): ThemeGenerator => vi.fn(async () => JSON.stringify(validAiTheme));

describe('POST /api/ai/generate-theme', () => {
  it('returns a validated theme', async () => {
    const generate = okGenerator();
    const res = await request(makeApp(generate)).post(ENDPOINT).send({ prompt: 'ocean', mode: 'light' });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Ocean Breeze');
    expect(res.body.colors.primary).toBe('#0072B2');
    expect(res.body.colors.dataColors.length).toBeGreaterThanOrEqual(4);
    expect(generate).toHaveBeenCalledWith({ prompt: 'ocean', mode: 'light' }, expect.any(AbortSignal));
  });

  it('answers 400 for invalid input without calling the model', async () => {
    const generate = okGenerator();
    const app = makeApp(generate);
    for (const body of [{}, { prompt: '' }, { prompt: 'x', mode: 'neon' }, { prompt: 'a'.repeat(601) }]) {
      const res = await request(app).post(ENDPOINT).send(body);
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    }
    expect(generate).not.toHaveBeenCalled();
  });

  it('answers 503 when no API key is configured', async () => {
    const res = await request(makeApp(null)).post(ENDPOINT).send({ prompt: 'x' });
    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/GEMINI_API_KEY/);
  });

  it('answers 400 JSON for malformed request bodies', async () => {
    const res = await request(makeApp(okGenerator()))
      .post(ENDPOINT)
      .set('Content-Type', 'application/json')
      .send('{"prompt": ');
    expect(res.status).toBe(400);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.text).not.toMatch(/SyntaxError|at /);
  });

  it('answers 413 for oversized bodies', async () => {
    const res = await request(makeApp(okGenerator()))
      .post(ENDPOINT)
      .send({ prompt: 'x'.repeat(20_000) });
    expect(res.status).toBe(413);
  });

  it('answers 502 when the model returns unusable output', async () => {
    const cases = ['', 'not json', JSON.stringify({ ...validAiTheme, primary: 'nope' })];
    for (const text of cases) {
      const res = await request(makeApp(async () => text)).post(ENDPOINT).send({ prompt: 'x' });
      expect(res.status).toBe(502);
    }
  });

  it('hides internal error details from clients', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(
      makeApp(async () => {
        throw new Error('secret key AIza-123 rejected by upstream');
      })
    )
      .post(ENDPOINT)
      .send({ prompt: 'x' });

    expect(res.status).toBe(502);
    expect(JSON.stringify(res.body)).not.toMatch(/AIza|secret/);
    expect(error).toHaveBeenCalled();
  });

  it('maps upstream 429 to 429', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(
      makeApp(async () => {
        throw Object.assign(new Error('quota'), { status: 429 });
      })
    )
      .post(ENDPOINT)
      .send({ prompt: 'x' });
    expect(res.status).toBe(429);
  });

  it('answers 504 and aborts the model call when it takes too long', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let received: AbortSignal | undefined;
    const slow: ThemeGenerator = (_req, signal) =>
      new Promise((_resolve, reject) => {
        received = signal;
        signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
      });

    const res = await request(makeApp(slow, { aiTimeoutMs: 30 })).post(ENDPOINT).send({ prompt: 'x' });
    expect(res.status).toBe(504);
    expect(received?.aborted).toBe(true);
  });

  it('rate limits repeated requests per client', async () => {
    const app = makeApp(okGenerator(), { rateLimit: { windowMs: 60_000, limit: 3 } });
    const statuses: number[] = [];
    for (let i = 0; i < 5; i++) {
      statuses.push((await request(app).post(ENDPOINT).send({ prompt: 'x' })).status);
    }
    expect(statuses).toEqual([200, 200, 200, 429, 429]);
  });
});

describe('server hardening', () => {
  it('sends security headers and a strict CSP in production', async () => {
    const res = await request(makeApp(null)).post('/api/nothing');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['permissions-policy']).toContain('camera=()');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');

    const csp = res.headers['content-security-policy'];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe/);
  });

  it('allows configured embedding hosts instead of using X-Frame-Options', async () => {
    const res = await request(makeApp(null, { frameAncestors: ['https://ai.studio'] })).post('/api/nothing');
    expect(res.headers['content-security-policy']).toContain("frame-ancestors 'self' https://ai.studio");
    expect(res.headers['x-frame-options']).toBeUndefined();
  });

  it('does not set a CSP in development so Vite HMR keeps working', async () => {
    const res = await request(makeApp(null, { isProduction: false })).post('/api/nothing');
    expect(res.headers['content-security-policy']).toBeUndefined();
  });

  it('returns JSON 404 for unknown API routes', async () => {
    const res = await request(makeApp(null)).get('/api/unknown');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found.' });
  });
});
