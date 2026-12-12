import * as THREE from 'three';

export type HdrLightingPresetId = 'daylight' | 'studio' | 'evening';

export interface HdrLightingPresetConfig {
  id: HdrLightingPresetId;
  labelEn: string;
  labelAr: string;
  kelvinLabel: string;
  swatchColor: string;
  defaultExposure: number;
  defaultEnvIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPosition: [number, number, number];
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  rimPosition: [number, number, number];
  pendantColor: number;
  pendantIntensity: number;
  pendantEmissive: number;
  shadeColor: string;
  softboxKeyColor: number;
  softboxKeyIntensity: number;
  softboxRimColor: number;
  softboxRimIntensity: number;
  bgLightHex: number;
  bgDarkHex: number;
}

export const HDR_LIGHTING_PRESETS: Record<HdrLightingPresetId, HdrLightingPresetConfig> = {
  daylight: {
    id: 'daylight',
    labelEn: 'Daylight',
    labelAr: 'ضوء النهار',
    kelvinLabel: '5800K',
    swatchColor: '#FDE68A',
    defaultExposure: 1.12,
    defaultEnvIntensity: 1.15,
    keyColor: 0xfff8eb,
    keyIntensity: 2.15,
    keyPosition: [4.8, 7.2, 3.8],
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x475569,
    hemiIntensity: 0.95,
    rimColor: 0xbae6fd,
    rimIntensity: 0.72,
    rimPosition: [-4.4, 3.6, -4.0],
    pendantColor: 0xfef3c7,
    pendantIntensity: 0.35,
    pendantEmissive: 0.45,
    shadeColor: '#1E293B',
    softboxKeyColor: 0xfffcf5,
    softboxKeyIntensity: 1.2,
    softboxRimColor: 0xe0f2fe,
    softboxRimIntensity: 0.9,
    bgLightHex: 0xeef3f8,
    bgDarkHex: 0x0f172a,
  },
  studio: {
    id: 'studio',
    labelEn: 'Studio',
    labelAr: 'استوديو',
    kelvinLabel: '5200K',
    swatchColor: '#E2E8F0',
    defaultExposure: 1.06,
    defaultEnvIntensity: 1.32,
    keyColor: 0xffffff,
    keyIntensity: 1.78,
    keyPosition: [3.8, 5.8, 4.6],
    hemiSkyColor: 0xf8fafc,
    hemiGroundColor: 0x334155,
    hemiIntensity: 0.72,
    rimColor: 0x93c5fd,
    rimIntensity: 1.08,
    rimPosition: [-4.2, 3.2, -4.5],
    pendantColor: 0xfde68a,
    pendantIntensity: 1.25,
    pendantEmissive: 1.15,
    shadeColor: '#334155',
    softboxKeyColor: 0xffffff,
    softboxKeyIntensity: 2.8,
    softboxRimColor: 0xdbeafe,
    softboxRimIntensity: 2.2,
    bgLightHex: 0xe9eef4,
    bgDarkHex: 0x0b1220,
  },
  evening: {
    id: 'evening',
    labelEn: 'Warm Evening',
    labelAr: 'مساء دافئ',
    kelvinLabel: '2800K',
    swatchColor: '#FB923C',
    defaultExposure: 1.1,
    defaultEnvIntensity: 1.05,
    keyColor: 0xfdba74,
    keyIntensity: 1.05,
    keyPosition: [5.2, 3.0, 3.6],
    hemiSkyColor: 0x64748b,
    hemiGroundColor: 0x451a03,
    hemiIntensity: 0.48,
    rimColor: 0x60a5fa,
    rimIntensity: 1.05,
    rimPosition: [-4.0, 3.4, -4.4],
    pendantColor: 0xfbbf24,
    pendantIntensity: 3.35,
    pendantEmissive: 2.35,
    shadeColor: '#181512',
    softboxKeyColor: 0xfdba74,
    softboxKeyIntensity: 1.65,
    softboxRimColor: 0x60a5fa,
    softboxRimIntensity: 1.1,
    bgLightHex: 0x1e2433,
    bgDarkHex: 0x090d16,
  },
};

function buildSkyGradientDome(
  zenithHex: number,
  horizonHex: number,
  nadirHex: number,
  intensityScale: number
): { mesh: THREE.Mesh; geo: THREE.BufferGeometry; mat: THREE.Material } {
  const geo = new THREE.SphereGeometry(18, 32, 24);
  const posAttr = geo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);

  const zenith = new THREE.Color(zenithHex).multiplyScalar(intensityScale);
  const horizon = new THREE.Color(horizonHex).multiplyScalar(intensityScale);
  const nadir = new THREE.Color(nadirHex).multiplyScalar(intensityScale);
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const ny = THREE.MathUtils.clamp(posAttr.getY(i) / 18, -1, 1);
    if (ny >= 0) {
      tmp.copy(horizon).lerp(zenith, Math.pow(ny, 0.72));
    } else {
      tmp.copy(horizon).lerp(nadir, Math.pow(-ny, 0.65));
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, geo, mat };
}

function createHdrEmitterPanel(
  width: number,
  height: number,
  hex: number,
  radiance: number,
  position: [number, number, number],
  lookAtOrigin = true
): { mesh: THREE.Mesh; geo: THREE.BufferGeometry; mat: THREE.Material } {
  const geo = new THREE.PlaneGeometry(width, height);
  const color = new THREE.Color(hex).multiplyScalar(radiance);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(...position);
  if (lookAtOrigin) {
    mesh.lookAt(0, 0, 0);
  }
  return { mesh, geo, mat };
}

function createProceduralHdrScene(preset: HdrLightingPresetId): {
  envScene: THREE.Scene;
  dispose: () => void;
} {
  const envScene = new THREE.Scene();
  const disposables: Array<{ dispose: () => void }> = [];

  const register = (item: { mesh: THREE.Mesh; geo: THREE.BufferGeometry; mat: THREE.Material }) => {
    envScene.add(item.mesh);
    disposables.push(item.geo, item.mat);
  };

  if (preset === 'daylight') {
    register(buildSkyGradientDome(0xd8ecff, 0xf2f7fc, 0xb7ab98, 1.15));
    // Crisp sunlit architectural window portals & sky fill
    register(createHdrEmitterPanel(6.5, 6.5, 0xfff8e7, 9.5, [8, 10, 6]));
    register(createHdrEmitterPanel(10, 4.5, 0x9ec5f8, 4.4, [-11, 5.2, 2.5]));
    register(createHdrEmitterPanel(12, 12, 0xe8f3ff, 2.8, [0, 14, -2]));
    register(createHdrEmitterPanel(14, 14, 0xd8cdb8, 0.75, [0, -10, 0]));
  } else if (preset === 'studio') {
    register(buildSkyGradientDome(0x283244, 0x3b475c, 0x161c26, 0.85));
    // Commercial 3-panel HDR softbox photography rig
    register(createHdrEmitterPanel(11, 7.5, 0xffffff, 7.8, [0, 13, 0.5]));
    register(createHdrEmitterPanel(7.5, 5.5, 0xfffcf7, 6.4, [-10.5, 5.5, 6.5]));
    register(createHdrEmitterPanel(3.6, 8.5, 0xdcebff, 5.6, [11, 4.6, -5]));
    register(createHdrEmitterPanel(12, 2.6, 0x93c5fd, 3.2, [0, 2.6, -13]));
    register(createHdrEmitterPanel(14, 14, 0xcbd5e1, 0.55, [0, -10, 0]));
  } else {
    // Warm Evening: dusk indigo sky + golden-hour sunset window + warm pendant interior bounce
    register(buildSkyGradientDome(0x16213e, 0x432b2d, 0x1b120c, 0.85));
    register(createHdrEmitterPanel(7.0, 5.2, 0xfb923c, 7.4, [11, 2.8, 5.5]));
    register(createHdrEmitterPanel(5.2, 5.2, 0xfde68a, 5.8, [0, 8.2, 0.4]));
    register(createHdrEmitterPanel(6.0, 4.0, 0xfdba74, 3.8, [-9.5, 3.2, -2.5]));
    register(createHdrEmitterPanel(10, 4.0, 0x38bdf8, 1.5, [-2, 13, -7]));
    register(createHdrEmitterPanel(14, 14, 0x78350f, 0.45, [0, -10, 0]));
  }

  return {
    envScene,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export class HdrEnvironmentManager {
  private pmrem: THREE.PMREMGenerator;
  private cache = new Map<HdrLightingPresetId, THREE.WebGLRenderTarget>();

  constructor(renderer: THREE.WebGLRenderer) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
  }

  getEnvironmentTexture(preset: HdrLightingPresetId): THREE.Texture {
    const existing = this.cache.get(preset);
    if (existing) return existing.texture;

    const { envScene, dispose } = createProceduralHdrScene(preset);
    const target = this.pmrem.fromScene(envScene, 0.032);
    dispose();
    this.cache.set(preset, target);
    return target.texture;
  }

  dispose() {
    this.cache.forEach((target) => target.dispose());
    this.cache.clear();
    this.pmrem.dispose();
  }
}
