import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Calculator, Check } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  MOTION_EASE,
  MagneticButton,
  RevealOnScroll,
  SpotlightCard,
  StaggerGroup,
  StaggerItem,
} from '../components/motion';
import {
  Breadcrumb,
  Card,
  DataTable,
  PrimaryButton,
  RangeSlider,
  SecondaryButton,
  SectionHeading,
  SegmentedControl,
  Select,
  StatusLabel,
  Switch,
} from '../components/ui';

type CurrencyCode = 'EGP' | 'USD' | 'SAR';
type BillingMode = 'project' | 'monthly';

const CURRENCY_RATE_FROM_USD: Record<CurrencyCode, number> = {
  USD: 1,
  EGP: 49,
  SAR: 3.75,
};

interface ComparisonRow {
  id: string;
  feature: string;
  starter: string;
  growth: string;
  enterprise: string;
}

export const PricingPage: React.FC = () => {
  const { locale, isRtl, navigate, t } = useApp();

  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [billing, setBilling] = useState<BillingMode>('project');

  // Interactive Scope Estimator state
  const [skuCount, setSkuCount] = useState<number>(20);
  const [serviceScope, setServiceScope] = useState<string>('AR for E-Commerce');
  const [platformTarget, setPlatformTarget] = useState<string>('Salla App');
  const [includeWebAr, setIncludeWebAr] = useState<boolean>(true);
  const [include2dTo3d, setInclude2dTo3d] = useState<boolean>(true);

  const formatAmount = (usdAmount: number) => {
    const converted = Math.round(usdAmount * CURRENCY_RATE_FROM_USD[currency]);
    return `${currency} ${converted.toLocaleString()}`;
  };

  const estimate = useMemo(() => {
    const perUnitUsd =
      serviceScope === 'Interactive Real Estate'
        ? 420
        : serviceScope === 'Floor Plan Visualization'
          ? 240
          : 145;
    const arAddonUsd = includeWebAr ? 650 : 0;
    const conversionAddonUsd = include2dTo3d ? skuCount * 35 : 0;
    const platformSetupUsd = platformTarget === 'Custom Web SDK' ? 900 : 450;

    const baseUsd = skuCount * perUnitUsd + arAddonUsd + conversionAddonUsd + platformSetupUsd;
    const lowUsd = Math.round(baseUsd * 0.9);
    const highUsd = Math.round(baseUsd * 1.15);
    const weeks = Math.max(2, Math.ceil(skuCount / 12) + (includeWebAr ? 1 : 0));

    return { lowUsd, highUsd, weeks };
  }, [skuCount, serviceScope, platformTarget, includeWebAr, include2dTo3d]);

  const plans = [
    {
      id: 'starter',
      audience: locale === 'ar' ? 'للمتاجر الناشئة' : 'For early-stage catalogs',
      name: locale === 'ar' ? 'حزمة الانطلاق 3D' : 'Catalog Starter',
      usdMonthly: 290,
      usdProject: 1850,
      summary:
        locale === 'ar'
          ? 'تجهيز حتى 10 منتجات بصيغة GLB مع عارض متصفح وتبديل خامات أساسي.'
          : 'Up to 10 Draco-optimized 3D product models with browser orbit viewer and finish presets.',
      bullets: [
        locale === 'ar' ? 'حتى 10 مجسمات GLB مضغوطة' : 'Up to 10 Draco GLB models',
        locale === 'ar' ? 'تضمين iframe أو WebGL مباشر' : 'Direct WebGL iframe embed',
        locale === 'ar' ? 'معاينة إضاءة الاستوديو' : 'Studio lighting presets',
      ],
    },
    {
      id: 'growth',
      audience: locale === 'ar' ? 'لمتاجر سلة وشوبيفاي' : 'For scaling Salla & Shopify brands',
      name: locale === 'ar' ? 'حزمة النمو والواقع المعزز' : 'Growth WebAR Storefront',
      featured: true,
      usdMonthly: 690,
      usdProject: 4900,
      summary:
        locale === 'ar'
          ? 'تكامل كامل مع سلة وشوبيفاي حتى 35 منتجاً مع دعم Quick Look و Scene Viewer.'
          : 'Turnkey Salla or Shopify integration for up to 35 SKUs with iOS Quick Look & Android Scene Viewer.',
      bullets: [
        locale === 'ar' ? 'حتى 35 مجسماً بصيغ GLB + USDZ' : 'Up to 35 GLB + USDZ dual-format SKUs',
        locale === 'ar' ? 'كاشف AR تلقائي للهواتف' : 'Automatic WebAR / Quick Look routing',
        locale === 'ar' ? 'تتبع تفاعلات العملاء والتحليلات' : 'First-party viewer analytics',
      ],
    },
    {
      id: 'enterprise',
      audience: locale === 'ar' ? 'للمطورين العقاريين والشركات' : 'For real estate & virtual showrooms',
      name: locale === 'ar' ? 'باقة العقارات والمعارض' : 'Enterprise Spatial Suite',
      usdMonthly: 1490,
      usdProject: 9500,
      summary:
        locale === 'ar'
          ? 'جولات عقارية تفاعلية، وتحويل مخططات 2D إلى 3D، وصالات عرض افتراضية مخصصة.'
          : 'Custom architectural walkthroughs, 2D-to-3D floor plan pipelines, and branded virtual showrooms.',
      bullets: [
        locale === 'ar' ? 'مخططات طوابق 2D إلى 3D مؤثثة' : 'Staged 2D-to-3D floor plan extrusions',
        locale === 'ar' ? 'إضاءة نهارية ومسائية ومقياس 3D' : 'Daylight/Evening rigs & 3D scale ruler',
        locale === 'ar' ? 'تكامل CRM وربط برمجي مخصص' : 'Custom REST API & CRM pipeline hooks',
      ],
    },
  ];

  const comparisonRows: ComparisonRow[] = [
    {
      id: 'c1',
      feature: locale === 'ar' ? 'عدد الأصول / الوحدات المشمولة' : 'Included 3D Assets / Units',
      starter: 'Up to 10 SKUs',
      growth: 'Up to 35 SKUs',
      enterprise: 'Custom (50+ / Developments)',
    },
    {
      id: 'c2',
      feature: locale === 'ar' ? 'توافق الواقع المعزز' : 'WebAR / Quick Look / Scene Viewer',
      starter: '3D Viewer Only',
      growth: 'Full Dual GLB + USDZ',
      enterprise: 'Full Spatial + Calibration',
    },
    {
      id: 'c3',
      feature: locale === 'ar' ? 'تكامل المتاجر' : 'E-Commerce Integrations',
      starter: 'Embed Snippet',
      growth: 'Salla + Shopify + Embed',
      enterprise: 'All Platforms + Custom API',
    },
    {
      id: 'c4',
      feature: locale === 'ar' ? 'تحويل المخططات 2D إلى 3D' : '2D-to-3D Extrusion & Staging',
      starter: 'Optional Add-on',
      growth: 'Product Silhouettes',
      enterprise: 'Architectural CAD + Staging',
    },
  ];

  const handleSendEstimate = () => {
    const summaryText = `Estimator Scope: ${serviceScope} · ${skuCount} assets/units · Platform: ${platformTarget} · WebAR: ${
      includeWebAr ? 'Yes' : 'No'
    } · 2D-to-3D: ${include2dTo3d ? 'Yes' : 'No'} · Indicative Estimate: ${formatAmount(estimate.lowUsd)} - ${formatAmount(
      estimate.highUsd
    )} (~${estimate.weeks} weeks).`;
    navigate('contact', null, {
      inquiryService: serviceScope,
      inquiryNotes: summaryText,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.pricing }]} />
          <SectionHeading
          level={1}
            title={locale === 'ar' ? 'خطط التعاون وحاسبة نطاق المشاريع' : 'Engagement Plans & Interactive Scope Estimator'}
            subtitle={
              locale === 'ar'
                ? 'نطاقات تسعير واضحة للتجارة الإلكترونية والمطورين العقاريين مع إمكانية تحويل التقدير مباشرة إلى عرض سعر رسمي.'
                : 'Transparent scoping structures for e-commerce catalogs and property developments. Generate an indicative timeline and route it straight to a formal proposal.'
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <SegmentedControl
            size="sm"
            value={billing}
            onChange={setBilling}
            ariaLabel="Billing cadence"
            options={[
              { value: 'project', label: locale === 'ar' ? 'لكل مشروع' : 'Per Project' },
              { value: 'monthly', label: locale === 'ar' ? 'اشتراك شهري' : 'Monthly Hosting' },
            ]}
          />
          <div className="w-28">
            <Select
              size="sm"
              align="end"
              ariaLabel="Currency"
              value={currency}
              onChange={(c) => setCurrency(c as CurrencyCode)}
              options={[
                { value: 'USD', label: 'USD' },
                { value: 'EGP', label: 'EGP' },
                { value: 'SAR', label: 'SAR' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Pricing Tiers */}
      <StaggerGroup immediate staggerDelay={0.06} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <StaggerItem key={plan.id}>
            <SpotlightCard
              className={`h-full p-6 ${
                plan.featured ? 'border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/20' : ''
              }`}
            >
              <div className="h-full flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{plan.audience}</span>
                    {plan.featured && <StatusLabel label={locale === 'ar' ? 'الأكثر طلباً' : 'Popular'} tone="info" />}
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{plan.name}</h2>
                    <div className="mt-2 flex items-baseline gap-1.5 overflow-hidden">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={`${billing}-${currency}-${plan.id}`}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.16, ease: MOTION_EASE }}
                          className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white"
                        >
                          {formatAmount(billing === 'monthly' ? plan.usdMonthly : plan.usdProject)}
                        </motion.span>
                      </AnimatePresence>
                      <span className="text-xs text-slate-500">
                        {billing === 'monthly'
                          ? locale === 'ar'
                            ? '/ شهر'
                            : '/ month'
                          : locale === 'ar'
                            ? 'تقدير تأسيس'
                            : 'base scope'}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{plan.summary}</p>

                  <ul className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                    {plan.bullets.map((b, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <PrimaryButton
                  type="button"
                  onClick={() =>
                    navigate('contact', null, {
                      inquiryService: '3D Product Viewer',
                      inquiryNotes: `Interested in ${plan.name} (${billing} · ${formatAmount(
                        billing === 'monthly' ? plan.usdMonthly : plan.usdProject
                      )})`,
                    })
                  }
                >
                  <span>{locale === 'ar' ? 'اطلب هذه الباقة' : 'Select Plan & Request Quote'}</span>
                  <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                </PrimaryButton>
              </div>
            </SpotlightCard>
          </StaggerItem>
        ))}
      </StaggerGroup>

      {/* Interactive Scope Estimator */}
      <RevealOnScroll>
        <Card padding="lg" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {locale === 'ar' ? 'حاسبة تكلفة ونطاق المشروع' : 'Interactive 3D & WebAR Scope Estimator'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {locale === 'ar' ? 'نوع الحل الأساسي' : 'Primary Solution'}
              </span>
              <Select
                value={serviceScope}
                onChange={setServiceScope}
                ariaLabel="Primary Solution"
                options={[
                  { value: '3D Product Viewer', label: '3D Product Viewer' },
                  { value: 'AR for E-Commerce', label: 'AR for E-Commerce' },
                  { value: 'Interactive Real Estate', label: 'Interactive Real Estate' },
                  { value: 'Floor Plan Visualization', label: 'Floor Plan Visualization' },
                ]}
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {locale === 'ar' ? 'منصة التكامل المستهدفة' : 'Target Integration'}
              </span>
              <Select
                value={platformTarget}
                onChange={setPlatformTarget}
                ariaLabel="Target Integration"
                options={[
                  { value: 'Salla App', label: 'Salla App Store' },
                  { value: 'Shopify', label: 'Shopify Storefront' },
                  { value: 'Custom Web SDK', label: 'Custom Web / Sales Gallery' },
                ]}
              />
            </div>
          </div>

          <RangeSlider
            id="sku-count-range"
            label={
              locale === 'ar'
                ? 'عدد المنتجات أو الوحدات المعمارية'
                : 'Number of Products (SKUs) or Architectural Units'
            }
            value={skuCount}
            min={5}
            max={80}
            step={5}
            formatValue={(v) => `${v} units`}
            onChange={setSkuCount}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <Switch
              checked={includeWebAr}
              onChange={setIncludeWebAr}
              label={locale === 'ar' ? 'تفعيل الواقع المعزز WebAR + USDZ' : 'Include WebAR + Quick Look'}
              description={locale === 'ar' ? 'معاينة فورية بالكاميرا على الجوال' : 'True-scale mobile camera placement'}
            />
            <Switch
              checked={include2dTo3d}
              onChange={setInclude2dTo3d}
              label={locale === 'ar' ? 'مسار التحويل من 2D إلى 3D' : 'Include 2D-to-3D Conversion'}
              description={locale === 'ar' ? 'إنطلاقاً من صور أو مخططات ثنائية الأبعاد' : 'Build 3D assets from photos or blueprints'}
            />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6 space-y-5">
          <div>
            <div className="text-xs font-medium text-slate-500">
              {locale === 'ar' ? 'النطاق التقديري الاسترشادي' : 'Indicative Project Scope Estimate'}
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {formatAmount(estimate.lowUsd)} – {formatAmount(estimate.highUsd)}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {locale === 'ar'
                ? `المدة المتوقعة للتنفيذ: ~${estimate.weeks} أسابيع`
                : `Estimated delivery window: ~${estimate.weeks} weeks`}
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {locale === 'ar'
              ? 'هذه الحاسبة تعطي تقديراً أولياً بناءً على حجم الكتالوج ومتطلبات التكامل، ويتم اعتماد السعر النهائي بعد مراجعة الملفات.'
              : 'Indicative scope range computed from unit count and delivery targets. Final commercial quotes are confirmed in our CRM after asset review.'}
          </p>

          <div className="flex flex-wrap gap-2">
            <MagneticButton className="w-full" strength={0.12}>
              <PrimaryButton type="button" onClick={handleSendEstimate} className="w-full">
                <span>{locale === 'ar' ? 'تحويل التقدير لطلب عرض سعر' : 'Send Estimate to Quote Pipeline'}</span>
                <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
              </PrimaryButton>
            </MagneticButton>
            <SecondaryButton type="button" onClick={() => navigate('integrations')} className="w-full">
              {locale === 'ar' ? 'استعراض التكاملات التقنية' : 'Inspect Embed SDK & Integrations'}
            </SecondaryButton>
          </div>
        </div>
      </Card>
      </RevealOnScroll>

      {/* Comparison Matrix */}
      <RevealOnScroll className="space-y-4">
        <SectionHeading title={locale === 'ar' ? 'مقارنة المزايا والحدود التقنية' : 'Plan Specification Matrix'} />
        <DataTable
          data={comparisonRows}
          keyExtractor={(r) => r.id}
          columns={[
            {
              key: 'feature',
              header: locale === 'ar' ? 'المعيار' : 'Capability',
              render: (r) => <span className="font-semibold text-slate-900 dark:text-white">{r.feature}</span>,
            },
            {
              key: 'starter',
              header: locale === 'ar' ? 'الانطلاق' : 'Catalog Starter',
              render: (r) => r.starter,
            },
            {
              key: 'growth',
              header: locale === 'ar' ? 'النمو AR' : 'Growth WebAR',
              render: (r) => <span className="font-medium text-blue-600 dark:text-blue-400">{r.growth}</span>,
            },
            {
              key: 'enterprise',
              header: locale === 'ar' ? 'المؤسسات والعقارات' : 'Enterprise Spatial',
              render: (r) => r.enterprise,
            },
          ]}
        />
      </RevealOnScroll>
    </div>
  );
};
