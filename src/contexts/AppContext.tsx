import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { UI_COPY } from '../i18n/translations';
import { apiFetch } from '../services/api';
import type {
  AuthUser,
  CaseStudyItem,
  CmsSettings,
  FAQItem,
  IndustryItem,
  Locale,
  Model3DAsset,
  Permission,
  RouteView,
  SolutionItem,
  ThemeMode,
} from '../types/platform';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface BootstrapData {
  solutions: SolutionItem[];
  industries: IndustryItem[];
  caseStudies: CaseStudyItem[];
  models: Model3DAsset[];
  faqs: FAQItem[];
  cms: CmsSettings;
}

export type StudioWorkbenchId = 'studio' | 'configurator' | 'tour' | 'floorplan' | 'inspector';

interface StudioDraftContext {
  model?: 'armchair' | 'villa' | 'floorplan' | 'kiosk';
  workbench?: StudioWorkbenchId;
  inquiryService?: string;
  inquiryNotes?: string;
}

interface AppContextValue {
  locale: Locale;
  isRtl: boolean;
  setLocale: (lang: Locale) => void;
  t: (typeof UI_COPY)['en'];
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (mode: ThemeMode) => void;
  route: RouteView;
  activeSolutionSlug: string | null;
  studioDraft: StudioDraftContext;
  setStudioDraft: (draft: StudioDraftContext) => void;
  navigate: (view: RouteView, slug?: string | null, draft?: StudioDraftContext) => void;
  cookieConsent: 'accepted' | 'declined' | null;
  setCookieConsent: (choice: 'accepted' | 'declined') => void;
  trackEvent: (eventName: string, metadata?: Record<string, unknown>) => void;
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  auth: AuthUser | null;
  authReady: boolean;
  needsSetup: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  hasPermission: (permission: Permission) => boolean;
  bootstrap: BootstrapData | null;
  refreshBootstrap: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function resolveInitialRoute(): {
  view: RouteView;
  slug: string | null;
  model?: 'armchair' | 'villa' | 'floorplan' | 'kiosk';
  workbench?: StudioWorkbenchId;
} {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const modelParam = params.get('model');
  const workbenchParam = params.get('workbench');
  const validModel =
    modelParam === 'armchair' || modelParam === 'villa' || modelParam === 'floorplan' || modelParam === 'kiosk'
      ? modelParam
      : undefined;
  const validWorkbench =
    workbenchParam === 'studio' ||
    workbenchParam === 'configurator' ||
    workbenchParam === 'tour' ||
    workbenchParam === 'floorplan' ||
    workbenchParam === 'inspector'
      ? workbenchParam
      : undefined;

  if (path === '/') return { view: 'home', slug: null };
  if (path === '/solutions') return { view: 'solutions', slug: null };
  if (path.startsWith('/solutions/')) {
    return { view: 'solutions', slug: path.replace('/solutions/', '') };
  }
  if (path === '/studio') return { view: 'studio', slug: null, model: validModel, workbench: validWorkbench };
  if (path === '/catalog') return { view: 'catalog', slug: null };
  if (path === '/pricing') return { view: 'pricing', slug: null };
  if (path === '/integrations') return { view: 'integrations', slug: null };
  if (path === '/industries') return { view: 'industries', slug: null };
  if (path === '/case-studies') return { view: 'case-studies', slug: null };
  if (path === '/about') return { view: 'about', slug: null };
  if (path === '/contact') return { view: 'contact', slug: null };
  if (path === '/legal') return { view: 'legal', slug: null };
  if (path === '/admin') return { view: 'admin', slug: null };
  return { view: 'not-found', slug: null };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = localStorage.getItem('stepinside-lang');
    return saved === 'ar' ? 'ar' : 'en';
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('stepinside-theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    return 'system';
  });

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  const initial = useMemo(() => resolveInitialRoute(), []);
  const [route, setRoute] = useState<RouteView>(initial.view);
  const [activeSolutionSlug, setActiveSolutionSlug] = useState<string | null>(initial.slug);
  const [studioDraft, setStudioDraft] = useState<StudioDraftContext>(() => ({
    ...(initial.model ? { model: initial.model } : {}),
    ...(initial.workbench ? { workbench: initial.workbench } : {}),
  }));

  const [cookieConsent, setCookieConsentState] = useState<'accepted' | 'declined' | null>(() => {
    const saved = localStorage.getItem('stepinside-cookie-consent');
    if (saved === 'accepted' || saved === 'declined') return saved;
    return null;
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [auth, setAuth] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [resolvedTheme]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  useEffect(() => {
    const onPopState = () => {
      const next = resolveInitialRoute();
      setRoute(next.view);
      setActiveSolutionSlug(next.slug);
      if (next.model || next.workbench) {
        setStudioDraft((prev) => ({
          ...prev,
          ...(next.model ? { model: next.model } : {}),
          ...(next.workbench ? { workbench: next.workbench } : {}),
        }));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const setLocale = useCallback((lang: Locale) => {
    localStorage.setItem('stepinside-lang', lang);
    setLocaleState(lang);
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    localStorage.setItem('stepinside-theme', mode);
    setThemeState(mode);
  }, []);

  const setCookieConsent = useCallback((choice: 'accepted' | 'declined') => {
    localStorage.setItem('stepinside-cookie-consent', choice);
    setCookieConsentState(choice);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: ToastMessage['type'], text: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, text }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const trackEvent = useCallback(
    (eventName: string, metadata?: Record<string, unknown>) => {
      if (cookieConsent !== 'accepted') return;
      const isMobile = window.innerWidth < 768;
      fetch('/api/analytics/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventName,
          route: window.location.pathname,
          locale,
          deviceType: isMobile ? 'mobile' : 'desktop',
          metadata: metadata ?? {},
        }),
      }).catch(() => {});
    },
    [cookieConsent, locale]
  );

  const navigate = useCallback(
    (view: RouteView, slug: string | null = null, draft?: StudioDraftContext) => {
      let targetPath = '/';
      if (view === 'solutions') targetPath = slug ? `/solutions/${slug}` : '/solutions';
      else if (view !== 'home') targetPath = `/${view}`;

      if (view === 'studio' && (draft?.model || draft?.workbench)) {
        const sp = new URLSearchParams();
        if (draft.workbench) sp.set('workbench', draft.workbench);
        if (draft.model) sp.set('model', draft.model);
        targetPath = `/studio?${sp.toString()}`;
      }

      if (draft) {
        setStudioDraft((prev) => ({ ...prev, ...draft }));
      }

      if (window.location.pathname + window.location.search !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      setRoute(view);
      setActiveSolutionSlug(slug);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      trackEvent('page_view', { view, slug });
    },
    [trackEvent]
  );

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (res.ok) {
        const data = (await res.json()) as { user: AuthUser | null; needsSetup?: boolean };
        setAuth(data.user ?? null);
        setNeedsSetup(Boolean(data.needsSetup));
      }
    } catch {
      // Offline or API unavailable: the console shows the sign-in screen.
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setAuth(data.user);
    setNeedsSetup(false);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setAuth(null);
    }
  }, []);

  const hasPermission = useCallback(
    (permission: Permission) => Boolean(auth?.permissions?.includes(permission)),
    [auth]
  );

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (res.ok) {
        const data = (await res.json()) as BootstrapData;
        setBootstrap(data);
      }
    } catch {
      // Fallback handled gracefully by UI loading/error state
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const value = useMemo<AppContextValue>(
    () => ({
      locale,
      isRtl: locale === 'ar',
      setLocale,
      t: UI_COPY[locale],
      theme,
      resolvedTheme,
      setTheme,
      route,
      activeSolutionSlug,
      studioDraft,
      setStudioDraft,
      navigate,
      cookieConsent,
      setCookieConsent,
      trackEvent,
      toasts,
      pushToast,
      dismissToast,
      searchOpen,
      setSearchOpen,
      auth,
      authReady,
      needsSetup,
      login,
      logout,
      refreshAuth,
      hasPermission,
      bootstrap,
      refreshBootstrap,
    }),
    [
      locale,
      setLocale,
      theme,
      resolvedTheme,
      setTheme,
      route,
      activeSolutionSlug,
      studioDraft,
      navigate,
      cookieConsent,
      setCookieConsent,
      trackEvent,
      toasts,
      pushToast,
      dismissToast,
      searchOpen,
      auth,
      authReady,
      needsSetup,
      login,
      logout,
      refreshAuth,
      hasPermission,
      bootstrap,
      refreshBootstrap,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
