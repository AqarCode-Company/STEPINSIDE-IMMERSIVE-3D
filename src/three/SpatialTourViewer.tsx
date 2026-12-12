import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Compass,
  Download,
  Footprints,
  MapPin,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  IconButton,
  RangeSlider,
  SegmentedControl,
  StatusLabel,
  Tooltip,
} from '../components/ui';
import {
  createBoucleTexture,
  createContactShadowTexture,
  createTravertineTexture,
  createWoodTexture,
} from './proceduralTextures';

export interface SpatialTourViewerProps {
  heightClass?: string;
}

type WaypointId = 'aerial' | 'terrace' | 'lounge' | 'pergola' | 'mezzanine';

interface TourWaypoint {
  id: WaypointId;
  labelEn: string;
  labelAr: string;
  areaSpec: string;
  statusEn: string;
  statusAr: string;
  cameraPos: [number, number, number];
  target: [number, number, number];
  beaconPos: [number, number, number];
}

const TOUR_WAYPOINTS: TourWaypoint[] = [
  {
    id: 'aerial',
    labelEn: 'Master Plan',
    labelAr: 'المخطط العام',
    areaSpec: '340 m² Plot',
    statusEn: 'Full Villa Overview',
    statusAr: 'عرض شامل للمشروع',
    cameraPos: [7.6, 5.4, 7.8],
    target: [0, 0.9, 0],
    beaconPos: [0, 2.35, -0.35],
  },
  {
    id: 'terrace',
    labelEn: 'Pool Terrace',
    labelAr: 'تراس المسبح',
    areaSpec: '68 m² Deck',
    statusEn: 'Available · Pool Front',
    statusAr: 'متاح · واجهة المسبح',
    cameraPos: [-3.9, 1.85, 3.8],
    target: [-1.1, 0.75, 0.2],
    beaconPos: [-1.45, 0.48, 1.45],
  },
  {
    id: 'lounge',
    labelEn: 'Living Atrium',
    labelAr: 'صالة المعيشة',
    areaSpec: '92 m² Interior',
    statusEn: 'Staged · Daylight View',
    statusAr: 'مؤثث · إضاءة طبيعية',
    cameraPos: [-0.95, 1.65, 2.95],
    target: [1.15, 0.95, -0.25],
    beaconPos: [1.05, 0.48, 0.35],
  },
  {
    id: 'pergola',
    labelEn: 'Pergola Lounge',
    labelAr: 'جلسة البرجولا',
    areaSpec: '42 m² Shaded',
    statusEn: 'Timber Louver Deck',
    statusAr: 'مظلة خشبية',
    cameraPos: [-3.85, 1.75, -3.15],
    target: [-1.35, 0.95, -1.05],
    beaconPos: [-1.55, 0.48, -1.25],
  },
  {
    id: 'mezzanine',
    labelEn: 'Upper Suite',
    labelAr: 'الجناح العلوي',
    areaSpec: '84 m² Suite',
    statusEn: 'Panoramas · +3.4m',
    statusAr: 'إطلالة بانورامية',
    cameraPos: [3.95, 3.35, 3.65],
    target: [0.55, 1.85, -0.35],
    beaconPos: [0.65, 2.15, 0.85],
  },
];

// Reusable module-scope math helpers (zero GC inside render/animation path)
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _moveStep = new THREE.Vector3();
const _skyDay = new THREE.Color('#E2ECF8');
const _skySunset = new THREE.Color('#F3C9A8');
const _skyNight = new THREE.Color('#0B1324');
const _skyDarkTheme = new THREE.Color('#0F172A');
const _blendedSky = new THREE.Color();
const _sunNoon = new THREE.Color('#FFFBF2');
const _sunSunset = new THREE.Color('#FB923C');
const _sunMoon = new THREE.Color('#93C5FD');
const _blendedSun = new THREE.Color();

export const SpatialTourViewer: React.FC<SpatialTourViewerProps> = ({
  heightClass = 'h-[520px] lg:h-[580px]',
}) => {
  const { locale, resolvedTheme, pushToast, trackEvent } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  const [activeWaypoint, setActiveWaypoint] = useState<WaypointId>('aerial');
  const [daylightHour, setDaylightHour] = useState<number>(15.5);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const stateRef = useRef({ activeWaypoint, daylightHour, resolvedTheme });
  stateRef.current = { activeWaypoint, daylightHour, resolvedTheme };

  const requestRenderRef = useRef<() => void>(() => {});
  const flyToWaypointRef = useRef<(wpId: WaypointId) => void>(() => {});
  const nudgeWalkRef = useRef<(dx: number, dz: number) => void>(() => {});
  const capturePngRef = useRef<() => void>(() => {});

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let frameId = 0;

    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) {
      setWebglError('WebGL2 is required for the interactive spatial tour.');
      setLoading(false);
      return;
    }
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const gpuName = String(probe.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER) || '');
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuName);

    const width = mount.clientWidth || 760;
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
    scene.background = new THREE.Color(0xe2ecf8);
    scene.fog = new THREE.FogExp2(0xe2ecf8, 0.032);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);
    camera.position.set(...TOUR_WAYPOINTS[0].cameraPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.2;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(...TOUR_WAYPOINTS[0].target);

    // 3-Point Architectural Daylight & Interior Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 2.0);
    sunLight.position.set(7, 9, 5);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 28;
    sunLight.shadow.camera.left = -7;
    sunLight.shadow.camera.right = 7;
    sunLight.shadow.camera.top = 7;
    sunLight.shadow.camera.bottom = -7;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const interiorLight = new THREE.PointLight(0xfbbf24, 0.4, 8, 1.5);
    interiorLight.position.set(1.1, 1.55, -0.2);
    scene.add(interiorLight);

    const poolGlowLight = new THREE.PointLight(0x38bdf8, 0.2, 6, 1.6);
    poolGlowLight.position.set(-1.35, 0.45, 0.45);
    scene.add(poolGlowLight);

    // Build Procedural Mediterranean Villa & Showroom Compound (12+ composite PBR parts)
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const woodTex = track(createWoodTexture(maxAniso));
    const travTex = track(createTravertineTexture(maxAniso));
    const boucleTex = track(createBoucleTexture(maxAniso));
    const contactShadowTex = track(createContactShadowTexture());

    const landscapeMat = track(
      new THREE.MeshStandardMaterial({ color: '#4D6B4F', roughness: 0.92, metalness: 0.02 })
    );
    const travertineMat = track(
      new THREE.MeshStandardMaterial({ map: travTex, color: '#E3D9CA', roughness: 0.72, metalness: 0.04 })
    );
    const plasterMat = track(
      new THREE.MeshStandardMaterial({ color: '#F5F2EC', roughness: 0.84, metalness: 0.02 })
    );
    const timberMat = track(
      new THREE.MeshStandardMaterial({ map: woodTex, color: '#78513E', roughness: 0.54, metalness: 0.06 })
    );
    const brassMat = track(
      new THREE.MeshPhysicalMaterial({ color: '#C59B5F', roughness: 0.24, metalness: 0.88, clearcoat: 0.4 })
    );
    const fabricMat = track(
      new THREE.MeshStandardMaterial({ map: boucleTex, color: '#EBE6DD', roughness: 0.88, metalness: 0.02 })
    );
    const darkMetalMat = track(
      new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.38, metalness: 0.72 })
    );
    const waterMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#0284C7',
        roughness: 0.06,
        metalness: 0.1,
        clearcoat: 1,
        transparent: true,
        opacity: 0.85,
      })
    );
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#D8ECFF',
        roughness: 0.08,
        metalness: 0.04,
        transmission: isSoftwareGl ? 0 : 0.78,
        transparent: true,
        opacity: isSoftwareGl ? 0.34 : 1,
        ior: 1.5,
        thickness: 0.25,
        depthWrite: false,
      })
    );
    const foliageMat = track(
      new THREE.MeshStandardMaterial({ color: '#2F5233', roughness: 0.86, metalness: 0.02 })
    );

    // 1. Extended coastal landscape lawn (extends smoothly into horizon fog, no boxed walls)
    const lawn = new THREE.Mesh(track(new THREE.CircleGeometry(32, 48)), landscapeMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.02;
    lawn.receiveShadow = true;
    scene.add(lawn);

    // 2. Contact shadow beneath compound
    const compoundShadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(8.6, 7.6)),
      track(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.42,
        })
      )
    );
    compoundShadow.rotation.x = -Math.PI / 2;
    compoundShadow.position.y = 0.003;
    scene.add(compoundShadow);

    // 3. Elevated travertine podium deck
    const podium = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.22, 5.4)), travertineMat);
    podium.position.set(0, 0.11, 0);
    podium.receiveShadow = true;
    scene.add(podium);

    // 4. Infinity pool basin & water sheet (offset Y cleanly)
    const poolWall = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.14, 2.75)), darkMetalMat);
    poolWall.position.set(-1.55, 0.23, 0.9);
    scene.add(poolWall);

    const poolWater = new THREE.Mesh(track(new THREE.BoxGeometry(2.34, 0.08, 2.58)), waterMat);
    poolWater.position.set(-1.55, 0.27, 0.9);
    scene.add(poolWater);

    // 5. Living pavilion back & side walls + timber soffit
    const pavilionBack = new THREE.Mesh(track(new THREE.BoxGeometry(3.5, 1.68, 0.16)), plasterMat);
    pavilionBack.position.set(1.25, 1.06, -1.65);
    pavilionBack.castShadow = true;
    pavilionBack.receiveShadow = true;
    scene.add(pavilionBack);

    const pavilionSide = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.68, 2.9)), plasterMat);
    pavilionSide.position.set(2.92, 1.06, -0.25);
    pavilionSide.castShadow = true;
    pavilionSide.receiveShadow = true;
    scene.add(pavilionSide);

    // Curtain glazing facade
    const frontGlazing = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.54, 2.4)), glassMat);
    frontGlazing.position.set(-0.4, 1.0, -0.3);
    scene.add(frontGlazing);

    // 6. Staged living lounge (L-sofa, travertine coffee table, pendant diffuser)
    const sofaBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.34, 0.65)), fabricMat);
    sofaBase.position.set(1.2, 0.39, -0.95);
    sofaBase.castShadow = true;
    scene.add(sofaBase);

    const sofaChaise = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.34, 0.88)), fabricMat);
    sofaChaise.position.set(1.62, 0.39, -0.22);
    sofaChaise.castShadow = true;
    scene.add(sofaChaise);

    const tableTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 24)), travertineMat);
    tableTop.position.set(0.9, 0.42, -0.15);
    tableTop.castShadow = true;
    scene.add(tableTop);

    const lampCord = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 10)), darkMetalMat);
    lampCord.position.set(1.05, 1.67, -0.2);
    scene.add(lampCord);

    const lampShade = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.16, 24, 1, true)), brassMat);
    lampShade.position.set(1.05, 1.38, -0.2);
    lampShade.castShadow = true;
    scene.add(lampShade);

    // 7. Cantilevered Upper Mezzanine Suite + Brass Trim
    const upperSuite = new THREE.Mesh(track(new THREE.BoxGeometry(3.85, 1.18, 2.65)), plasterMat);
    upperSuite.position.set(0.95, 2.48, -0.65);
    upperSuite.castShadow = true;
    upperSuite.receiveShadow = true;
    scene.add(upperSuite);

    const fasciaTrim = new THREE.Mesh(track(new THREE.BoxGeometry(3.96, 0.1, 2.76)), brassMat);
    fasciaTrim.position.set(0.95, 3.1, -0.65);
    scene.add(fasciaTrim);

    // 8. Shaded Timber Pergola Deck (columns + louver beams)
    const pergolaPosts = [
      [-2.55, -2.1],
      [-0.65, -2.1],
      [-2.55, -0.55],
    ];
    pergolaPosts.forEach(([px, pz]) => {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.56, 0.1)), timberMat);
      post.position.set(px, 1.0, pz);
      post.castShadow = true;
      scene.add(post);
    });
    for (let i = 0; i < 6; i++) {
      const slat = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 0.06, 0.11)), timberMat);
      slat.position.set(-1.6, 1.79, -2.05 + i * 0.29);
      slat.castShadow = true;
      scene.add(slat);
    }

    // 9. Mediterranean Cypress Accent Trees around compound edge
    const treeCoords: Array<[number, number, number]> = [
      [-4.2, -3.2, 1.15],
      [4.1, -2.9, 1.0],
      [4.2, 2.3, 0.9],
      [-4.1, 2.7, 1.05],
    ];
    treeCoords.forEach(([tx, tz, sc]) => {
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08 * sc, 0.12 * sc, 0.7 * sc, 10)), timberMat);
      trunk.position.set(tx, 0.35 * sc, tz);
      trunk.castShadow = true;
      scene.add(trunk);

      const canopy1 = new THREE.Mesh(track(new THREE.ConeGeometry(0.46 * sc, 1.85 * sc, 12)), foliageMat);
      canopy1.position.set(tx, 1.45 * sc, tz);
      canopy1.castShadow = true;
      scene.add(canopy1);
    });

    // 10. Interactive 3D Waypoint Beacons (clickable in-scene via Raycaster)
    const beaconMeshes: THREE.Mesh[] = [];
    const beaconBaseMat = track(
      new THREE.MeshStandardMaterial({
        color: '#3B82F6',
        emissive: new THREE.Color('#2563EB'),
        emissiveIntensity: 0.7,
        roughness: 0.25,
        metalness: 0.4,
      })
    );
    const beaconActiveMat = track(
      new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        emissive: new THREE.Color('#D97706'),
        emissiveIntensity: 1.0,
        roughness: 0.2,
        metalness: 0.5,
      })
    );

    TOUR_WAYPOINTS.forEach((wp) => {
      const orb = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.14, 0)), beaconBaseMat);
      orb.position.set(...wp.beaconPos);
      orb.userData.waypointId = wp.id;
      orb.castShadow = false;
      scene.add(orb);
      beaconMeshes.push(orb);
    });

    let cameraTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const applyEnvironmentLighting = () => {
      const { daylightHour: hr, activeWaypoint: activeId, resolvedTheme: th } = stateRef.current;

      // Normalized daylight progression (6..21)
      const sunAngle = ((hr - 6) / 14) * Math.PI;
      const elevation = Math.max(0.15, Math.sin(Math.max(0, Math.min(Math.PI, sunAngle))));
      const azimuth = -0.7 + ((hr - 6) / 15) * 1.4;
      sunLight.position.set(Math.cos(azimuth) * 9, 2 + elevation * 9, Math.sin(azimuth) * 8);

      const isNight = hr >= 19.5 || hr <= 6.2;
      const isGolden = (hr > 16.5 && hr < 19.5) || (hr > 6.2 && hr < 8.5);

      if (isNight) {
        _blendedSky.copy(_skyNight);
        _blendedSun.copy(_sunMoon);
        sunLight.intensity = 0.65;
        hemiLight.intensity = 0.32;
        interiorLight.intensity = 3.2;
        poolGlowLight.intensity = 1.9;
      } else if (isGolden) {
        _blendedSky.copy(th === 'dark' ? _skyDarkTheme : _skySunset);
        _blendedSun.copy(_sunSunset);
        sunLight.intensity = 1.65;
        hemiLight.intensity = 0.56;
        interiorLight.intensity = 1.6;
        poolGlowLight.intensity = 0.85;
      } else {
        _blendedSky.copy(th === 'dark' ? _skyDarkTheme : _skyDay);
        _blendedSun.copy(_sunNoon);
        sunLight.intensity = 2.05;
        hemiLight.intensity = 0.78;
        interiorLight.intensity = 0.35;
        poolGlowLight.intensity = 0.15;
      }

      sunLight.color.copy(_blendedSun);
      (scene.background as THREE.Color).copy(_blendedSky);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(_blendedSky);

      beaconMeshes.forEach((b) => {
        b.material = b.userData.waypointId === activeId ? beaconActiveMat : beaconBaseMat;
      });
    };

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

        applyEnvironmentLighting();

        let stillMoving = false;
        if (cameraTransition) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraTransition.pos.x, 6.5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraTransition.pos.y, 6.5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraTransition.pos.z, 6.5, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraTransition.target.x, 6.5, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraTransition.target.y, 6.5, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraTransition.target.z, 6.5, delta);

          if (camera.position.distanceTo(cameraTransition.pos) < 0.03) {
            camera.position.copy(cameraTransition.pos);
            controls.target.copy(cameraTransition.target);
            cameraTransition = null;
          } else {
            stillMoving = true;
          }
        }

        const orbitMoving = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillMoving || (!isSoftwareGl && orbitMoving)) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    flyToWaypointRef.current = (wpId: WaypointId) => {
      const wp = TOUR_WAYPOINTS.find((item) => item.id === wpId) || TOUR_WAYPOINTS[0];
      cameraTransition = {
        pos: new THREE.Vector3(...wp.cameraPos),
        target: new THREE.Vector3(...wp.target),
      };
      requestRender();
    };
    nudgeWalkRef.current = (strafe: number, forward: number) => {
      cameraTransition = null;
      camera.getWorldDirection(_forwardVec);
      _forwardVec.y = 0;
      if (_forwardVec.lengthSq() > 0.0001) _forwardVec.normalize();
      _rightVec.crossVectors(_forwardVec, _upAxis).normalize();
      _moveStep.set(0, 0, 0).addScaledVector(_forwardVec, forward).addScaledVector(_rightVec, strafe);
      camera.position.add(_moveStep);
      controls.target.add(_moveStep);
      requestRender();
    };
    capturePngRef.current = () => {
      applyEnvironmentLighting();
      controls.update();
      renderer.render(scene, camera);
      const link = document.createElement('a');
      link.href = renderer.domElement.toDataURL('image/png');
      link.download = `stepinside-tour-${stateRef.current.activeWaypoint}.png`;
      link.click();
      pushToast('success', locale === 'ar' ? 'تم حفظ لقطة الجولة المعمارية' : 'Saved architectural tour PNG snapshot');
    };

    // Waypoint raycast picking on click
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownXY: { x: number; y: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      pointerDownXY = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownXY) return;
      const dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      pointerDownXY = null;
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(beaconMeshes, false);
      if (hits.length > 0) {
        const wpId = hits[0].object.userData.waypointId as WaypointId | undefined;
        if (wpId) {
          setActiveWaypoint(wpId);
          flyToWaypointRef.current(wpId);
          trackEvent('tour_waypoint_clicked', { waypoint: wpId });
        }
      }
    };

    // Keyboard WASD walkthrough when canvas container focused or hovered
    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(targetEl.tagName)) return;
      const step = 0.45;
      if (e.key === 'w' || e.key === 'W') nudgeWalkRef.current(0, step);
      else if (e.key === 's' || e.key === 'S') nudgeWalkRef.current(0, -step);
      else if (e.key === 'a' || e.key === 'A') nudgeWalkRef.current(-step, 0);
      else if (e.key === 'd' || e.key === 'D') nudgeWalkRef.current(step, 0);
    };

    const onControlStart = () => {
      cameraTransition = null;
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', requestRender);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const ro = new ResizeObserver(() => {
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
    ro.observe(mount);

    setLoading(false);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, [pushToast, trackEvent, locale]);

  useEffect(() => {
    requestRenderRef.current();
  }, [activeWaypoint, daylightHour, resolvedTheme]);

  const currentWaypoint = TOUR_WAYPOINTS.find((w) => w.id === activeWaypoint) || TOUR_WAYPOINTS[0];

  const formatHour = (h: number) => {
    const whole = Math.floor(h);
    const mins = Math.round((h - whole) * 60);
    return `${String(whole).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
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
      setIsFullscreen((p) => !p);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 select-none ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : heightClass
      }`}
    >
      <div ref={mountRef} className="w-full h-full" aria-label="Interactive Real Estate Spatial Tour" />

      {/* Top-Left Waypoint Spec Pill */}
      <div className="pointer-events-none absolute top-4 start-4 z-10 flex flex-wrap items-center gap-2 rounded-lg bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs shadow-sm">
        <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
        <span className="font-semibold text-slate-900 dark:text-white">
          {locale === 'ar' ? currentWaypoint.labelAr : currentWaypoint.labelEn}
        </span>
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {currentWaypoint.areaSpec}
        </span>
        <StatusLabel
          label={locale === 'ar' ? currentWaypoint.statusAr : currentWaypoint.statusEn}
          tone="info"
        />
      </div>

      {/* Top-Right Quick Actions */}
      <div className="absolute top-4 end-4 z-10 flex items-center gap-2">
        <Tooltip label={locale === 'ar' ? 'خطوة للأمام (W)' : 'Walk Forward (W)'}>
          <IconButton onClick={() => nudgeWalkRef.current(0, 0.6)} aria-label="Walk Forward">
            <Footprints className="w-3.5 h-3.5" />
          </IconButton>
        </Tooltip>

        <Tooltip label={locale === 'ar' ? 'التقاط صورة PNG' : 'Capture PNG Snapshot'}>
          <IconButton onClick={() => capturePngRef.current()} aria-label="Capture PNG">
            <Download className="w-3.5 h-3.5" />
          </IconButton>
        </Tooltip>

        <Tooltip label={locale === 'ar' ? 'إعادة ضبط الجولة' : 'Reset Master View'}>
          <IconButton
            onClick={() => {
              setActiveWaypoint('aerial');
              flyToWaypointRef.current('aerial');
            }}
            aria-label="Reset Tour Camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </IconButton>
        </Tooltip>

        <Tooltip label={locale === 'ar' ? 'ملء الشاشة' : 'Fullscreen'}>
          <IconButton onClick={toggleFullscreen} aria-label="Toggle Fullscreen">
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </IconButton>
        </Tooltip>
      </div>

      {loading && !webglError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-900">
          <div className="w-10 h-10 rounded-full border-2 border-blue-600 border-t-transparent animate-spin mb-3" />
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {locale === 'ar' ? 'جاري تحميل الجولة المكانية 3D...' : 'Loading 3D Architectural Tour...'}
          </p>
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-6 text-center bg-slate-100 dark:bg-slate-900 text-sm font-semibold">
          {webglError}
        </div>
      )}

      {/* Unified Bottom Navigation Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(920px,95%)] rounded-xl bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-slate-800 p-3 shadow-lg space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto max-w-full">
            <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <SegmentedControl
              size="xs"
              value={activeWaypoint}
              onChange={(wpId) => {
                setActiveWaypoint(wpId);
                flyToWaypointRef.current(wpId);
                trackEvent('tour_waypoint_selected', { waypoint: wpId });
              }}
              ariaLabel="Tour Waypoints"
              options={TOUR_WAYPOINTS.map((wp) => ({
                value: wp.id,
                label: locale === 'ar' ? wp.labelAr : wp.labelEn,
              }))}
            />
          </div>

          <div className="flex items-center gap-2">
            <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <RangeSlider
              id="tour-daylight-slider"
              layout="inline"
              label={locale === 'ar' ? 'التوقيت' : 'Sun Hour'}
              value={daylightHour}
              min={6.5}
              max={21}
              step={0.5}
              formatValue={formatHour}
              sliderWidthClass="w-24 sm:w-28"
              onChange={setDaylightHour}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
