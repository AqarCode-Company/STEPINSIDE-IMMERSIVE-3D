import React, { Suspense, lazy } from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { InquiryForm } from '../components/forms/InquiryForm';
import { RevealOnScroll, SpotlightCard, StaggerGroup, StaggerItem } from '../components/motion';
import {
  Breadcrumb,
  Card,
  ResilientImage,
  SectionHeading,
  SegmentedControl,
  SkeletonBlock,
} from '../components/ui';

const ModelViewer = lazy(() => import('../three/ModelViewer').then((m) => ({ default: m.ModelViewer })));
const MaterialConfigurator3D = lazy(() =>
  import('../three/MaterialConfigurator3D').then((m) => ({ default: m.MaterialConfigurator3D }))
);
const SpatialTourViewer = lazy(() =>
  import('../three/SpatialTourViewer').then((m) => ({ default: m.SpatialTourViewer }))
);
const FloorPlanWorkbench = lazy(() =>
  import('../three/FloorPlanWorkbench').then((m) => ({ default: m.FloorPlanWorkbench }))
);

export const SolutionsPage: React.FC = () => {
  const { bootstrap, activeSolutionSlug, locale, navigate, t } = useApp();
  const solutions = bootstrap?.solutions || [];

  const active = solutions.find((s) => s.slug === activeSolutionSlug) || solutions[0];

  if (!active) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <SkeletonBlock className="h-12 w-64" />
        <SkeletonBlock className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <div>
        <Breadcrumb
          items={[
            { label: t.nav.home, onClick: () => navigate('home') },
            { label: t.nav.solutions, onClick: () => navigate('solutions') },
            { label: active.title[locale] },
          ]}
        />

        {/* Solution Selector Tabs */}
        <div className="pb-6 border-b border-slate-200 dark:border-slate-800">
          <SegmentedControl
            variant="buttons"
            value={active.slug}
            onChange={(slug) => navigate('solutions', slug)}
            ariaLabel={t.nav.solutions}
            options={solutions.map((sol) => ({
              value: sol.slug,
              label: `${sol.index}. ${sol.title[locale]}`,
            }))}
          />
        </div>
      </div>

      {/* Solution Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 space-y-5">
          <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
            {active.index} · {active.platforms.join(' / ')}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white [text-wrap:balance]">
            {active.title[locale]}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">{active.summary[locale]}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1.5">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                {locale === 'ar' ? 'التحدي' : 'Problem'}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{active.problem[locale]}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1.5">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                {locale === 'ar' ? 'الحل من StepInside' : 'StepInside Architecture'}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{active.solution[locale]}</p>
            </div>
          </div>

          <StaggerGroup immediate staggerDelay={0.04} className="space-y-2.5 pt-2">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              {locale === 'ar' ? 'آلية العمل' : 'Workflow Steps'}
            </div>
            {active.howItWorks.map((step, i) => (
              <StaggerItem key={i} className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <Check className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{step[locale]}</span>
              </StaggerItem>
            ))}
          </StaggerGroup>

          <div className="rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
            {active.verificationNote[locale]}
          </div>
        </div>

        <RevealOnScroll immediate y={12} delay={0.1} className="lg:col-span-6 space-y-4">
          <Suspense fallback={<SkeletonBlock className="h-[460px] w-full rounded-2xl" />}>
            {active.slug === '3d-product-viewer' ? (
              <MaterialConfigurator3D initialKind="armchair" heightClass="h-[460px]" />
            ) : active.slug === 'interactive-real-estate' ? (
              <SpatialTourViewer heightClass="h-[460px]" />
            ) : active.slug === '2d-to-3d-converter' ? (
              <FloorPlanWorkbench />
            ) : (
              <ModelViewer
                modelType={active.demoModelId}
                showModelSwitcher={false}
                heightClass="h-[460px]"
                label={active.title[locale]}
              />
            )}
          </Suspense>
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-44">
            <ResilientImage src={active.imageUrl} alt={active.title[locale]} className="w-full h-full object-cover" />
          </div>
        </RevealOnScroll>
      </div>

      {/* Use Cases & Integrations */}
      <RevealOnScroll className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SpotlightCard className="p-6 space-y-3">
          <SectionHeading title={locale === 'ar' ? 'حالات الاستخدام' : 'Use Cases'} />
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {active.useCases.map((uc, i) => (
              <li key={i}>• {uc[locale]}</li>
            ))}
          </ul>
        </SpotlightCard>

        <SpotlightCard className="p-6 space-y-3">
          <SectionHeading title={locale === 'ar' ? 'التكامل والمنصات' : 'Integrations & Targets'} />
          <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1.5">
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">
                {locale === 'ar' ? 'المنصات:' : 'Platforms:'}{' '}
              </span>
              {active.platforms.join(' · ')}
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">
                {locale === 'ar' ? 'الربط البرمجي:' : 'Integrations:'}{' '}
              </span>
              {active.integrations.join(' · ')}
            </div>
          </div>
        </SpotlightCard>
      </RevealOnScroll>

      {/* Solution Inquiry */}
      <RevealOnScroll>
        <Card padding="lg" className="space-y-6">
          <SectionHeading
            title={locale === 'ar' ? `اطلب عرضاً لخدمة ${active.title.ar}` : `Request ${active.title.en} Proposal`}
          />
          <InquiryForm defaultService={active.title.en} defaultInquiryType="Request a demo" />
        </Card>
      </RevealOnScroll>
    </div>
  );
};
