import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { config, useSecureCookies } from '../config.ts';
import { resolveSession, type AuthContext } from './service.ts';
import { verifyNeonAuthToken } from './neon-auth.ts';
import { getRepository } from '../data/index.ts';
import { permissionsFor } from './rbac.ts';
import { hasPermission, type Permission } from './rbac.ts';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
      requestId?: string;
    }
  }
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    out[name] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  const requestId = req.headers['x-request-id'];
  const id = typeof requestId === 'string' && requestId.length > 0 ? requestId : randomUUID();
  req.requestId = id;
  res.setHeader('X-Request-Id', id);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (useSecureCookies()) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

export async function attachAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[config.sessionCookieName];
  try {
    const auth = await resolveSession(token);
    if (auth) {
      req.auth = auth;
      next();
      return;
    }

    // No console session: accept a Neon Auth bearer token, but only as identity.
    // The account row in this database still decides the role and permissions.
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      const identity = await verifyNeonAuthToken(header.slice(7).trim());
      if (identity) {
        const user = identity.emailVerified
          ? await getRepository().findUserByEmail(identity.email)
          : null;
        if (user && user.isActive) {
          req.auth = {
            user,
            session: {
              id: `neon-auth:${identity.subject}`,
              userId: user.id,
              tokenHash: '',
              createdAt: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
              lastSeenAt: new Date().toISOString(),
            },
            permissions: permissionsFor(user.role),
          };
        }
      }
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.auth) {
    res.status(401).json({ error: 'Authentication required.', code: 'unauthenticated' });
    return;
  }
  next();
}

export function requirePermission(permission: Permission) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.', code: 'unauthenticated' });
      return;
    }
    if (!hasPermission(req.auth.user.role, permission)) {
      res.status(403).json({
        error: `Your role (${req.auth.user.role}) is not allowed to perform this action.`,
        code: 'forbidden',
        requiredPermission: permission,
      });
      return;
    }
    next();
  };
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Cookie-authenticated mutations must come from our own origin. Browsers send
 * Origin (or at least Referer) on cross-site writes, so a mismatch is a CSRF
 * attempt; non-browser clients send neither and are not CSRF-able.
 */
export function requireSameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const expectedHosts = new Set<string>();
  if (req.headers.host) expectedHosts.add(req.headers.host.toLowerCase());
  if (config.appUrl) {
    try {
      expectedHosts.add(new URL(config.appUrl).host.toLowerCase());
    } catch {
      /* ignore malformed APP_URL */
    }
  }

  const check = (value: string | undefined): boolean => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return expectedHosts.has(url.host.toLowerCase());
    } catch {
      return false;
    }
  };

  if (!check(origin) || !check(referer)) {
    res.status(403).json({ error: 'Cross-origin request blocked.', code: 'bad_origin' });
    return;
  }
  next();
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(config.sessionCookieName, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: useSecureCookies(),
    path: '/',
    maxAge: config.sessionTtlMs,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(config.sessionCookieName, {
    httpOnly: true,
    sameSite: 'strict',
    secure: useSecureCookies(),
    path: '/',
  });
}

export function clientIp(req: Request): string | undefined {
  const ip = req.ip || req.socket?.remoteAddress;
  return ip ? ip.replace(/^::ffff:/, '') : undefined;
}
