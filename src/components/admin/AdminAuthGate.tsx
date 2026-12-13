import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { ApiError, apiFetch } from '../../services/api';
import { Card, FormField, PrimaryButton, SecondaryButton, TextInput } from '../ui';

type Mode = 'login' | 'forgot' | 'reset' | 'setup';

const COPY = {
  en: {
    loginTitle: 'StepInside Operations Console',
    loginSubtitle: 'Sign in with your work account.',
    email: 'Work email',
    password: 'Password',
    signIn: 'Sign in',
    forgot: 'Forgot your password?',
    forgotTitle: 'Reset your password',
    forgotSubtitle: 'We will email a one-time link to the address on your account.',
    sendLink: 'Send reset link',
    sent: 'If that address has an account, a reset link is on its way.',
    resetTitle: 'Choose a new password',
    resetSubtitle: 'Paste the token from the email, or open the link directly.',
    resetToken: 'Reset token',
    newPassword: 'New password',
    savePassword: 'Save new password',
    back: 'Back to sign in',
    setupTitle: 'Create the owner account',
    setupSubtitle:
      'This console has no accounts yet. Paste the one-time setup token from the server log, then choose the owner login.',
    setupToken: 'Setup token',
    fullName: 'Full name',
    createOwner: 'Create owner account',
    working: 'Working...',
    passwordHint: 'At least 12 characters, with letters and numbers.',
  },
  ar: {
    loginTitle: 'لوحة عمليات StepInside',
    loginSubtitle: 'سجّل الدخول بحساب العمل.',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    signIn: 'تسجيل الدخول',
    forgot: 'نسيت كلمة المرور؟',
    forgotTitle: 'إعادة تعيين كلمة المرور',
    forgotSubtitle: 'سنرسل رابطًا لمرة واحدة إلى بريد الحساب.',
    sendLink: 'إرسال رابط التعيين',
    sent: 'إذا كان البريد مسجلًا فسيصل رابط التعيين.',
    resetTitle: 'اختر كلمة مرور جديدة',
    resetSubtitle: 'الصق الرمز من البريد، أو افتح الرابط مباشرة.',
    resetToken: 'رمز التعيين',
    newPassword: 'كلمة المرور الجديدة',
    savePassword: 'حفظ كلمة المرور',
    back: 'العودة لتسجيل الدخول',
    setupTitle: 'إنشاء حساب المالك',
    setupSubtitle: 'لا توجد حسابات بعد. الصق رمز الإعداد من سجل الخادم ثم حدد بيانات دخول المالك.',
    setupToken: 'رمز الإعداد',
    fullName: 'الاسم الكامل',
    createOwner: 'إنشاء حساب المالك',
    working: 'جارٍ التنفيذ...',
    passwordHint: '١٢ حرفًا على الأقل مع حروف وأرقام.',
  },
} as const;

export const AdminAuthGate: React.FC = () => {
  const { locale, needsSetup, login, refreshAuth } = useApp();
  const copy = COPY[locale];

  const [mode, setMode] = useState<Mode>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reset')) return 'reset';
    return needsSetup ? 'setup' : 'login';
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [token, setToken] = useState(() => new URLSearchParams(window.location.search).get('reset') || '');

  useEffect(() => {
    if (needsSetup) setMode((current) => (current === 'login' ? 'setup' : current));
  }, [needsSetup]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await login(email, password);
      setPassword('');
    });
  };

  const handleForgot = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await apiFetch('/api/auth/password/forgot', { method: 'POST', body: { email } });
      setNotice(copy.sent);
    });
  };

  const handleReset = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await apiFetch('/api/auth/password/reset', { method: 'POST', body: { token, password } });
      setMode('login');
      setPassword('');
      setToken('');
      setNotice(locale === 'ar' ? 'تم تحديث كلمة المرور. سجّل الدخول الآن.' : 'Password updated. Sign in with the new one.');
      window.history.replaceState({}, '', '/admin');
    });
  };

  const handleSetup = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await apiFetch('/api/auth/setup', {
        method: 'POST',
        body: { token, email, fullName, password },
      });
      await refreshAuth();
      setPassword('');
      setToken('');
    });
  };

  const title =
    mode === 'login'
      ? copy.loginTitle
      : mode === 'forgot'
        ? copy.forgotTitle
        : mode === 'reset'
          ? copy.resetTitle
          : copy.setupTitle;

  const subtitle =
    mode === 'login'
      ? copy.loginSubtitle
      : mode === 'forgot'
        ? copy.forgotSubtitle
        : mode === 'reset'
          ? copy.resetSubtitle
          : copy.setupSubtitle;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="max-w-md mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            {mode === 'setup' ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>

        <Card className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
              {notice}
            </p>
          )}

          {mode === 'login' && (
            <form className="space-y-4" onSubmit={handleLogin}>
              <FormField label={copy.email} htmlFor="admin-email" required>
                <TextInput
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                />
              </FormField>
              <FormField label={copy.password} htmlFor="admin-password" required>
                <TextInput
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<KeyRound className="w-4 h-4" />}
                />
              </FormField>
              <PrimaryButton type="submit" disabled={busy} className="w-full">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {busy ? copy.working : copy.signIn}
              </PrimaryButton>
              <button
                type="button"
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                onClick={() => {
                  setMode('forgot');
                  setError(null);
                  setNotice(null);
                }}
              >
                {copy.forgot}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form className="space-y-4" onSubmit={handleForgot}>
              <FormField label={copy.email} htmlFor="forgot-email" required>
                <TextInput
                  id="forgot-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                />
              </FormField>
              <PrimaryButton type="submit" disabled={busy} className="w-full">
                {busy ? copy.working : copy.sendLink}
              </PrimaryButton>
              <SecondaryButton type="button" className="w-full" onClick={() => setMode('login')}>
                {copy.back}
              </SecondaryButton>
            </form>
          )}

          {mode === 'reset' && (
            <form className="space-y-4" onSubmit={handleReset}>
              <FormField label={copy.resetToken} htmlFor="reset-token" required>
                <TextInput
                  id="reset-token"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  leftIcon={<KeyRound className="w-4 h-4" />}
                />
              </FormField>
              <FormField label={copy.newPassword} htmlFor="reset-password" required hint={copy.passwordHint}>
                <TextInput
                  id="reset-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                />
              </FormField>
              <PrimaryButton type="submit" disabled={busy} className="w-full">
                {busy ? copy.working : copy.savePassword}
              </PrimaryButton>
              <SecondaryButton type="button" className="w-full" onClick={() => setMode('login')}>
                {copy.back}
              </SecondaryButton>
            </form>
          )}

          {mode === 'setup' && (
            <form className="space-y-4" onSubmit={handleSetup}>
              <FormField label={copy.setupToken} htmlFor="setup-token" required>
                <TextInput
                  id="setup-token"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  leftIcon={<KeyRound className="w-4 h-4" />}
                />
              </FormField>
              <FormField label={copy.fullName} htmlFor="setup-name" required>
                <TextInput id="setup-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </FormField>
              <FormField label={copy.email} htmlFor="setup-email" required>
                <TextInput
                  id="setup-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                />
              </FormField>
              <FormField label={copy.password} htmlFor="setup-password" required hint={copy.passwordHint}>
                <TextInput
                  id="setup-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                />
              </FormField>
              <PrimaryButton type="submit" disabled={busy} className="w-full">
                {busy ? copy.working : copy.createOwner}
              </PrimaryButton>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
