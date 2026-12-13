import { Router } from 'express';
import { z } from 'zod';
import {
  changePassword,
  completeSetup,
  createUser,
  getSetupToken,
  listAudit,
  listUsers,
  login,
  needsSetup,
  publicUser,
  requestPasswordReset,
  resetPassword,
  revokeSession,
  updateUser,
} from '../auth/service.ts';
import {
  clearSessionCookie,
  clientIp,
  requireAuth,
  requirePermission,
  setSessionCookie,
} from '../auth/middleware.ts';
import { rateLimit } from '../rate-limit.ts';

const LoginSchema = z.object({
  email: z.string().min(3).max(180),
  password: z.string().min(1).max(200),
});

const ForgotSchema = z.object({ email: z.string().min(3).max(180) });

const ResetSchema = z.object({
  token: z.string().min(10).max(400),
  password: z.string().min(8).max(200),
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(200),
});

const SetupSchema = z.object({
  token: z.string().min(10).max(400),
  email: z.string().min(3).max(180),
  fullName: z.string().min(2).max(120),
  password: z.string().min(8).max(200),
});

const CreateUserSchema = z.object({
  email: z.string().min(3).max(180),
  fullName: z.string().min(2).max(120),
  role: z.string().min(2).max(30),
  password: z.string().min(8).max(200),
});

const UpdateUserSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  role: z.string().min(2).max(30).optional(),
  isActive: z.boolean().optional(),
});

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 60,
  key: (req) => `login:${req.ip || 'unknown'}`,
});
const forgotLimiter = rateLimit({ windowMs: 15 * 60_000, max: 5 });

authRouter.get('/setup-status', async (_req, res) => {
  res.json({ needsSetup: await needsSetup() });
});

authRouter.post('/setup', loginLimiter, async (req, res) => {
  const parsed = SetupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter the setup token, your name, email and a password.' });
    return;
  }
  const result = await completeSetup(parsed.data);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  const loginResult = await login(result.user.email, parsed.data.password, {
    ...(clientIp(req) ? { ip: clientIp(req) as string } : {}),
    ...(req.headers['user-agent'] ? { userAgent: String(req.headers['user-agent']) } : {}),
  });
  if (loginResult.ok) setSessionCookie(res, loginResult.token);
  res.status(201).json({ user: publicUser(result.user) });
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter your email and password.' });
    return;
  }
  const result = await login(parsed.data.email, parsed.data.password, {
    ...(clientIp(req) ? { ip: clientIp(req) as string } : {}),
    ...(req.headers['user-agent'] ? { userAgent: String(req.headers['user-agent']) } : {}),
  });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  setSessionCookie(res, result.token);
  res.json({ user: publicUser(result.user) });
});

authRouter.post('/logout', async (req, res) => {
  if (req.auth) await revokeSession(req.auth.session.id);
  clearSessionCookie(res);
  res.json({ ok: true });
});

authRouter.get('/me', async (req, res) => {
  if (!req.auth) {
    res.json({ authenticated: false, user: null, needsSetup: await needsSetup() });
    return;
  }
  res.json({ authenticated: true, user: publicUser(req.auth.user) });
});

authRouter.post('/password/forgot', forgotLimiter, async (req, res) => {
  const parsed = ForgotSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter the email address on your account.' });
    return;
  }
  await requestPasswordReset(parsed.data.email, {
    ...(clientIp(req) ? { ip: clientIp(req) as string } : {}),
  });
  res.json({ ok: true });
});

authRouter.post('/password/reset', loginLimiter, async (req, res) => {
  const parsed = ResetSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter the reset token from your email and a new password.' });
    return;
  }
  const result = await resetPassword(parsed.data.token, parsed.data.password);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

authRouter.post('/password/change', requireAuth, async (req, res) => {
  const parsed = ChangePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter your current password and a new password.' });
    return;
  }
  if (!req.auth) return;
  const result = await changePassword(
    req.auth.user.id,
    parsed.data.currentPassword,
    parsed.data.newPassword,
    req.auth.session.id
  );
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

authRouter.get('/users', requirePermission('users:manage'), async (_req, res) => {
  res.json({ users: (await listUsers()).map(publicUser) });
});

authRouter.post('/users', requirePermission('users:manage'), async (req, res) => {
  const parsed = CreateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a name, email, role and temporary password.' });
    return;
  }
  if (!req.auth) return;
  const result = await createUser({ ...parsed.data, actor: req.auth });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json({ user: publicUser(result.user) });
});

authRouter.patch('/users/:id', requirePermission('users:manage'), async (req, res) => {
  const parsed = UpdateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid account update.' });
    return;
  }
  if (!req.auth) return;
  const result = await updateUser(req.params.id, parsed.data, req.auth);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ user: publicUser(result.user) });
});

authRouter.get('/audit', requirePermission('audit:read'), async (_req, res) => {
  res.json({ entries: await listAudit(100) });
});

/** Exposed for the setup screen only: whether a token exists, never the token itself. */
authRouter.get('/setup-token-available', (_req, res) => {
  res.json({ available: getSetupToken() !== null });
});
