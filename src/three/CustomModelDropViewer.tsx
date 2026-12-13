import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Download,
  FileBox,
  Grid3x3,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  ScanLine,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  FileDropzone,
  IconButton,
  SegmentedControl,
  StatusLabel,
  Tooltip,
} from '../components/ui';
import { buildProceduralModel, type ModelKind } from './proceduralModels';
import { createContactShadowTexture } from './proceduralTextures';

export interface CustomModelDropViewerProps {
  initialModel?: ModelKind;
  heightClass?: string;
}

interface AssetTelemetry {
  name: string;
  meshes: number;
  triangles: number;
  materials: number;
  sizeMeters: [number, number, number];
  sourceKind: 'sample' | 'uploaded';
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.aoMap?.dispose();
        m.dispose();
      });
    }
  });
}

function computeAssetTelemetry(root: THREE.Object3D, name: string, sourceKind: 'sample' | 'uploaded'): AssetTelemetry {
  let meshes = 0;
  let triangles = 0;
  const matUuids = new Set<string>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      meshes += 1;
      const geo = mesh.geometry;
      if (geo.index) {
        triangles += Math.round(geo.index.count / 3);
      } else if (geo.attributes.position) {
        triangles += Math.round(geo.attributes.position.count / 3);
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m) matUuids.add(m.uuid);
      });
    }
  });

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);

  return {
    name,
    meshes,
    triangles,
    materials: matUuids.size,
    sizeMeters: [
      Number(size.x.toFixed(2)),
      Number(size.y.toFixed(2)),
      Number(size.z.toFixed(2)),
    ],
    sourceKind,
  };
}

export const CustomModelDropViewer: React.FC<CustomModelDropViewerProps> = ({
  initialModel = 'armchair',
  heightClass = 'h-[520px]',
}) => {
  const { locale, pushToast, resolvedTheme } = useApp();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [sampleKind, setSampleKind] = useState<ModelKind>(initialModel);
  const [uploadedFileName, setUploadedFileName] = useState<string | undefined>(undefined);
  const [wireframe, setWireframe] = useState(false);
  const [showBounds, setShowBounds] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [telemetry, setTelemetry] = useState<AssetTelemetry>({
    name: `${initialModel}-sample.glb`,
    meshes: 0,
    triangles: 0,
    materials: 0,
    sizeMeters: [0, 0, 0],
    sourceKind: 'sample',
  });

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    stageGroup: THREE.Group;
    gridHelper: THREE.GridHelper;
    boundsHelper: THREE.Box3Helper | null;
    isSoftware: boolean;
    maxAniso: number;
    requestRender: () => void;
    loadGltfBuffer: (buffer: ArrayBuffer | string, fileName: string, sourceKind: 'sample' | 'uploaded') => void;
    loadSampleKind: (kind: ModelKind) => void;
    resetCamera: () => void;
    setWireframeMode: (enabled: boolean) => void;
    setBoundsVisible: (visible: boolean) => void;
    setGridVisible: (visible: boolean) => void;
  } | null>(null);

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
    const maxAniso = isSoftware ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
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

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);
    camera.position.set(3.1, 2.1, 3.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftware;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.8;
    controls.maxDistance = 14;
    controls.target.set(0, 0.85, 0);
    controls.update();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.72);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffbeb, 1.95);
    key.position.set(4, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(isSoftware ? 512 : 1024, isSoftware ? 512 : 1024);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.8);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    const gridHelper = new THREE.GridHelper(
      8,
      16,
      resolvedTheme === 'dark' ? 0x334155 : 0x94a3b8,
      resolvedTheme === 'dark' ? 0x1e293b : 0xcbd5e1
    );
    gridHelper.position.y = 0;
    scene.add(gridHelper);

    const shadowTex = createContactShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.002;
    scene.add(contactShadow);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    let boundsHelper: THREE.Box3Helper | null = null;
    let wireframeActive = false;
    let boundsActive = false;
    let frameHandle: number | null = null;
    let disposed = false;

    const loader = new GLTFLoader();
    const exporter = new GLTFExporter();

    const drawFrame = () => {
      frameHandle = null;
      if (disposed) return;
      const moved = controls.update();
      renderer.render(scene, camera);
      if (!isSoftware && moved) {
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

    const applyWireframeToStage = (enabled: boolean) => {
      stageGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            const std = m as THREE.MeshStandardMaterial;
            if ('wireframe' in std) {
              std.wireframe = enabled;
            }
          });
        }
      });
    };

    const clearStage = () => {
      if (boundsHelper) {
        scene.remove(boundsHelper);
        boundsHelper.dispose();
        boundsHelper = null;
      }
      while (stageGroup.children.length > 0) {
        const child = stageGroup.children[0];
        stageGroup.remove(child);
        disposeObjectTree(child);
      }
    };

    const mountParsedScene = (
      loadedRoot: THREE.Object3D,
      fileName: string,
      sourceKind: 'sample' | 'uploaded'
    ) => {
      if (disposed) {
        disposeObjectTree(loadedRoot);
        return;
      }
      clearStage();

      // Normalize uploaded/parsed model cleanly into a ~2.4m inspection volume resting on y = 0
      const rawBox = new THREE.Box3().setFromObject(loadedRoot);
      const rawSize = new THREE.Vector3();
      const rawCenter = new THREE.Vector3();
      rawBox.getSize(rawSize);
      rawBox.getCenter(rawCenter);

      const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
      const scaleFactor = maxDim > 0 ? 2.4 / maxDim : 1;

      loadedRoot.scale.multiplyScalar(scaleFactor);
      loadedRoot.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(loadedRoot);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);

      loadedRoot.position.x -= scaledCenter.x;
      loadedRoot.position.z -= scaledCenter.z;
      loadedRoot.position.y -= scaledBox.min.y;

      loadedRoot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });

      stageGroup.add(loadedRoot);
      applyWireframeToStage(wireframeActive);

      const finalBox = new THREE.Box3().setFromObject(stageGroup);
      boundsHelper = new THREE.Box3Helper(finalBox, new THREE.Color('#38BDF8'));
      boundsHelper.visible = boundsActive;
      scene.add(boundsHelper);

      const stats = computeAssetTelemetry(stageGroup, fileName, sourceKind);
      setTelemetry(stats);

      const centerY = Math.max(0.4, stats.sizeMeters[1] * 0.48);
      camera.position.set(2.9, centerY + 1.15, 3.25);
      controls.target.set(0, centerY, 0);
      controls.update();

      if (engineRef.current) {
        engineRef.current.boundsHelper = boundsHelper;
      }
      requestRender();
    };

    const loadGltfBuffer = (
      buffer: ArrayBuffer | string,
      fileName: string,
      sourceKind: 'sample' | 'uploaded'
    ) => {
      loader.parse(
        buffer,
        '',
        (gltf) => {
          mountParsedScene(gltf.scene, fileName, sourceKind);
        },
        () => {
          pushToast(
            'error',
            locale === 'ar'
              ? 'تعذر قراءة ملف النموذج ثلاثي الأبعاد. تأكد أنه بصيغة GLB أو glTF صالحة.'
              : 'Could not parse 3D model. Ensure it is a valid self-contained .glb or .gltf asset.'
          );
        }
      );
    };

    const loadSampleKind = (kind: ModelKind) => {
      const proc = buildProceduralModel(kind, maxAniso, isSoftware);
      proc.root.updateMatrixWorld(true);
      exporter.parse(
        proc.root,
        (result) => {
          proc.dispose();
          if (result instanceof ArrayBuffer) {
            loadGltfBuffer(result, `stepinside-${kind}.glb`, 'sample');
          }
        },
        () => {
          proc.dispose();
        },
        { binary: true }
      );
    };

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

    engineRef.current = {
      renderer,
      scene,
      camera,
      controls,
      stageGroup,
      gridHelper,
      boundsHelper,
      isSoftware,
      maxAniso,
      requestRender,
      loadGltfBuffer,
      loadSampleKind,
      resetCamera: () => {
        camera.position.set(2.9, 1.9, 3.25);
        controls.target.set(0, 0.75, 0);
        controls.update();
        requestRender();
      },
      setWireframeMode: (enabled) => {
        wireframeActive = enabled;
        applyWireframeToStage(enabled);
        requestRender();
      },
      setBoundsVisible: (visible) => {
        boundsActive = visible;
        if (boundsHelper) boundsHelper.visible = visible;
        requestRender();
      },
      setGridVisible: (visible) => {
        gridHelper.visible = visible;
        requestRender();
      },
    };

    loadSampleKind(sampleKind);

    return () => {
      disposed = true;
      if (frameHandle !== null) cancelAnimationFrame(frameHandle);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      clearStage();
      shadowTex.dispose();
      contactShadow.geometry.dispose();
      (contactShadow.material as THREE.Material).dispose();
      gridHelper.dispose();
      envTarget.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, [resolvedTheme]);

  useEffect(() => {
    engineRef.current?.setWireframeMode(wireframe);
  }, [wireframe]);

  useEffect(() => {
    engineRef.current?.setBoundsVisible(showBounds);
  }, [showBounds]);

  useEffect(() => {
    engineRef.current?.setGridVisible(showGrid);
  }, [showGrid]);

  const handleFileUpload = useCallback(
    (file: File) => {
      const lower = file.name.toLowerCase();
      if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
        pushToast('error', locale === 'ar' ? 'يرجى اختيار ملف بصيغة .glb أو .gltf' : 'Please upload a .glb or .gltf file');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result && engineRef.current) {
          setUploadedFileName(file.name);
          engineRef.current.loadGltfBuffer(reader.result, file.name, 'uploaded');
          pushToast('success', locale === 'ar' ? `تم فحص وتحميل ${file.name}` : `Loaded & inspected ${file.name}`);
        }
      };
      if (lower.endsWith('.glb')) {
        reader.readAsArrayBuffer(file);
      } else {
        reader.readAsText(file);
      }
    },
    [locale, pushToast]
  );

  const handleSwitchSample = (nextKind: ModelKind) => {
    setSampleKind(nextKind);
    setUploadedFileName(undefined);
    engineRef.current?.loadSampleKind(nextKind);
  };

  const handleExportNormalizedGlb = () => {
    const engine = engineRef.current;
    if (!engine || engine.stageGroup.children.length === 0) return;
    const exporter = new GLTFExporter();
    exporter.parse(
      engine.stageGroup,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          const cleanName = telemetry.name.replace(/\.(glb|gltf)$/i, '');
          link.download = `${cleanName}-normalized.glb`;
          link.click();
          URL.revokeObjectURL(url);
          pushToast(
            'success',
            locale === 'ar' ? 'تم تصدير النسخة المعايرة بنجاح' : 'Exported centered & normalized .GLB'
          );
        }
      },
      () => {
        pushToast('error', locale === 'ar' ? 'تعذر تصدير GLB' : 'Failed to export GLB');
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
    link.download = `${telemetry.name.replace(/\.(glb|gltf)$/i, '')}-inspect.png`;
    link.click();
    pushToast('success', locale === 'ar' ? 'تم حفظ لقطة الفحص' : 'Saved inspection PNG');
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
      // Ignore fullscreen failure in restricted frames
    }
  };

  return (
    <div
      ref={containerRef}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const dropped = e.dataTransfer.files?.[0];
        if (dropped) handleFileUpload(dropped);
      }}
      className={`relative rounded-2xl overflow-hidden border transition-colors bg-slate-100 dark:bg-slate-950 ${
        dragOver
          ? 'border-blue-500 ring-2 ring-blue-500/40'
          : 'border-slate-200 dark:border-slate-800'
      } ${isFullscreen ? 'h-screen w-screen rounded-none' : heightClass}`}
    >
      {/* Top HUD Bar */}
      <div className="pointer-events-none absolute top-3 inset-x-3 z-20 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-lg bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100 border border-slate-700/80 shadow-sm">
          <ScanLine className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span className="font-semibold truncate max-w-[160px]">{telemetry.name}</span>
          <span className="font-mono text-[11px] tabular-nums text-slate-300 border-s border-slate-700 ps-2">
            {telemetry.meshes} {locale === 'ar' ? 'مجسم' : 'meshes'} ·{' '}
            {telemetry.triangles.toLocaleString()} {locale === 'ar' ? 'مثلث' : 'tris'} ·{' '}
            {telemetry.materials} {locale === 'ar' ? 'خامة' : 'mats'}
          </span>
          <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-sky-300 border-s border-slate-700 ps-2">
            {telemetry.sizeMeters[0]}×{telemetry.sizeMeters[1]}×{telemetry.sizeMeters[2]}m
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <Tooltip label={locale === 'ar' ? 'الشبكة الهندسية Wireframe' : 'Wireframe Topology'}>
            <IconButton
              type="button"
              active={wireframe}
              onClick={() => setWireframe((w) => !w)}
              aria-label="Wireframe"
            >
              <Grid3x3 className="w-4 h-4" />
            </IconButton>
          </Tooltip>
          <Tooltip label={locale === 'ar' ? 'إطار الأبعاد Bounding Box' : 'Bounding Box Helper'}>
            <IconButton
              type="button"
              active={showBounds}
              onClick={() => setShowBounds((b) => !b)}
              aria-label="Bounding Box"
            >
              <Box className="w-4 h-4" />
            </IconButton>
          </Tooltip>
          <Tooltip label={locale === 'ar' ? 'شبكة الأرضية' : 'Ground Grid'}>
            <IconButton
              type="button"
              active={showGrid}
              onClick={() => setShowGrid((g) => !g)}
              aria-label="Ground Grid"
            >
              <Layers className="w-4 h-4" />
            </IconButton>
          </Tooltip>
          <Tooltip label={locale === 'ar' ? 'تصدير GLB معاير' : 'Export Normalized .GLB'}>
            <IconButton type="button" onClick={handleExportNormalizedGlb} aria-label="Export GLB">
              <FileBox className="w-4 h-4" />
            </IconButton>
          </Tooltip>
          <Tooltip label={locale === 'ar' ? 'التقاط صورة PNG' : 'Capture PNG'}>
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

      {dragOver && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-blue-600/20 border-2 border-dashed border-blue-400">
          <div className="rounded-xl bg-slate-900/95 px-5 py-3 text-sm font-semibold text-white shadow-lg">
            {locale === 'ar' ? 'أفلت ملف GLB أو glTF للفحص الفوري' : 'Drop .GLB / .glTF model to inspect'}
          </div>
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-slate-200 p-6 text-center gap-3 z-30">
          <StatusLabel tone="danger" label={locale === 'ar' ? 'تعذر تشغيل WebGL' : 'WebGL context unavailable'} />
          <p className="text-xs text-slate-500 max-w-sm">
            {locale === 'ar'
              ? 'يرجى تحديث الصفحة أو التأكد من دعم المتصفح لتسريع الرسوميات ثلاثية الأبعاد.'
              : 'Please refresh or enable WebGL to run the client-side GLB asset inspector.'}
          </p>
        </div>
      )}

      {/* Collapsible Bottom Inspector Dock */}
      <div className="pointer-events-none absolute bottom-3 inset-x-3 z-20 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={() => setControlsOpen((o) => !o)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-100 border border-slate-700/80 hover:bg-slate-800 cursor-pointer shadow-sm"
        >
          <span>{locale === 'ar' ? 'أدوات الفحص والرفع' : 'GLB Loader & Controls'}</span>
          {controlsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>

        {controlsOpen && (
          <div className="pointer-events-auto w-full rounded-xl bg-slate-900/95 border border-slate-700/80 p-3.5 text-slate-100 space-y-3 shadow-lg">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <FileDropzone
                  accept=".glb,.gltf"
                  fileName={uploadedFileName}
                  label={
                    locale === 'ar'
                      ? 'اسحب أو اختر ملف .GLB / .glTF من جهازك للفحص المحلي'
                      : 'Drop or upload a local .GLB / .glTF file to inspect in-browser'
                  }
                  onFileSelect={handleFileUpload}
                  onClear={() => handleSwitchSample(sampleKind)}
                />
              </div>

              <SegmentedControl
                variant="segmented"
                value={uploadedFileName ? '' : sampleKind}
                onChange={(val) => {
                  if (val) {
                    handleSwitchSample(val as ModelKind);
                  }
                }}
                ariaLabel="Inspect sample GLB"
                options={[
                  { value: 'armchair', label: locale === 'ar' ? 'كرسي' : 'Armchair GLB' },
                  { value: 'villa', label: locale === 'ar' ? 'فيلا' : 'Villa GLB' },
                  { value: 'floorplan', label: locale === 'ar' ? 'مخطط' : 'Floor Plan GLB' },
                  { value: 'kiosk', label: locale === 'ar' ? 'منصة' : 'Kiosk GLB' },
                ]}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
