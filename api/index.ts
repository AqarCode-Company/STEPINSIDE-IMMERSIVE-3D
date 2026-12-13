import { createApp } from '../server/app.ts';

/**
 * Vercel serverless entry point. Every /api/* request lands here and is routed
 * by the same Express app used in local development and self-hosted runs, so
 * there is exactly one implementation of the API.
 */
const appPromise = createApp({ vite: false, serveFrontend: false });

export default async function handler(req: any, res: any) {
  const app = await appPromise;
  return app(req, res);
}
