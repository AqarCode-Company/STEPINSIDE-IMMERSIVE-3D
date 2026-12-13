import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.ts';

export function notFoundApi(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Not found.' });
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = req.requestId || 'unknown';
  const message = error instanceof Error ? error.message : 'Unexpected error';
  console.error(`[api] ${req.method} ${req.originalUrl} failed (request ${requestId}):`, message);

  if (res.headersSent) return;
  res.status(500).json({
    error: config.isProduction ? 'Something went wrong. Please try again.' : message,
    requestId,
  });
}
