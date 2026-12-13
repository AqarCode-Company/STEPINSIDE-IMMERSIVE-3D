/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy } from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import {
  CookieConsentBar,
  GlobalSearchModal,
  ScrollToTopButton,
  WorkspaceToolbar,
} from './components/global/GlobalOverlays';
import { SiteFooter } from './components/layout/SiteFooter';
import { SiteHeader } from './components/layout/SiteHeader';
import { MotionProvider, PageTransitionShell, ScrollProgressBar } from './components/motion';
import { ErrorBoundary, SkeletonBlock, ToastContainer } from './components/ui/Primitives';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  CaseStudiesPage,
  ContactPage,
  IndustriesPage,
  NotFoundPage,
} from './pages/PublicSubpages';
import { SolutionsPage } from './pages/SolutionsPage';

const StudioPage = lazy(() => import('./pages/StudioPage').then((m) => ({ default: m.StudioPage })));
const CatalogPage = lazy(() => import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage })));
const PricingPage = lazy(() => import('./pages/PricingPage').then((m) => ({ default: m.PricingPage })));
const IntegrationsPage = lazy(() =>
  import('./pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage }))
);
const LegalPage = lazy(() => import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })));
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

function PageSuspense({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto p-8">
          <SkeletonBlock className="h-[520px]" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

function AppRouter() {
  const { route, activeSolutionSlug } = useApp();

  let pageNode: React.ReactNode;
  switch (route) {
    case 'home':
      pageNode = <HomePage />;
      break;
    case 'solutions':
      pageNode = <SolutionsPage />;
      break;
    case 'studio':
      pageNode = (
        <PageSuspense>
          <StudioPage />
        </PageSuspense>
      );
      break;
    case 'catalog':
      pageNode = (
        <PageSuspense>
          <CatalogPage />
        </PageSuspense>
      );
      break;
    case 'pricing':
      pageNode = (
        <PageSuspense>
          <PricingPage />
        </PageSuspense>
      );
      break;
    case 'integrations':
      pageNode = (
        <PageSuspense>
          <IntegrationsPage />
        </PageSuspense>
      );
      break;
    case 'industries':
      pageNode = <IndustriesPage />;
      break;
    case 'case-studies':
      pageNode = <CaseStudiesPage />;
      break;
    case 'about':
      pageNode = <AboutPage />;
      break;
    case 'contact':
      pageNode = <ContactPage />;
      break;
    case 'legal':
      pageNode = (
        <PageSuspense>
          <LegalPage />
        </PageSuspense>
      );
      break;
    case 'admin':
      pageNode = (
        <PageSuspense>
          <AdminDashboard />
        </PageSuspense>
      );
      break;
    default:
      pageNode = <NotFoundPage />;
  }

  return (
    <PageTransitionShell routeKey={`${route}:${activeSolutionSlug || ''}`}>
      {pageNode}
    </PageTransitionShell>
  );
}

/**
 * Moves keyboard focus to the main landmark when the route changes so
 * keyboard and screen-reader users are not left on the old page's focus
 * position. Must live inside AppProvider to read the route.
 */
function MainFocusManager() {
  const { route, activeSolutionSlug } = useApp();
  const firstRender = React.useRef(true);

  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const main = document.getElementById('main-content');
    if (main) {
      main.focus({ preventScroll: true });
    }
  }, [route, activeSolutionSlug]);

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionProvider>
        <AppProvider>
          <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
            <MainFocusManager />
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-blue-600"
            >
              Skip to main content
            </a>
            <ScrollProgressBar />
            <SiteHeader />
            <WorkspaceToolbar />
            <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
              <AppRouter />
            </main>
            <SiteFooter />
            <GlobalSearchModal />
            <CookieConsentBar />
            <ScrollToTopButton />
            <ToastContainer />
          </div>
        </AppProvider>
      </MotionProvider>
    </ErrorBoundary>
  );
}
