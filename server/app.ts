import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { parseGenerateRequest, validateAiTheme } from './aiTheme';
import type { ThemeGenerator } from './gemini';

export interface AppOptions {
  /** Null when no API key is configured; the endpoint then answers 503. */
  generateTheme: ThemeGenerator | null;
  isProduction: boolean;
  /** Value for Express `trust proxy`. Must match the number of proxies in front of the app. */
  trustProxy?: boolean | number | string;
  /** Extra `frame-ancestors` sources (e.g. an embedding host). Defaults to same-origin only. */
  frameAncestors?: string[];
  /** Rate limit for the AI endpoint. */
  rateLimit?: { windowMs: number; limit: number };
  /** Maximum time to wait for the model before answering 504. */
  aiTimeoutMs?: number;
}

const DEFAULT_RATE_LIMIT = { windowMs: 60_000, limit: 10 };
const DEFAULT_AI_TIMEOUT_MS = 25_000;

function isAbortError(err: unknown): boolean {
  return err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError');
}

function getStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const status = (err as { status: unknown }).status;
    return typeof status === 'number' ? status : undefined;
  }
  return undefined;
}

/**
 * Builds the API application: security headers, JSON body parsing, the AI endpoint and
 * error handling. Static hosting / Vite middleware is attached by `server.ts`.
 */
export function createApp(options: AppOptions): Express {
  const { generateTheme, isProduction } = options;
  const aiTimeoutMs = options.aiTimeoutMs ?? DEFAULT_AI_TIMEOUT_MS;
  const limits = options.rateLimit ?? DEFAULT_RATE_LIMIT;
  const frameAncestors = ["'self'", ...(options.frameAncestors ?? [])];

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', options.trustProxy ?? false);

  app.use(
    helmet({
      // Vite's dev server injects inline scripts and uses websockets, so the CSP only applies
      // to the production bundle. The dev preview may also be embedded by a host page.
      contentSecurityPolicy: isProduction
        ? {
            useDefaults: false,
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              // React sets inline style attributes; <style> elements stay restricted.
              styleSrc: ["'self'", 'https://fonts.googleapis.com'],
              styleSrcAttr: ["'unsafe-inline'"],
              fontSrc: ["'self'", 'https://fonts.gstatic.com'],
              imgSrc: ["'self'", 'data:', 'blob:'],
              connectSrc: ["'self'"],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              formAction: ["'self'"],
              frameAncestors,
            },
          }
        : false,
      frameguard: isProduction && frameAncestors.length === 1 ? { action: 'sameorigin' } : false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  const aiLimiter = rateLimit({
    windowMs: limits.windowMs,
    limit: limits.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many theme requests. Please wait a minute and try again.' },
  });

  const handleGenerateTheme = async (req: Request, res: Response): Promise<void> => {
    const parsedRequest = parseGenerateRequest(req.body);
    if (!parsedRequest.ok) {
      res.status(400).json({ error: parsedRequest.error });
      return;
    }

    if (!generateTheme) {
      res.status(503).json({
        error:
          'AI theme generation is not configured. Set GEMINI_API_KEY (Settings > Secrets in AI Studio, or .env.local locally).',
      });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), aiTimeoutMs);
    // Stop paying for the model call if the browser gives up first.
    const onClientClose = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.on('close', onClientClose);

    try {
      const rawText = await generateTheme(parsedRequest.value, controller.signal);
      if (!rawText) {
        res.status(502).json({ error: 'The AI model returned an empty response. Please try again.' });
        return;
      }
      const validated = validateAiTheme(rawText);
      if (!validated.ok) {
        res.status(502).json({ error: validated.error });
        return;
      }
      res.json(validated.value);
    } catch (err) {
      if (res.headersSent) return;
      // Details stay in the server log; clients get a stable, generic message.
      console.error('[ai] theme generation failed:', err instanceof Error ? err.message : err);
      if (isAbortError(err) || controller.signal.aborted) {
        res.status(504).json({ error: 'The AI model took too long to respond. Please try again.' });
      } else if (getStatus(err) === 429) {
        res.status(429).json({ error: 'The AI service is busy right now. Please try again shortly.' });
      } else {
        res.status(502).json({ error: 'Failed to generate an AI theme. Please try again.' });
      }
    } finally {
      clearTimeout(timeout);
      res.off('close', onClientClose);
    }
  };

  // Express 4 does not catch rejected promises, so forward them to the error middleware.
  app.post('/api/ai/generate-theme', aiLimiter, (req, res, next) => {
    handleGenerateTheme(req, res).catch(next);
  });

  // Unknown API routes must not fall through to the SPA fallback.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const status = getStatus(err) ?? 500;
    if (status === 413) {
      res.status(413).json({ error: 'Request is too large.' });
    } else if (status >= 400 && status < 500) {
      res.status(400).json({ error: 'Invalid request.' });
    } else {
      console.error('[server] unhandled error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  return app;
}
