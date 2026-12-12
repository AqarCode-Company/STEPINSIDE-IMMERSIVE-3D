import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { Breadcrumb, Card, SecondaryButton, SectionHeading, SkeletonBlock } from '../components/ui';
import type { ModelKind } from '../three/proceduralModels';

const ModelViewer = lazy(() => import('../three/ModelViewer').then((m) => ({ default: m.ModelViewer })));
const FloorPlanWorkbench = lazy(() =>
  import('../three/FloorPlanWorkbench').then((m) => ({ default: m.FloorPlanWorkbench }))
);

export const StudioPage: React.FC = () => {
  const { locale, navigate, pushToast, studioDraft, t } = useApp();
  const [selectedModel, setSelectedModel] = useState<ModelKind>(studioDraft.model || 'armchair');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (studioDraft.model) {
      setSelectedModel(studioDraft.model);
    }
  }, [studioDraft.model]);

  const handleModelChange = (next: ModelKind) => {
    setSelectedModel(next);
    const nextUrl = `/studio?model=${next}`;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
  };

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}/studio?model=${selectedModel}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      pushToast('success', locale === 'ar' ? 'تم نسخ رابط الاستوديو المباشر' : 'Copied shareable studio link');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      pushToast('error', locale === 'ar' ? 'تعذر النسخ التلقائي' : 'Clipboard copy unavailable');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.studio }]} />
          <SectionHeading
            title={locale === 'ar' ? 'استوديو StepInside التفاعلي 3D والواقع المعزز' : 'StepInside Interactive 3D & AR Studio'}
            subtitle={
              locale === 'ar'
                ? 'اختبر معايرة ارتفاع السقف، ومسطرة القياس ثلاثية الأبعاد، وإضاءة الغرفة، والتقاط الصور، ومحول المخططات الهندسية.'
                : 'Test ceiling height calibration, the 3D vertical scale ruler, room lighting ambiance presets, PNG snapshot export, AR calibration, and our 2D-to-3D floor plan workbench.'
            }
          />
        </div>

        <SecondaryButton type="button" size="sm" onClick={handleShareLink}>
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{locale === 'ar' ? 'نسخ رابط النموذج' : 'Copy Model Link'}</span>
        </SecondaryButton>
      </div>

      {/* Studio Telemetry & Pipeline Specs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="sm" className="space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'ar' ? 'نطاق معايرة السقف' : 'Ceiling Calibration Range'}
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">2.4m – 4.1m</div>
        </Card>
        <Card padding="sm" className="space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'ar' ? 'محرك الإضاءة الفيزيائي' : 'Physically Based Lighting'}
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-white">PMREM + ACES Filmic</div>
        </Card>
        <Card padding="sm" className="space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'ar' ? 'مخرجات المتاجر والواقع المعزز' : 'Runtime Export Formats'}
          </div>
          <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">GLB / glTF / USDZ</div>
        </Card>
      </div>

      {/* Full Calibration & PBR Showcase */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {locale === 'ar'
            ? '01. عارض المنتجات والمساحات ثلاثي الأبعاد'
            : '01. Spatial Product, Pendant & Room Calibration Viewer'}
        </h2>
        <Suspense fallback={<SkeletonBlock className="h-[560px] w-full rounded-2xl" />}>
          <ModelViewer modelType={selectedModel} onModelChange={handleModelChange} heightClass="h-[560px]" />
        </Suspense>
      </section>

      {/* 2D-to-3D Floor Plan Workbench */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {locale === 'ar' ? '02. ورشة تحويل المخططات 2D إلى 3D' : '02. 2D-to-3D Floor Plan & Staging Workbench'}
        </h2>
        <Suspense fallback={<SkeletonBlock className="h-[460px] w-full rounded-2xl" />}>
          <FloorPlanWorkbench />
        </Suspense>
      </section>
    </div>
  );
};
