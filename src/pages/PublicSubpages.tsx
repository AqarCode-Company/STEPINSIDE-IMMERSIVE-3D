import React, { Suspense, lazy, useMemo, useState } from 'react';
import { ArrowRight, Box, Eye } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { InquiryForm } from '../components/forms/InquiryForm';
import { RevealOnScroll, SpotlightCard, StaggerGroup, StaggerItem } from '../components/motion';
import {
  Breadcrumb,
  Card,
  EmptyState,
  Modal,
  PrimaryButton,
  ResilientImage,
  SearchInput,
  SecondaryButton,
  SectionHeading,
  SegmentedControl,
  SkeletonBlock,
  StatusLabel,
} from '../components/ui';
import type { CaseStudyItem } from '../types/platform';

const ModelViewer = lazy(() => import('../three/ModelViewer').then((m) => ({ default: m.ModelViewer })));

export const IndustriesPage: React.FC = () => {
  const { bootstrap, locale, navigate, t } = useApp();
  const industries = bootstrap?.industries || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.industries }]} />
      <SectionHeading title={t.sections.industriesTitle} subtitle={t.sections.industriesSubtitle} />

      <StaggerGroup immediate staggerDelay={0.05} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {industries.map((ind, idx) => {
          const mappedService =
            ind.recommendedModel === 'villa'
              ? 'Interactive Real Estate'
              : ind.recommendedModel === 'floorplan'
                ? 'Floor Plan Visualization'
                : 'AR for E-Commerce';

          return (
            <StaggerItem key={ind.slug}>
              <SpotlightCard className="h-full p-6 sm:p-8">
                <div className="h-full flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-mono text-blue-600 dark:text-blue-400">0{idx + 1}</div>
                      <StatusLabel label={ind.recommendedModel.toUpperCase()} tone="info" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{ind.name[locale]}</h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{ind.focus[locale]}</p>
                    <div className="pt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {ind.deliverables.map((d, i) => (
                        <div key={i}>• {d[locale]}</div>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <PrimaryButton
                      type="button"
                      size="sm"
                      onClick={() => navigate('studio', null, { model: ind.recommendedModel })}
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>{locale === 'ar' ? 'معاينة النموذج التفاعلي' : 'Open Interactive Demo'}</span>
                    </PrimaryButton>
                    <SecondaryButton
                      type="button"
                      size="sm"
                      onClick={() =>
                        navigate('contact', null, {
                          inquiryService: mappedService,
                          inquiryNotes: `Industry inquiry: ${ind.name.en} (recommended demo preset: ${ind.recommendedModel}).`,
                        })
                      }
                    >
                      <span>{locale === 'ar' ? 'طلب عرض فني' : 'Request Proposal'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </SecondaryButton>
                  </div>
                </div>
              </SpotlightCard>
            </StaggerItem>
          );
        })}
      </StaggerGroup>
    </div>
  );
};

export const CaseStudiesPage: React.FC = () => {
  const { bootstrap, locale, navigate, t } = useApp();
  const caseStudies = bootstrap?.caseStudies || [];

  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('ALL');
  const [inspectStudy, setInspectStudy] = useState<CaseStudyItem | null>(null);

  const industryOptions = useMemo(() => {
    const unique = Array.from(new Set(caseStudies.map((cs) => cs.industry[locale])));
    return [
      { value: 'ALL', label: locale === 'ar' ? 'الكل' : 'All' },
      ...unique.map((label) => ({ value: label, label })),
    ];
  }, [caseStudies, locale]);

  const filteredStudies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return caseStudies.filter((cs) => {
      if (industryFilter !== 'ALL' && cs.industry[locale] !== industryFilter) return false;
      if (!q) return true;
      return (
        cs.title[locale].toLowerCase().includes(q) ||
        cs.challenge[locale].toLowerCase().includes(q) ||
        cs.technologies.some((tech) => tech.toLowerCase().includes(q))
      );
    });
  }, [caseStudies, industryFilter, search, locale]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.caseStudies }]} />
      <SectionHeading title={t.sections.caseStudiesTitle} subtitle={t.sections.caseStudiesSubtitle} />

      <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
        {t.sections.sampleNotice}
      </div>

      {/* Filter & Search Bar */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-4">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={locale === 'ar' ? 'ابحث في نماذج العرض أو التقنيات...' : 'Search demonstrations or technologies...'}
          className="flex-1 min-w-[220px]"
        />
        <SegmentedControl
          size="sm"
          value={industryFilter}
          onChange={setIndustryFilter}
          ariaLabel="Industry filter"
          options={industryOptions}
        />
      </Card>

      {filteredStudies.length === 0 ? (
        <EmptyState
          title={locale === 'ar' ? 'لا توجد عروض مطابقة' : 'No matching demonstrations'}
          description={locale === 'ar' ? 'جرّب تغيير فلتر القطاع أو كلمات البحث.' : 'Try clearing your search query or switching sector filters.'}
          actionLabel={locale === 'ar' ? 'إعادة تعيين الفلاتر' : 'Reset Filters'}
          onAction={() => {
            setSearch('');
            setIndustryFilter('ALL');
          }}
        />
      ) : (
        <StaggerGroup immediate staggerDelay={0.05} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredStudies.map((cs) => (
            <StaggerItem key={cs.id}>
              <SpotlightCard className="h-full">
                <article className="h-full flex flex-col justify-between">
                  <div>
                    <div className="h-52 overflow-hidden">
                      <ResilientImage
                        src={cs.imageUrl}
                        alt={cs.title[locale]}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500 dark:text-slate-400">{cs.industry[locale]}</span>
                        <StatusLabel label={cs.modelId.toUpperCase()} tone="info" />
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">{cs.title[locale]}</h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{cs.challenge[locale]}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">{cs.outcomeNote[locale]}</p>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="text-[11px] font-mono text-slate-500">{cs.technologies.join(' · ')}</div>
                    <div className="flex items-center justify-between gap-2">
                      <SecondaryButton type="button" size="sm" onClick={() => setInspectStudy(cs)}>
                        <Eye className="w-3.5 h-3.5" />
                        <span>{locale === 'ar' ? 'معاينة 3D' : 'Inspect 3D'}</span>
                      </SecondaryButton>
                      <PrimaryButton
                        type="button"
                        size="sm"
                        onClick={() => navigate('studio', null, { model: cs.modelId })}
                      >
                        <span>{locale === 'ar' ? 'فتح الاستوديو' : 'Open Studio'}</span>
                      </PrimaryButton>
                    </div>
                  </div>
                </article>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}

      {/* Quick 3D Inspect Modal */}
      <Modal
        open={Boolean(inspectStudy)}
        onClose={() => setInspectStudy(null)}
        title={inspectStudy?.title[locale]}
        subtitle={inspectStudy ? `${inspectStudy.industry[locale]} · ${inspectStudy.technologies.join(' · ')}` : undefined}
        icon={<Box className="w-4 h-4 text-blue-600" />}
        size="xl"
      >
        {inspectStudy && (
          <div className="space-y-4">
            <Suspense fallback={<SkeletonBlock className="h-[440px] w-full rounded-xl" />}>
              <ModelViewer
                modelType={inspectStudy.modelId}
                showModelSwitcher={false}
                heightClass="h-[440px]"
                label={inspectStudy.title[locale]}
              />
            </Suspense>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">{inspectStudy.solution[locale]}</p>
              <PrimaryButton
                type="button"
                size="sm"
                onClick={() => {
                  const study = inspectStudy;
                  setInspectStudy(null);
                  navigate('contact', null, {
                    inquiryService:
                      study.modelId === 'villa'
                        ? 'Interactive Real Estate'
                        : study.modelId === 'floorplan'
                          ? 'Floor Plan Visualization'
                          : 'AR for E-Commerce',
                    inquiryNotes: `Requesting similar workflow to "${study.title.en}" (${study.technologies.join(', ')}).`,
                  });
                }}
              >
                {locale === 'ar' ? 'طلب حل مماثل' : 'Request Similar Workflow'}
              </PrimaryButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const AboutPage: React.FC = () => {
  const { locale, navigate, t } = useApp();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.about }]} />
      <SectionHeading title={t.sections.storyTitle} subtitle={t.sections.storySubtitle} />

      <RevealOnScroll immediate y={12} className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 h-72">
        <ResilientImage
          src="/src/assets/images/hero_virtual_showroom_1797070562361.webp"
          alt="StepInside Virtual Showroom"
          className="w-full h-full object-cover"
        />
      </RevealOnScroll>

      <StaggerGroup immediate className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StaggerItem>
          <SpotlightCard className="h-full p-6 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {locale === 'ar' ? 'الحقائق المؤسسية الموثقة' : 'Verified Company Profile'}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li>• {locale === 'ar' ? 'المؤسس: حسام سامي' : 'Founder: Hossam Sami'}</li>
              <li>• {locale === 'ar' ? 'سنة التأسيس: 2021 — الإسكندرية، مصر' : 'Founded: 2021 — Alexandria, Egypt'}</li>
              <li>• {locale === 'ar' ? 'الحاضنات: TIEC StartIT و Cinematech' : 'Incubators: TIEC StartIT & Cinematech Incubator'}</li>
              <li>• {locale === 'ar' ? 'البريد الرسمي: info@stepinside.me' : 'Official Email: info@stepinside.me'}</li>
              <li>• {locale === 'ar' ? 'الدعم التقني: technicalsupport@stepinside.me' : 'Support: technicalsupport@stepinside.me'}</li>
            </ul>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard className="h-full p-6 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{t.sections.sharkTankTitle}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t.sections.sharkTankBody}</p>
          </SpotlightCard>
        </StaggerItem>
      </StaggerGroup>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { bootstrap, locale, navigate, t } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.contact }]} />

      <RevealOnScroll immediate className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-6">
          <SectionHeading title={t.sections.contactTitle} subtitle={t.sections.contactSubtitle} />
          <SpotlightCard className="p-6 space-y-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">{locale === 'ar' ? 'المقر الرئيسي' : 'Headquarters'}</div>
              <div className="font-semibold text-slate-900 dark:text-white">
                {bootstrap?.cms.headquarters[locale] || 'Alexandria, Egypt'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{locale === 'ar' ? 'الاستفسارات العامة' : 'General Inquiries'}</div>
              <a href="mailto:info@stepinside.me" className="font-semibold text-blue-600 dark:text-blue-400">
                {bootstrap?.cms.contactEmail || 'info@stepinside.me'}
              </a>
            </div>
            <div>
              <div className="text-xs text-slate-500">{locale === 'ar' ? 'الدعم التقني' : 'Technical Support'}</div>
              <a href="mailto:technicalsupport@stepinside.me" className="font-semibold text-blue-600 dark:text-blue-400">
                {bootstrap?.cms.supportEmail || 'technicalsupport@stepinside.me'}
              </a>
            </div>
          </SpotlightCard>
        </div>

        <Card padding="lg" className="lg:col-span-7">
          <InquiryForm />
        </Card>
      </RevealOnScroll>
    </div>
  );
};

export const NotFoundPage: React.FC = () => {
  const { navigate, t } = useApp();
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
      <div className="text-5xl font-mono font-bold text-blue-600">404</div>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t.global.notFoundTitle}</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">{t.global.notFoundBody}</p>
      <div className="pt-2">
        <PrimaryButton type="button" onClick={() => navigate('home')}>
          {t.global.goHome}
        </PrimaryButton>
      </div>
    </div>
  );
};
