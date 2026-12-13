const isProduction = process.env.NODE_ENV === 'production';

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value === '1' || value.toLowerCase() === 'true';
}

export const config = {
  isProduction,
  appUrl: (process.env.APP_URL || '').replace(/\/+$/, ''),
  sessionCookieName: process.env.SESSION_COOKIE_NAME || 'si_sid',
  sessionTtlMs: Number(process.env.SESSION_TTL_HOURS || 12) * 3600_000,
  resetTtlMs: 60 * 60_000,
  trustProxy: bool(process.env.TRUST_PROXY, isProduction),
  bootstrapOwnerEmail: (process.env.BOOTSTRAP_OWNER_EMAIL || '').trim().toLowerCase(),
  bootstrapOwnerPassword: process.env.BOOTSTRAP_OWNER_PASSWORD || '',
  bootstrapOwnerName: process.env.BOOTSTRAP_OWNER_NAME || 'StepInside Owner',
  publicApiLimitPerMinute: Number(process.env.PUBLIC_API_LIMIT_PER_MINUTE || 30),
  // Where new-lead notifications go. Falls back to the console owner address.
  leadNotificationEmail: (
    process.env.LEAD_NOTIFICATION_EMAIL ||
    process.env.BOOTSTRAP_OWNER_EMAIL ||
    ''
  ).trim().toLowerCase(),
  resendFrom: process.env.RESEND_FROM || 'StepInside <onboarding@resend.dev>',
};

/** Cookies are only sent over HTTPS once the app is served from an https origin. */
export function useSecureCookies(): boolean {
  if (config.appUrl.startsWith('https://')) return true;
  return config.isProduction;
}
