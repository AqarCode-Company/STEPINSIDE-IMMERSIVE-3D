import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { Camera, Download, Eye, FileBox, Layers, RotateCcw } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  Card,
  FileDropzone,
  PrimaryButton,
  RangeSlider,
  SecondaryButton,
  SegmentedControl,
  Switch,
} from '../components/ui';
import { buildProceduralModel, type BuiltProceduralModel } from './proceduralModels';
import { createContactShadowTexture } from './proceduralTextures';

type BlueprintPreset = 'apartment' | 'retail' | 'studio';

export const FloorPlanWorkbench: React.FC = () => {
  const { locale, resolvedTheme, t, pushToast, trackEvent } = useApp();
  const mountRef = useRef<HTMLDivElement>(null);

  const [preset, setPreset] = useState<BlueprintPreset>('apartment');
  const [wallHeight, setWallHeight] = useState<number>(1.0);
  const [sunAzimuth, setSunAzimuth] = useState<number>(40);
  const [showStaging, setShowStaging] = useState<boolean>(true);
  const [cameraMode, setCameraMode] = useState<'3d' | '2d'>('3d');
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState<boolean>(false);

  const stateRef = useRef({ preset, wallHeight, sunAzimuth, showStaging, cameraMode, resolvedTheme });
  stateRef.current = { preset, wallHeight, sunAzimuth, showStaging, cameraMode, resolvedTheme };

  const requestRenderRef = useRef<() => void>(() => {});
  const capturePngRef = useRef<() => void>(() => {});
  const exportGlbRef = useRef<() => void>(() => {});
  const cameraModeRef = useRef<'3d' | '2d'>('3d');

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let frameId = 0;

    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(probe.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER) || '');
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);

    const w = mount.clientWidth || 720;
    const h = mount.clientHeight || 460;

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !isSoftwareGl;

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = stateRef.current.resolvedTheme === 'dark' ? 0x0f172a : 0xf8fafc;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 10, 26);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(3.4, 3.1, 3.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 10.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 0.25, 0);

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x334155, 0.8);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(4, 7, 3);
    sun.castShadow = !isSoftwareGl;
    scene.add(sun);

    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.38 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.002;
    scene.add(shadowPlane);

    const grid = new THREE.GridHelper(12, 24, 0x64748b, 0x94a3b8);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.2;
    scene.add(grid);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let activePreset: BlueprintPreset = stateRef.current.preset;
    let built: BuiltProceduralModel = buildProceduralModel(
      activePreset === 'retail' ? 'kiosk' : 'floorplan',
      maxAniso,
      isSoftwareGl
    );
    scene.add(built.root);

    let lastTime = performance.now();
    let renderBusy = false;
    let renderDirty = false;
    let targetCamPos: THREE.Vector3 | null = null;

    const afterDraw = (cb: () => void) => {
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl2.fenceSync ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl2.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
        if (sync && st === gl2.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl2.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        const { preset: p, wallHeight: wh, sunAzimuth: az, showStaging: st, cameraMode: cm, resolvedTheme: th } =
          stateRef.current;

        const azRad = (az * Math.PI) / 180;
        sun.position.set(Math.cos(azRad) * 5.2, 6.8, Math.sin(azRad) * 5.2);

        if (p !== activePreset) {
          activePreset = p;
          scene.remove(built.root);
          built.dispose();
          built = buildProceduralModel(
            p === 'retail' ? 'kiosk' : p === 'studio' ? 'villa' : 'floorplan',
            maxAniso,
            isSoftwareGl
          );
          scene.add(built.root);
        }

        if (built.wallGroup) {
          built.wallGroup.scale.y = THREE.MathUtils.damp(built.wallGroup.scale.y, wh, 10, delta);
        }
        if (built.stagingGroup) {
          built.stagingGroup.visible = st;
        }

        if (cm !== cameraModeRef.current) {
          cameraModeRef.current = cm;
          targetCamPos = cm === '2d' ? new THREE.Vector3(0, 5.2, 0.01) : new THREE.Vector3(3.4, 3.1, 3.6);
        }

        let camMoving = false;
        if (targetCamPos) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, 7, delta);
          if (camera.position.distanceTo(targetCamPos) < 0.03) {
            camera.position.copy(targetCamPos);
            targetCamPos = null;
          } else {
            camMoving = true;
          }
        }

        const bg = th === 'dark' ? 0x0f172a : 0xf8fafc;
        (scene.background as THREE.Color).setHex(bg);
        if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(bg);

        const moving = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || camMoving || (!isSoftwareGl && moving)) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    capturePngRef.current = () => {
      controls.update();
      renderer.render(scene, camera);
      const link = document.createElement('a');
      link.href = renderer.domElement.toDataURL('image/png');
      link.download = `stepinside-${stateRef.current.preset}-floorplan.png`;
      link.click();
      pushToast('success', locale === 'ar' ? 'تم حفظ صورة المخطط ثلاثي الأبعاد' : 'Saved floor plan PNG render');
    };
    exportGlbRef.current = () => {
      const exporter = new GLTFExporter();
      exporter.parse(
        built.root,
        (result) => {
          if (result instanceof ArrayBuffer) {
            const blob = new Blob([result], { type: 'model/gltf-binary' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `stepinside-${stateRef.current.preset}.glb`;
            a.click();
            URL.revokeObjectURL(url);
            pushToast('success', locale === 'ar' ? 'تم تصدير ملف GLB المعماري' : 'Exported binary .GLB architectural model');
          }
        },
        () => {
          pushToast('error', locale === 'ar' ? 'فشل تصدير ملف GLB' : 'Failed to export GLB');
        },
        { binary: true }
      );
    };
    controls.addEventListener('start', () => {
      targetCamPos = null;
      requestRender();
    });
    controls.addEventListener('change', requestRender);

    const ro = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const nw = mount.clientWidth;
      const nh = mount.clientHeight;
      if (nw > 0 && nh > 0) {
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
        requestRender();
      }
    });
    ro.observe(mount);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      built.dispose();
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    requestRenderRef.current();
  }, [preset, wallHeight, sunAzimuth, showStaging, cameraMode, resolvedTheme]);

  const handleBlueprintFile = (file: File) => {
    setUploadedFileName(file.name);
    setIsConverting(true);
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedPreview(typeof reader.result === 'string' ? reader.result : null);
      window.setTimeout(() => {
        setIsConverting(false);
        setPreset('apartment');
        setWallHeight(1.05);
        trackEvent('demo_started', { tool: '2d-to-3d-upload', fileName: file.name });
        pushToast(
          'success',
          locale === 'ar'
            ? `تمت معالجة المخطط (${file.name}) وتوليد العرض ثلاثي الأبعاد`
            : `Blueprint "${file.name}" extruded into interactive 3D space`
        );
      }, 650);
    };
    reader.readAsDataURL(file);
  };

  const handleExportSpec = () => {
    const spec = {
      generator: 'StepInside 2D-to-3D Studio Workbench',
      preset,
      wallHeightMeters: Number((wallHeight * 2.8).toFixed(2)),
      virtualStagingEnabled: showStaging,
      sourceBlueprint: uploadedFileName || `${preset}-template.svg`,
      outputFormat: 'glTF 2.0 / GLB (Draco + KTX2 pipeline)',
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stepinside-${preset}-spec.gltf.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('info', locale === 'ar' ? 'تم تصدير مواصفات النموذج' : 'Exported 3D glTF configuration spec');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left / Controls Panel */}
      <Card className="lg:col-span-4 flex flex-col justify-between gap-5">
        <div className="space-y-5">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t.studio2d3d.title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.studio2d3d.subtitle}</p>
          </div>

          {/* Preset Selector */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {locale === 'ar' ? 'اختر نموذجاً جاهزاً' : 'Select Blueprint Template'}
            </span>
            <div className="grid grid-cols-1 gap-2">
              {(
                [
                  ['apartment', t.studio2d3d.presetApartment],
                  ['retail', t.studio2d3d.presetRetail],
                  ['studio', t.studio2d3d.presetStudio],
                ] as Array<[BlueprintPreset, string]>
              ).map(([id, title]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreset(id)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    preset === id
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span>{title}</span>
                  <Layers className="w-3.5 h-3.5 opacity-70" />
                </button>
              ))}
            </div>
          </div>

          {/* 2D Image/Plan Upload */}
          <div>
            <FileDropzone
              label={t.studio2d3d.uploadLabel}
              fileName={uploadedFileName || undefined}
              accept="image/*,.svg"
              onFileSelect={handleBlueprintFile}
              onClear={() => {
                setUploadedFileName(null);
                setUploadedPreview(null);
              }}
            />
            {uploadedPreview && (
              <div className="mt-2.5 rounded-lg border border-slate-200 dark:border-slate-800 p-2 bg-slate-50 dark:bg-slate-950 flex items-center gap-3">
                <img
                  src={uploadedPreview}
                  alt="Uploaded 2D blueprint"
                  className="w-14 h-14 object-cover rounded border border-slate-200 dark:border-slate-700"
                />
                <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  <div className="font-medium text-slate-900 dark:text-slate-200 truncate">{uploadedFileName}</div>
                  <div>{isConverting ? t.studio2d3d.converting : '2D Reference Mapped'}</div>
                </div>
              </div>
            )}
          </div>

          {/* Wall Height Extrusion & Daylight Azimuth */}
          <RangeSlider
            id="wall-height-range"
            label={t.studio2d3d.wallHeight}
            value={wallHeight}
            min={0.1}
            max={1.4}
            step={0.05}
            formatValue={(v) => `${(v * 2.8).toFixed(2)} m`}
            onChange={setWallHeight}
          />

          <RangeSlider
            id="sun-azimuth-range"
            label={locale === 'ar' ? 'زاوية ضوء الشمس' : 'Daylight Azimuth'}
            value={sunAzimuth}
            min={0}
            max={360}
            step={15}
            formatValue={(v) => `${v}°`}
            onChange={setSunAzimuth}
          />

          {/* Virtual Staging Toggle & View Switch */}
          <Switch
            checked={showStaging}
            onChange={setShowStaging}
            label={t.studio2d3d.stagingToggle}
            description={showStaging ? (locale === 'ar' ? 'مفعّل' : 'Enabled') : locale === 'ar' ? 'مخفي' : 'Hidden'}
          />

          <SegmentedControl
            fullWidth
            value={cameraMode}
            onChange={setCameraMode}
            ariaLabel="Projection mode"
            options={[
              { value: '2d', label: t.studio2d3d.topView, icon: <Eye className="w-3.5 h-3.5" /> },
              { value: '3d', label: t.studio2d3d.orbitView, icon: <RotateCcw className="w-3.5 h-3.5" /> },
            ]}
          />
          {/* Spatial Metrics Readout */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2">
              <div className="text-[11px] text-slate-500">{locale === 'ar' ? 'المساحة التقريبية' : 'Floor Footprint'}</div>
              <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {preset === 'apartment' ? '118' : preset === 'retail' ? '64' : '145'} m²
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2">
              <div className="text-[11px] text-slate-500">{locale === 'ar' ? 'الحجم المكاني' : 'Extruded Volume'}</div>
              <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {Math.round(
                  (preset === 'apartment' ? 118 : preset === 'retail' ? 64 : 145) * wallHeight * 2.8
                )}{' '}
                m³
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <PrimaryButton type="button" size="sm" onClick={() => exportGlbRef.current()} className="w-full py-2.5">
            <FileBox className="w-4 h-4" />
            <span>{locale === 'ar' ? 'تصدير نموذج .GLB' : 'Export .GLB Model'}</span>
          </PrimaryButton>
          <div className="grid grid-cols-2 gap-2">
            <SecondaryButton type="button" size="sm" onClick={() => capturePngRef.current()}>
              <Camera className="w-3.5 h-3.5" />
              <span>{locale === 'ar' ? 'صورة PNG' : 'PNG Render'}</span>
            </SecondaryButton>
            <SecondaryButton type="button" size="sm" onClick={handleExportSpec}>
              <Download className="w-3.5 h-3.5" />
              <span>{locale === 'ar' ? 'مواصفات JSON' : 'glTF Spec'}</span>
            </SecondaryButton>
          </div>
        </div>
      </Card>

      {/* Right / Live 3D Extrusion Canvas */}
      <div className="lg:col-span-8 relative min-h-[440px] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950">
        <div ref={mountRef} className="w-full h-full min-h-[440px]" />
        {isConverting && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/60 text-white">
            <div className="w-9 h-9 rounded-full border-2 border-white border-t-transparent animate-spin mb-2" />
            <span className="text-xs font-medium">{t.studio2d3d.converting}</span>
          </div>
        )}
      </div>
    </div>
  );
};
