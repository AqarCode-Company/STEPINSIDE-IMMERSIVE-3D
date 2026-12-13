import { createHash, randomBytes } from 'node:crypto';

export function newToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function expiresIn(ms: number): string {
  return new Date(Date.now() + ms).toISOString();
}

export function isExpired(iso: string | undefined): boolean {
  if (!iso) return true;
  const at = Date.parse(iso);
  return Number.isNaN(at) || at <= Date.now();
}
