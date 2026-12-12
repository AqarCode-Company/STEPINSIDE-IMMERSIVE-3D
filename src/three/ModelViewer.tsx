import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  Box,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Download,
  FileBox,
  Grid3x3,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Ruler,
  Smartphone,
  Sun,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  IconButton,
  Modal,
  PrimaryButton,
  RangeSlider,
  SecondaryButton,
  SegmentedControl,
  StatusLabel,
  Switch,
  Tooltip,
} from '../components/ui';
import { detectDeviceCapabilities, type DeviceCapabilities } from './arCapabilities';
import {
  HDR_LIGHTING_PRESETS,
  HdrEnvironmentManager,
  type HdrLightingPresetId,
} from './hdrLightingPresets';
import {
  buildProceduralModel,
  FINISH_PRESETS,
  type BuiltProceduralModel,
  type FinishId,
  type ModelKind,
} from './proceduralModels';
import { createContactShadowTexture } from './proceduralTextures';

export interface ModelViewerProps {
  modelType?: ModelKind;
  onModelChange?: (next: ModelKind) => void;
  showModelSwitcher?: boolean;
  showRulerDefault?: boolean;
  enableArButton?: boolean;
  heightClass?: string;
  label?: string;
}

type CameraPreset = 'hero' | 'front' | 'side' | 'top';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { labelEn: string; labelAr: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { labelEn: '3/4', labelAr: 'منظور', pos: [3.4, 2.15, 3.8], target: [0, 1.05, 0] },
  front: { labelEn: 'Front', labelAr: 'أمامي', pos: [0, 1.35, 4.35], target: [0, 1.05, 0] },
  side: { labelEn: 'Side', labelAr: 'جانبي', pos: [4.35, 1.45, 0.2], target: [0, 1.05, 0] },
  top: { labelEn: 'Top', labelAr: 'علوي', pos: [0.05, 5.2, 0.35], target: [0, 0.4, 0] },
};

const _targetVec = new THREE.Vector3();

export const ModelViewer: React.FC<ModelViewerProps> = ({
  modelType = 'armchair',
  onModelChange,
  showModelSwitcher = true,
  showRulerDefault = true,
  enableArButton = true,
  heightClass = 'h-[500px] lg:h-[580px]',
  label,
}) => {
  const { locale, resolvedTheme, t, pushToast, trackEvent } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const arVideoRef = useRef<HTMLVideoElement>(null);

  const [activeModel, setActiveModel] = useState<ModelKind>(modelType);
  const [finish, setFinish] = useState<FinishId>('walnut');
  const [hdrPreset, setHdrPreset] = useState<HdrLightingPresetId>('studio');
  const [hdrExposure, setHdrExposure] = useState<number>(HDR_LIGHTING_PRESETS.studio.defaultExposure);
  const [hdrEnvIntensity, setHdrEnvIntensity] = useState<number>(HDR_LIGHTING_PRESETS.studio.defaultEnvIntensity);
  const [hdrEnvRotation, setHdrEnvRotation] = useState<number>(0);
  const [explodeAmount, setExplodeAmount] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [wireframeMode, setWireframeMode] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [selectedPart, setSelectedPart] = useState<string | null>(null);

  // Ceiling calibration & 3D room/ruler state
  const [showRoomStage, setShowRoomStage] = useState<boolean>(true);
  const [showRuler, setShowRuler] = useState<boolean>(showRulerDefault);
  const [ceilingHeight, setCeilingHeight] = useState<number>(2.9);
  const [cordDrop, setCordDrop] = useState<number>(0.65);

  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [arModalOpen, setArModalOpen] = useState<boolean>(false);
  const [capabilities, setCapabilities] = useState<DeviceCapabilities | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Upgraded AR Calibration & Camera Tracking State
  const [arCameraStatus, setArCameraStatus] = useState<'idle' | 'active' | 'fallback'>('idle');
  const [arAnchorMode, setArAnchorMode] = useState<'floor' | 'ceiling'>('floor');
  const [arScaleFactor, setArScaleFactor] = useState<number>(1.0);
  const [arCalibrated, setArCalibrated] = useState<boolean>(false);

  const stateRef = useRef({
    activeModel,
    finish,
    hdrPreset,
    hdrExposure,
    hdrEnvIntensity,
    hdrEnvRotation,
    explodeAmount,
    wireframeMode,
    autoRotate,
    showRoomStage,
    showRuler,
    ceilingHeight,
    cordDrop,
    resolvedTheme,
  });
  stateRef.current = {
    activeModel,
    finish,
    hdrPreset,
    hdrExposure,
    hdrEnvIntensity,
    hdrEnvRotation,
    explodeAmount,
    wireframeMode,
    autoRotate,
    showRoomStage,
    showRuler,
    ceilingHeight,
    cordDrop,
    resolvedTheme,
  };

  const requestRenderRef = useRef<() => void>(() => {});
  const resetCameraRef = useRef<() => void>(() => {});
  const setCameraPresetRef = useRef<(preset: CameraPreset) => void>(() => {});
  const captureSnapshotRef = useRef<() => void>(() => {});
  const exportGlbRef = useRef<() => void>(() => {});

  useEffect(() => {
    setActiveModel(modelType);
  }, [modelType]);

  useEffect(() => {
    let mounted = true;
    detectDeviceCapabilities().then((caps) => {
      if (mounted) {
        setCapabilities(caps);
        if (!caps.webgl2Supported) {
          setWebglError('WebGL2 context is unavailable on this browser.');
          setLoading(false);
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Manage live AR camera tracking feed inside AR Calibration modal
  useEffect(() => {
    if (!arModalOpen) {
      setArCameraStatus('idle');
      return;
    }

    let stream: MediaStream | null = null;
    let cancelled = false;

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setArCameraStatus('fallback');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        if (arVideoRef.current) {
          arVideoRef.current.srcObject = stream;
          await arVideoRef.current.play().catch(() => {});
        }
        setArCameraStatus('active');
      } catch {
        if (!cancelled) setArCameraStatus('fallback');
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
    };
  }, [arModalOpen]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || webglError) return;

    let disposed = false;
    let frameId = 0;

    const glProbeCanvas = document.createElement('canvas');
    const glCtx = glProbeCanvas.getContext('webgl2');
    if (!glCtx) {
      setWebglError('WebGL2 hardware or software context could not be initialized.');
      setLoading(false);
      return;
    }
    const debugExt = glCtx.getExtension('WEBGL_debug_renderer_info');
    const gpuName = String(
      glCtx.getParameter(debugExt ? debugExt.UNMASKED_RENDERER_WEBGL : glCtx.RENDERER) || ''
    );
    glCtx.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuName);

    const width = mount.clientWidth || 720;
    const height = mount.clientHeight || 540;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = stateRef.current.resolvedTheme === 'dark' ? 0x0f172a : 0xf1f5f9;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 10, 26);

    const hdrManager = new HdrEnvironmentManager(renderer);
    let appliedHdrPreset: HdrLightingPresetId | null = null;
    scene.environment = hdrManager.getEnvironmentTexture(stateRef.current.hdrPreset);
    appliedHdrPreset = stateRef.current.hdrPreset;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(3.4, 2.15, 3.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.6;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(0, 1.05, 0);

    // 3-point HDR directional/hemisphere rig + hardware-accelerated Studio Softboxes
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.78);
    keyLight.position.set(3.8, 5.8, 4.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.08);
    rimLight.position.set(-4.2, 3.2, -4.5);
    scene.add(rimLight);

    let keySoftbox: THREE.RectAreaLight | null = null;
    let rimSoftbox: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      keySoftbox = new THREE.RectAreaLight(0xffffff, 2.8, 4.0, 2.6);
      keySoftbox.position.set(-3.8, 3.2, 3.6);
      keySoftbox.lookAt(0, 1.0, 0);
      scene.add(keySoftbox);

      rimSoftbox = new THREE.RectAreaLight(0xdbeafe, 2.2, 2.4, 3.6);
      rimSoftbox.position.set(3.8, 2.6, -3.2);
      rimSoftbox.lookAt(0, 1.0, 0);
      scene.add(rimSoftbox);
    }

    // Real room pendant PointLight synced to pendant diffuser position
    const pendantPointLight = new THREE.PointLight(0xfbbf24, 1.25, 10, 1.5);
    pendantPointLight.castShadow = false;
    scene.add(pendantPointLight);

    // Contact shadow plane & floor grid (offset on Y to avoid coplanar Z-fighting)
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 4.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.004;
    scene.add(shadowPlane);

    const grid = new THREE.GridHelper(12, 24, 0x64748b, 0x94a3b8);
    grid.position.y = 0.001;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.16;
    scene.add(grid);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let built: BuiltProceduralModel = buildProceduralModel(
      stateRef.current.activeModel,
      maxAniso,
      isSoftwareGl
    );
    built.root.userData.kind = stateRef.current.activeModel;
    scene.add(built.root);
    scene.add(built.roomRig.group);

    let currentExplode = 0;
    let cameraTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const applyStudioState = () => {
      const {
        finish: fId,
        hdrPreset: hdrId,
        hdrExposure: exposureVal,
        hdrEnvIntensity: envInt,
        hdrEnvRotation: envRotDeg,
        wireframeMode: wf,
        autoRotate: rot,
        resolvedTheme: th,
        showRoomStage: roomOn,
        showRuler: rulerOn,
        ceilingHeight: ceilH,
        cordDrop: dropL,
      } = stateRef.current;

      const preset = FINISH_PRESETS[fId];
      built.primaryMaterial.color.set(preset.primaryColor);
      built.primaryMaterial.metalness = preset.metalness;
      built.primaryMaterial.roughness = preset.roughness;
      built.primaryMaterial.wireframe = wf;
      built.accentMaterial.color.set(preset.accentColor);
      built.accentMaterial.wireframe = wf;
      built.upholsteryMaterial.color.set(preset.upholsteryColor);
      built.upholsteryMaterial.wireframe = wf;

      controls.autoRotate = !isSoftwareGl && rot;
      controls.autoRotateSpeed = 1.6;

      if (appliedHdrPreset !== hdrId) {
        scene.environment = hdrManager.getEnvironmentTexture(hdrId);
        appliedHdrPreset = hdrId;
      }

      const hdrCfg = HDR_LIGHTING_PRESETS[hdrId];
      scene.environmentIntensity = envInt;
      scene.environmentRotation.set(0, THREE.MathUtils.degToRad(envRotDeg), 0);
      renderer.toneMappingExposure = exposureVal;

      keyLight.color.setHex(hdrCfg.keyColor);
      keyLight.intensity = hdrCfg.keyIntensity;
      keyLight.position.set(...hdrCfg.keyPosition);

      hemiLight.color.setHex(hdrCfg.hemiSkyColor);
      hemiLight.groundColor.setHex(hdrCfg.hemiGroundColor);
      hemiLight.intensity = hdrCfg.hemiIntensity;

      rimLight.color.setHex(hdrCfg.rimColor);
      rimLight.intensity = hdrCfg.rimIntensity;
      rimLight.position.set(...hdrCfg.rimPosition);

      if (keySoftbox) {
        keySoftbox.color.setHex(hdrCfg.softboxKeyColor);
        keySoftbox.intensity = hdrCfg.softboxKeyIntensity;
      }
      if (rimSoftbox) {
        rimSoftbox.color.setHex(hdrCfg.softboxRimColor);
        rimSoftbox.intensity = hdrCfg.softboxRimIntensity;
      }

      pendantPointLight.color.setHex(hdrCfg.pendantColor);
      pendantPointLight.intensity = roomOn ? hdrCfg.pendantIntensity : 0;
      built.roomRig.bulbMaterial.emissiveIntensity = hdrCfg.pendantEmissive;
      built.roomRig.shadeOuterMaterial.color.set(hdrCfg.shadeColor);

      built.roomRig.group.visible = roomOn;
      built.roomRig.rulerGroup.visible = roomOn && rulerOn;
      built.roomRig.updateGeometry(ceilH, dropL);

      // Position interior pendant light right under the diffuser bulb
      pendantPointLight.position.set(0, built.roomRig.pendantAssembly.position.y - 0.3, 0);

      const bg = th === 'dark' ? hdrCfg.bgDarkHex : hdrCfg.bgLightHex;
      (scene.background as THREE.Color).setHex(bg);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(bg);
    };

    const afterDraw = (cb: () => void) => {
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl2.fenceSync ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl2.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
        if (sync && st === gl2.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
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

        applyStudioState();

        const targetExplode = stateRef.current.explodeAmount;
        let stillAnimating = Math.abs(currentExplode - targetExplode) > 0.002;
        currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 9, delta);
        if (Math.abs(currentExplode - targetExplode) <= 0.002) currentExplode = targetExplode;

        for (const part of built.explodables) {
          _targetVec.copy(part.basePos).addScaledVector(part.explodeOffset, currentExplode);
          part.mesh.position.copy(_targetVec);
        }

        if (cameraTransition) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraTransition.pos.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraTransition.pos.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraTransition.pos.z, 7, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraTransition.target.x, 7, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraTransition.target.y, 7, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraTransition.target.z, 7, delta);
          if (camera.position.distanceTo(cameraTransition.pos) < 0.02) {
            camera.position.copy(cameraTransition.pos);
            controls.target.copy(cameraTransition.target);
            cameraTransition = null;
          } else {
            stillAnimating = true;
          }
        }

        const controlsMoving = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillAnimating || (!isSoftwareGl && controlsMoving)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    setCameraPresetRef.current = (preset: CameraPreset) => {
      const cfg = CAMERA_PRESETS[preset];
      cameraTransition = {
        pos: new THREE.Vector3(...cfg.pos),
        target: new THREE.Vector3(...cfg.target),
      };
      requestRender();
    };
    resetCameraRef.current = () => {
      setCameraPreset('hero');
      setCameraPresetRef.current('hero');
    };
    captureSnapshotRef.current = () => {
      applyStudioState();
      controls.update();
      renderer.render(scene, camera);
      try {
        const dataUrl = renderer.domElement.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `stepinside-${stateRef.current.activeModel}-render.png`;
        link.click();
        pushToast('success', locale === 'ar' ? 'تم حفظ لقطة PNG ثلاثية الأبعاد' : 'Saved 3D studio PNG snapshot');
        trackEvent('snapshot_captured', { model: stateRef.current.activeModel });
      } catch {
        pushToast('error', locale === 'ar' ? 'تعذر التقاط الصورة' : 'Unable to capture WebGL snapshot');
      }
    };
    exportGlbRef.current = () => {
      const exporter = new GLTFExporter();
      exporter.parse(
        built.root,
        (result) => {
          if (result instanceof ArrayBuffer) {
            const blob = new Blob([result], { type: 'model/gltf-binary' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `stepinside-${stateRef.current.activeModel}.glb`;
            link.click();
            URL.revokeObjectURL(url);
            pushToast('success', locale === 'ar' ? 'تم تصدير ملف GLB ثلاثي الأبعاد' : 'Exported binary .GLB 3D asset');
            trackEvent('glb_exported', { model: stateRef.current.activeModel });
          }
        },
        () => {
          pushToast('error', locale === 'ar' ? 'تعذر تصدير GLB' : 'Failed to export GLB asset');
        },
        { binary: true }
      );
    };

    // Raycast click inspection on model sub-assemblies (distinguishes clicks from OrbitControls drags)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downPos: { x: number; y: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!downPos) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(built.root.children, true);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const partLabel =
          (hitObj.userData?.partLabel as string | undefined) ||
          hitObj.name ||
          (hits[0].object.type === 'Mesh' ? 'Mesh Component' : 'Part');
        setSelectedPart(partLabel);
      } else {
        setSelectedPart(null);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let interactionTracked = false;
    const onControlStart = () => {
      cameraTransition = null;
      if (!interactionTracked) {
        interactionTracked = true;
        trackEvent('model_interaction', { model: stateRef.current.activeModel });
      }
      requestRender();
    };
    const onControlChange = () => requestRender();

    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL context was lost. Click retry to reinitialize.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(mount);

    setLoading(false);
    trackEvent('model_loaded', { model: stateRef.current.activeModel });
    requestRender();

    const swapInterval = window.setInterval(() => {
      if (disposed) return;
      const desired = stateRef.current.activeModel;
      if (built.root.userData.kind !== desired) {
        scene.remove(built.root);
        scene.remove(built.roomRig.group);
        built.dispose();
        built = buildProceduralModel(desired, maxAniso, isSoftwareGl);
        built.root.userData.kind = desired;
        scene.add(built.root);
        scene.add(built.roomRig.group);
        requestRender();
      }
    }, 120);

    return () => {
      disposed = true;
      window.clearInterval(swapInterval);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      built.dispose();
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      hdrManager.dispose();
      renderer.dispose();
    };
  }, [webglError, trackEvent]);

  useEffect(() => {
    requestRenderRef.current();
  }, [
    activeModel,
    finish,
    hdrPreset,
    hdrExposure,
    hdrEnvIntensity,
    hdrEnvRotation,
    explodeAmount,
    wireframeMode,
    autoRotate,
    showRoomStage,
    showRuler,
    ceilingHeight,
    cordDrop,
    resolvedTheme,
  ]);

  const handleHdrPresetChange = (nextPreset: HdrLightingPresetId) => {
    const cfg = HDR_LIGHTING_PRESETS[nextPreset];
    setHdrPreset(nextPreset);
    setHdrExposure(cfg.defaultExposure);
    setHdrEnvIntensity(cfg.defaultEnvIntensity);
    trackEvent('hdr_lighting_changed', { preset: nextPreset, kelvin: cfg.kelvinLabel });
  };

  const handleModelSwitch = (kind: ModelKind) => {
    setActiveModel(kind);
    setExplodeAmount(0);
    setSelectedPart(null);
    onModelChange?.(kind);
    trackEvent('demo_started', { model: kind });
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
      setIsFullscreen((prev) => !prev);
    }
  };

  const handleOpenAr = () => {
    setArCalibrated(false);
    setArModalOpen(true);
    trackEvent('ar_started', { model: activeModel, webXr: capabilities?.webXrArSupported ?? false });
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 select-none ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : heightClass
      }`}
    >
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full" aria-label={label || t.hero.viewerLabel} />

      {/* Top-Left Spec Label (solid surface, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-4 start-4 z-10 flex items-center gap-2 rounded-lg bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 shadow-sm">
        <Box className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
        <span>{label || t.hero.viewerLabel}</span>
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {ceilingHeight.toFixed(1)}m
        </span>
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-600 dark:text-amber-400 tabular-nums">
          <Sun className="w-3 h-3" />
          <span>
            {locale === 'ar' ? HDR_LIGHTING_PRESETS[hdrPreset].labelAr : HDR_LIGHTING_PRESETS[hdrPreset].labelEn}{' '}
            {HDR_LIGHTING_PRESETS[hdrPreset].kelvinLabel}
          </span>
        </span>
        {selectedPart && (
          <>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">{selectedPart}</span>
          </>
        )}
      </div>

      {/* Top-Right Quick Actions */}
      <div className="absolute top-4 end-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowRuler((r) => !r)}
          title={locale === 'ar' ? 'مسطرة القياس العمودية 3D' : '3D Vertical Scale Ruler'}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            showRuler && showRoomStage
              ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
              : 'bg-white/95 dark:bg-slate-950/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          <Ruler className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{locale === 'ar' ? 'المقياس' : 'Ruler'}</span>
        </button>

        {enableArButton && (
          <PrimaryButton type="button" size="sm" onClick={handleOpenAr} className="shadow-sm">
            <Smartphone className="w-3.5 h-3.5" />
            <span>{t.viewer.launchAr}</span>
          </PrimaryButton>
        )}

        <Tooltip label={locale === 'ar' ? 'معاينة الشبكة الهندسية' : 'Wireframe Topology'}>
          <IconButton
            onClick={() => setWireframeMode((w) => !w)}
            aria-label={locale === 'ar' ? 'معاينة الشبكة الهندسية' : 'Wireframe Topology'}
            className={wireframeMode ? '!bg-blue-600 !text-white !border-blue-600' : ''}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
          </IconButton>
        </Tooltip>

        <Tooltip label={locale === 'ar' ? 'تدوير تلقائي' : 'Turntable Rotate'}>
          <IconButton
            onClick={() => setAutoRotate((r) => !r)}
            aria-label={locale === 'ar' ? 'تدوير تلقائي' : 'Turntable Rotate'}
            className={autoRotate ? '!bg-blue-600 !text-white !border-blue-600' : ''}
          >
            <RotateCw className="w-3.5 h-3.5" />
          </IconButton>
        </Tooltip>

        <Tooltip label={locale === 'ar' ? 'تصدير ملف .GLB' : 'Export .GLB Asset'}>
          <IconButton
            onClick={() => exportGlbRef.current()}
            aria-label={locale === 'ar' ? 'تصدير ملف .GLB' : 'Export .GLB Asset'}
          >
            <FileBox className="w-3.5 h-3.5" />
          </IconButton>
        </Tooltip>

        <Tooltip label={locale === 'ar' ? 'التقاط صورة PNG' : 'Capture PNG Snapshot'}>
          <IconButton
            onClick={() => captureSnapshotRef.current()}
            aria-label={locale === 'ar' ? 'التقاط صورة PNG' : 'Capture PNG Snapshot'}
          >
            <Download className="w-3.5 h-3.5" />
          </IconButton>
        </Tooltip>

        <Tooltip label={t.viewer.resetCamera}>
          <IconButton onClick={() => resetCameraRef.current()} aria-label={t.viewer.resetCamera}>
            <RotateCcw className="w-3.5 h-3.5" />
          </IconButton>
        </Tooltip>

        <Tooltip label={t.viewer.fullscreen}>
          <IconButton onClick={toggleFullscreen} aria-label={t.viewer.fullscreen}>
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </IconButton>
        </Tooltip>
      </div>

      {/* Loading skeleton */}
      {loading && !webglError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-900">
          <div className="w-10 h-10 rounded-full border-2 border-blue-600 border-t-transparent animate-spin mb-3" />
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {locale === 'ar' ? 'جاري تهيئة المشهد ثلاثي الأبعاد...' : 'Initializing 3D Spatial Studio...'}
          </p>
        </div>
      )}

      {/* WebGL Error Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-slate-100 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">{webglError}</p>
          <PrimaryButton type="button" size="sm" onClick={() => setWebglError(null)}>
            {locale === 'ar' ? 'إعادة المحاولة' : 'Retry WebGL'}
          </PrimaryButton>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Zero Center Viewport Occlusion) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(920px,95%)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setControlsCollapsed((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 rounded-full bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-slate-800 px-3 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {controlsCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          <span>{controlsCollapsed ? t.viewer.showControls : t.viewer.hideControls}</span>
        </button>

        {!controlsCollapsed && (
          <div className="pointer-events-auto w-full rounded-xl bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-slate-800 p-3 shadow-lg space-y-2.5">
            {/* Row 1: Model Switcher + Explode + Finishes */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {showModelSwitcher && (
                <SegmentedControl
                  size="sm"
                  value={activeModel}
                  onChange={handleModelSwitch}
                  ariaLabel="3D Model Preset"
                  options={[
                    { value: 'armchair', label: t.viewer.armchair },
                    { value: 'villa', label: t.viewer.villa },
                    { value: 'floorplan', label: t.viewer.floorplan },
                    { value: 'kiosk', label: t.viewer.kiosk },
                  ]}
                />
              )}

              <RangeSlider
                id="explode-range"
                layout="inline"
                label={t.viewer.explode}
                value={explodeAmount}
                min={0}
                max={1}
                step={0.05}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                sliderWidthClass="w-16 sm:w-20"
                onChange={setExplodeAmount}
              />

              <div className="flex items-center gap-1.5">
                {(Object.keys(FINISH_PRESETS) as FinishId[]).map((fId) => (
                  <button
                    key={fId}
                    type="button"
                    onClick={() => setFinish(fId)}
                    title={locale === 'ar' ? FINISH_PRESETS[fId].labelAr : FINISH_PRESETS[fId].labelEn}
                    aria-label={locale === 'ar' ? FINISH_PRESETS[fId].labelAr : FINISH_PRESETS[fId].labelEn}
                    style={{ backgroundColor: FINISH_PRESETS[fId].primaryColor }}
                    className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                      finish === fId
                        ? 'ring-2 ring-blue-600 ring-offset-2 ring-offset-white dark:ring-offset-slate-950 scale-110'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Row 2: Ceiling Calibration, Cord Drop & Camera Presets */}
            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <Switch
                  size="sm"
                  checked={showRoomStage}
                  onChange={setShowRoomStage}
                  label={locale === 'ar' ? 'جدران الغرفة' : 'Room Stage'}
                />

                <RangeSlider
                  id="ceiling-height-range"
                  layout="inline"
                  label={locale === 'ar' ? 'السقف' : 'Ceiling'}
                  value={ceilingHeight}
                  min={2.4}
                  max={4.1}
                  step={0.1}
                  formatValue={(v) => `${v.toFixed(1)}m`}
                  sliderWidthClass="w-16"
                  onChange={setCeilingHeight}
                />

                <RangeSlider
                  id="cord-drop-range"
                  layout="inline"
                  label={locale === 'ar' ? 'طول السلك' : 'Cord Drop'}
                  value={cordDrop}
                  min={0.35}
                  max={1.5}
                  step={0.05}
                  formatValue={(v) => `${v.toFixed(2)}m`}
                  sliderWidthClass="w-16"
                  onChange={setCordDrop}
                />
              </div>

              <SegmentedControl
                size="xs"
                value={cameraPreset}
                onChange={(preset) => {
                  setCameraPreset(preset);
                  setCameraPresetRef.current(preset);
                }}
                ariaLabel="Camera Angle Preset"
                options={(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((cId) => ({
                  value: cId,
                  label: locale === 'ar' ? CAMERA_PRESETS[cId].labelAr : CAMERA_PRESETS[cId].labelEn,
                }))}
              />
            </div>

            {/* Row 3: Advanced HDR Room Lighting Modes, Exposure, Reflection & Rotation */}
            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <SegmentedControl
                size="xs"
                value={hdrPreset}
                onChange={handleHdrPresetChange}
                leadingIcon={<Sun className="w-3.5 h-3.5 text-amber-500" />}
                ariaLabel={locale === 'ar' ? 'إضاءة HDR للغرفة' : 'HDR Room Lighting Mode'}
                options={(Object.keys(HDR_LIGHTING_PRESETS) as HdrLightingPresetId[]).map((hId) => ({
                  value: hId,
                  label:
                    locale === 'ar'
                      ? HDR_LIGHTING_PRESETS[hId].labelAr
                      : HDR_LIGHTING_PRESETS[hId].labelEn,
                }))}
              />

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <RangeSlider
                  id="hdr-exposure-range"
                  layout="inline"
                  label={locale === 'ar' ? 'التعريض' : 'Exposure'}
                  value={hdrExposure}
                  min={0.7}
                  max={1.5}
                  step={0.02}
                  formatValue={(v) => `${v.toFixed(2)}`}
                  sliderWidthClass="w-14 sm:w-16"
                  onChange={setHdrExposure}
                />

                <RangeSlider
                  id="hdr-reflection-range"
                  layout="inline"
                  label={locale === 'ar' ? 'انعكاس HDR' : 'HDR Reflect'}
                  value={hdrEnvIntensity}
                  min={0.4}
                  max={1.8}
                  step={0.05}
                  formatValue={(v) => `${v.toFixed(2)}x`}
                  sliderWidthClass="w-14 sm:w-16"
                  onChange={setHdrEnvIntensity}
                />

                <RangeSlider
                  id="hdr-angle-range"
                  layout="inline"
                  label={locale === 'ar' ? 'زاوية HDR' : 'HDR Angle'}
                  value={hdrEnvRotation}
                  min={0}
                  max={360}
                  step={10}
                  formatValue={(v) => `${v}°`}
                  sliderWidthClass="w-14 sm:w-16"
                  onChange={setHdrEnvRotation}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Upgraded AR Camera Tracking & Spatial Calibration Modal */}
      <Modal
        open={arModalOpen}
        onClose={() => setArModalOpen(false)}
        title={locale === 'ar' ? 'تتبع كاميرا AR ومعايرة المساحة' : 'AR Camera Tracking & Surface Calibration'}
        icon={<Camera className="w-4 h-4 text-blue-600" />}
        size="lg"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Camera Tracking Viewport + Calibration Reticle */}
          <div className="md:col-span-7 relative h-64 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center">
            <video
              ref={arVideoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${arCameraStatus === 'active' ? 'opacity-100' : 'opacity-0'}`}
            />
            {arCameraStatus !== 'active' && (
              <div
                className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 50% 50%, rgba(37,99,235,0.18), rgba(15,23,42,0.96))',
                }}
              >
                <Crosshair className="w-9 h-9 text-blue-400 mb-2" />
                <span className="text-xs font-medium text-slate-200">
                  {locale === 'ar'
                    ? 'وضع المحاكاة المكتبي — كاميرا الهاتف غير متاحة'
                    : 'Desktop Calibration Preview — Live camera feed unavailable'}
                </span>
              </div>
            )}

            {/* Spatial Surface Alignment Reticle Overlay */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div
                className={`w-36 h-36 rounded-full border-2 border-dashed flex items-center justify-center transition-colors ${
                  arCalibrated ? 'border-emerald-400' : 'border-blue-400'
                }`}
              >
                <div className="w-3 h-3 rounded-full bg-white/90" />
              </div>
              <div className="mt-3 rounded bg-slate-950/90 px-2.5 py-1 text-[11px] font-mono text-slate-100">
                {arAnchorMode === 'floor' ? 'PLANE: FLOOR (0.0m)' : `PLANE: CEILING (${ceilingHeight.toFixed(1)}m)`} ·{' '}
                {Math.round(arScaleFactor * 100)}%
              </div>
            </div>
          </div>

          {/* Calibration Controls & Compatibility Matrix */}
          <div className="md:col-span-5 flex flex-col justify-between gap-4">
            <div className="space-y-3 text-xs">
              <div>
                <span className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {locale === 'ar' ? 'مرجع تثبيت السطح' : 'Tracking Surface Anchor'}
                </span>
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={arAnchorMode}
                  onChange={setArAnchorMode}
                  ariaLabel="Tracking surface anchor"
                  options={[
                    { value: 'floor', label: locale === 'ar' ? 'الأرضية' : 'Floor Plane' },
                    { value: 'ceiling', label: locale === 'ar' ? 'السقف' : 'Ceiling Plane' },
                  ]}
                />
              </div>

              <RangeSlider
                id="ar-scale-range"
                label={locale === 'ar' ? 'معايرة المقياس' : 'True-Scale Multiplier'}
                value={arScaleFactor}
                min={0.75}
                max={1.25}
                step={0.05}
                formatValue={(v) => `${v.toFixed(2)}x`}
                onChange={setArScaleFactor}
              />

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">WebXR AR</span>
                  <StatusLabel
                    label={capabilities?.webXrArSupported ? 'Supported' : 'Fallback'}
                    tone={capabilities?.webXrArSupported ? 'success' : 'neutral'}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Quick Look (iOS)</span>
                  <StatusLabel
                    label={capabilities?.quickLookSupported ? 'Ready' : 'iOS Safari'}
                    tone={capabilities?.quickLookSupported ? 'success' : 'info'}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Scene Viewer</span>
                  <StatusLabel
                    label={capabilities?.sceneViewerSupported ? 'Ready' : 'Android'}
                    tone={capabilities?.sceneViewerSupported ? 'success' : 'info'}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <PrimaryButton
                type="button"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setArCalibrated(true);
                  trackEvent('ar_completed', { anchor: arAnchorMode, scale: arScaleFactor, ceilingHeight });
                }}
              >
                {arCalibrated && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>
                  {arCalibrated
                    ? locale === 'ar'
                      ? 'تمت المعايرة'
                      : 'Plane Locked'
                    : locale === 'ar'
                      ? 'تثبيت المعايرة'
                      : 'Lock Calibration'}
                </span>
              </PrimaryButton>
              <SecondaryButton type="button" size="sm" onClick={() => setArModalOpen(false)}>
                {t.global.close}
              </SecondaryButton>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
