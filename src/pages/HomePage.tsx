import React, { Suspense, lazy } from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { InquiryForm } from '../components/forms/InquiryForm';
import {
  AmbientAuraBackdrop,
  InfiniteMarquee,
  MagneticButton,
  RevealOnScroll,
  SplitTextReveal,
  SpotlightCard,
  StaggerGroup,
  StaggerItem,
} from '../components/motion';
import {
  Accordion,
  Card,
  PrimaryButton,
  ResilientImage,
  SecondaryButton,
  SectionHeading,
  SkeletonBlock,
} from '../components/ui';

const ModelViewer = lazy(() => import('../three/ModelViewer').then((m) => ({ default: m.ModelViewer })));

const SPATIAL_CAPABILITY_MARQUEE = [
  { id: 'glb', label: 'GLB · Draco Compression', tag: 'WebGL2' },
  { id: 'gltf', label: 'glTF 2.0 PBR', tag: 'ACES Filmic' },
  { id: 'usdz', label: 'Apple USDZ', tag: 'iOS Quick Look' },
  { id: 'webxr', label: 'WebXR Spatial AR', tag: 'Android / Browser' },
  { id: 'salla', label: 'Salla App Storefront', tag: 'MENA Commerce' },
  { id: 'shopify', label: 'Shopify OS 2.0', tag: 'Liquid SDK' },
  { id: 'woocommerce', label: 'WooCommerce Hook', tag: 'Embed Ready' },
  { id: 'threejs', label: 'PMREM Studio Lighting', tag: 'Real-Time HDR' },
  { id: 'cad', label: '2D-to-3D Extrusion', tag: 'Floor Plans' },
];

export const HomePage: React.FC = () => {
  const { locale, isRtl, navigate, t, bootstrap } = useApp();

  const solutions = bootstrap?.solutions || [];
  const industries = bootstrap?.industries || [];
  const caseStudies = bootstrap?.caseStudies || [];
  const faqs = bootstrap?.faqs || [];

  const headlineText =
    bootstrap?.cms.heroHeadline[locale] ||
    (locale === 'ar'
      ? 'حوّل كتالوجات المنتجات والمخططات الهندسية إلى تجارب ثلاثية الأبعاد تفاعلية'
      : 'Turn static catalogs and 2D plans into interactive 3D commerce');

  return (
    <div className="space-y-24 pb-24">
      {/* 1. Hero Section with Subtle Architectural Aura + Kinetic Choreography + Live Interactive 3D */}
      <section className="relative overflow-x-clip pt-10 sm:pt-14">
        <AmbientAuraBackdrop />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-6">
              <RevealOnScroll immediate y={10} delay={0.02}>
                <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  {t.hero.eyebrow}
                </div>
              </RevealOnScroll>

              <SplitTextReveal
                as="h1"
                immediate
                delay={0.05}
                text={headlineText}
                className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] [text-wrap:balance]"
              />

              <RevealOnScroll immediate y={12} delay={0.14}>
                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
                  {bootstrap?.cms.heroSubheadline[locale] ||
                    (locale === 'ar'
                      ? 'تقدم StepInside عارض منتجات ثلاثي الأبعاد عبر المتصفح، ومعاينة بالواقع المعزز بمقياس حقيقي، وتحويل المخططات 2D إلى 3D، وجولات عقارية تفاعلية بدون تطبيقات.'
                      : 'StepInside builds browser-native 3D product viewers, true-scale WebAR placements, 2D-to-3D converters, and walkable real estate tours without requiring app downloads.')}
                </p>
              </RevealOnScroll>

              <RevealOnScroll immediate y={12} delay={0.2}>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <MagneticButton>
                    <PrimaryButton type="button" onClick={() => navigate('contact')}>
                      <span>{t.hero.primaryCta}</span>
                      <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                    </PrimaryButton>
                  </MagneticButton>
                  <SecondaryButton type="button" onClick={() => navigate('studio')}>
                    <Layers className="w-4 h-4" />
                    <span>{t.hero.secondaryCta}</span>
                  </SecondaryButton>
                </div>
              </RevealOnScroll>

              <RevealOnScroll immediate y={8} delay={0.26}>
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  {t.hero.verifiedLocation}
                </div>
              </RevealOnScroll>
            </div>

            <RevealOnScroll immediate y={14} delay={0.12} className="lg:col-span-7">
              <Suspense fallback={<SkeletonBlock className="h-[500px] lg:h-[580px] w-full rounded-2xl" />}>
                <ModelViewer modelType="armchair" heightClass="h-[500px] lg:h-[580px]" />
              </Suspense>
            </RevealOnScroll>
          </div>

          {/* Verified Company Milestone Bar */}
          <StaggerGroup
            immediate
            staggerDelay={0.05}
            className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-slate-200 dark:border-slate-800 py-6"
          >
            <StaggerItem>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {locale === 'ar' ? 'التأسيس والمقر' : 'Founded & HQ'}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {locale === 'ar' ? '2021 · الإسكندرية، مصر' : '2021 · Alexandria, Egypt'}
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {locale === 'ar' ? 'حاضنات الأعمال' : 'Incubation Programs'}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                TIEC StartIT · Cinematech
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {locale === 'ar' ? 'تكامل التجارة الإلكترونية' : 'Commerce Ecosystem'}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {locale === 'ar' ? 'تطبيق سلة · Shopify · Web' : 'Salla App · Shopify · Web'}
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {locale === 'ar' ? 'الظهور الإعلامي' : 'Broadcast Milestone'}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                Shark Tank Egypt S1E1
              </div>
            </StaggerItem>
          </StaggerGroup>

          {/* Continuous Spatial Formats & Commerce Platforms Marquee */}
          <div className="mt-6">
            <InfiniteMarquee items={SPATIAL_CAPABILITY_MARQUEE} isRtl={isRtl} speedSeconds={32} />
          </div>
        </div>
      </section>

      {/* 2. Solutions Asymmetric Bento Grid with Spotlight Hover Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <RevealOnScroll className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <SectionHeading title={t.sections.solutionsTitle} subtitle={t.sections.solutionsSubtitle} />
          <SecondaryButton type="button" onClick={() => navigate('solutions')}>
            {locale === 'ar' ? 'كل الحلول' : 'Explore All Solutions'}
          </SecondaryButton>
        </RevealOnScroll>

        <StaggerGroup className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {solutions.map((sol, idx) => {
            const isFeatured = idx === 0 || idx === 3;
            return (
              <StaggerItem key={sol.slug} className={isFeatured ? 'md:col-span-7' : 'md:col-span-5'}>
                <SpotlightCard
                  onClick={() => navigate('solutions', sol.slug)}
                  className="h-full cursor-pointer"
                >
                  <article className="h-full flex flex-col justify-between">
                    <div className="p-6 sm:p-8 space-y-3">
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {sol.index} · {sol.platforms.slice(0, 2).join(' / ')}
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {sol.title[locale]}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {sol.summary[locale]}
                      </p>
                    </div>
                    <div className="h-52 w-full overflow-hidden border-t border-slate-100 dark:border-slate-800">
                      <ResilientImage
                        src={sol.imageUrl}
                        alt={sol.title[locale]}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                  </article>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </section>

      {/* 3. Studio Spotlight (2D-to-3D & Floor Plan Callout) */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SpotlightCard hoverLift={false} className="overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center space-y-5">
              <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                {locale === 'ar' ? 'ورشة العمل التفاعلية' : 'Interactive Engineering Workbench'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                {t.sections.studioTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.sections.studioSubtitle}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <MagneticButton strength={0.14}>
                  <PrimaryButton type="button" onClick={() => navigate('studio', null, { workbench: 'studio' })}>
                    <span>{t.hero.secondaryCta}</span>
                    <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                  </PrimaryButton>
                </MagneticButton>
                <SecondaryButton
                  type="button"
                  size="sm"
                  onClick={() => navigate('studio', null, { workbench: 'configurator' })}
                >
                  {locale === 'ar' ? 'مكوّن الخامات PBR' : 'PBR Configurator'}
                </SecondaryButton>
                <SecondaryButton type="button" size="sm" onClick={() => navigate('studio', null, { workbench: 'tour' })}>
                  {locale === 'ar' ? 'جولة عقارية 3D' : '3D Villa Tour'}
                </SecondaryButton>
                <SecondaryButton
                  type="button"
                  size="sm"
                  onClick={() => navigate('studio', null, { workbench: 'floorplan' })}
                >
                  {locale === 'ar' ? 'مخطط 2D إلى 3D' : '2D-to-3D Plan'}
                </SecondaryButton>
                <SecondaryButton
                  type="button"
                  size="sm"
                  onClick={() => navigate('studio', null, { workbench: 'inspector' })}
                >
                  {locale === 'ar' ? 'فاحص ملفات GLB' : 'GLB Inspector'}
                </SecondaryButton>
              </div>
            </div>
            <div className="lg:col-span-6 min-h-[280px] overflow-hidden">
              <ResilientImage
                src="/src/assets/images/solution_2d_to_3d_1797070566493.webp"
                alt={t.sections.studioTitle}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              />
            </div>
          </div>
        </SpotlightCard>
      </RevealOnScroll>

      {/* 4. Industries Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <RevealOnScroll>
          <SectionHeading title={t.sections.industriesTitle} subtitle={t.sections.industriesSubtitle} />
        </RevealOnScroll>
        <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {industries.map((ind, index) => (
            <StaggerItem key={ind.slug}>
              <SpotlightCard className="h-full p-6">
                <div className="h-full flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="text-xs font-mono text-slate-500">0{index + 1}</div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{ind.name[locale]}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{ind.focus[locale]}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('industries')}
                    className="text-start text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {locale === 'ar' ? 'عرض التفاصيل' : 'View Industry Workflow'}
                  </button>
                </div>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* 5. Sample Demonstrations (Clearly Labeled — No Fake Client Metrics) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <RevealOnScroll className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <SectionHeading title={t.sections.caseStudiesTitle} subtitle={t.sections.caseStudiesSubtitle} />
          <SecondaryButton type="button" onClick={() => navigate('case-studies')}>
            {locale === 'ar' ? 'كل العروض' : 'All Demonstrations'}
          </SecondaryButton>
        </RevealOnScroll>

        <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {caseStudies.map((cs) => (
            <StaggerItem key={cs.id}>
              <SpotlightCard className="h-full">
                <article className="h-full flex flex-col justify-between">
                  <div>
                    <div className="h-48 overflow-hidden">
                      <ResilientImage
                        src={cs.imageUrl}
                        alt={cs.title[locale]}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                    <div className="p-6 space-y-2.5">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {cs.industry[locale]} · {locale === 'ar' ? 'عرض تقني' : 'Sample Demo'}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">{cs.title[locale]}</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{cs.solution[locale]}</p>
                    </div>
                  </div>
                  <div className="px-6 pb-6 pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 truncate">{cs.technologies.slice(0, 2).join(' · ')}</span>
                    <button
                      type="button"
                      onClick={() => navigate('studio')}
                      className="font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                    >
                      {locale === 'ar' ? 'تجربة حية' : 'Launch 3D'}
                    </button>
                  </div>
                </article>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* 6. Company Story & Shark Tank Egypt Credibility */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.sections.storyTitle}</h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.sections.storySubtitle}
            </p>
            <button
              type="button"
              onClick={() => navigate('about')}
              className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {locale === 'ar' ? 'اقرأ قصة StepInside كاملة' : 'Read Verified Company Profile'}
            </button>
          </div>
          <div className="lg:col-span-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{t.sections.sharkTankTitle}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t.sections.sharkTankBody}</p>
          </div>
        </div>
      </RevealOnScroll>

      {/* 7. FAQ & Lead Capture Section */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <SectionHeading title={t.sections.faqTitle} />
          <Accordion
            defaultOpenIds={['faq-1']}
            items={faqs.map((item) => ({
              id: item.id,
              title: item.question[locale],
              content: item.answer[locale],
            }))}
          />
        </div>

        <Card padding="lg" className="lg:col-span-7 space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.sections.contactTitle}</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t.sections.contactSubtitle}</p>
          </div>
          <InquiryForm />
        </Card>
      </RevealOnScroll>
    </div>
  );
};
