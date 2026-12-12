import * as THREE from 'three';
import {
  createBoucleTexture,
  createTravertineTexture,
  createVerticalRulerTexture,
  createWoodTexture,
} from './proceduralTextures';

export type FinishId = 'walnut' | 'brass' | 'slate' | 'travertine';
export type ModelKind = 'armchair' | 'villa' | 'floorplan' | 'kiosk';

export interface ExplodablePart {
  mesh: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

export interface RoomRig {
  group: THREE.Group;
  backWall: THREE.Mesh;
  sideWall: THREE.Mesh;
  ceilingSlab: THREE.Mesh;
  canopy: THREE.Mesh;
  cord: THREE.Mesh;
  pendantAssembly: THREE.Group;
  bulbMaterial: THREE.MeshStandardMaterial;
  shadeOuterMaterial: THREE.MeshPhysicalMaterial;
  rulerGroup: THREE.Group;
  rulerMarker: THREE.Mesh;
  updateGeometry: (ceilingHeightMeters: number, cordDropMeters: number) => void;
}

export interface BuiltProceduralModel {
  root: THREE.Group;
  explodables: ExplodablePart[];
  primaryMaterial: THREE.MeshStandardMaterial;
  accentMaterial: THREE.MeshStandardMaterial;
  upholsteryMaterial: THREE.MeshStandardMaterial;
  wallGroup?: THREE.Group;
  stagingGroup?: THREE.Group;
  roomRig: RoomRig;
  dispose: () => void;
}

export const FINISH_PRESETS: Record<
  FinishId,
  {
    labelEn: string;
    labelAr: string;
    primaryColor: string;
    accentColor: string;
    upholsteryColor: string;
    metalness: number;
    roughness: number;
  }
> = {
  walnut: {
    labelEn: 'Walnut & Boucle',
    labelAr: 'جوز وبوكليه',
    primaryColor: '#6D4C3D',
    accentColor: '#C59B5F',
    upholsteryColor: '#ECE7DF',
    metalness: 0.08,
    roughness: 0.58,
  },
  brass: {
    labelEn: 'Brushed Brass',
    labelAr: 'نحاس مصقول',
    primaryColor: '#B8924A',
    accentColor: '#1E293B',
    upholsteryColor: '#E2E8F0',
    metalness: 0.85,
    roughness: 0.24,
  },
  slate: {
    labelEn: 'Matte Obsidian',
    labelAr: 'أردواز داكن',
    primaryColor: '#1E293B',
    accentColor: '#3B82F6',
    upholsteryColor: '#CBD5E1',
    metalness: 0.35,
    roughness: 0.45,
  },
  travertine: {
    labelEn: 'Warm Travertine',
    labelAr: 'ترافرتين دافئ',
    primaryColor: '#CFC3B0',
    accentColor: '#785A40',
    upholsteryColor: '#F5F2EC',
    metalness: 0.05,
    roughness: 0.72,
  },
};

function registerExplodable(
  explodables: ExplodablePart[],
  mesh: THREE.Object3D,
  ox: number,
  oy: number,
  oz: number,
  partLabel?: string
) {
  if (partLabel) {
    mesh.name = partLabel;
    mesh.userData.partLabel = partLabel;
  }
  explodables.push({
    mesh,
    basePos: mesh.position.clone(),
    explodeOffset: new THREE.Vector3(ox, oy, oz),
  });
}

function buildRoomAndPendantRig(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  disposables: Array<{ dispose: () => void }>,
  maxAnisotropy: number,
  accentMat: THREE.Material
): RoomRig {
  const group = new THREE.Group();

  // Architectural room wall & ceiling materials (clean seam separation, polygonOffset on floor)
  const wallMat = new THREE.MeshStandardMaterial({
    color: '#E2E8F0',
    roughness: 0.88,
    metalness: 0.02,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.9,
    metalness: 0.02,
  });
  const baseboardMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.55,
    metalness: 0.15,
  });
  const cordMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    roughness: 0.72,
    metalness: 0.12,
  });
  const shadeOuterMaterial = new THREE.MeshPhysicalMaterial({
    color: '#1E293B',
    roughness: 0.34,
    metalness: 0.45,
    clearcoat: 0.35,
    side: THREE.DoubleSide,
  });
  const shadeInnerMaterial = new THREE.MeshStandardMaterial({
    color: '#FDE68A',
    roughness: 0.28,
    metalness: 0.75,
    side: THREE.BackSide,
  });
  const bulbMaterial = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: new THREE.Color('#F59E0B'),
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  disposables.push(
    wallMat,
    ceilingMat,
    baseboardMat,
    cordMat,
    shadeOuterMaterial,
    shadeInnerMaterial,
    bulbMaterial
  );

  // Unit-height walls (1m base height scaled cleanly from bottom pivot y = 0)
  const roomWidth = 4.6;
  const roomDepth = 4.2;
  const wallThick = 0.12;

  const backWallGeo = trackGeo(new THREE.BoxGeometry(roomWidth, 1, wallThick));
  backWallGeo.translate(0, 0.5, 0); // bottom-pivot at y=0
  const backWall = new THREE.Mesh(backWallGeo, wallMat);
  backWall.position.set(0, 0, -roomDepth / 2);
  backWall.receiveShadow = true;
  group.add(backWall);

  const sideWallGeo = trackGeo(new THREE.BoxGeometry(wallThick, 1, roomDepth));
  sideWallGeo.translate(0, 0.5, 0); // bottom-pivot at y=0
  const sideWall = new THREE.Mesh(sideWallGeo, wallMat);
  sideWall.position.set(-roomWidth / 2 + wallThick / 2, 0, 0);
  sideWall.receiveShadow = true;
  group.add(sideWall);

  // Flush architectural baseboards (offset slightly inward to eliminate coplanar Z-fighting)
  const backBaseboard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomWidth - wallThick, 0.08, 0.025)),
    baseboardMat
  );
  backBaseboard.position.set(wallThick / 2, 0.04, -roomDepth / 2 + wallThick / 2 + 0.013);
  group.add(backBaseboard);

  const sideBaseboard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.025, 0.08, roomDepth - wallThick)),
    baseboardMat
  );
  sideBaseboard.position.set(-roomWidth / 2 + wallThick + 0.013, 0.04, wallThick / 2);
  group.add(sideBaseboard);

  // Ceiling slab
  const ceilingSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomWidth, 0.1, roomDepth)),
    ceilingMat
  );
  ceilingSlab.receiveShadow = true;
  group.add(ceilingSlab);

  // Ceiling canopy rose (anchored cleanly flush against underside of ceiling slab)
  const canopy = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.045, 24)),
    accentMat
  );
  canopy.castShadow = true;
  group.add(canopy);

  // Suspension cord (unit cylinder height = 1, scaled precisely between canopy bottom and pendant collar)
  const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 1, 12)), cordMat);
  cord.castShadow = true;
  group.add(cord);

  // Pendant fixture assembly (origin at top of brass socket collar)
  const pendantAssembly = new THREE.Group();

  const strainCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.048, 0.08, 20)),
    accentMat
  );
  strainCollar.position.set(0, -0.04, 0);
  strainCollar.castShadow = true;
  pendantAssembly.add(strainCollar);

  // Spun LatheGeometry architectural dome shade (outer + reflective inner surface)
  const shadeProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.046, -0.06),
    new THREE.Vector2(0.13, -0.08),
    new THREE.Vector2(0.27, -0.17),
    new THREE.Vector2(0.35, -0.3),
    new THREE.Vector2(0.37, -0.35),
  ];
  const shadeGeo = trackGeo(new THREE.LatheGeometry(shadeProfile, 40));
  shadeGeo.computeVertexNormals();
  const shadeOuter = new THREE.Mesh(shadeGeo, shadeOuterMaterial);
  shadeOuter.castShadow = true;
  pendantAssembly.add(shadeOuter);

  const shadeInnerProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.042, -0.066),
    new THREE.Vector2(0.125, -0.086),
    new THREE.Vector2(0.264, -0.174),
    new THREE.Vector2(0.344, -0.302),
    new THREE.Vector2(0.364, -0.348),
  ];
  const shadeInnerGeo = trackGeo(new THREE.LatheGeometry(shadeInnerProfile, 40));
  const shadeInner = new THREE.Mesh(shadeInnerGeo, shadeInnerMaterial);
  pendantAssembly.add(shadeInner);

  // Frosted diffuser bulb inside shade
  const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 20, 16)), bulbMaterial);
  bulb.position.set(0, -0.24, 0);
  pendantAssembly.add(bulb);

  group.add(pendantAssembly);

  // 3D Vertical Scale Ruler (0.0m to 4.2m metric calibration stave standing beside wall)
  const rulerGroup = new THREE.Group();
  rulerGroup.position.set(-1.68, 0, -1.52);

  const rulerBaseFoot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.03, 0.14)),
    accentMat
  );
  rulerBaseFoot.position.set(0, 0.015, 0);
  rulerBaseFoot.castShadow = true;
  rulerGroup.add(rulerBaseFoot);

  const rulerTex = createVerticalRulerTexture(maxAnisotropy, 4.2);
  disposables.push(rulerTex);
  const rulerFaceMat = new THREE.MeshStandardMaterial({
    map: rulerTex,
    roughness: 0.42,
    metalness: 0.25,
  });
  const rulerBodyMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    roughness: 0.35,
    metalness: 0.65,
  });
  disposables.push(rulerFaceMat, rulerBodyMat);

  // 4.2m tall metric stave (we clip or show full height up to ceiling via marker)
  const rulerHeight = 4.2;
  const rulerGeo = trackGeo(new THREE.BoxGeometry(0.14, rulerHeight, 0.035));
  rulerGeo.translate(0, rulerHeight / 2, 0);
  const rulerBar = new THREE.Mesh(rulerGeo, [
    rulerBodyMat,
    rulerBodyMat,
    rulerBodyMat,
    rulerBodyMat,
    rulerFaceMat, // front face (+Z)
    rulerBodyMat,
  ]);
  rulerBar.position.set(0, 0.03, 0);
  rulerBar.castShadow = true;
  rulerGroup.add(rulerBar);

  // Live sliding ceiling calibration caliper marker on the 3D ruler
  const rulerMarker = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.032, 0.075)),
    new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: new THREE.Color('#0284C7'),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.5,
    })
  );
  rulerMarker.position.set(0, 2.7, 0.02);
  rulerGroup.add(rulerMarker);

  group.add(rulerGroup);

  const updateGeometry = (ceilingHeightMeters: number, cordDropMeters: number) => {
    const safeCeiling = THREE.MathUtils.clamp(ceilingHeightMeters, 2.3, 4.3);
    const maxDrop = Math.max(0.35, safeCeiling - 1.55);
    const safeDrop = THREE.MathUtils.clamp(cordDropMeters, 0.3, maxDrop);

    backWall.scale.y = safeCeiling;
    sideWall.scale.y = safeCeiling;
    ceilingSlab.position.set(0, safeCeiling + 0.05, 0);

    // Anchor canopy flush under ceiling slab
    canopy.position.set(0, safeCeiling - 0.0225, 0);
    const canopyBottomY = safeCeiling - 0.045;
    const collarTopY = canopyBottomY - safeDrop;

    cord.scale.y = safeDrop;
    cord.position.set(0, collarTopY + safeDrop / 2, 0);

    pendantAssembly.position.set(0, collarTopY, 0);
    rulerMarker.position.set(0, safeCeiling, 0.02);
  };

  updateGeometry(2.8, 0.65);

  return {
    group,
    backWall,
    sideWall,
    ceilingSlab,
    canopy,
    cord,
    pendantAssembly,
    bulbMaterial,
    shadeOuterMaterial,
    rulerGroup,
    rulerMarker,
    updateGeometry,
  };
}

export function buildProceduralModel(
  kind: ModelKind,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): BuiltProceduralModel {
  const root = new THREE.Group();
  const explodables: ExplodablePart[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const woodTex = createWoodTexture(maxAnisotropy);
  const boucleTex = createBoucleTexture(maxAnisotropy);
  const travertineTex = createTravertineTexture(maxAnisotropy);
  disposables.push(woodTex, boucleTex, travertineTex);

  const primaryMaterial = new THREE.MeshStandardMaterial({
    color: '#6D4C3D',
    map: woodTex,
    roughness: 0.56,
    metalness: 0.08,
  });

  const accentMaterial = new THREE.MeshPhysicalMaterial({
    color: '#C59B5F',
    roughness: 0.22,
    metalness: 0.88,
    clearcoat: 0.4,
  });

  const upholsteryMaterial = new THREE.MeshStandardMaterial({
    color: '#ECE7DF',
    map: boucleTex,
    roughness: 0.88,
    metalness: 0.02,
  });

  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: '#DCEEFF',
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.82,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 1,
    ior: 1.5,
    thickness: 0.4,
    depthWrite: false,
  });

  const stoneMaterial = new THREE.MeshStandardMaterial({
    color: '#DFD6C7',
    map: travertineTex,
    roughness: 0.76,
    metalness: 0.04,
  });

  disposables.push(primaryMaterial, accentMaterial, upholsteryMaterial, glassMaterial, stoneMaterial);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  let wallGroup: THREE.Group | undefined;
  let stagingGroup: THREE.Group | undefined;

  if (kind === 'armchair') {
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.032, 0.62, 16));
    const legPositions: Array<[number, number, number, number]> = [
      [-0.58, 0.31, 0.46, 0.08],
      [0.58, 0.31, 0.46, -0.08],
      [-0.58, 0.31, -0.46, -0.1],
      [0.58, 0.31, -0.46, 0.1],
    ];
    legPositions.forEach(([x, y, z, rz], idx) => {
      const leg = new THREE.Mesh(legGeo, primaryMaterial);
      leg.position.set(x, y, z);
      leg.rotation.z = rz;
      leg.castShadow = true;
      leg.receiveShadow = true;
      root.add(leg);
      registerExplodable(explodables, leg, idx % 2 === 0 ? -0.18 : 0.18, -0.25, z > 0 ? 0.15 : -0.15, 'Tapered Leg');

      const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 16)), accentMaterial);
      foot.position.set(x, 0.03, z);
      foot.castShadow = true;
      root.add(foot);
      registerExplodable(explodables, foot, idx % 2 === 0 ? -0.18 : 0.18, -0.35, z > 0 ? 0.15 : -0.15, 'Brass Ferrule');
    });

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.08, 0.96)), primaryMaterial);
    frame.position.set(0, 0.58, 0);
    frame.castShadow = true;
    root.add(frame);
    registerExplodable(explodables, frame, 0, -0.08, 0, 'Timber Chassis');

    const seatShape = new THREE.Shape();
    seatShape.moveTo(-0.56, -0.42);
    seatShape.lineTo(0.56, -0.42);
    seatShape.quadraticCurveTo(0.6, 0, 0.56, 0.42);
    seatShape.lineTo(-0.56, 0.42);
    seatShape.quadraticCurveTo(-0.6, 0, -0.56, -0.42);
    const seatGeo = trackGeo(
      new THREE.ExtrudeGeometry(seatShape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 4,
      })
    );
    seatGeo.rotateX(Math.PI / 2);
    const seat = new THREE.Mesh(seatGeo, upholsteryMaterial);
    seat.position.set(0, 0.86, 0.04);
    seat.castShadow = true;
    seat.receiveShadow = true;
    root.add(seat);
    registerExplodable(explodables, seat, 0, 0.35, 0.12, 'Boucle Seat Cushion');

    const backrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.72, 0.2)), upholsteryMaterial);
    backrest.position.set(0, 1.18, -0.38);
    backrest.rotation.x = -0.22;
    backrest.castShadow = true;
    root.add(backrest);
    registerExplodable(explodables, backrest, 0, 0.45, -0.42, 'Backrest Shell');

    const pillow = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.11, 0.54, 8, 16)), accentMaterial);
    pillow.rotation.z = Math.PI / 2;
    pillow.position.set(0, 1.02, -0.18);
    pillow.castShadow = true;
    root.add(pillow);
    registerExplodable(explodables, pillow, 0, 0.52, 0.22, 'Lumbar Bolster');

    [-0.62, 0.62].forEach((sideX) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sideX, 0.62, 0.44),
        new THREE.Vector3(sideX, 0.96, 0.36),
        new THREE.Vector3(sideX, 0.98, -0.22),
        new THREE.Vector3(sideX, 0.68, -0.44),
      ]);
      const arm = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 24, 0.048, 12, false)), primaryMaterial);
      arm.castShadow = true;
      root.add(arm);
      registerExplodable(explodables, arm, sideX * 0.55, 0.2, 0, 'Sculpted Armrest');
    });
  } else if (kind === 'villa') {
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.18, 2.8)), stoneMaterial);
    plinth.position.set(0, 0.09, 0);
    plinth.receiveShadow = true;
    root.add(plinth);
    registerExplodable(explodables, plinth, 0, -0.2, 0, 'Travertine Plinth');

    const poolMat = new THREE.MeshPhysicalMaterial({
      color: '#0EA5E9',
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1,
      transparent: true,
      opacity: 0.86,
    });
    disposables.push(poolMat);
    const pool = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.08, 1.8)), poolMat);
    pool.position.set(-0.92, 0.19, 0.28);
    root.add(pool);
    registerExplodable(explodables, pool, -0.35, 0.15, 0.2, 'Infinity Plunge Pool');

    const lowerWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.78, 2.1)), stoneMaterial);
    lowerWing.position.set(0.72, 0.57, -0.12);
    lowerWing.castShadow = true;
    lowerWing.receiveShadow = true;
    root.add(lowerWing);
    registerExplodable(explodables, lowerWing, 0.3, 0.18, 0, 'Ground Living Wing');

    const glazing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.68, 1.72)), glassMaterial);
    glazing.position.set(-0.22, 0.56, -0.1);
    root.add(glazing);
    registerExplodable(explodables, glazing, -0.25, 0.22, 0, 'Curtain Glazing');

    const upperWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.68, 1.45)), upholsteryMaterial);
    upperWing.position.set(0.42, 1.32, -0.28);
    upperWing.castShadow = true;
    root.add(upperWing);
    registerExplodable(explodables, upperWing, 0.2, 0.55, -0.15, 'Upper Suite Volume');

    const roofTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.26, 0.08, 1.56)), accentMaterial);
    roofTrim.position.set(0.42, 1.69, -0.28);
    root.add(roofTrim);
    registerExplodable(explodables, roofTrim, 0.2, 0.82, -0.15, 'Roof Fascia Trim');

    const pergolaTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.06, 1.05)), primaryMaterial);
    pergolaTop.position.set(-1.05, 0.92, -0.78);
    pergolaTop.castShadow = true;
    root.add(pergolaTop);
    registerExplodable(explodables, pergolaTop, -0.4, 0.45, -0.25, 'Timber Pergola Canopy');

    [
      [-1.56, 0.54, -1.24],
      [-0.54, 0.54, -1.24],
      [-1.56, 0.54, -0.32],
    ].forEach(([px, py, pz]) => {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.76, 0.07)), primaryMaterial);
      post.position.set(px, py, pz);
      post.castShadow = true;
      root.add(post);
      registerExplodable(explodables, post, -0.4, 0.15, -0.25, 'Pergola Column');
    });
  } else if (kind === 'floorplan') {
    const floorBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.08, 2.5)), stoneMaterial);
    floorBase.position.set(0, 0.04, 0);
    floorBase.name = 'Floor Slab';
    floorBase.userData.partLabel = 'Floor Slab';
    floorBase.receiveShadow = true;
    root.add(floorBase);

    wallGroup = new THREE.Group();
    wallGroup.position.set(0, 0.08, 0);
    root.add(wallGroup);

    const wallSpecs: Array<[number, number, number, number, number]> = [
      [0, -1.2, 3.32, 0.09, 1],
      [0, 1.2, 3.32, 0.09, 1],
      [-1.61, 0, 0.09, 2.48, 1],
      [1.61, 0, 0.09, 2.48, 1],
      [-0.15, -0.15, 0.08, 2.1, 1],
      [0.75, 0.05, 1.68, 0.08, 1],
      [-0.88, 0.25, 1.42, 0.08, 0.65],
    ];

    wallSpecs.forEach(([wx, wz, ww, wd, hScale]) => {
      const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ww, 0.85 * hScale, wd)), upholsteryMaterial);
      wall.position.set(wx, (0.85 * hScale) / 2, wz);
      wall.name = 'Extruded Partition Wall';
      wall.userData.partLabel = 'Extruded Partition Wall';
      wall.castShadow = true;
      wall.receiveShadow = true;
      wallGroup!.add(wall);
    });
    registerExplodable(explodables, wallGroup, 0, 0.45, 0, 'Architectural Wall Shell');

    stagingGroup = new THREE.Group();
    stagingGroup.position.set(0, 0.08, 0);
    root.add(stagingGroup);

    const sofa = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.28, 0.44)), primaryMaterial);
    sofa.position.set(-0.92, 0.14, -0.68);
    sofa.userData.partLabel = 'Lounge Sofa';
    sofa.castShadow = true;
    stagingGroup.add(sofa);

    const coffee = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.14, 0.34)), accentMaterial);
    coffee.position.set(-0.92, 0.07, -0.18);
    coffee.userData.partLabel = 'Coffee Table';
    coffee.castShadow = true;
    stagingGroup.add(coffee);

    const dining = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.26, 20)), primaryMaterial);
    dining.position.set(-0.95, 0.13, 0.78);
    dining.userData.partLabel = 'Dining Table';
    dining.castShadow = true;
    stagingGroup.add(dining);

    const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.22, 1.02)), accentMaterial);
    bed.position.set(0.75, 0.11, -0.58);
    bed.userData.partLabel = 'Primary Bed';
    bed.castShadow = true;
    stagingGroup.add(bed);

    const bed2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.2, 0.92)), primaryMaterial);
    bed2.position.set(0.75, 0.1, 0.65);
    bed2.userData.partLabel = 'Guest Bed';
    bed2.castShadow = true;
    stagingGroup.add(bed2);

    registerExplodable(explodables, stagingGroup, 0, 0.18, 0, 'Staged Furniture');
  } else {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.25, 0.16, 36)), stoneMaterial);
    base.position.set(0, 0.08, 0);
    base.receiveShadow = true;
    root.add(base);
    registerExplodable(explodables, base, 0, -0.22, 0, 'Travertine Base');

    const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.54, 0.72, 24)), primaryMaterial);
    plinth.position.set(0, 0.52, 0);
    plinth.castShadow = true;
    root.add(plinth);
    registerExplodable(explodables, plinth, 0, 0.08, 0, 'Display Pedestal');

    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.95, 0.045, 16, 48, Math.PI * 1.25)),
      accentMaterial
    );
    ring.position.set(0, 1.05, -0.18);
    ring.rotation.z = -Math.PI * 0.125;
    ring.castShadow = true;
    root.add(ring);
    registerExplodable(explodables, ring, 0, 0.55, -0.25, 'Brass Halo Arch');

    const productSphere = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.26, 2)), accentMaterial);
    productSphere.position.set(0, 1.15, 0);
    productSphere.castShadow = true;
    root.add(productSphere);
    registerExplodable(explodables, productSphere, 0, 0.72, 0, 'Faceted Core Specimen');

    const vitrine = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.68, 28)), glassMaterial);
    vitrine.position.set(0, 1.22, 0);
    root.add(vitrine);
    registerExplodable(explodables, vitrine, 0, 0.95, 0.12, 'Protective Glass Dome');
  }

  const roomRig = buildRoomAndPendantRig(trackGeo, disposables, maxAnisotropy, accentMaterial);

  return {
    root,
    explodables,
    primaryMaterial,
    accentMaterial,
    upholsteryMaterial,
    wallGroup,
    stagingGroup,
    roomRig,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
