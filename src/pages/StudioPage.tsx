import React, { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Box, Check, Compass, Layers, Palette, ScanLine, Share2 } from 'lucide-react';
import { useApp, type StudioWorkbenchId } from '../contexts/AppContext';
import { MOTION_EASE, StaggerGroup, StaggerItem } from '../components/motion';
import {
  Breadcrumb,
  Card,
  SecondaryButton,
  SectionHeading,
  SegmentedControl,
  SkeletonBlock,
} from '../components/ui';
import type { ModelKind } from '../three/proceduralModels';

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
const CustomModelDropViewer = lazy(() =>
  import('../three/CustomModelDropViewer').then((m) => ({ default: m.CustomModelDropViewer }))
);

interface WorkbenchMeta {
  id: StudioWorkbenchId;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  tabEn: string;
  tabAr: string;
  icon: React.ReactNode;
}

const WORKBENCHES: WorkbenchMeta[] = [
  {
    id: 'studio',
    titleEn: '01. Spatial Product, Pendant & Room Calibration Viewer',
    titleAr: '01. عارض المنتجات والمساحات ومعايرة السقف والواقع المعزز',
    subtitleEn:
      'Calibrate ceiling height (2.4m–4.1m), drop cord geometry, HDR room lighting presets (Daylight, Studio, Warm Evening) with exposure & reflection controls, 3D scale ruler, and binary .GLB export.',
    subtitleAr:
      'معايرة ارتفاع السقف (2.4–4.1م)، وضبط تدلي الإضاءة، وإعدادات إضاءة HDR (ضوء النهار، استوديو، مساء دافئ) مع التحكم بالتعريض والانعكاس ومسطرة القياس وتصدير .GLB.',
    tabEn: 'Product & Room Rig',
    tabAr: 'المنتج والغرفة',
    icon: <Box className="w-3.5 h-3.5" />,
  },
  {
    id: 'configurator',
    titleEn: '02. Multi-Zone E-Commerce PBR Material Configurator',
    titleAr: '02. مكوّن الخامات الفيزيائية متعدد المناطق للتجارة الإلكترونية',
    subtitleEn:
      'Independently customize timber/metal frame, fabric/stone upholstery, and anodized trim hardware with live Variant SKU code and downloadable .GLB assets.',
    subtitleAr:
      'تخصيص الهيكل والقماش والإكسسوار بشكل مستقل مع توليد رمز SKU مباشر وتصدير ملف .GLB للمتاجر.',
    tabEn: 'PBR Configurator',
    tabAr: 'تخصيص الخامات',
    icon: <Palette className="w-3.5 h-3.5" />,
  },
  {
    id: 'tour',
    titleEn: '03. Interactive Walkable Real Estate 3D Tour',
    titleAr: '03. جولة عقارية ثلاثية الأبعاد تفاعلية قابلة للتجوال',
    subtitleEn:
      'Navigate 5 clickable architectural waypoints across the coastal villa, switch to WASD walkthrough mode, and scrub daylight hours from dawn to night.',
    subtitleAr:
      'تنقل عبر 5 نقاط معمارية داخل الفيلا التفاعلية مع وضع المشي الحر والتحكم في توقيت الإضاءة من الفجر للمساء.',
    tabEn: 'Real Estate Tour',
    tabAr: 'جولة عقارية 3D',
    icon: <Compass className="w-3.5 h-3.5" />,
  },
  {
    id: 'floorplan',
    titleEn: '04. 2D-to-3D Floor Plan & Staging Workbench',
    titleAr: '04. ورشة تحويل المخططات الهندسية 2D إلى 3D',
    subtitleEn:
      'Upload or switch blueprint layouts, extrude partition wall height, adjust daylight azimuth, toggle interior staging furniture, and export GLB.',
    subtitleAr:
      'ارفع مخططاً هندسياً أو اختر قالباً جاهزاً لتحويله إلى مجسم معماري مع التحكم في ارتفاع الجدران والأثاث وزاوية الشمس.',
    tabEn: '2D-to-3D Floor Plan',
    tabAr: 'مخطط 2D إلى 3D',
    icon: <Layers className="w-3.5 h-3.5" />,
  },
  {
    id: 'inspector',
    titleEn: '05. Client-Side .GLB / .glTF Geometry & Bounding Inspector',
    titleAr: '05. فاحص ملفات .GLB و .glTF الهندسي داخل المتصفح',
    subtitleEn:
      'Drop any local .glb or .gltf file directly in-browser to audit triangle budget, material count, exact metric dimensions, wireframe mesh, and normalized GLB export.',
    subtitleAr:
      'اسحب أي ملف .glb أو .gltf لفحص عدد المثلثات والخامات والأبعاد المترية والشبكة الهندسية مع تصدير نسخة معايرة.',
    tabEn: 'GLB Inspector',
    tabAr: 'فحص ملفات GLB',
    icon: <ScanLine className="w-3.5 h-3.5" />,
  },
];

export const StudioPage: React.FC = () => {
  const { locale, navigate, pushToast, studioDraft, t } = useApp();
  const [activeWorkbench, setActiveWorkbench] = useState<StudioWorkbenchId>(
    studioDraft.workbench || 'studio'
  );
  const [selectedModel, setSelectedModel] = useState<ModelKind>(studioDraft.model || 'armchair');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (studioDraft.model) {
      setSelectedModel(studioDraft.model);
    }
  }, [studioDraft.model]);

  useEffect(() => {
    if (studioDraft.workbench) {
      setActiveWorkbench(studioDraft.workbench);
    }
  }, [studioDraft.workbench]);

  const syncStudioUrl = (workbench: StudioWorkbenchId, model: ModelKind) => {
    const nextUrl = `/studio?workbench=${workbench}&model=${model}`;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
  };

  const handleWorkbenchChange = (next: StudioWorkbenchId) => {
    setActiveWorkbench(next);
    syncStudioUrl(next, selectedModel);
  };

  const handleModelChange = (next: ModelKind) => {
    setSelectedModel(next);
    syncStudioUrl(activeWorkbench, next);
  };

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}/studio?workbench=${activeWorkbench}&model=${selectedModel}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      pushToast('success', locale === 'ar' ? 'تم نسخ رابط الاستوديو المباشر' : 'Copied shareable studio link');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      pushToast('error', locale === 'ar' ? 'تعذر النسخ التلقائي' : 'Clipboard copy unavailable');
    }
  };

  const currentMeta = WORKBENCHES.find((w) => w.id === activeWorkbench) || WORKBENCHES[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.studio }]} />
          <SectionHeading
          level={1}
            title={locale === 'ar' ? 'استوديو StepInside التفاعلي 3D والواقع المعزز' : 'StepInside Interactive 3D & AR Studio'}
            subtitle={
              locale === 'ar'
                ? 'منصة هندسية متكاملة لمعايرة المنتجات، وتخصيص الخامات، والجولات العقارية، وتحويل المخططات، وفحص ملفات GLB.'
                : 'Complete WebGL engineering suite for product & ceiling calibration, 3-zone PBR configuration, walkable real estate tours, 2D-to-3D extrusion, and local GLB validation.'
            }
          />
        </div>

        <SecondaryButton type="button" size="sm" onClick={() => void handleShareLink()}>
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{locale === 'ar' ? 'نسخ رابط الاستوديو' : 'Copy Workbench Link'}</span>
        </SecondaryButton>
      </div>

      {/* Studio Telemetry & Pipeline Specs */}
      <StaggerGroup immediate staggerDelay={0.05} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StaggerItem>
          <Card padding="sm" className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {locale === 'ar' ? 'بيئة العرض التفاعلية' : 'Active Studio Workbenches'}
            </div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {locale === 'ar' ? '٥ أدوات متكاملة' : '5 Live 3D Engines'}
            </div>
          </Card>
        </StaggerItem>
        <StaggerItem>
          <Card padding="sm" className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {locale === 'ar' ? 'محرك الإضاءة الفيزيائي' : 'Physically Based Lighting'}
            </div>
            <div className="text-lg font-bold text-slate-900 dark:text-white">PMREM + ACES Filmic</div>
          </Card>
        </StaggerItem>
        <StaggerItem>
          <Card padding="sm" className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {locale === 'ar' ? 'مخرجات المتاجر والواقع المعزز' : 'Runtime Export Formats'}
            </div>
            <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">GLB / glTF / PNG</div>
          </Card>
        </StaggerItem>
      </StaggerGroup>

      {/* Single-Active-WebGL-Canvas Workbench Switcher (preserves GPU & WebGL contexts cleanly) */}
      <div className="space-y-4">
        <div className="overflow-x-auto pb-1">
          <SegmentedControl
            variant="buttons"
            value={activeWorkbench}
            onChange={(val) => handleWorkbenchChange(val as StudioWorkbenchId)}
            ariaLabel={locale === 'ar' ? 'اختيار أداة الاستوديو' : 'Select 3D Workbench'}
            options={WORKBENCHES.map((wb) => ({
              value: wb.id,
              label: locale === 'ar' ? wb.tabAr : wb.tabEn,
              icon: wb.icon,
            }))}
          />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeWorkbench}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: MOTION_EASE }}
            className="space-y-1"
          >
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {locale === 'ar' ? currentMeta.titleAr : currentMeta.titleEn}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {locale === 'ar' ? currentMeta.subtitleAr : currentMeta.subtitleEn}
            </p>
          </motion.div>
        </AnimatePresence>

        <Suspense fallback={<SkeletonBlock className="h-[560px] w-full rounded-2xl" />}>
          {activeWorkbench === 'studio' && (
            <ModelViewer modelType={selectedModel} onModelChange={handleModelChange} heightClass="h-[560px]" />
          )}
          {activeWorkbench === 'configurator' && (
            <MaterialConfigurator3D
              initialKind={selectedModel === 'kiosk' ? 'kiosk' : 'armchair'}
              heightClass="h-[560px]"
            />
          )}
          {activeWorkbench === 'tour' && <SpatialTourViewer heightClass="h-[560px]" />}
          {activeWorkbench === 'floorplan' && <FloorPlanWorkbench />}
          {activeWorkbench === 'inspector' && (
            <CustomModelDropViewer initialModel={selectedModel} heightClass="h-[560px]" />
          )}
        </Suspense>
      </div>
    </div>
  );
};
