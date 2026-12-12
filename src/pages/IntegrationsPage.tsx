import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Code2, Copy, Cpu, Layers, Plug, ShieldCheck } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { MOTION_EASE, RevealOnScroll, StaggerGroup, StaggerItem } from '../components/motion';
import {
  Accordion,
  Breadcrumb,
  Card,
  DataTable,
  PrimaryButton,
  RangeSlider,
  SecondaryButton,
  SectionHeading,
  SegmentedControl,
  Select,
  SkeletonBlock,
  StatusLabel,
  Switch,
} from '../components/ui';
import { detectDeviceCapabilities, type DeviceCapabilities } from '../three/arCapabilities';
import type { ModelKind } from '../three/proceduralModels';

const ModelViewer = lazy(() => import('../three/ModelViewer').then((m) => ({ default: m.ModelViewer })));

type PlatformTab = 'salla' | 'shopify' | 'woocommerce' | 'rest';

interface EndpointRow {
  id: string;
  method: 'GET' | 'POST' | 'PATCH';
  path: string;
  purpose: string;
}

export const IntegrationsPage: React.FC = () => {
  const { locale, navigate, pushToast, t } = useApp();

  const [capabilities, setCapabilities] = useState<DeviceCapabilities | null>(null);
  const [embedModel, setEmbedModel] = useState<ModelKind>('armchair');
  const [embedHeight, setEmbedHeight] = useState<number>(480);
  const [enableAr, setEnableAr] = useState<boolean>(true);
  const [enableRuler, setEnableRuler] = useState<boolean>(true);
  const [snippetFormat, setSnippetFormat] = useState<'iframe' | 'react'>('iframe');
  const [platformTab, setPlatformTab] = useState<PlatformTab>('salla');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    detectDeviceCapabilities().then((caps) => {
      if (active) setCapabilities(caps);
    });
    return () => {
      active = false;
    };
  }, []);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://stepinside.me';

  const generatedCode = useMemo(() => {
    const srcUrl = `${origin}/studio?model=${embedModel}&ar=${enableAr ? '1' : '0'}&ruler=${enableRuler ? '1' : '0'}`;
    if (snippetFormat === 'react') {
      return `<StepInsideViewer
  model="${embedModel}"
  height={${embedHeight}}
  enableAr={${enableAr}}
  showRuler={${enableRuler}}
  locale="${locale}"
/>`;
    }
    return `<iframe
  src="${srcUrl}"
  title="StepInside 3D & WebAR Viewer"
  width="100%"
  height="${embedHeight}"
  style="border:0;border-radius:16px;"
  allow="xr-spatial-tracking; camera; fullscreen"
  loading="lazy"
></iframe>`;
  }, [embedModel, embedHeight, enableAr, enableRuler, snippetFormat, locale, origin]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      pushToast('success', locale === 'ar' ? 'تم نسخ الكود إلى الحافظة' : 'Code snippet copied to clipboard');
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      pushToast('error', locale === 'ar' ? 'تعذر النسخ التلقائي' : 'Clipboard copy unavailable');
    }
  };

  const apiEndpoints: EndpointRow[] = [
    {
      id: 'ep-bootstrap',
      method: 'GET',
      path: '/api/bootstrap',
      purpose:
        locale === 'ar'
          ? 'جلب الحلول، القطاعات، النماذج ثلاثية الأبعاد، وإعدادات المتجر الثنائي اللغة'
          : 'Fetch bilingual solutions, industries, 3D catalog assets, and storefront CMS settings',
    },
    {
      id: 'ep-models',
      method: 'GET',
      path: '/api/models',
      purpose:
        locale === 'ar'
          ? 'قائمة ملفات GLB / glTF / USDZ المضغوطة وحالة الجاهزية'
          : 'List compressed GLB / glTF / USDZ assets, polygon budgets, and readiness status',
    },
    {
      id: 'ep-leads',
      method: 'POST',
      path: '/api/leads',
      purpose:
        locale === 'ar'
          ? 'إرسال طلبات العروض والمشاريع من المتجر مباشرة إلى نظام CRM'
          : 'Submit storefront demo and quotation requests directly into the StepInside CRM pipeline',
    },
    {
      id: 'ep-events',
      method: 'POST',
      path: '/api/analytics/events',
      purpose:
        locale === 'ar'
          ? 'تسجيل تفاعلات العرض ثلاثي الأبعاد وتشغيل الواقع المعزز'
          : 'Record first-party 3D model interaction, AR session launch, and quote conversion events',
    },
  ];

  const platformDocs: Record<
    PlatformTab,
    {
      title: string;
      badge: string;
      summary: string;
      steps: string[];
      code: string;
    }
  > = {
    salla: {
      title: locale === 'ar' ? 'تكامل منصة سلة (Salla App)' : 'Salla Storefront App Integration',
      badge: 'Verified MENA Focus',
      summary:
        locale === 'ar'
          ? 'ربط نماذج GLB وUSDZ مباشرة ببطاقة المنتج في متاجر سلة مع زر عرض الواقع المعزز في الغرفة.'
          : 'Attach compressed GLB and iOS USDZ product models directly to Salla product pages with native AR launch buttons.',
      steps: [
        locale === 'ar'
          ? '1. ربط معرف المنتج (SKU) مع سجل أصول StepInside في لوحة التحكم.'
          : '1. Map your Salla product SKU to an asset slug inside the StepInside 3D Assets repository.',
        locale === 'ar'
          ? '2. إدراج كود التضمين المتجاوب أو تفعيل تطبيق سلة لعرض الزر التفاعلي أسفل معرض الصور.'
          : '2. Inject the responsive StepInside embed container inside your Salla custom theme product block.',
        locale === 'ar'
          ? '3. يتم التوجيه تلقائياً إلى Quick Look على أجهزة iOS وScene Viewer/WebXR على Android.'
          : '3. Shoppers automatically launch iOS Quick Look or Android Scene Viewer / WebXR without external app installs.',
      ],
      code: `<!-- Salla Product Template Injection -->
<div data-stepinside-sku="{{ product.sku }}">
  ${generatedCode}
</div>`,
    },
    shopify: {
      title: locale === 'ar' ? 'تكامل متاجر شوبيفاي (Shopify)' : 'Shopify Theme App Extension',
      badge: 'GLB + USDZ Ready',
      summary:
        locale === 'ar'
          ? 'إضافة كتل العرض ثلاثي الأبعاد داخل قوالب Shopify OS 2.0 مع مزامنة المتغيرات والألوان.'
          : 'Drop a StepInside Liquid block into Shopify Online Store 2.0 templates with variant material presets.',
      steps: [
        locale === 'ar'
          ? '1. استخدم قسم Custom Liquid داخل صفحة المنتج لربط النموذج بالمتغير product.selected_or_first_available_variant.'
          : '1. Add a Custom Liquid section in the Shopify theme editor bound to your product SKU.',
        locale === 'ar'
          ? '2. فعّل مسطرة الأبعاد ثلاثية الأبعاد للمنتجات الكبيرة كالأثاث ووحدات الإضاءة.'
          : '2. Enable the 3D Vertical Scale Ruler for bulky categories such as armchairs, lighting, and kiosks.',
        locale === 'ar'
          ? '3. راقب تفاعلات العملاء عبر نقطة /api/analytics/events.'
          : '3. Track model interactions and AR launch completions through first-party telemetry.',
      ],
      code: `{% assign stepinside_model = product.metafields.stepinside.model_type | default: '${embedModel}' %}
<iframe
  src="${origin}/studio?model={{ stepinside_model }}&ar=${enableAr ? '1' : '0'}"
  width="100%"
  height="${embedHeight}"
  style="border:0;border-radius:16px;"
  allow="xr-spatial-tracking; camera; fullscreen"
></iframe>`,
    },
    woocommerce: {
      title: locale === 'ar' ? 'تكامل ووكومرس (WooCommerce / WordPress)' : 'WooCommerce & WordPress Hook',
      badge: 'PHP Shortcode',
      summary:
        locale === 'ar'
          ? 'تضمين العارض ثلاثي الأبعاد داخل تبويب المنتج أو أعلى تفاصيل WooCommerce عبر Shortcode خفيف.'
          : 'Embed the StepInside viewer inside WooCommerce single-product summaries using a clean iframe filter.',
      steps: [
        locale === 'ar'
          ? '1. أضف حقل stepinside_model المخصص في محرر منتجات WooCommerce.'
          : '1. Store a custom field key `stepinside_model` on each WooCommerce product.',
        locale === 'ar'
          ? '2. اعرض إطار التضمين داخل hook woocommerce_before_single_product_summary.'
          : '2. Output the iframe container inside the `woocommerce_before_single_product_summary` hook.',
      ],
      code: `add_action('woocommerce_before_single_product_summary', function() {
  echo '${generatedCode.replace(/\n/g, ' ')}';
}, 25);`,
    },
    rest: {
      title: locale === 'ar' ? 'واجهة البرمجة REST API' : 'REST API & Headless SDK',
      badge: 'JSON / WebGL2',
      summary:
        locale === 'ar'
          ? 'واجهة برمجة موحدة لإدارة الأصول ثلاثية الأبعاد، استقبال عملاء CRM، وتتبع التفاعلات المكانية.'
          : 'Headless endpoints for reading published 3D catalog manifests, creating CRM leads, and logging AR sessions.',
      steps: [
        locale === 'ar'
          ? '1. استعلم عن النماذج المنشورة عبر GET /api/models لتحميل أوزان المشهد ومسارات الضغط.'
          : '1. Query GET /api/models to hydrate storefront model manifests and compression metadata.',
        locale === 'ar'
          ? '2. أرسل استفسارات عروض الأسعار المخصصة عبر POST /api/leads.'
          : '2. Post storefront quote requests directly to POST /api/leads with JSON payloads.',
      ],
      code: `const res = await fetch('${origin}/api/models');
const { models } = await res.json();
console.log('Published StepInside 3D assets:', models);`,
    },
  };

  const activeDoc = platformDocs[platformTab];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div>
        <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.integrations }]} />
        <SectionHeading
          title={locale === 'ar' ? 'تكامل المتاجر وحزمة التطوير SDK' : 'Storefront Integrations & WebAR SDK'}
          subtitle={
            locale === 'ar'
              ? 'اربط عارض StepInside ثلاثي الأبعاد والواقع المعزز بمتاجر سلة وشوبيفاي وووكومرس أو عبر REST API خلال دقائق.'
              : 'Configure responsive 3D/WebAR embeds for Salla, Shopify, WooCommerce, or headless storefronts and inspect live device WebGL2 / WebXR readiness.'
          }
        />
      </div>

      {/* Live Device Capability Diagnostic */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {locale === 'ar' ? 'فحص جاهزية الجهاز الحالي للعرض والواقع المعزز' : 'Live Device WebGL2 & WebAR Diagnostic'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {capabilities
                  ? `GPU Renderer: ${capabilities.gpuRenderer}`
                  : locale === 'ar'
                    ? 'جاري فحص قدرات المتصفح...'
                    : 'Probing browser graphics & XR capabilities...'}
              </p>
            </div>
          </div>

          <StatusLabel
            label={
              capabilities?.webgl2Supported
                ? capabilities.isSoftwareGl
                  ? 'Software WebGL2'
                  : 'Hardware WebGL2 Ready'
                : 'Checking...'
            }
            tone={capabilities?.webgl2Supported ? 'success' : 'neutral'}
          />
        </div>

        <StaggerGroup immediate staggerDelay={0.05} className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <StaggerItem>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">WebGL2 PBR</span>
              <StatusLabel
                label={capabilities?.webgl2Supported ? 'Supported' : 'Blocked'}
                tone={capabilities?.webgl2Supported ? 'success' : 'danger'}
              />
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">WebXR AR</span>
              <StatusLabel
                label={capabilities?.webXrArSupported ? 'Native XR' : 'Modal Fallback'}
                tone={capabilities?.webXrArSupported ? 'success' : 'info'}
              />
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">iOS Quick Look</span>
              <StatusLabel
                label={capabilities?.quickLookSupported ? 'Detected' : 'USDZ Ready'}
                tone={capabilities?.quickLookSupported ? 'success' : 'neutral'}
              />
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Android Scene Viewer</span>
              <StatusLabel
                label={capabilities?.sceneViewerSupported ? 'Detected' : 'GLB Ready'}
                tone={capabilities?.sceneViewerSupported ? 'success' : 'neutral'}
              />
            </div>
          </StaggerItem>
        </StaggerGroup>
      </Card>

      {/* Interactive Embed Configurator + Live Preview */}
      <RevealOnScroll className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card padding="lg" className="lg:col-span-5 space-y-5">
          <div className="flex items-center gap-2">
            <Code2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {locale === 'ar' ? 'منشئ كود التضمين المباشر' : 'Interactive Embed Builder'}
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {locale === 'ar' ? 'النموذج ثلاثي الأبعاد الافتراضي' : 'Default 3D Asset'}
              </label>
              <Select
                value={embedModel}
                ariaLabel="Embed 3D Asset"
                onChange={(val) => setEmbedModel(val as ModelKind)}
                options={[
                  { value: 'armchair', label: locale === 'ar' ? 'كرسي استرخاء (أثاث)' : 'Velvet Lounge Armchair' },
                  { value: 'villa', label: locale === 'ar' ? 'فيلا سكنية (عقارات)' : 'Residential Villa Exterior' },
                  { value: 'floorplan', label: locale === 'ar' ? 'مخطط شقة غرفتين' : '2BR Apartment Floor Plan' },
                  { value: 'kiosk', label: locale === 'ar' ? 'جناح عرض تجاري' : 'Modular Retail Kiosk' },
                ]}
              />
            </div>

            <RangeSlider
              id="embed-height-slider"
              label={locale === 'ar' ? 'ارتفاع نافذة العرض' : 'Viewport Height'}
              value={embedHeight}
              min={360}
              max={640}
              step={20}
              formatValue={(v) => `${v}px`}
              onChange={setEmbedHeight}
            />

            <div className="space-y-2.5 pt-1">
              <Switch
                checked={enableAr}
                onChange={setEnableAr}
                label={locale === 'ar' ? 'تفعيل زر الواقع المعزز WebAR' : 'Enable WebAR Launch Control'}
              />
              <Switch
                checked={enableRuler}
                onChange={setEnableRuler}
                label={locale === 'ar' ? 'إظهار مسطرة المقياس العمودية' : 'Show 3D Vertical Scale Ruler'}
              />
            </div>

            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between">
                <SegmentedControl
                  size="xs"
                  value={snippetFormat}
                  onChange={setSnippetFormat}
                  ariaLabel="Snippet format"
                  options={[
                    { value: 'iframe', label: 'HTML <iframe>' },
                    { value: 'react', label: 'React SDK' },
                  ]}
                />
                <SecondaryButton type="button" size="sm" onClick={() => copyText('embed', generatedCode)}>
                  {copiedKey === 'embed' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{locale === 'ar' ? 'نسخ' : 'Copy'}</span>
                </SecondaryButton>
              </div>
              <pre className="rounded-xl bg-slate-950 text-slate-100 p-3.5 text-[11px] font-mono overflow-x-auto leading-relaxed">
                <code>{generatedCode}</code>
              </pre>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{locale === 'ar' ? 'معاينة حية لإعدادات التضمين' : 'Live Embed Sandbox Preview'}</span>
            <span className="font-mono tabular-nums">{embedHeight}px height</span>
          </div>
          <Suspense fallback={<SkeletonBlock className="h-[480px] w-full rounded-2xl" />}>
            <ModelViewer
              key={`${embedModel}-${enableRuler}-${enableAr}`}
              modelType={embedModel}
              onModelChange={setEmbedModel}
              showRulerDefault={enableRuler}
              enableArButton={enableAr}
              heightClass="h-[480px]"
              label={`Embed Preview · ${embedModel}`}
            />
          </Suspense>
        </div>
      </RevealOnScroll>

      {/* Platform Connectors */}
      <RevealOnScroll className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Plug className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {locale === 'ar' ? 'أدلة الربط حسب المنصة' : 'Platform Connectors'}
            </h2>
          </div>

          <SegmentedControl
            size="sm"
            value={platformTab}
            onChange={setPlatformTab}
            ariaLabel="E-commerce platform connector"
            options={[
              { value: 'salla', label: 'Salla App' },
              { value: 'shopify', label: 'Shopify' },
              { value: 'woocommerce', label: 'WooCommerce' },
              { value: 'rest', label: 'REST API' },
            ]}
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={platformTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: MOTION_EASE }}
          >
            <Card padding="lg" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{activeDoc.title}</h3>
                  <StatusLabel label={activeDoc.badge} tone="info" />
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{activeDoc.summary}</p>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {activeDoc.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
                <div className="pt-2 flex flex-wrap gap-3">
                  <PrimaryButton
                    type="button"
                    size="sm"
                    onClick={() =>
                      navigate('contact', null, {
                        inquiryService: 'AR for E-Commerce',
                        inquiryNotes: `Integration assistance requested for ${activeDoc.title} (model preset: ${embedModel}).`,
                      })
                    }
                  >
                    {locale === 'ar' ? 'طلب دعم الربط التقني' : 'Request Integration Support'}
                  </PrimaryButton>
                  <SecondaryButton type="button" size="sm" onClick={() => navigate('catalog')}>
                    <Layers className="w-3.5 h-3.5" />
                    <span>{locale === 'ar' ? 'استعراض الكتالوج' : 'Browse 3D Catalog'}</span>
                  </SecondaryButton>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono">{platformTab.toUpperCase()} Integration Snippet</span>
                  <SecondaryButton type="button" size="sm" onClick={() => copyText('platform', activeDoc.code)}>
                    {copiedKey === 'platform' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{locale === 'ar' ? 'نسخ' : 'Copy'}</span>
                  </SecondaryButton>
                </div>
                <pre className="rounded-xl bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                  <code>{activeDoc.code}</code>
                </pre>
              </div>
            </Card>
          </motion.div>
        </AnimatePresence>
      </RevealOnScroll>

      {/* REST API Reference Table */}
      <RevealOnScroll className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {locale === 'ar' ? 'مرجع نقاط الواجهة البرمجية (Endpoints)' : 'Core API Endpoints'}
        </h2>
        <DataTable
          data={apiEndpoints}
          keyExtractor={(row) => row.id}
          columns={[
            {
              key: 'method',
              header: 'Method',
              render: (row) => (
                <StatusLabel label={row.method} tone={row.method === 'GET' ? 'info' : 'success'} />
              ),
            },
            {
              key: 'path',
              header: 'Endpoint',
              cellClassName: 'font-mono text-xs font-semibold text-slate-900 dark:text-white',
              render: (row) => row.path,
            },
            {
              key: 'purpose',
              header: locale === 'ar' ? 'الوظيفة' : 'Description',
              render: (row) => <span className="text-slate-600 dark:text-slate-300">{row.purpose}</span>,
            },
          ]}
        />
      </RevealOnScroll>

      {/* Security & Delivery Accordion */}
      <Accordion
        items={[
          {
            id: 'cdn-cors',
            title:
              locale === 'ar'
                ? 'كيف يتم تحسين أحجام الملفات وتوافق CORS مع المتاجر؟'
                : 'How are GLB/USDZ payloads optimized for storefront loading speed?',
            content:
              locale === 'ar'
                ? 'تستخدم StepInside ضغط Draco للهندسة ثلاثية الأبعاد وKTX2 للخامات بحيث يظل معظم الأثاث والمنتجات بين 1.4 إلى 3.5 ميجابايت مع تحميل متأخر (lazy loading).'
                : 'StepInside applies Draco mesh compression and KTX2 GPU textures so standard retail SKUs stream within 1.4–3.5 MB without blocking initial storefront paint.',
          },
          {
            id: 'ar-fallback',
            title:
              locale === 'ar'
                ? 'ماذا يحدث إذا فتح المستخدم الرابط على متصفح لا يدعم WebXR؟'
                : 'What happens if a shopper opens the embed on a device without WebXR?',
            content:
              locale === 'ar'
                ? 'يعرض العارض تلقائياً نافذة معايرة الكاميرا ووضع المحاكاة المكتبي أو التوجيه إلى iOS Quick Look وAndroid Scene Viewer.'
                : 'The viewer detects browser capabilities in real time and transitions smoothly to iOS Quick Look, Android Scene Viewer, or interactive desktop camera calibration.',
          },
        ]}
      />

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
        <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
        <span>
          {locale === 'ar'
            ? 'للتنسيق الهندسي المباشر أو طلب صلاحيات API مخصصة: technicalsupport@stepinside.me'
            : 'For enterprise webhook configuration or custom domain whitelisting, reach technicalsupport@stepinside.me.'}
        </span>
      </div>
    </div>
  );
};
