import React, { Suspense, lazy, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Box, Check, Code2, Copy, Eye, LayoutGrid, Layers, Table2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  AnimatedCounter,
  MOTION_EASE,
  SpotlightCard,
  StaggerGroup,
  StaggerItem,
} from '../components/motion';
import {
  Breadcrumb,
  Card,
  DataTable,
  EmptyState,
  Modal,
  PrimaryButton,
  SearchInput,
  SecondaryButton,
  SectionHeading,
  SegmentedControl,
  Select,
  SkeletonBlock,
  StatCard,
  StatusLabel,
  Switch,
} from '../components/ui';
import type { Model3DAsset } from '../types/platform';

const ModelViewer = lazy(() => import('../three/ModelViewer').then((m) => ({ default: m.ModelViewer })));
const CustomModelDropViewer = lazy(() =>
  import('../three/CustomModelDropViewer').then((m) => ({ default: m.CustomModelDropViewer }))
);

export const CatalogPage: React.FC = () => {
  const { bootstrap, locale, navigate, pushToast, t } = useApp();
  const models = bootstrap?.models || [];

  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [inspectModel, setInspectModel] = useState<Model3DAsset | null>(null);
  const [inspectTab, setInspectTab] = useState<'viewer' | 'inspector'>('viewer');
  const [embedModel, setEmbedModel] = useState<Model3DAsset | null>(null);
  const [embedEnableAr, setEmbedEnableAr] = useState(true);
  const [embedEnableRuler, setEmbedEnableRuler] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    models.forEach((m) => set.add(m.category));
    return ['ALL', ...Array.from(set)];
  }, [models]);

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return models.filter((m) => {
      if (formatFilter !== 'ALL' && m.format !== formatFilter) return false;
      if (categoryFilter !== 'ALL' && m.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.slug.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [models, search, formatFilter, categoryFilter]);

  const totalSizeMb = useMemo(
    () => (models.reduce((acc, m) => acc + m.fileSizeKb, 0) / 1024).toFixed(2),
    [models]
  );

  const avgPolys = useMemo(() => {
    if (!models.length) return 0;
    return Math.round(models.reduce((acc, m) => acc + m.polyCount, 0) / models.length);
  }, [models]);

  const buildEmbedSnippet = (asset: Model3DAsset) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://stepinside.me';
    return `<iframe
  src="${origin}/studio?model=${asset.modelType}&ar=${embedEnableAr ? '1' : '0'}&ruler=${embedEnableRuler ? '1' : '0'}"
  title="${asset.name} — StepInside 3D Viewer"
  width="100%"
  height="540"
  style="border:0;border-radius:16px;"
  allow="xr-spatial-tracking; camera; fullscreen"
  loading="lazy"
></iframe>`;
  };

  const handleCopySnippet = async (asset: Model3DAsset) => {
    try {
      await navigator.clipboard.writeText(buildEmbedSnippet(asset));
      setCopiedId(asset.id);
      pushToast('success', locale === 'ar' ? 'تم نسخ كود التضمين' : 'Embed snippet copied to clipboard');
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      pushToast('info', locale === 'ar' ? 'حدد الكود لنسخه يدوياً' : 'Select snippet text to copy manually');
    }
  };

  const statusTone = (status: Model3DAsset['status']) => {
    if (status === 'PUBLISHED') return 'success';
    if (status === 'REVIEW') return 'warning';
    return 'neutral';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.catalog }]} />
        <SectionHeading
          level={1}
          title={locale === 'ar' ? 'مكتبة الأصول ثلاثية الأبعاد ومعاينة التضمين' : '3D Asset Catalog & Embed Showcase'}
          subtitle={
            locale === 'ar'
              ? 'استعرض المجسمات المضغوطة بصيغ GLB و glTF و USDZ، واختبرها مباشرة في استوديو 3D أو انسخ كود التضمين لمتجرك.'
              : 'Browse Draco & KTX2-optimized GLB, glTF, and USDZ assets. Inspect geometry live in WebGL2, launch in 3D Studio, or generate store embed snippets.'
          }
        />
      </div>

      {/* Summary Telemetry Bar */}
      <StaggerGroup immediate staggerDelay={0.05} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StaggerItem>
          <StatCard
            label={locale === 'ar' ? 'إجمالي الأصول' : 'Catalog Assets'}
            value={<AnimatedCounter value={models.length} />}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label={locale === 'ar' ? 'الحجم الإجمالي المضغوط' : 'Compressed Library'}
            value={<AnimatedCounter value={Number(totalSizeMb)} decimals={2} suffix=" MB" />}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label={locale === 'ar' ? 'متوسط المضلعات' : 'Mean Polygon Budget'}
            value={<AnimatedCounter value={avgPolys} />}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label={locale === 'ar' ? 'الصيغ المدعومة' : 'Delivery Formats'}
            value="GLB · glTF · USDZ"
          />
        </StaggerItem>
      </StaggerGroup>

      {/* Search & Filter Toolbar */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={locale === 'ar' ? 'ابحث بالاسم أو التصنيف أو المعرّف...' : 'Search by model name, slug, or category...'}
          className="flex-1 min-w-[220px]"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-48">
            <Select
              size="sm"
              ariaLabel="Category filter"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={categories.map((cat) => ({
                value: cat,
                label: cat === 'ALL' ? (locale === 'ar' ? 'كل التصنيفات' : 'All Categories') : cat,
              }))}
            />
          </div>

          <SegmentedControl
            size="sm"
            value={formatFilter}
            onChange={setFormatFilter}
            ariaLabel="Format filter"
            options={[
              { value: 'ALL', label: locale === 'ar' ? 'الكل' : 'All' },
              { value: 'GLB', label: 'GLB' },
              { value: 'glTF', label: 'glTF' },
              { value: 'USDZ', label: 'USDZ' },
            ]}
          />

          <SegmentedControl
            size="sm"
            value={viewMode}
            onChange={setViewMode}
            ariaLabel="Catalog layout"
            options={[
              { value: 'grid', icon: <LayoutGrid className="w-3.5 h-3.5" />, ariaLabel: 'Grid view' },
              { value: 'table', icon: <Table2 className="w-3.5 h-3.5" />, ariaLabel: 'Table view' },
            ]}
          />
        </div>
      </Card>

      {/* Catalog Results */}
      {!bootstrap ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonBlock className="h-64" />
          <SkeletonBlock className="h-64" />
          <SkeletonBlock className="h-64" />
        </div>
      ) : filteredModels.length === 0 ? (
        <EmptyState
          title={locale === 'ar' ? 'لا توجد نماذج مطابقة' : 'No matching 3D assets'}
          description={
            locale === 'ar'
              ? 'جرّب تغيير معايير البحث أو تصفية الصيغ لعرض كافة النماذج.'
              : 'Reset your search or format filter to explore the full StepInside asset library.'
          }
          actionLabel={locale === 'ar' ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
          onAction={() => {
            setSearch('');
            setFormatFilter('ALL');
            setCategoryFilter('ALL');
          }}
        />
      ) : (
        <AnimatePresence mode="wait">
          {viewMode === 'table' ? (
          <motion.div
            key="table-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: MOTION_EASE }}
          >
            <DataTable
              data={filteredModels}
              keyExtractor={(m) => m.id}
              columns={[
                {
                  key: 'name',
                  header: locale === 'ar' ? 'الأصل ثلاثي الأبعاد' : 'Asset',
                  sortValue: (m) => m.name,
                  render: (m) => (
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{m.name}</div>
                      <div className="text-slate-500">{m.category} · v{m.version}</div>
                    </div>
                  ),
                },
                {
                  key: 'format',
                  header: locale === 'ar' ? 'الصيغة' : 'Format',
                  cellClassName: 'font-mono',
                  render: (m) => m.format,
                },
                {
                  key: 'polys',
                  header: locale === 'ar' ? 'المضلعات' : 'Polygons',
                  align: 'end',
                  sortValue: (m) => m.polyCount,
                  cellClassName: 'font-mono tabular-nums',
                  render: (m) => m.polyCount.toLocaleString(),
                },
                {
                  key: 'size',
                  header: locale === 'ar' ? 'الحجم' : 'Size',
                  align: 'end',
                  sortValue: (m) => m.fileSizeKb,
                  cellClassName: 'font-mono tabular-nums',
                  render: (m) => `${m.fileSizeKb} KB`,
                },
                {
                  key: 'status',
                  header: locale === 'ar' ? 'الحالة' : 'Status',
                  render: (m) => <StatusLabel label={m.status} tone={statusTone(m.status)} />,
                },
                {
                  key: 'actions',
                  header: locale === 'ar' ? 'إجراءات' : 'Actions',
                  align: 'end',
                  render: (m) => (
                    <div className="inline-flex items-center gap-2">
                      <SecondaryButton type="button" size="sm" onClick={() => setInspectModel(m)}>
                        <Eye className="w-3.5 h-3.5" />
                        <span>{locale === 'ar' ? 'معاينة' : 'Inspect'}</span>
                      </SecondaryButton>
                      <PrimaryButton type="button" size="sm" onClick={() => setEmbedModel(m)}>
                        <Code2 className="w-3.5 h-3.5" />
                        <span>{locale === 'ar' ? 'تضمين' : 'Embed'}</span>
                      </PrimaryButton>
                    </div>
                  ),
                },
              ]}
            />
          </motion.div>
        ) : (
          <motion.div
            key="grid-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: MOTION_EASE }}
          >
            <StaggerGroup immediate staggerDelay={0.04} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredModels.map((asset) => (
                <StaggerItem key={asset.id}>
                  <SpotlightCard className="h-full p-6">
                    <div className="h-full flex flex-col justify-between gap-5">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                              {asset.format} · v{asset.version} · {asset.compressionStatus}
                            </div>
                            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{asset.name}</h2>
                          </div>
                          <StatusLabel label={asset.status} tone={statusTone(asset.status)} />
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400">{asset.category}</p>

                        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                          <div>
                            <div className="text-slate-500">{locale === 'ar' ? 'المضلعات' : 'Polygons'}</div>
                            <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                              {asset.polyCount.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">{locale === 'ar' ? 'حجم الملف' : 'Payload'}</div>
                            <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                              {asset.fileSizeKb} KB
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">{locale === 'ar' ? 'النموذج' : 'Scene Rig'}</div>
                            <div className="font-mono font-semibold text-slate-900 dark:text-white">{asset.modelType}</div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <PrimaryButton type="button" size="sm" onClick={() => setInspectModel(asset)}>
                          <Eye className="w-3.5 h-3.5" />
                          <span>{locale === 'ar' ? 'فحص 3D و AR' : 'Inspect 3D / AR'}</span>
                        </PrimaryButton>
                        <SecondaryButton
                          type="button"
                          size="sm"
                          onClick={() => navigate('studio', null, { model: asset.modelType })}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>{locale === 'ar' ? 'فتح بالاستوديو' : 'Open Studio'}</span>
                        </SecondaryButton>
                        <SecondaryButton type="button" size="sm" onClick={() => setEmbedModel(asset)}>
                          <Code2 className="w-3.5 h-3.5" />
                          <span>{locale === 'ar' ? 'كود التضمين' : 'Embed Code'}</span>
                        </SecondaryButton>
                      </div>
                    </div>
                  </SpotlightCard>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </motion.div>
        )}
        </AnimatePresence>
      )}

      {/* Quick 3D Inspect Modal */}
      <Modal
        open={Boolean(inspectModel)}
        onClose={() => {
          setInspectModel(null);
          setInspectTab('viewer');
        }}
        title={inspectModel?.name}
        subtitle={
          inspectModel
            ? `${inspectModel.format} · ${inspectModel.polyCount.toLocaleString()} polys · ${inspectModel.fileSizeKb} KB`
            : undefined
        }
        icon={<Box className="w-4 h-4 text-blue-600" />}
        size="xl"
      >
        {inspectModel && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SegmentedControl
                variant="segmented"
                value={inspectTab}
                onChange={(val) => setInspectTab(val as 'viewer' | 'inspector')}
                ariaLabel={locale === 'ar' ? 'وضع الفحص ثلاثي الأبعاد' : '3D Inspection Mode'}
                options={[
                  { value: 'viewer', label: locale === 'ar' ? 'عارض 3D والواقع المعزز' : 'Interactive 3D & AR' },
                  { value: 'inspector', label: locale === 'ar' ? 'فاحص الهندسة و GLB' : 'Geometry & GLB Inspector' },
                ]}
              />
            </div>
            <Suspense fallback={<SkeletonBlock className="h-[460px] w-full rounded-xl" />}>
              {inspectTab === 'viewer' ? (
                <ModelViewer
                  modelType={inspectModel.modelType}
                  showModelSwitcher={false}
                  heightClass="h-[460px]"
                  label={inspectModel.name}
                />
              ) : (
                <CustomModelDropViewer initialModel={inspectModel.modelType} heightClass="h-[460px]" />
              )}
            </Suspense>
          </div>
        )}
      </Modal>

      {/* Embed Code Generator Modal */}
      <Modal
        open={Boolean(embedModel)}
        onClose={() => setEmbedModel(null)}
        title={
          embedModel
            ? locale === 'ar'
              ? `كود تضمين: ${embedModel.name}`
              : `Embed Snippet: ${embedModel.name}`
            : ''
        }
        subtitle={locale === 'ar' ? 'متوافق مع Shopify و Salla والصفحات المخصصة' : 'Ready for Salla, Shopify, and custom storefronts'}
        icon={<Code2 className="w-4 h-4 text-blue-600" />}
        size="md"
        footer={
          embedModel ? (
            <>
              <SecondaryButton type="button" size="sm" onClick={() => setEmbedModel(null)}>
                {t.global.close}
              </SecondaryButton>
              <PrimaryButton type="button" size="sm" onClick={() => void handleCopySnippet(embedModel)}>
                {copiedId === embedModel.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{locale === 'ar' ? 'نسخ الكود' : 'Copy Snippet'}</span>
              </PrimaryButton>
            </>
          ) : null
        }
      >
        {embedModel && (
          <div className="space-y-4">
            <div className="space-y-3">
              <Switch
                checked={embedEnableAr}
                onChange={setEmbedEnableAr}
                label={locale === 'ar' ? 'تفعيل زر الواقع المعزز AR' : 'Enable WebAR Camera Button'}
              />
              <Switch
                checked={embedEnableRuler}
                onChange={setEmbedEnableRuler}
                label={locale === 'ar' ? 'إظهار مسطرة القياس المترية 3D' : 'Show 3D Metric Scale Ruler'}
              />
            </div>

            <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-4 text-[11px] font-mono overflow-x-auto leading-relaxed">
              {buildEmbedSnippet(embedModel)}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
};
