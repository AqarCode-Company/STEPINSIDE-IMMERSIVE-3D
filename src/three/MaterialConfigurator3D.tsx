import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileBox,
  Maximize2,
  Minimize2,
  Palette,
  RotateCcw,
  RotateCw,
  Sun,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { IconButton, RangeSlider, SegmentedControl, StatusLabel, Tooltip } from '../components/ui';
import {
  HDR_LIGHTING_PRESETS,
  HdrEnvironmentManager,
  type HdrLightingPresetId,
} from './hdrLightingPresets';
import { buildProceduralModel, type BuiltProceduralModel } from './proceduralModels';
import { createBoucleTexture, createContactShadowTexture, createTravertineTexture, createWoodTexture } from './proceduralTextures';

export interface MaterialConfigurator3DProps {
  initialKind?: 'armchair' | 'kiosk';
  heightClass?: string;
}

type FrameSwatchId = 'walnut' | 'ash' | 'oak' | 'brass' | 'obsidian';
type FabricSwatchId = 'boucle' | 'terracotta' | 'sage' | 'charcoal' | 'travertine';
type TrimSwatchId = 'champagne' | 'chrome' | 'cobalt' | 'bronze';

interface SwatchSpec<T extends string> {
  id: T;
  skuCode: string;
  labelEn: string;
  labelAr: string;
  color: string;
  metalness: number;
  roughness: number;
  textureKind?: 'wood' | 'boucle' | 'travertine';
  sheen?: number;
}

const FRAME_SWATCHES: SwatchSpec<FrameSwatchId>[] = [
  { id: 'walnut', skuCode: 'WAL', labelEn: 'Walnut Timber', labelAr: 'خشب الجوز', color: '#6D4C3D', metalness: 0.08, roughness: 0.54, textureKind: 'wood' },
  { id: 'ash', skuCode: 'ASH', labelEn: 'Natural Ash', labelAr: 'دردار طبيعي', color: '#C6AC88', metalness: 0.05, roughness: 0.62, textureKind: 'wood' },
  { id: 'oak', skuCode: 'SMK', labelEn: 'Smoked Oak', labelAr: 'بلوط مدخن', color: '#3B2F28', metalness: 0.1, roughness: 0.5, textureKind: 'wood' },
  { id: 'brass', skuCode: 'BRS', labelEn: 'Brushed Brass', labelAr: 'نحاس مصقول', color: '#B8924A', metalness: 0.88, roughness: 0.24 },
  { id: 'obsidian', skuCode: 'OBS', labelEn: 'Matte Obsidian', labelAr: 'أردواز داكن', color: '#1E293B', metalness: 0.36, roughness: 0.44 },
];

const FABRIC_SWATCHES: SwatchSpec<FabricSwatchId>[] = [
  { id: 'boucle', skuCode: 'BOU', labelEn: 'Cream Boucle', labelAr: 'بوكليه كريمي', color: '#ECE7DF', metalness: 0.02, roughness: 0.88, textureKind: 'boucle', sheen: 0.4 },
  { id: 'terracotta', skuCode: 'TER', labelEn: 'Terracotta Velvet', labelAr: 'مخمل تيراكوتا', color: '#B4533C', metalness: 0.03, roughness: 0.72, textureKind: 'boucle', sheen: 0.85 },
  { id: 'sage', skuCode: 'SAG', labelEn: 'Sage Linen', labelAr: 'كتان ميرمية', color: '#7D9482', metalness: 0.02, roughness: 0.84, textureKind: 'boucle', sheen: 0.45 },
  { id: 'charcoal', skuCode: 'CHR', labelEn: 'Charcoal Wool', labelAr: 'صوف فحمي', color: '#334155', metalness: 0.04, roughness: 0.86, textureKind: 'boucle', sheen: 0.35 },
  { id: 'travertine', skuCode: 'TRV', labelEn: 'Honed Travertine', labelAr: 'ترافرتين مصقول', color: '#DFD6C7', metalness: 0.04, roughness: 0.72, textureKind: 'travertine', sheen: 0 },
];

const TRIM_SWATCHES: SwatchSpec<TrimSwatchId>[] = [
  { id: 'champagne', skuCode: 'CHM', labelEn: 'Champagne Brass', labelAr: 'نحاس شامبين', color: '#C59B5F', metalness: 0.9, roughness: 0.2 },
  { id: 'chrome', skuCode: 'CRM', labelEn: 'Brushed Chrome', labelAr: 'كروم مصقول', color: '#CBD5E1', metalness: 0.94, roughness: 0.16 },
  { id: 'cobalt', skuCode: 'CBL', labelEn: 'Cobalt Anodized', labelAr: 'أزرق مؤكسد', color: '#2563EB', metalness: 0.82, roughness: 0.26 },
  { id: 'bronze', skuCode: 'BRZ', labelEn: 'Oil-Rubbed Bronze', labelAr: 'برونز داكن', color: '#574435', metalness: 0.84, roughness: 0.32 },
];

export const MaterialConfigurator3D: React.FC<MaterialConfigurator3DProps> = ({
  initialKind = 'armchair',
  heightClass = 'h-[520px]',
}) => {
  const { locale, pushToast, resolvedTheme } = useApp();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [kind, setKind] = useState<'armchair' | 'kiosk'>(initialKind);
  const [frameId, setFrameId] = useState<FrameSwatchId>('walnut');
  const [fabricId, setFabricId] = useState<FabricSwatchId>('boucle');
  const [trimId, setTrimId] = useState<TrimSwatchId>('champagne');
  const [hdrPreset, setHdrPreset] = useState<HdrLightingPresetId>('studio');
  const [explodeRatio, setExplodeRatio] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedSku, setCopiedSku] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [isSoftwareGl, setIsSoftwareGl] = useState(false);

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    model: BuiltProceduralModel;
    studioTextures: {
      woodTex: THREE.CanvasTexture;
      boucleTex: THREE.CanvasTexture;
      travertineTex: THREE.CanvasTexture;
    };
    requestRender: () => void;
    resetCamera: () => void;
    applyMaterials: (f: FrameSwatchId, fab: FabricSwatchId, tr: TrimSwatchId) => void;
    applyHdrLighting: (preset: HdrLightingPresetId) => void;
    applyExplode: (ratio: number) => void;
    setAutoRotateEnabled: (val: boolean) => void;
  } | null>(null);

  const explodeTargetRef = useRef(0);

  const variantSku = useMemo(() => {
    const kCode = kind === 'armchair' ? 'ARM' : 'KSK';
    const fCode = FRAME_SWATCHES.find((s) => s.id === frameId)?.skuCode || 'WAL';
    const fabCode = FABRIC_SWATCHES.find((s) => s.id === fabricId)?.skuCode || 'BOU';
    const trCode = TRIM_SWATCHES.find((s) => s.id === trimId)?.skuCode || 'CHM';
    return `SI-${kCode}-${fCode}-${fabCode}-${trCode}`;
  }, [kind, frameId, fabricId, trimId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let isSoftware = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (probeGl) {
        const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const rStr = String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rStr);
        }
      }
      setIsSoftwareGl(isSoftware);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftware,
        powerPreference: isSoftware ? 'low-power' : 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 520;
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(resolvedTheme === 'dark' ? '#0B1220' : '#F1F5F9');

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(2.55, 1.75, 2.95);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftware;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.65;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 0.72, 0);
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.4;
    controls.update();

    const hdrManager = new HdrEnvironmentManager(renderer);
    scene.environment = hdrManager.getEnvironmentTexture(hdrPreset);

    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.78);
    keyLight.position.set(3.8, 5.2, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(isSoftware ? 512 : 1024, isSoftware ? 512 : 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.08);
    rimLight.position.set(-3.8, 2.8, -3.4);
    scene.add(rimLight);

    // Subtle cyclorama pedestal disc & contact shadow
    const cycloramaFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 0.04, 48),
      new THREE.MeshStandardMaterial({
        color: resolvedTheme === 'dark' ? '#131C2E' : '#E2E8F0',
        roughness: 0.78,
        metalness: 0.08,
      })
    );
    cycloramaFloor.position.set(0, -0.022, 0);
    cycloramaFloor.receiveShadow = true;
    scene.add(cycloramaFloor);

    const contactShadowTex = createContactShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 3.1),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.001;
    scene.add(contactShadow);

    const maxAniso = isSoftware ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const model = buildProceduralModel(kind, maxAniso, isSoftware);
    // Keep roomRig hidden in pure product swatch studio mode for crisp silhouette focus
    model.roomRig.group.visible = false;
    scene.add(model.root);

    const studioTextures = {
      woodTex: createWoodTexture(maxAniso),
      boucleTex: createBoucleTexture(maxAniso),
      travertineTex: createTravertineTexture(maxAniso),
    };

    let currentExplode = 0;
    let frameHandle: number | null = null;
    let disposed = false;

    const applyMaterialsImpl = (f: FrameSwatchId, fab: FabricSwatchId, tr: TrimSwatchId) => {
      const fSpec = FRAME_SWATCHES.find((s) => s.id === f) || FRAME_SWATCHES[0];
      const fabSpec = FABRIC_SWATCHES.find((s) => s.id === fab) || FABRIC_SWATCHES[0];
      const trSpec = TRIM_SWATCHES.find((s) => s.id === tr) || TRIM_SWATCHES[0];

      model.primaryMaterial.color.set(fSpec.color);
      model.primaryMaterial.metalness = fSpec.metalness;
      model.primaryMaterial.roughness = fSpec.roughness;
      model.primaryMaterial.map = fSpec.textureKind === 'wood' ? studioTextures.woodTex : null;
      model.primaryMaterial.needsUpdate = true;

      model.upholsteryMaterial.color.set(fabSpec.color);
      model.upholsteryMaterial.metalness = fabSpec.metalness;
      model.upholsteryMaterial.roughness = fabSpec.roughness;
      if (fabSpec.textureKind === 'boucle') {
        model.upholsteryMaterial.map = studioTextures.boucleTex;
      } else if (fabSpec.textureKind === 'travertine') {
        model.upholsteryMaterial.map = studioTextures.travertineTex;
      } else {
        model.upholsteryMaterial.map = null;
      }
      model.upholsteryMaterial.needsUpdate = true;

      model.accentMaterial.color.set(trSpec.color);
      model.accentMaterial.metalness = trSpec.metalness;
      model.accentMaterial.roughness = trSpec.roughness;
      model.accentMaterial.needsUpdate = true;
    };

    const drawFrame = () => {
      frameHandle = null;
      if (disposed) return;

      const explodeDiff = explodeTargetRef.current - currentExplode;
      if (Math.abs(explodeDiff) > 0.002) {
        currentExplode = isSoftware
          ? explodeTargetRef.current
          : THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 10, 0.016);
        model.explodables.forEach((part) => {
          part.mesh.position.set(
            part.basePos.x + part.explodeOffset.x * currentExplode,
            part.basePos.y + part.explodeOffset.y * currentExplode,
            part.basePos.z + part.explodeOffset.z * currentExplode
          );
        });
      }

      const moved = controls.update();
      renderer.render(scene, camera);

      const needsMore = !isSoftware && (moved || Math.abs(explodeTargetRef.current - currentExplode) > 0.002 || controls.autoRotate);
      if (needsMore) {
        frameHandle = requestAnimationFrame(drawFrame);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (frameHandle === null) {
        frameHandle = requestAnimationFrame(drawFrame);
      }
    };

    controls.addEventListener('change', requestRender);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          requestRender();
        }
      }
    });
    resizeObserver.observe(container);

    const applyHdrImpl = (nextPreset: HdrLightingPresetId) => {
      const cfg = HDR_LIGHTING_PRESETS[nextPreset];
      scene.environment = hdrManager.getEnvironmentTexture(nextPreset);
      scene.environmentIntensity = cfg.defaultEnvIntensity;
      renderer.toneMappingExposure = cfg.defaultExposure;

      keyLight.color.setHex(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;
      keyLight.position.set(...cfg.keyPosition);

      hemiLight.color.setHex(cfg.hemiSkyColor);
      hemiLight.groundColor.setHex(cfg.hemiGroundColor);
      hemiLight.intensity = cfg.hemiIntensity;

      rimLight.color.setHex(cfg.rimColor);
      rimLight.intensity = cfg.rimIntensity;
      rimLight.position.set(...cfg.rimPosition);

      const bg = resolvedTheme === 'dark' ? cfg.bgDarkHex : cfg.bgLightHex;
      (scene.background as THREE.Color).setHex(bg);
    };

    engineRef.current = {
      renderer,
      scene,
      camera,
      controls,
      model,
      studioTextures,
      requestRender,
      resetCamera: () => {
        camera.position.set(2.55, 1.75, 2.95);
        controls.target.set(0, 0.72, 0);
        controls.update();
        requestRender();
      },
      applyMaterials: (f, fab, tr) => {
        applyMaterialsImpl(f, fab, tr);
        requestRender();
      },
      applyHdrLighting: (nextPreset) => {
        applyHdrImpl(nextPreset);
        requestRender();
      },
      applyExplode: (ratio) => {
        explodeTargetRef.current = ratio;
        requestRender();
      },
      setAutoRotateEnabled: (val) => {
        controls.autoRotate = val && !isSoftware;
        requestRender();
      },
    };

    applyMaterialsImpl(frameId, fabricId, trimId);
    applyHdrImpl(hdrPreset);
    controls.autoRotate = autoRotate && !isSoftware;
    requestRender();

    return () => {
      disposed = true;
      if (frameHandle !== null) cancelAnimationFrame(frameHandle);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      model.dispose();
      studioTextures.woodTex.dispose();
      studioTextures.boucleTex.dispose();
      studioTextures.travertineTex.dispose();
      contactShadowTex.dispose();
      contactShadow.geometry.dispose();
      (contactShadow.material as THREE.Material).dispose();
      cycloramaFloor.geometry.dispose();
      (cycloramaFloor.material as THREE.Material).dispose();
      hdrManager.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, [kind, resolvedTheme]);

  useEffect(() => {
    engineRef.current?.applyMaterials(frameId, fabricId, trimId);
  }, [frameId, fabricId, trimId]);

  useEffect(() => {
    engineRef.current?.applyHdrLighting(hdrPreset);
  }, [hdrPreset]);

  useEffect(() => {
    engineRef.current?.applyExplode(explodeRatio);
  }, [explodeRatio]);

  useEffect(() => {
    engineRef.current?.setAutoRotateEnabled(autoRotate);
  }, [autoRotate]);

  const handleCopyVariantJson = async () => {
    const payload = {
      sku: variantSku,
      model: kind,
      zones: {
        frame: FRAME_SWATCHES.find((s) => s.id === frameId)?.labelEn,
        upholstery: FABRIC_SWATCHES.find((s) => s.id === fabricId)?.labelEn,
        hardware: TRIM_SWATCHES.find((s) => s.id === trimId)?.labelEn,
      },
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedSku(true);
      pushToast('success', locale === 'ar' ? `تم نسخ مواصفات SKU: ${variantSku}` : `Copied variant spec: ${variantSku}`);
      window.setTimeout(() => setCopiedSku(false), 2000);
    } catch {
      pushToast('error', locale === 'ar' ? 'تعذر نسخ المواصفات' : 'Clipboard copy unavailable');
    }
  };

  const handleExportGlb = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const exporter = new GLTFExporter();
    exporter.parse(
      engine.model.root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${variantSku.toLowerCase()}.glb`;
          link.click();
          URL.revokeObjectURL(url);
          pushToast('success', locale === 'ar' ? `تم تصدير ${variantSku}.glb بنجاح` : `Exported ${variantSku}.glb`);
        }
      },
      () => {
        pushToast('error', locale === 'ar' ? 'فشل تصدير ملف GLB' : 'Failed to export GLB');
      },
      { binary: true }
    );
  };

  const handleSnapshot = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.renderer.render(engine.scene, engine.camera);
    const dataUrl = engine.renderer.domElement.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${variantSku.toLowerCase()}-render.png`;
    link.click();
    pushToast('success', locale === 'ar' ? 'تم حفظ لقطة المنتج' : 'Saved product variant PNG');
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fallback gracefully
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 ${
        isFullscreen ? 'h-screen w-screen rounded-none' : heightClass
      }`}
    >
      {/* Top HUD */}
      <div className="pointer-events-none absolute top-3 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100 border border-slate-700/80 shadow-sm">
          <Palette className="w-3.5 h-3.5 text-blue-400" />
          <span className="font-semibold">
            {locale === 'ar' ? 'مكوّن الخامات PBR' : '3-Zone PBR Configurator'}
          </span>
          <span className="font-mono text-[11px] text-blue-300 border-s border-slate-700 ps-2">{variantSku}</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {!isSoftwareGl && (
            <Tooltip label={locale === 'ar' ? 'دوران تلقائي' : 'Turntable spin'}>
              <IconButton
                type="button"
                active={autoRotate}
                onClick={() => setAutoRotate((v) => !v)}
                aria-label={locale === 'ar' ? 'دوران تلقائي' : 'Turntable spin'}
              >
                <RotateCw className="w-4 h-4" />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip label={locale === 'ar' ? 'نسخ مواصفات Variant JSON' : 'Copy Variant JSON'}>
            <IconButton
              type="button"
              onClick={() => void handleCopyVariantJson()}
              aria-label="Copy SKU JSON"
            >
              {copiedSku ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </IconButton>
          </Tooltip>
          <Tooltip label={locale === 'ar' ? 'تصدير GLB ثنائي' : 'Export binary .GLB'}>
            <IconButton type="button" onClick={handleExportGlb} aria-label="Export GLB">
              <FileBox className="w-4 h-4" />
            </IconButton>
          </Tooltip>
          <Tooltip label={locale === 'ar' ? 'حفظ صورة PNG' : 'Capture PNG'}>
            <IconButton type="button" onClick={handleSnapshot} aria-label="Capture PNG">
              <Download className="w-4 h-4" />
            </IconButton>
          </Tooltip>
          <Tooltip label={locale === 'ar' ? 'إعادة الكاميرا' : 'Reset camera'}>
            <IconButton
              type="button"
              onClick={() => engineRef.current?.resetCamera()}
              aria-label="Reset camera"
            >
              <RotateCcw className="w-4 h-4" />
            </IconButton>
          </Tooltip>
          <Tooltip label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}>
            <IconButton type="button" onClick={() => void toggleFullscreen()} aria-label="Fullscreen">
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </IconButton>
          </Tooltip>
        </div>
      </div>

      {/* Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-slate-200 p-6 text-center gap-3 z-30">
          <StatusLabel tone="danger" label={locale === 'ar' ? 'تعذر تشغيل WebGL' : 'WebGL context unavailable'} />
          <p className="text-xs text-slate-500 max-w-sm">
            {locale === 'ar'
              ? 'يرجى تحديث الصفحة أو التأكد من دعم المتصفح لتسريع الرسوميات ثلاثية الأبعاد.'
              : 'Please refresh or enable hardware graphics acceleration to preview the 3D configurator.'}
          </p>
        </div>
      )}

      {/* Collapsible Multi-Zone Dock */}
      <div className="pointer-events-none absolute bottom-3 inset-x-3 z-20 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={() => setControlsOpen((o) => !o)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-100 border border-slate-700/80 hover:bg-slate-800 cursor-pointer shadow-sm"
        >
          <span>{locale === 'ar' ? 'تخصيص الأجزاء' : 'Finish Zones'}</span>
          {controlsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>

        {controlsOpen && (
          <div className="pointer-events-auto w-full rounded-xl bg-slate-900/95 border border-slate-700/80 p-3.5 text-slate-100 space-y-3 shadow-lg">
            {/* Row 1: Model, HDR Lighting Preset & Explode slider */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedControl
                  variant="segmented"
                  value={kind}
                  onChange={(val) => setKind(val as 'armchair' | 'kiosk')}
                  ariaLabel="Product model"
                  options={[
                    { value: 'armchair', label: locale === 'ar' ? 'كرسي استوديو' : 'Lounge Armchair' },
                    { value: 'kiosk', label: locale === 'ar' ? 'منصة عرض' : 'Showcase Kiosk' },
                  ]}
                />

                <SegmentedControl
                  size="xs"
                  value={hdrPreset}
                  onChange={setHdrPreset}
                  leadingIcon={<Sun className="w-3.5 h-3.5 text-amber-400" />}
                  ariaLabel="HDR Studio Lighting"
                  options={(Object.keys(HDR_LIGHTING_PRESETS) as HdrLightingPresetId[]).map((hId) => ({
                    value: hId,
                    label:
                      locale === 'ar'
                        ? HDR_LIGHTING_PRESETS[hId].labelAr
                        : HDR_LIGHTING_PRESETS[hId].labelEn,
                  }))}
                />
              </div>

              <div className="w-full sm:w-52">
                <RangeSlider
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(explodeRatio * 100)}
                  onChange={(val) => setExplodeRatio(val / 100)}
                  label={locale === 'ar' ? 'تفكيك الأجزاء' : 'Explode Assembly'}
                  formatValue={(v) => `${v}%`}
                />
              </div>
            </div>

            {/* Row 2: 3 Material Zone Swatches */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
              {/* Zone 1: Frame */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span className="font-semibold">{locale === 'ar' ? '١. الهيكل الخشبي/المعدني' : '1. Frame & Chassis'}</span>
                  <span className="text-slate-500">
                    {FRAME_SWATCHES.find((s) => s.id === frameId)?.[locale === 'ar' ? 'labelAr' : 'labelEn']}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {FRAME_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setFrameId(sw.id)}
                      aria-label={sw.labelEn}
                      title={locale === 'ar' ? sw.labelAr : sw.labelEn}
                      className={`w-7 h-7 rounded-md border cursor-pointer transition-transform ${
                        frameId === sw.id
                          ? 'border-blue-400 ring-2 ring-blue-500/60 scale-105'
                          : 'border-slate-600 hover:border-slate-400'
                      }`}
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                </div>
              </div>

              {/* Zone 2: Upholstery */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span className="font-semibold">{locale === 'ar' ? '٢. التنجيد والقماش' : '2. Upholstery & Surface'}</span>
                  <span className="text-slate-500">
                    {FABRIC_SWATCHES.find((s) => s.id === fabricId)?.[locale === 'ar' ? 'labelAr' : 'labelEn']}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {FABRIC_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setFabricId(sw.id)}
                      aria-label={sw.labelEn}
                      title={locale === 'ar' ? sw.labelAr : sw.labelEn}
                      className={`w-7 h-7 rounded-md border cursor-pointer transition-transform ${
                        fabricId === sw.id
                          ? 'border-blue-400 ring-2 ring-blue-500/60 scale-105'
                          : 'border-slate-600 hover:border-slate-400'
                      }`}
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                </div>
              </div>

              {/* Zone 3: Hardware Trim */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span className="font-semibold">{locale === 'ar' ? '٣. الإكسسوار المعدني' : '3. Hardware & Trim'}</span>
                  <span className="text-slate-500">
                    {TRIM_SWATCHES.find((s) => s.id === trimId)?.[locale === 'ar' ? 'labelAr' : 'labelEn']}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {TRIM_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setTrimId(sw.id)}
                      aria-label={sw.labelEn}
                      title={locale === 'ar' ? sw.labelAr : sw.labelEn}
                      className={`w-7 h-7 rounded-md border cursor-pointer transition-transform ${
                        trimId === sw.id
                          ? 'border-blue-400 ring-2 ring-blue-500/60 scale-105'
                          : 'border-slate-600 hover:border-slate-400'
                      }`}
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
