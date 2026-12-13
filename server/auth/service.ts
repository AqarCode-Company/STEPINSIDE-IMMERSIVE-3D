import { randomUUID } from 'node:crypto';
import { config } from '../config.ts';
import {
  readStore,
  writeStore,
  type SessionRecord,
  type UserRecord,
  type StoreSchema,
} from '../store.ts';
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

export function recordAudit(
  db: StoreSchema,
  entry: {
    actorId?: string;
    actorEmail?: string;
    action: string;
    entity: string;
    entityId?: string;
    ip?: string;
  }
): void {
  db.auditLogs.unshift({ id: `audit-${randomUUID()}`, createdAt: new Date().toISOString(), ...entry });
  if (db.auditLogs.length > 500) db.auditLogs.length = 500;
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
  const db = readStore();
  if (db.users.length > 0) {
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
    db.users.push(owner);
    recordAudit(db, {
      actorEmail: owner.email,
      action: 'auth.bootstrap_owner_created',
      entity: 'user',
      entityId: owner.id,
    });
    writeStore(db);
    console.log(`[auth] Bootstrapped owner account ${owner.email} from environment configuration.`);
    return;
  }

  const token = newToken(24);
  pendingSetupToken = token;
  db.setupTokenHash = hashToken(token);
  db.setupTokenExpiresAt = expiresIn(24 * 3600_000);
  writeStore(db);
  console.log(
    `[auth] No accounts exist yet. Open /admin and enter this one-time setup token to create the owner account: ${token}`
  );
}

export function needsSetup(): boolean {
  return readStore().users.length === 0;
}

function pruneLoginAttempts(db: StoreSchema): void {
  const cutoff = Date.now() - LOGIN_WINDOW_MS;
  db.loginAttempts = db.loginAttempts.filter((entry) => Date.parse(entry.lastAt) > cutoff);
}

function loginBlocked(db: StoreSchema, keys: string[]): boolean {
  pruneLoginAttempts(db);
  return keys.some((key) => {
    const entry = db.loginAttempts.find((item) => item.key === key);
    return Boolean(entry && entry.count >= MAX_LOGIN_FAILURES);
  });
}

function registerLoginFailure(db: StoreSchema, keys: string[]): void {
  const now = new Date().toISOString();
  for (const key of keys) {
    const entry = db.loginAttempts.find((item) => item.key === key);
    if (entry) {
      entry.count += 1;
      entry.lastAt = now;
    } else {
      db.loginAttempts.push({ key, count: 1, firstAt: now, lastAt: now });
    }
  }
}

function clearLoginFailures(db: StoreSchema, keys: string[]): void {
  db.loginAttempts = db.loginAttempts.filter((entry) => !keys.includes(entry.key));
}

export async function login(
  emailRaw: string,
  password: string,
  meta: { ip?: string; userAgent?: string } = {}
): Promise<LoginResult> {
  const email = normalizeEmail(emailRaw);
  // Failures are counted per account: an IP-wide counter would lock out every
  // user behind one office NAT. The per-IP request limiter on the route covers
  // spray attempts across many accounts.
  const keys = [`email:${email}`];
  const db = readStore();

  if (loginBlocked(db, keys)) {
    return { ok: false, status: 429, error: 'Too many sign-in attempts. Try again in a few minutes.' };
  }

  const user = db.users.find((item) => item.email === email);
  const passwordOk = user
    ? await verifyPassword(password, user.passwordHash)
    : await verifyPassword(password, 'scrypt$16384$8$1$AAAA$AAAA');

  if (!user || !passwordOk || !user.isActive) {
    registerLoginFailure(db, keys);
    writeStore(db);
    return { ok: false, status: 401, error: 'Invalid email or password.' };
  }

  clearLoginFailures(db, keys);

  const token = newToken(32);
  const now = new Date().toISOString();
  db.sessions.push({
    id: `sess-${randomUUID()}`,
    userId: user.id,
    tokenHash: hashToken(token),
    createdAt: now,
    expiresAt: expiresIn(config.sessionTtlMs),
    lastSeenAt: now,
    ...(meta.ip ? { ip: meta.ip } : {}),
    ...(meta.userAgent ? { userAgent: meta.userAgent.slice(0, 300) } : {}),
  });
  user.lastLoginAt = now;
  user.updatedAt = now;
  recordAudit(db, {
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.login',
    entity: 'session',
    ...(meta.ip ? { ip: meta.ip } : {}),
  });
  writeStore(db);
  return { ok: true, token, user };
}

export function resolveSession(token: string | undefined): AuthContext | null {
  if (!token) return null;
  const db = readStore();
  const tokenHash = hashToken(token);
  const session = db.sessions.find((item) => item.tokenHash === tokenHash);
  if (!session) return null;
  if (isExpired(session.expiresAt)) {
    db.sessions = db.sessions.filter((item) => item.id !== session.id);
    writeStore(db);
    return null;
  }
  const user = db.users.find((item) => item.id === session.userId);
  if (!user || !user.isActive) return null;

  if (Date.now() - Date.parse(session.lastSeenAt) > SESSION_TOUCH_MS) {
    session.lastSeenAt = new Date().toISOString();
    writeStore(db);
  }
  return { user, session, permissions: permissionsFor(user.role) };
}

export function revokeSession(sessionId: string): void {
  const db = readStore();
  db.sessions = db.sessions.filter((item) => item.id !== sessionId);
  writeStore(db);
}

export function revokeAllSessionsForUser(userId: string, keepSessionId?: string): void {
  const db = readStore();
  db.sessions = db.sessions.filter(
    (item) => item.userId !== userId || (keepSessionId ? item.id === keepSessionId : false)
  );
  writeStore(db);
}

export function pruneExpiredSessions(): void {
  const db = readStore();
  const before = db.sessions.length;
  db.sessions = db.sessions.filter((item) => !isExpired(item.expiresAt));
  if (db.sessions.length !== before) writeStore(db);
}

export async function requestPasswordReset(
  emailRaw: string,
  meta: { ip?: string } = {}
): Promise<{ requested: boolean }> {
  const email = normalizeEmail(emailRaw);
  const db = readStore();
  const user = db.users.find((item) => item.email === email && item.isActive);

  // Always report success so the endpoint cannot be used to enumerate accounts.
  if (!user) return { requested: true };

  const token = newToken(32);
  db.passwordResetTokens = db.passwordResetTokens.filter((item) => item.userId !== user.id);
  db.passwordResetTokens.push({
    id: `reset-${randomUUID()}`,
    userId: user.id,
    tokenHash: hashToken(token),
    createdAt: new Date().toISOString(),
    expiresAt: expiresIn(config.resetTtlMs),
  });
  recordAudit(db, {
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.password_reset_requested',
    entity: 'user',
    entityId: user.id,
    ...(meta.ip ? { ip: meta.ip } : {}),
  });
  writeStore(db);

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
  const db = readStore();
  const tokenHash = hashToken(token);
  const record = db.passwordResetTokens.find((item) => item.tokenHash === tokenHash);
  if (!record || record.usedAt || isExpired(record.expiresAt)) {
    return { ok: false, status: 400, error: 'This reset link is invalid or has expired.' };
  }
  const user = db.users.find((item) => item.id === record.userId);
  if (!user) {
    return { ok: false, status: 400, error: 'This reset link is invalid or has expired.' };
  }

  user.passwordHash = await hashPassword(newPassword);
  user.passwordChangedAt = new Date().toISOString();
  user.updatedAt = user.passwordChangedAt;
  record.usedAt = user.passwordChangedAt;
  db.sessions = db.sessions.filter((item) => item.userId !== user.id);
  clearLoginFailures(db, [`email:${user.email}`]);
  recordAudit(db, {
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.password_reset_completed',
    entity: 'user',
    entityId: user.id,
  });
  writeStore(db);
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

  const db = readStore();
  const user = db.users.find((item) => item.id === userId);
  if (!user) return { ok: false, status: 404, error: 'Account not found.' };
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    return { ok: false, status: 403, error: 'Current password is incorrect.' };
  }

  user.passwordHash = await hashPassword(newPassword);
  user.passwordChangedAt = new Date().toISOString();
  user.updatedAt = user.passwordChangedAt;
  db.sessions = db.sessions.filter(
    (item) => item.userId !== userId || (keepSessionId ? item.id === keepSessionId : false)
  );
  recordAudit(db, {
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.password_changed',
    entity: 'user',
    entityId: user.id,
  });
  writeStore(db);
  return { ok: true };
}

export async function completeSetup(input: {
  token: string;
  email: string;
  fullName: string;
  password: string;
}): Promise<{ ok: true; user: UserRecord } | { ok: false; status: number; error: string }> {
  const db = readStore();
  if (db.users.length > 0) {
    return { ok: false, status: 409, error: 'This console already has an owner account.' };
  }
  const tokenHash = hashToken(input.token || '');
  if (!db.setupTokenHash || db.setupTokenHash !== tokenHash || isExpired(db.setupTokenExpiresAt)) {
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
  db.users.push(owner);
  db.setupTokenHash = undefined;
  db.setupTokenExpiresAt = undefined;
  recordAudit(db, {
    actorId: owner.id,
    actorEmail: owner.email,
    action: 'auth.setup_completed',
    entity: 'user',
    entityId: owner.id,
  });
  writeStore(db);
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

  const db = readStore();
  const email = normalizeEmail(input.email);
  if (db.users.some((item) => item.email === email)) {
    return { ok: false, status: 409, error: 'An account with that email already exists.' };
  }

  const user = createUserRecord({
    email,
    fullName: input.fullName,
    role: input.role,
    passwordHash: await hashPassword(input.password),
  });
  db.users.push(user);
  recordAudit(db, {
    actorId: input.actor.user.id,
    actorEmail: input.actor.user.email,
    action: 'user.created',
    entity: 'user',
    entityId: user.id,
  });
  writeStore(db);
  return { ok: true, user };
}

export async function updateUser(
  userId: string,
  patch: { fullName?: string; role?: unknown; isActive?: boolean },
  actor: AuthContext
): Promise<{ ok: true; user: UserRecord } | { ok: false; status: number; error: string }> {
  const db = readStore();
  const user = db.users.find((item) => item.id === userId);
  if (!user) return { ok: false, status: 404, error: 'Account not found.' };

  if (patch.role !== undefined) {
    if (!isRole(patch.role)) return { ok: false, status: 400, error: 'Choose a valid role.' };
    if (user.id === actor.user.id && patch.role !== 'OWNER') {
      return { ok: false, status: 400, error: 'You cannot remove your own owner role.' };
    }
    user.role = patch.role;
  }
  if (patch.fullName !== undefined) {
    if (patch.fullName.trim().length < 2) return { ok: false, status: 400, error: 'Enter a name.' };
    user.fullName = patch.fullName.trim();
  }
  if (patch.isActive !== undefined) {
    if (!patch.isActive) {
      if (user.id === actor.user.id) {
        return { ok: false, status: 400, error: 'You cannot deactivate your own account.' };
      }
      const activeOwners = db.users.filter((item) => item.role === 'OWNER' && item.isActive);
      if (user.role === 'OWNER' && activeOwners.length <= 1) {
        return { ok: false, status: 400, error: 'At least one active owner must remain.' };
      }
    }
    user.isActive = patch.isActive;
    if (!patch.isActive) {
      db.sessions = db.sessions.filter((item) => item.userId !== user.id);
    }
  }
  user.updatedAt = new Date().toISOString();
  recordAudit(db, {
    actorId: actor.user.id,
    actorEmail: actor.user.email,
    action: 'user.updated',
    entity: 'user',
    entityId: user.id,
  });
  writeStore(db);
  return { ok: true, user };
}

export function listUsers(): UserRecord[] {
  return readStore().users.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function listAudit(limit = 100): StoreSchema['auditLogs'] {
  return readStore().auditLogs.slice(0, limit);
}
