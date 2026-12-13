import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createApp } from './server/app';
import { createGeminiGenerator } from './server/gemini';

// `.env.local` takes precedence over `.env`; real environment variables win over both.
dotenv.config({ path: ['.env.local', '.env'], quiet: true });

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const DEFAULT_MODEL = 'gemini-4-hydrogen';

/** Express `trust proxy` setting: an explicit TRUST_PROXY, or one hop on Cloud Run, else none. */
function resolveTrustProxy(): boolean | number | string {
  const value = process.env.TRUST_PROXY ?? (process.env.K_SERVICE ? '1' : 'false');
  if (value === 'true') return true;
  if (value === 'false') return false;
  return /^\d+$/.test(value) ? Number(value) : value;
}

const apiKey = process.env.GEMINI_API_KEY?.trim();
const app = createApp({
  generateTheme: apiKey
    ? createGeminiGenerator(apiKey, process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL)
    : null,
  isProduction,
  trustProxy: resolveTrustProxy(),
  frameAncestors: process.env.FRAME_ANCESTORS?.split(/\s+/).filter(Boolean),
});

async function attachFrontend(): Promise<void> {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    return;
  }

  const distDir = path.resolve(moduleDir, 'dist');
  app.use(
    express.static(distDir, {
      index: false,
      setHeaders(res, filePath) {
        // Vite fingerprints everything under /assets, so it can be cached indefinitely.
        const hashed = filePath.includes(`${path.sep}assets${path.sep}`);
        res.setHeader(
          'Cache-Control',
          hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'
        );
      },
    })
  );
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

async function startServer(): Promise<void> {
  await attachFrontend();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`ColorStudio BI server running on http://0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`);
    if (!apiKey) {
      console.warn('GEMINI_API_KEY is not set. AI theme generation is disabled.');
    }
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down.`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
