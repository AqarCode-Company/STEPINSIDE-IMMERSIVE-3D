/**
 * End-to-end API checks for the authentication, RBAC and public/protected split.
 * Runs against a real Express server on an ephemeral port with a throwaway data
 * directory, so it never touches the tracked store.
 *
 *   bun run test
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const dataDir = mkdtempSync(path.join(tmpdir(), 'stepinside-test-'));
process.env.NODE_ENV = 'test';
// The suite always exercises the JSON repository so it never touches a real
// database, even when .env.local points at one.
delete process.env.DATABASE_URL;
process.env.STEPINSIDE_DATA_DIR = dataDir;
process.env.APP_URL = '';
process.env.BOOTSTRAP_OWNER_EMAIL = '';
process.env.BOOTSTRAP_OWNER_PASSWORD = '';

const { createApp } = await import('../server/app.ts');
const { getSetupToken } = await import('../server/auth/service.ts');
const { getOutbox, clearOutbox } = await import('../server/mailer.ts');

const app = await createApp();
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const address = server.address();
if (!address || typeof address === 'string') throw new Error('server did not bind');
const base = `http://127.0.0.1:${address.port}`;

let passed = 0;
const failures: string[] = [];

function check(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures.push(`${name}: ${(error as Error).message}`);
    console.log(`  FAIL ${name} -> ${(error as Error).message}`);
  }
}

interface ApiResponse {
  status: number;
  json: any;
  cookie?: string;
  setCookie: string[];
  text: string;
}

async function api(
  method: string,
  route: string,
  options: { body?: unknown; cookie?: string; origin?: string; headers?: Record<string, string> } = {}
): Promise<ApiResponse> {
  const headers: Record<string, string> = { ...(options.headers || {}) };
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.cookie) headers.cookie = options.cookie;
  if (options.origin) headers.origin = options.origin;
  const res = await fetch(base + route, {
    method,
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  const setCookie =
    typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : [res.headers.get('set-cookie') || ''].filter(Boolean);
  const sessionEntry = setCookie.find((entry) => entry.startsWith('si_sid='));
  const cookie = sessionEntry ? sessionEntry.split(';')[0] : undefined;
  return { status: res.status, json, cookie, setCookie, text };
}

const leadPayload = {
  name: 'Test Buyer',
  email: 'buyer@example.com',
  phone: '+201000000000',
  company: 'Test Co',
  country: 'Egypt',
  industry: 'Furniture',
  inquiryType: 'Project',
  serviceOfInterest: 'AR for E-Commerce',
  budgetRange: '10k-25k',
  timeline: 'Q1',
  projectDescription: 'We need a 3D viewer and AR placement for our furniture catalogue.',
  consent: true,
};

try {
  console.log('public surface');

  const health = await api('GET', '/api/health');
  check('health endpoint is public', () => assert.equal(health.status, 200));

  const bootstrap = await api('GET', '/api/bootstrap');
  check('bootstrap is public', () => assert.equal(bootstrap.status, 200));
  check('bootstrap carries no CRM records', () => {
    assert.equal(bootstrap.json.leads, undefined);
    assert.equal(bootstrap.json.projects, undefined);
    assert.equal(bootstrap.json.quotations, undefined);
  });

  const anonLeads = await api('GET', '/api/leads');
  check('leads require authentication', () => assert.equal(anonLeads.status, 401));
  const anonSummary = await api('GET', '/api/analytics/summary');
  check('analytics summary requires authentication', () => assert.equal(anonSummary.status, 401));
  const anonProjects = await api('GET', '/api/projects');
  check('projects require authentication', () => assert.equal(anonProjects.status, 401));
  const anonCms = await api('PATCH', '/api/cms', { body: { announcementVisible: false } });
  check('cms mutation requires authentication', () => assert.equal(anonCms.status, 401));

  const leadPost = await api('POST', '/api/leads', { body: leadPayload });
  check('public lead form still works', () => assert.equal(leadPost.status, 201));
  check('lead response hides the stored record', () => assert.equal(leadPost.json.lead.email, undefined));

  console.log('first-run setup');

  const status = await api('GET', '/api/auth/setup-status');
  check('fresh install reports setup needed', () => assert.equal(status.json.needsSetup, true));

  const badSetup = await api('POST', '/api/auth/setup', {
    body: { token: 'not-the-token', email: 'owner@example.com', fullName: 'Owner', password: 'OwnerPass12345' },
  });
  check('setup rejects a wrong token', () => assert.equal(badSetup.status, 403));

  const setupToken = getSetupToken();
  check('setup token exists in memory', () => assert.ok(setupToken && setupToken.length > 10));

  const setup = await api('POST', '/api/auth/setup', {
    body: { token: setupToken, email: 'owner@example.com', fullName: 'Mostafa Said', password: 'OwnerPass12345' },
  });
  check('setup creates the owner', () => assert.equal(setup.status, 201));
  check('setup returns an owner role', () => assert.equal(setup.json.user.role, 'OWNER'));
  check('setup signs the owner in', () => assert.ok(setup.cookie));
  const ownerCookie = setup.cookie as string;

  check('session cookie is HttpOnly and SameSite=Strict', () => {
    const entry = setup.setCookie.find((item) => item.startsWith('si_sid=')) || '';
    assert.match(entry, /HttpOnly/i);
    assert.match(entry, /SameSite=Strict/i);
  });

  const me = await api('GET', '/api/auth/me', { cookie: ownerCookie });
  check('me returns the signed-in user', () => assert.equal(me.json.user.email, 'owner@example.com'));

  const ownerLeads = await api('GET', '/api/leads', { cookie: ownerCookie });
  check('owner can read leads', () => assert.equal(ownerLeads.status, 200));
  check('public lead reached the CRM', () => assert.ok(ownerLeads.json.leads.length >= 1));

  console.log('login, CSRF and rate limiting');

  const wrongLogin = await api('POST', '/api/auth/login', {
    body: { email: 'owner@example.com', password: 'wrong-password' },
  });
  check('wrong password is rejected', () => assert.equal(wrongLogin.status, 401));

  const login = await api('POST', '/api/auth/login', {
    body: { email: 'owner@example.com', password: 'OwnerPass12345' },
  });
  check('correct password signs in', () => assert.equal(login.status, 200));
  check('login issues a session cookie', () => assert.ok(login.cookie));

  const csrf = await api('PATCH', '/api/cms', {
    cookie: ownerCookie,
    origin: 'https://evil.example',
    body: { announcementVisible: false },
  });
  check('cross-origin mutation is blocked', () => assert.equal(csrf.status, 403));

  const sameOrigin = await api('PATCH', '/api/cms', {
    cookie: ownerCookie,
    origin: base,
    body: { announcementVisible: false },
  });
  check('same-origin mutation is allowed', () => assert.equal(sameOrigin.status, 200));

  let limitedStatus = 0;
  for (let i = 0; i < 6; i += 1) {
    const attempt = await api('POST', '/api/auth/login', {
      body: { email: 'brute@example.com', password: 'nope-nope-nope' },
      headers: { 'x-forwarded-for': '203.0.113.9' },
    });
    limitedStatus = attempt.status;
  }
  check('repeated failed logins are rate limited', () => assert.equal(limitedStatus, 429));

  console.log('role based access control');

  const createMedia = await api('POST', '/api/auth/users', {
    cookie: ownerCookie,
    body: {
      email: 'media@example.com',
      fullName: 'Media Manager',
      role: 'MEDIA',
      password: 'MediaPass12345',
    },
  });
  check('owner can create a user', () => assert.equal(createMedia.status, 201));

  const mediaLogin = await api('POST', '/api/auth/login', {
    body: { email: 'media@example.com', password: 'MediaPass12345' },
  });
  const mediaCookie = mediaLogin.cookie as string;
  check('new user can sign in', () => assert.equal(mediaLogin.status, 200));

  const mediaLeads = await api('GET', '/api/leads', { cookie: mediaCookie });
  check('media role cannot read leads', () => assert.equal(mediaLeads.status, 403));
  const mediaModels = await api('GET', '/api/models', { cookie: mediaCookie });
  check('media role can read 3D assets', () => assert.equal(mediaModels.status, 200));
  const mediaCms = await api('PATCH', '/api/cms', { cookie: mediaCookie, body: { announcementVisible: true } });
  check('media role cannot edit CMS', () => assert.equal(mediaCms.status, 403));
  const mediaUsers = await api('GET', '/api/auth/users', { cookie: mediaCookie });
  check('media role cannot list users', () => assert.equal(mediaUsers.status, 403));
  const mediaQuote = await api('POST', '/api/quotations', {
    cookie: mediaCookie,
    body: { clientName: 'X', company: 'Y', currency: 'EGP', validUntil: '2027-01-01', items: [{ description: 'a', quantity: 1, unitPrice: 1 }] },
  });
  check('media role cannot create quotations', () => assert.equal(mediaQuote.status, 403));

  const selfDeactivate = await api('PATCH', '/api/auth/users/' + setup.json.user.id, {
    cookie: ownerCookie,
    body: { isActive: false },
  });
  check('owner cannot deactivate themselves', () => assert.equal(selfDeactivate.status, 400));

  console.log('sessions and recovery');

  const logout = await api('POST', '/api/auth/logout', { cookie: login.cookie });
  check('logout succeeds', () => assert.equal(logout.status, 200));
  const afterLogout = await api('GET', '/api/leads', { cookie: login.cookie });
  check('revoked session cannot read leads', () => assert.equal(afterLogout.status, 401));

  clearOutbox();
  const forgot = await api('POST', '/api/auth/password/forgot', { body: { email: 'owner@example.com' } });
  check('forgot password always answers ok', () => assert.equal(forgot.status, 200));
  const mail = getOutbox().find((message) => message.to === 'owner@example.com');
  check('recovery email is generated', () => assert.ok(mail));
  const resetToken = /reset=([A-Za-z0-9_-]+)/.exec(mail?.text || '')?.[1];
  check('recovery email carries a token', () => assert.ok(resetToken));

  const unknownForgot = await api('POST', '/api/auth/password/forgot', { body: { email: 'nobody@example.com' } });
  check('unknown email does not leak account existence', () => assert.equal(unknownForgot.status, 200));

  const weakReset = await api('POST', '/api/auth/password/reset', { body: { token: resetToken, password: 'short' } });
  check('weak new password is rejected', () => assert.equal(weakReset.status, 400));

  const reset = await api('POST', '/api/auth/password/reset', {
    body: { token: resetToken, password: 'NewOwnerPass12345' },
  });
  check('reset with the emailed token succeeds', () => assert.equal(reset.status, 200));

  const reuse = await api('POST', '/api/auth/password/reset', {
    body: { token: resetToken, password: 'AnotherPass12345' },
  });
  check('reset token cannot be reused', () => assert.equal(reuse.status, 400));

  const oldSession = await api('GET', '/api/leads', { cookie: ownerCookie });
  check('reset revokes existing sessions', () => assert.equal(oldSession.status, 401));

  const oldPassword = await api('POST', '/api/auth/login', {
    body: { email: 'owner@example.com', password: 'OwnerPass12345' },
  });
  check('old password no longer works', () => assert.equal(oldPassword.status, 401));

  const newPassword = await api('POST', '/api/auth/login', {
    body: { email: 'owner@example.com', password: 'NewOwnerPass12345' },
  });
  check('new password works', () => assert.equal(newPassword.status, 200));
  const freshCookie = newPassword.cookie as string;

  const change = await api('POST', '/api/auth/password/change', {
    cookie: freshCookie,
    body: { currentPassword: 'NewOwnerPass12345', newPassword: 'FinalPass12345' },
  });
  check('signed-in user can change password', () => assert.equal(change.status, 200));

  const afterChange = await api('GET', '/api/auth/me', { cookie: freshCookie });
  check('changing password keeps the current session', () => assert.equal(afterChange.json.authenticated, true));

  const unknownApi = await api('GET', '/api/does-not-exist');
  check('unknown API route returns JSON 404', () => assert.equal(unknownApi.status, 404));
} finally {
  server.close();
  rmSync(dataDir, { recursive: true, force: true });
}

console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length > 0) {
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
