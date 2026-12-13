import express, { type Express } from 'express';
import path from 'node:path';
import { config } from './config.ts';
import { attachAuth, requireSameOrigin, securityHeaders } from './auth/middleware.ts';
import { ensureBootstrapOwner, pruneExpiredSessions } from './auth/service.ts';
import { authRouter } from './routes/auth.ts';
import { publicRouter } from './routes/public.ts';
import { crmRouter } from './routes/crm.ts';
import { assetsRouter } from './routes/assets.ts';
import { contentRouter } from './routes/content.ts';
import { analyticsRouter } from './routes/analytics.ts';
import { errorHandler, notFoundApi } from './http/errors.ts';

export interface CreateAppOptions {
  /** Mount Vite middleware for the SPA in development. */
  vite?: boolean;
}

export async function createApp(options: CreateAppOptions = {}): Promise<Express> {
  await ensureBootstrapOwner();
  pruneExpiredSessions();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy ? 1 : false);

  app.use(securityHeaders);
  app.use(express.json({ limit: '1mb' }));
  app.use(attachAuth);
  app.use(requireSameOrigin);

  app.use('/api/auth', authRouter);
  app.use('/api', publicRouter);
  app.use('/api', crmRouter);
  app.use('/api', assetsRouter);
  app.use('/api', contentRouter);
  app.use('/api', analyticsRouter);
  app.use('/api', notFoundApi);

  if (options.vite) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
