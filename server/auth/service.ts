import { randomUUID } from 'node:crypto';
import { config } from '../config.ts';
import { getRepository } from '../data/index.ts';
import type { SessionRecord, UserRecord } from '../store.ts';
import { hashPassword, passwordIssues, verifyPassword } from './passwords.ts';
import { expiresIn, hashToken, isExpired, newToken } from './tokens.ts';
import { isRole, permissionsFor, type Permission, type Role } from './rbac.ts';
import { sendMail } from '../mailer.ts';

export interface AuthContext {
  user: UserRecord;
  session: SessionRecord;
  permissions: Permission[];
}

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  permissions: Permission[];
}

export type LoginResult =
  | { ok: true; token: string; user: UserRecord }
  | { ok: false; status: number; error: string };

const MAX_LOGIN_FAILURES = 5;
const LOGIN_WINDOW_MS = 15 * 60_000;
const SESSION_TOUCH_MS = 5 * 60_000;
const SETUP_TOKEN_KEY = 'auth.setup';

let pendingSetupToken: string | null = null;

/** Plaintext first-run setup token, available only in this process (and logged once). */
export function getSetupToken(): string | null {
  return pendingSetupToken;
}

export function publicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    ...(user.lastLoginAt ? { lastLoginAt: user.lastLoginAt } : {}),
    permissions: permissionsFor(user.role),
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function createUserRecord(input: {
  email: string;
  fullName: string;
  role: Role;
  passwordHash: string;
}): UserRecord {
  const now = new Date().toISOString();
  return {
    id: `user-${randomUUID()}`,
    email: normalizeEmail(input.email),
    fullName: input.fullName.trim(),
    passwordHash: input.passwordHash,
    role: input.role,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    passwordChangedAt: now,
  };
}

export async function ensureBootstrapOwner(): Promise<void> {
  const repo = getRepository();
  await repo.init();
  if ((await repo.countUsers()) > 0) {
    pendingSetupToken = null;
    return;
  }

  if (config.bootstrapOwnerEmail && config.bootstrapOwnerPassword) {
    const issues = passwordIssues(config.bootstrapOwnerPassword);
    if (issues.length > 0) {
      throw new Error(
        `BOOTSTRAP_OWNER_PASSWORD does not meet the password policy: ${issues.join(' ')}`
      );
    }
    const owner = createUserRecord({
      email: config.bootstrapOwnerEmail,
      fullName: config.bootstrapOwnerName,
      role: 'OWNER',
      passwordHash: await hashPassword(config.bootstrapOwnerPassword),
    });
    await repo.createUser(owner);
    await repo.addAudit({
      actorEmail: owner.email,
      action: 'auth.bootstrap_owner_created',
      entity: 'user',
      entityId: owner.id,
    });
    console.log(`[auth] Bootstrapped owner account ${owner.email} from environment configuration.`);
    return;
  }

  const token = newToken(24);
  pendingSetupToken = token;
  await repo.setSetting(SETUP_TOKEN_KEY, {
    hash: hashToken(token),
    expiresAt: expiresIn(24 * 3600_000),
  });
  console.log(
    `[auth] No accounts exist yet. Open /admin and enter this one-time setup token to create the owner account: ${token}`
  );
}

export async function needsSetup(): Promise<boolean> {
  return (await getRepository().countUsers()) === 0;
}

export async function login(
  emailRaw: string,
  password: string,
  meta: { ip?: string; userAgent?: string } = {}
): Promise<LoginResult> {
  const repo = getRepository();
  const email = normalizeEmail(emailRaw);
  // Failures are counted per account: an IP-wide counter would lock out every
  // user behind one office NAT. The per-IP request limiter on the route covers
  // spray attempts across many accounts.
  const keys = [`email:${email}`];

  await repo.pruneLoginAttempts(new Date(Date.now() - LOGIN_WINDOW_MS).toISOString());
  for (const key of keys) {
    const attempt = await repo.getLoginAttempt(key);
    if (attempt && attempt.count >= MAX_LOGIN_FAILURES) {
      return { ok: false, status: 429, error: 'Too many sign-in attempts. Try again in a few minutes.' };
    }
  }

  const user = await repo.findUserByEmail(email);
  const passwordOk = user
    ? await verifyPassword(password, user.passwordHash)
    : await verifyPassword(password, 'scrypt$16384$8$1$AAAA$AAAA');

  if (!user || !passwordOk || !user.isActive) {
    const now = new Date().toISOString();
    const existing = await repo.getLoginAttempt(keys[0]);
    await repo.saveLoginAttempt({
      key: keys[0],
      count: (existing?.count ?? 0) + 1,
      firstAt: existing?.firstAt ?? now,
      lastAt: now,
    });
    return { ok: false, status: 401, error: 'Invalid email or password.' };
  }

  await repo.deleteLoginAttempts(keys);

  const token = newToken(32);
  const now = new Date().toISOString();
  await repo.createSession({
    id: `sess-${randomUUID()}`,
    userId: user.id,
    tokenHash: hashToken(token),
    createdAt: now,
    expiresAt: expiresIn(config.sessionTtlMs),
    lastSeenAt: now,
    ...(meta.ip ? { ip: meta.ip } : {}),
    ...(meta.userAgent ? { userAgent: meta.userAgent.slice(0, 300) } : {}),
  });
  await repo.updateUser(user.id, { lastLoginAt: now });
  await repo.addAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.login',
    entity: 'session',
    ...(meta.ip ? { ip: meta.ip } : {}),
  });
  return { ok: true, token, user };
}

export async function resolveSession(token: string | undefined): Promise<AuthContext | null> {
  if (!token) return null;
  const repo = getRepository();
  const session = await repo.findSessionByTokenHash(hashToken(token));
  if (!session) return null;
  if (isExpired(session.expiresAt)) {
    await repo.deleteSession(session.id);
    return null;
  }
  const user = await repo.findUserById(session.userId);
  if (!user || !user.isActive) return null;

  if (Date.now() - Date.parse(session.lastSeenAt) > SESSION_TOUCH_MS) {
    const now = new Date().toISOString();
    session.lastSeenAt = now;
    await repo.touchSession(session.id, now);
  }
  return { user, session, permissions: permissionsFor(user.role) };
}

export async function revokeSession(sessionId: string): Promise<void> {
  await getRepository().deleteSession(sessionId);
}

export async function pruneExpiredSessions(): Promise<void> {
  await getRepository().pruneSessions();
}

export async function requestPasswordReset(
  emailRaw: string,
  meta: { ip?: string } = {}
): Promise<{ requested: boolean }> {
  const repo = getRepository();
  const email = normalizeEmail(emailRaw);
  const user = await repo.findUserByEmail(email);

  // Always report success so the endpoint cannot be used to enumerate accounts.
  if (!user || !user.isActive) return { requested: true };

  const token = newToken(32);
  const now = new Date().toISOString();
  await repo.createPasswordReset({
    id: `reset-${randomUUID()}`,
    userId: user.id,
    tokenHash: hashToken(token),
    createdAt: now,
    expiresAt: expiresIn(config.resetTtlMs),
  });
  await repo.addAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.password_reset_requested',
    entity: 'user',
    entityId: user.id,
    ...(meta.ip ? { ip: meta.ip } : {}),
  });

  const base = config.appUrl || 'http://localhost:3000';
  const link = `${base}/admin?reset=${token}`;
  await sendMail({
    to: user.email,
    subject: 'Reset your StepInside console password',
    text: [
      `Hello ${user.fullName},`,
      '',
      'Use the link below to set a new password for the StepInside operations console.',
      `It expires in ${Math.round(config.resetTtlMs / 60_000)} minutes and can be used once.`,
      '',
      link,
      '',
      'If you did not ask for this, ignore the message: your current password still works.',
    ].join('\n'),
  });
  return { requested: true };
}

export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const issues = passwordIssues(newPassword);
  if (issues.length > 0) {
    return { ok: false, status: 400, error: issues.join(' ') };
  }
  const repo = getRepository();
  const record = await repo.findPasswordResetByTokenHash(hashToken(token));
  if (!record || record.usedAt || isExpired(record.expiresAt)) {
    return { ok: false, status: 400, error: 'This reset link is invalid or has expired.' };
  }
  const user = await repo.findUserById(record.userId);
  if (!user) {
    return { ok: false, status: 400, error: 'This reset link is invalid or has expired.' };
  }

  const now = new Date().toISOString();
  await repo.updateUser(user.id, { passwordHash: await hashPassword(newPassword), passwordChangedAt: now });
  await repo.markPasswordResetUsed(record.id, now);
  await repo.deleteSessionsForUser(user.id);
  await repo.deleteLoginAttempts([`email:${user.email}`]);
  await repo.addAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.password_reset_completed',
    entity: 'user',
    entityId: user.id,
  });
  return { ok: true };
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  keepSessionId?: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const issues = passwordIssues(newPassword);
  if (issues.length > 0) return { ok: false, status: 400, error: issues.join(' ') };

  const repo = getRepository();
  const user = await repo.findUserById(userId);
  if (!user) return { ok: false, status: 404, error: 'Account not found.' };
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    return { ok: false, status: 403, error: 'Current password is incorrect.' };
  }

  await repo.updateUser(user.id, {
    passwordHash: await hashPassword(newPassword),
    passwordChangedAt: new Date().toISOString(),
  });
  await repo.deleteSessionsForUser(user.id, keepSessionId);
  await repo.addAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.password_changed',
    entity: 'user',
    entityId: user.id,
  });
  return { ok: true };
}

export async function completeSetup(input: {
  token: string;
  email: string;
  fullName: string;
  password: string;
}): Promise<{ ok: true; user: UserRecord } | { ok: false; status: number; error: string }> {
  const repo = getRepository();
  if ((await repo.countUsers()) > 0) {
    return { ok: false, status: 409, error: 'This console already has an owner account.' };
  }
  const stored = await repo.getSetting<{ hash: string; expiresAt: string }>(SETUP_TOKEN_KEY);
  const tokenHash = hashToken(input.token || '');
  if (!stored || stored.hash !== tokenHash || isExpired(stored.expiresAt)) {
    return { ok: false, status: 403, error: 'That setup token is not valid.' };
  }
  if (!isValidEmail(input.email)) {
    return { ok: false, status: 400, error: 'Enter a valid email address.' };
  }
  if (input.fullName.trim().length < 2) {
    return { ok: false, status: 400, error: 'Enter your name.' };
  }
  const issues = passwordIssues(input.password);
  if (issues.length > 0) return { ok: false, status: 400, error: issues.join(' ') };

  const owner = createUserRecord({
    email: input.email,
    fullName: input.fullName,
    role: 'OWNER',
    passwordHash: await hashPassword(input.password),
  });
  await repo.createUser(owner);
  await repo.setSetting(SETUP_TOKEN_KEY, null);
  await repo.addAudit({
    actorId: owner.id,
    actorEmail: owner.email,
    action: 'auth.setup_completed',
    entity: 'user',
    entityId: owner.id,
  });
  pendingSetupToken = null;
  return { ok: true, user: owner };
}

export async function createUser(input: {
  email: string;
  fullName: string;
  role: unknown;
  password: string;
  actor: AuthContext;
}): Promise<{ ok: true; user: UserRecord } | { ok: false; status: number; error: string }> {
  if (!isValidEmail(input.email)) return { ok: false, status: 400, error: 'Enter a valid email address.' };
  if (input.fullName.trim().length < 2) return { ok: false, status: 400, error: 'Enter a name.' };
  if (!isRole(input.role)) return { ok: false, status: 400, error: 'Choose a valid role.' };
  const issues = passwordIssues(input.password);
  if (issues.length > 0) return { ok: false, status: 400, error: issues.join(' ') };

  const repo = getRepository();
  const email = normalizeEmail(input.email);
  if (await repo.findUserByEmail(email)) {
    return { ok: false, status: 409, error: 'An account with that email already exists.' };
  }

  const user = createUserRecord({
    email,
    fullName: input.fullName,
    role: input.role,
    passwordHash: await hashPassword(input.password),
  });
  await repo.createUser(user);
  await repo.addAudit({
    actorId: input.actor.user.id,
    actorEmail: input.actor.user.email,
    action: 'user.created',
    entity: 'user',
    entityId: user.id,
  });
  return { ok: true, user };
}

export async function updateUser(
  userId: string,
  patch: { fullName?: string; role?: unknown; isActive?: boolean },
  actor: AuthContext
): Promise<{ ok: true; user: UserRecord } | { ok: false; status: number; error: string }> {
  const repo = getRepository();
  const user = await repo.findUserById(userId);
  if (!user) return { ok: false, status: 404, error: 'Account not found.' };

  const next: Partial<UserRecord> = {};
  if (patch.role !== undefined) {
    if (!isRole(patch.role)) return { ok: false, status: 400, error: 'Choose a valid role.' };
    if (user.id === actor.user.id && patch.role !== 'OWNER') {
      return { ok: false, status: 400, error: 'You cannot remove your own owner role.' };
    }
    next.role = patch.role;
  }
  if (patch.fullName !== undefined) {
    if (patch.fullName.trim().length < 2) return { ok: false, status: 400, error: 'Enter a name.' };
    next.fullName = patch.fullName.trim();
  }
  if (patch.isActive !== undefined) {
    if (!patch.isActive) {
      if (user.id === actor.user.id) {
        return { ok: false, status: 400, error: 'You cannot deactivate your own account.' };
      }
      if (user.role === 'OWNER') {
        const owners = (await repo.listUsers()).filter((item) => item.role === 'OWNER' && item.isActive);
        if (owners.length <= 1) {
          return { ok: false, status: 400, error: 'At least one active owner must remain.' };
        }
      }
    }
    next.isActive = patch.isActive;
    if (!patch.isActive) await repo.deleteSessionsForUser(user.id);
  }
  const updated = await repo.updateUser(user.id, next);
  await repo.addAudit({
    actorId: actor.user.id,
    actorEmail: actor.user.email,
    action: 'user.updated',
    entity: 'user',
    entityId: user.id,
  });
  return { ok: true, user: updated };
}

export async function listUsers(): Promise<UserRecord[]> {
  return getRepository().listUsers();
}

export async function listAudit(limit = 100) {
  return getRepository().listAudit(limit);
}
