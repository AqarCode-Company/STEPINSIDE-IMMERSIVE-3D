import express, { type Express } from 'express';
import path from 'node:path';
import { config } from './config.ts';
import { attachAuth, requireSameOrigin, securityHeaders } from './auth/middleware.ts';
import { ensureBootstrapOwner, pruneExpiredSessions } from './auth/service.ts';
import { getRepository } from './data/index.ts';
import { authRouter } from './routes/auth.ts';
import { publicRouter } from './routes/public.ts';
import { crmRouter } from './routes/crm.ts';
import { assetsRouter } from './routes/assets.ts';
import { contentRouter } from './routes/content.ts';
import { analyticsRouter } from './routes/analytics.ts';
import { uploadsRouter } from './routes/uploads.ts';
import { opsRouter } from './routes/ops.ts';
import { integrationsRouter } from './routes/integrations.ts';
import { errorHandler, notFoundApi } from './http/errors.ts';

export interface CreateAppOptions {
  /** Mount Vite middleware for the SPA in development. */
  vite?: boolean;
  /**
   * Serve dist/ and the SPA fallback from Express. Off on Vercel, where the CDN
   * serves the built frontend and only /api reaches the function.
   */
  serveFrontend?: boolean;
}

export async function createApp(options: CreateAppOptions = {}): Promise<Express> {
  await ensureBootstrapOwner();
  await pruneExpiredSessions();
  console.log(`[data] Persistence: ${getRepository().kind}`);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy ? 1 : false);

  app.use(securityHeaders);
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        // Keep the raw body so webhook signatures can be checked against exactly
        // the bytes the store sent.
        (req as unknown as { rawBody?: Buffer }).rawBody = Buffer.from(buf);
      },
    })
  );
  app.use(attachAuth);
  app.use(requireSameOrigin);

  app.use('/api/auth', authRouter);
  app.use('/api', publicRouter);
  app.use('/api', crmRouter);
  app.use('/api', assetsRouter);
  app.use('/api', contentRouter);
  app.use('/api', analyticsRouter);
  app.use('/api', uploadsRouter);
  app.use('/api', opsRouter);
  app.use('/api', integrationsRouter);
  app.use('/api', notFoundApi);

  const serveFrontend = options.serveFrontend ?? true;

  if (options.vite) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else if (serveFrontend) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
