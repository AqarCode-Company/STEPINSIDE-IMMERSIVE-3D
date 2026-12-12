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
  const { route } = useApp();

  switch (route) {
    case 'home':
      return <HomePage />;
    case 'solutions':
      return <SolutionsPage />;
    case 'studio':
      return (
        <PageSuspense>
          <StudioPage />
        </PageSuspense>
      );
    case 'catalog':
      return (
        <PageSuspense>
          <CatalogPage />
        </PageSuspense>
      );
    case 'pricing':
      return (
        <PageSuspense>
          <PricingPage />
        </PageSuspense>
      );
    case 'integrations':
      return (
        <PageSuspense>
          <IntegrationsPage />
        </PageSuspense>
      );
    case 'industries':
      return <IndustriesPage />;
    case 'case-studies':
      return <CaseStudiesPage />;
    case 'about':
      return <AboutPage />;
    case 'contact':
      return <ContactPage />;
    case 'legal':
      return (
        <PageSuspense>
          <LegalPage />
        </PageSuspense>
      );
    case 'admin':
      return (
        <PageSuspense>
          <AdminDashboard />
        </PageSuspense>
      );
    default:
      return <NotFoundPage />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
          <SiteHeader />
          <WorkspaceToolbar />
          <main className="flex-1">
            <AppRouter />
          </main>
          <SiteFooter />
          <GlobalSearchModal />
          <CookieConsentBar />
          <ScrollToTopButton />
          <ToastContainer />
        </div>
      </AppProvider>
    </ErrorBoundary>
  );
}
