import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';

/**
 * Neon Auth (managed Better Auth) is the identity provider: it owns sign-up,
 * sign-in and the session JWT. This module only verifies that token. Roles and
 * permissions stay in this application's own User table, so an identity from
 * Neon Auth gets exactly the access its matching account row grants.
 */
const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
const issuer = process.env.NEON_AUTH_BASE_URL;

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

export function neonAuthConfigured(): boolean {
  return Boolean(jwksUrl);
}

function getJwks() {
  if (!jwksUrl) throw new Error('NEON_AUTH_JWKS_URL is not configured.');
  if (!jwks) jwks = createRemoteJWKSet(new URL(jwksUrl));
  return jwks;
}

export interface NeonIdentity {
  subject: string;
  email: string;
  emailVerified: boolean;
}

/** Neon Auth signs with its host as the issuer; the configured base URL also carries the db/auth path. */
function allowedIssuers(): string[] {
  if (!issuer) return [];
  const out = [issuer.replace(/\/+$/, '')];
  try {
    out.push(new URL(issuer).origin);
  } catch {
    /* ignore malformed value */
  }
  return out;
}

export async function verifyNeonAuthToken(token: string): Promise<NeonIdentity | null> {
  if (!neonAuthConfigured()) return null;
  try {
    const { payload } = await jwtVerify(token, getJwks(), {
      // Neon Auth signs EdDSA (Ed25519) tokens with a 15 minute lifetime.
      algorithms: ['EdDSA'],
    });
    const issuers = allowedIssuers();
    if (issuers.length > 0 && !issuers.includes(String(payload.iss || ''))) return null;
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : null;
    const subject = typeof payload.sub === 'string' ? payload.sub : null;
    if (!email || !subject) return null;
    // An unverified address proves nothing: anyone could sign up with someone
    // else's email. Only a verified one may map onto an existing account row.
    return {
      subject,
      email,
      emailVerified: (payload as JWTPayload & { emailVerified?: boolean }).emailVerified === true,
    };
  } catch {
    return null;
  }
}
