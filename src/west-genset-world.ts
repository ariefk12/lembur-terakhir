import * as THREE from 'three';
import type { GraphicsQuality, Interactable, WorldCallbacks } from './types';

interface BoxBatch {
  material: THREE.Material;
  shadow: boolean;
  decorative: boolean;
  transforms: THREE.Matrix4[];
}

interface FixturePair {
  light: THREE.PointLight;
  material: THREE.MeshBasicMaterial;
  baseline: number;
}

interface EmissivePair {
  material: THREE.MeshStandardMaterial;
  lightKey: string;
  baseIntensity: number;
}

/** Sayap Barat (nw_link, west_hall, mushola, clinic, studio, storage) and Ruang Genset. */
export function buildWestGensetWorld(
  root: THREE.Group,
  _camera: THREE.PerspectiveCamera,
  callbacks: WorldCallbacks,
  lights: Record<string, THREE.Light>
): {
  props: Record<string, THREE.Object3D>;
  interactables: Interactable[];
  colliders: THREE.Box3[];
  update(dt: number, elapsed: number): void;
  reset(): void;
  setQuality(q: GraphicsQuality): void;
} {
  const wing = new THREE.Group();
  wing.name = 'westAndGensetWing';
  root.add(wing);

  const architecture = new THREE.Group();
  architecture.name = 'west_genset_architecture';
  wing.add(architecture);

  const decorations = new THREE.Group();
  decorations.name = 'west_genset_decorations';
  wing.add(decorations);

  const props: Record<string, THREE.Object3D> = {
    westAndGensetWing: wing,
  };
  const interactables: Interactable[] = [];
  const colliders: THREE.Box3[] = [];

  // Shared geometry and materials live inside wing so collectSharedResources preserves them.
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const stdMat = (color: THREE.ColorRepresentation, roughness = 0.86, metalness = 0.06) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const wallMat = stdMat(0x889182);
  const gensetWallMat = stdMat(0x6e766f, 0.88, 0.12);
  const studioWallMat = stdMat(0x3a404a, 0.9, 0.05);
  const trimMat = stdMat(0x2d413d, 0.74, 0.28);
  const darkMetalMat = stdMat(0x1f2b30, 0.52, 0.55);
  const steelMat = stdMat(0x96a3a6, 0.36, 0.72);
  const teakMat = stdMat(0x6c4829, 0.72, 0.05);
  const warmWoodMat = stdMat(0x8f6b47, 0.75, 0.04);
  const goldMat = stdMat(0xd4a94f, 0.42, 0.55);
  const emeraldMat = stdMat(0x2a6b52, 0.86, 0.04);
  const whiteMat = stdMat(0xe5eceb, 0.76, 0.05);
  const creamMat = stdMat(0xd8d3be, 0.84, 0.02);
  const clinicTealMat = stdMat(0x7fb4ad, 0.72, 0.08);
  const curtainMat = stdMat(0xa7cbc4, 0.92, 0.02);
  const fabricBlueMat = stdMat(0x3b6c88, 0.88, 0.02);
  const foamDarkMat = stdMat(0x20242d, 0.96, 0.02);
  const foamAccentMat = stdMat(0x2d3341, 0.94, 0.04);
  const hazardYellowMat = stdMat(0xd99b1e, 0.54, 0.25);
  const redMat = stdMat(0xb92c28, 0.52, 0.25);
  const paperMat = stdMat(0xcac5ae, 0.96, 0);
  const cartonMat = stdMat(0x9f8358, 0.9, 0);
  const blueFolderMat = stdMat(0x4b6e87, 0.85, 0.04);

  const batches = new Map<string, BoxBatch>();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const upAxis = new THREE.Vector3(0, 1, 0);

  const box = (
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shadow = false,
    decorative = false,
    yaw = 0
  ) => {
    const key = `${material.uuid}:${shadow}:${decorative}`;
    let batch = batches.get(key);
    if (!batch) {
      batch = { material, shadow, decorative, transforms: [] };
      batches.set(key, batch);
    }
    pos.set(x, y, z);
    scl.set(w, h, d);
    quat.setFromAxisAngle(upAxis, yaw);
    batch.transforms.push(new THREE.Matrix4().compose(pos, quat, scl));
  };

  const addCollider = (minX: number, maxX: number, minZ: number, maxZ: number, height = 3.6) => {
    colliders.push(new THREE.Box3(new THREE.Vector3(minX, 0, minZ), new THREE.Vector3(maxX, height, maxZ)));
  };

  const wall = (
    x: number,
    z: number,
    w: number,
    d: number,
    material: THREE.Material = wallMat
  ) => {
    box(material, x, 1.8, z, w, 3.6, d, true);
    box(trimMat, x, 0.075, z, w + 0.02, 0.15, d + 0.02);
    addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 3.6);
  };

  const makeCanvasTex = (
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Base floor tile texture with room-specific tinting
  const tileBaseTex = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#929b91';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(24, 42, 36, 0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 126, 126);
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(10, 26, 22, 0.03)' : 'rgba(248, 245, 220, 0.04)';
      ctx.fillRect((i * 37) % 122, (i * 53) % 122, 4, 2);
    }
  });
  tileBaseTex.wrapS = tileBaseTex.wrapT = THREE.RepeatWrapping;

  const ceilingMat = stdMat(0x8e9887, 0.96, 0);
  const floorMeshes: THREE.Mesh[] = [];
  const addSlab = (minX: number, maxX: number, minZ: number, maxZ: number, tint: number) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const tex = tileBaseTex.clone();
    tex.repeat.set(w / 0.85, d / 0.85);
    tex.needsUpdate = true;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map: tex, color: tint, roughness: 0.9 })
    );
    floor.position.set((minX + maxX) / 2, 0.001, (minZ + maxZ) / 2);
    floor.rotation.x = -Math.PI / 2;
    architecture.add(floor);
    floorMeshes.push(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilingMat);
    ceiling.position.set(floor.position.x, 3.6, floor.position.z);
    ceiling.rotation.x = Math.PI / 2;
    architecture.add(ceiling);
  };

  addSlab(-9.6, -7.3, -12.0, -9.6, 0x7c9087);
  addSlab(-9.6, 10.0, -15.2, -12.0, 0x7d9187);
  addSlab(-9.6, -4.7, -23.6, -15.2, 0x83a792);
  addSlab(-4.7, 0.2, -23.6, -15.2, 0xa8c3bf);
  addSlab(0.2, 5.1, -23.6, -15.2, 0x67667a);
  addSlab(5.1, 10.0, -23.6, -15.2, 0xab9f82);
  addSlab(13.8, 23.4, 3.8, 9.6, 0x717772);

  // ---------------------------------------------------------------------------
  // 1. STRUCTURAL WALLS (Door openings have ZERO colliders)
  // ---------------------------------------------------------------------------
  // nw_link side walls (south z=-9.6 is handled in world.ts)
  wall(-9.6, -10.8, 0.2, 2.4);
  wall(-7.3, -10.8, 0.18, 2.4);

  // z = -12.0 dividing nw_link & west_hall with west_access door (x=-8.45, w=1.8)
  wall(-9.475, -12.0, 0.25, 0.18);
  wall(1.225, -12.0, 17.55, 0.18);
  box(wallMat, -8.45, 3.125, -12.0, 1.8, 0.95, 0.18, true);

  // west_hall west wall (east x=10 is split in office-rooms-world.ts)
  wall(-9.6, -14.95, .2, .5);
  wall(-9.6, -12.25, .2, .5);
  box(wallMat,-9.6,3.125,-13.6,.2,.95,2.2,true);

  // z = -15.2 dividing west_hall & 4 north-west rooms (doors at -7.15, -2.25, 2.65, 7.55, width=1.8)
  for (const [minX, maxX] of [
    [-9.6, -8.05],
    [-6.25, -3.15],
    [-1.35, 1.75],
    [3.55, 6.65],
    [8.45, 10.0],
  ]) {
    wall((minX + maxX) / 2, -15.2, maxX - minX, 0.18);
  }
  for (const doorX of [-7.15, -2.25, 2.65, 7.55]) {
    box(wallMat, doorX, 3.125, -15.2, 1.8, 0.95, 0.18, true);
  }

  // West wing outer north & west walls + 3 interior partition walls (east x=10 is in office-rooms-world.ts)
  wall(0.2, -23.6, 19.6, 0.2);
  wall(-9.6, -19.4, 0.2, 8.4);
  for (const x of [-4.7, 0.2, 5.1]) {
    wall(x, -19.4, 0.18, 8.4);
  }

  // Ruang Genset outer west, east, south walls (north z=3.8 is split in annex-world.ts)
  wall(13.8, 6.7, 0.2, 5.8, gensetWallMat);
  wall(23.4, 6.7, 0.2, 5.8, gensetWallMat);
  wall(15.6, 9.6, 3.6, 0.2, gensetWallMat);
  wall(21.6, 9.6, 3.6, 0.2, gensetWallMat);
  box(gensetWallMat, 18.6, 3.125, 9.6, 2.4, .95, .2);

  // ---------------------------------------------------------------------------
  // 2. REGISTERED LIGHT CIRCUITS (westRoomsHall, westRoomsPods, gensetBay)
  // ---------------------------------------------------------------------------
  const fixturePairs: FixturePair[] = [];
  const emissivePairs: EmissivePair[] = [];
  const hostScene = root.parent ?? root;

  const addLight = (
    key: string,
    color: number,
    intensity: number,
    distance: number,
    x: number,
    z: number,
    fixtureWidth = 1.2,
    fixtureDepth = 0.24,
    fixtureY = 3.55
  ) => {
    const light = new THREE.PointLight(color, intensity, distance, 1.5);
    light.position.set(x, 3.14, z);
    hostScene.add(light);
    lights[key] = light;

    const material = new THREE.MeshBasicMaterial({ color });
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(fixtureWidth, 0.04, fixtureDepth), material);
    fixture.position.set(x, fixtureY, z);
    architecture.add(fixture);
    fixturePairs.push({ light, material, baseline: intensity });
    return material;
  };

  const hallDiffuserMat = addLight('westRoomsHall', 0xc3d7bc, 1.65, 20, -0.2, -13.6);
  // Extra hall ceiling tubes share hallDiffuserMat so blackouts dim all of them together.
  const hallAuxDiffusers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.038, 0.22), hallDiffuserMat, 3);
  [
    [-8.45, 3.55, -10.8],
    [-6.4, 3.55, -13.6],
    [6.2, 3.55, -13.6],
  ].forEach(([x, y, z], idx) => {
    pos.set(x, y, z);
    scl.set(1, 1, 1);
    quat.identity();
    hallAuxDiffusers.setMatrixAt(idx, new THREE.Matrix4().compose(pos, quat, scl));
  });
  hallAuxDiffusers.instanceMatrix.needsUpdate = true;
  hallAuxDiffusers.computeBoundingSphere();
  architecture.add(hallAuxDiffusers);

  // Anchor fixture at (0.2, 3.58, -19.4) sits neatly inside partition top while room diffusers light each pod.
  const podDiffuserMat = addLight('westRoomsPods', 0xd2ddd1, 1.95, 21, 0.2, -19.4, 0.16, 0.24, 3.58);
  const podRoomDiffusers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 0.036, 0.24), podDiffuserMat, 4);
  podRoomDiffusers.name = 'westRoomIdentityDiffusers';
  [
    [-7.15, 0x9fd8ba],
    [-2.25, 0xc7ebe6],
    [2.65, 0xb2b0e0],
    [7.55, 0xe8d49c],
  ].forEach(([x, tint], idx) => {
    pos.set(x, 3.55, -19.4);
    scl.set(1, 1, 1);
    quat.identity();
    podRoomDiffusers.setMatrixAt(idx, new THREE.Matrix4().compose(pos, quat, scl));
    podRoomDiffusers.setColorAt(idx, new THREE.Color(tint));
  });
  podRoomDiffusers.instanceMatrix.needsUpdate = true;
  if (podRoomDiffusers.instanceColor) podRoomDiffusers.instanceColor.needsUpdate = true;
  podRoomDiffusers.computeBoundingSphere();
  architecture.add(podRoomDiffusers);

  const gensetDiffuserMat = addLight('gensetBay', 0xe5d39f, 1.55, 14, 18.6, 6.7);
  const gensetAuxDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.038, 0.22), gensetDiffuserMat);
  gensetAuxDiffuser.position.set(16.0, 3.55, 5.1);
  architecture.add(gensetAuxDiffuser);

  // ---------------------------------------------------------------------------
  // 3. SIGNAGE HELPER & CORRIDOR DETAILS (nw_link + west_hall)
  // ---------------------------------------------------------------------------
  const addSign = (
    title: string,
    subtitle: string,
    x: number,
    y: number,
    z: number,
    width: number,
    yaw = 0,
    accent = '#98c2b2',
    bg = '#192b29',
    emissiveKey?: string,
    emissiveBoost = 0.12
  ) => {
    const tex = makeCanvasTex(512, 160, (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 160);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 8, 160);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#edf3e1';
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText(title, 260, 72, 468);
      ctx.fillStyle = '#b9c6ab';
      ctx.font = '24px monospace';
      ctx.fillText(subtitle, 260, 120, 468);
    });
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.9,
      ...(emissiveKey
        ? { emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: emissiveBoost }
        : {}),
    });
    if (emissiveKey) {
      emissivePairs.push({ material: mat, lightKey: emissiveKey, baseIntensity: emissiveBoost });
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.3125), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    architecture.add(mesh);
    return mesh;
  };

  // Directional wing signs
  addSign('SAYAP BARAT →', 'MUSHOLA · KLINIK · STUDIO · ATK', -8.45, 2.95, -9.43, 1.55, 0, '#9bd4b8');
  addSign('LORONG BARAT', '← DEPO SERAGAM', -8.45, 2.95, -11.89, 1.55, 0, '#9bd4b8');
  addSign('DEPO SERAGAM', 'SETRIKA UAP · BARANG TEMUAN', -9.46, 2.92, -13.6, 2.15, Math.PI/2);
  addSign('MUSHOLA', 'TEMPAT WUDHU & SHOLAT', -7.15, 3.05, -15.09, 1.55, 0, '#72c99e');
  addSign('KLINIK K3', 'P3K & RUANG LAKTASI', -2.25, 3.05, -15.09, 1.55, 0, '#77cfc7');
  addSign('STUDIO LIVE', 'PODCAST & BUDAYA KERJA', 2.65, 3.05, -15.09, 1.55, 0, '#a48ee6');
  addSign('FOTOKOPI & ATK', 'ARSIP KERTAS & SHREDDER', 7.55, 3.05, -15.09, 1.55, 0, '#d9ba73');
  addSign('DIVISI UTARA →', 'HRD · DIREKSI · RAPAT', 9.89, 2.95, -13.6, 1.65, -Math.PI / 2, '#98c2b2');
  addSign('← SAYAP BARAT', 'MUSHOLA · KLINIK · STUDIO', 10.11, 2.95, -13.6, 1.65, Math.PI / 2, '#98c2b2');
  addSign('RUANG GENSET', 'LISTRIK DARURAT & TANGGA B2', 16.2, 2.95, 3.68, 1.65, Math.PI, '#e5b85c');

  // Corridor emergency strip floor wayfinding (flush y = 0.008, no collider)
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0x6a9d82,
    emissive: 0x3f8f69,
    emissiveIntensity: 0.14,
    roughness: 0.88,
  });
  emissivePairs.push({ material: stripMat, lightKey: 'westRoomsHall', baseIntensity: 0.14 });
  for (let z = -13.4; z <= -9.8; z += 0.56) {
    box(stripMat, -8.45, 0.008, z, 0.075, 0.01, 0.26);
  }
  for (let x = -8.1; x <= 9.7; x += 0.65) {
    box(stripMat, x, 0.008, -13.6, 0.3, 0.01, 0.075);
  }

  // Wall pipework & acoustic hallway panels along west_hall & nw_link
  box(darkMetalMat, -7.43, 3.05, -10.8, 0.06, 0.06, 2.1, false, true);
  box(steelMat, -7.43, 3.18, -10.8, 0.045, 0.045, 2.1, false, true);
  box(darkMetalMat, 1.3, 2.98, -11.86, 17.0, 0.065, 0.065, false, true);
  box(steelMat, 1.3, 3.14, -11.86, 17.0, 0.05, 0.05, false, true);
  for (const dropX of [-5.5, 0.0, 5.5]) {
    box(darkMetalMat, dropX, 1.8, -11.86, 0.05, 2.4, 0.05, false, true);
  }
  for (const panelX of [-5.0, -2.5, 2.5, 5.0, 7.5]) {
    box(foamAccentMat, panelX, 1.55, -11.89, 1.65, 1.15, 0.03, false, true);
    box(warmWoodMat, panelX, 1.55, -11.87, 1.45, 0.035, 0.012, false, true);
  }

  // Fire hose cabinet on south wall of west_hall (between clinic & studio)
  box(redMat, 0.2, 1.32, -11.79, 0.64, 0.86, 0.22, true);
  box(darkMetalMat, 0.2, 1.36, -11.675, 0.48, 0.56, 0.015);
  box(creamMat, 0.2, 1.34, -11.66, 0.34, 0.34, 0.025, false, true); // coiled white hose
  addCollider(-0.15, 0.55, -11.94, -11.65, 1.8);
  addSign('HIDRAN / APAR', 'SELANG KEBAKARAN', 0.2, 1.92, -11.88, 0.58, Math.PI, '#ef4444', '#2a1515');

  // ---------------------------------------------------------------------------
  // 4. MUSHOLA & RUANG WUDHU (x: -9.6..-4.7, z: -23.6..-15.2)
  // ---------------------------------------------------------------------------
  // Carved teak Mihrab arch on West wall (x = -9.45, z = -19.6)
  const mihrabTex = makeCanvasTex(384, 512, (ctx) => {
    ctx.fillStyle = '#183f31';
    ctx.fillRect(0, 0, 384, 512);
    ctx.strokeStyle = '#d4a94f';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 356, 484);
    ctx.beginPath();
    ctx.moveTo(48, 490);
    ctx.lineTo(48, 220);
    ctx.quadraticCurveTo(48, 70, 192, 42);
    ctx.quadraticCurveTo(336, 70, 336, 220);
    ctx.lineTo(336, 490);
    ctx.stroke();
    ctx.fillStyle = '#0f2b21';
    ctx.fillRect(72, 190, 240, 290);
    ctx.fillStyle = '#e7c979';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px serif';
    ctx.fillText('AR-RAHMAN', 192, 145);
    ctx.font = 'bold 19px monospace';
    ctx.fillText('ARAH KIBLAT · 295°', 192, 245);
    // Decorative lattice diamonds
    ctx.strokeStyle = 'rgba(212, 169, 79, 0.38)';
    ctx.lineWidth = 2;
    for (let y = 275; y <= 445; y += 34) {
      for (let x = 96; x <= 288; x += 48) {
        ctx.strokeRect(x - 10, y - 10, 20, 20);
      }
    }
  });
  const mihrabPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 2.35),
    new THREE.MeshStandardMaterial({ map: mihrabTex, roughness: 0.72 })
  );
  mihrabPanel.position.set(-9.43, 1.32, -19.6);
  mihrabPanel.rotation.y = Math.PI / 2;
  architecture.add(mihrabPanel);
  for (const dz of [-0.82, 0.82]) {
    box(teakMat, -9.41, 1.35, -19.6 + dz, 0.14, 2.6, 0.14, true);
  }
  box(teakMat, -9.41, 2.66, -19.6, 0.16, 0.18, 1.82, true);
  box(goldMat, -9.37, 2.54, -19.6, 0.04, 0.05, 1.5, false, true);

  // 2 angled green/gold Sajadah rugs (z = -20.5..-17.5, flat & walkable)
  const sajadahTex = makeCanvasTex(256, 384, (ctx) => {
    ctx.fillStyle = '#1d5b42';
    ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = '#d4a94f';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 18, 228, 348);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(46, 336);
    ctx.lineTo(46, 132);
    ctx.quadraticCurveTo(46, 56, 128, 38);
    ctx.quadraticCurveTo(210, 56, 210, 132);
    ctx.lineTo(210, 336);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#e4c772';
    for (let x = 18; x < 240; x += 14) {
      ctx.fillRect(x, 2, 6, 10);
      ctx.fillRect(x, 372, 6, 10);
    }
  });
  const sajadahMat = new THREE.MeshStandardMaterial({ map: sajadahTex, roughness: 0.92 });
  for (const [sx, sz] of [
    [-7.75, -20.1],
    [-7.75, -18.45],
  ]) {
    const rug = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.016, 1.36), sajadahMat);
    rug.position.set(sx, 0.009, sz);
    rug.rotation.y = -Math.PI / 2 - 0.28;
    architecture.add(rug);
  }

  // Wooden modesty partition screen at x = -8.6, z = -16.8 (clear walking clearance around it)
  box(teakMat, -8.6, 0.825, -16.8, 0.92, 1.65, 0.06, true);
  for (let i = -3; i <= 3; i++) {
    box(warmWoodMat, -8.6 + i * 0.11, 0.9, -16.8, 0.04, 1.28, 0.072, false, true);
  }
  addCollider(-9.08, -8.12, -16.86, -16.74, 1.65);

  // Shelf of folded mukena & sarung along North wall
  box(teakMat, -8.1, 0.69, -23.16, 1.12, 1.38, 0.42, true);
  addCollider(-8.68, -7.52, -23.42, -22.9, 1.4);
  for (let tier = 0; tier < 3; tier++) {
    const ty = 0.28 + tier * 0.42;
    box(warmWoodMat, -8.1, ty, -23.13, 1.04, 0.035, 0.38);
    box(whiteMat, -8.34, ty + 0.09, -23.12, 0.36, 0.14, 0.28, false, true);
    box(tier % 2 === 0 ? emeraldMat : fabricBlueMat, -7.86, ty + 0.08, -23.12, 0.36, 0.12, 0.28, false, true);
  }

  // Glowing digital Jadwal Sholat display ("23:59" on wall z = -23.45)
  const sholatTex = makeCanvasTex(512, 256, (ctx) => {
    ctx.fillStyle = '#0c1514';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#36584b';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 244);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('JADWAL SHOLAT · LT. 13', 256, 42);
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 78px monospace';
    ctx.fillText('23:59', 256, 128);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('SUBUH 04:38   DZUHUR 11:55   ASHAR 15:14', 256, 188);
    ctx.fillText('MAGHRIB 17:52   ISYA 19:03', 256, 224);
  });
  const sholatMat = new THREE.MeshStandardMaterial({
    map: sholatTex,
    emissiveMap: sholatTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });
  emissivePairs.push({ material: sholatMat, lightKey: 'westRoomsPods', baseIntensity: 0.55 });
  box(darkMetalMat, -6.35, 2.25, -23.46, 1.24, 0.64, 0.06);
  const sholatScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.56), sholatMat);
  sholatScreen.position.set(-6.35, 2.25, -23.425);
  architecture.add(sholatScreen);

  // Stainless tempat wudhu sink with 2 faucets + interactable 'west_wudhu_faucet'
  box(whiteMat, -5.06, 0.48, -18.8, 0.56, 0.96, 1.66, true);
  box(steelMat, -5.12, 0.97, -18.8, 0.52, 0.08, 1.62);
  box(whiteMat, -4.85, 1.25, -18.8, 0.08, 0.58, 1.66);
  for (const fz of [-19.22, -18.38]) {
    box(steelMat, -4.95, 1.15, fz, 0.16, 0.04, 0.04);
    box(steelMat, -5.03, 1.09, fz, 0.04, 0.1, 0.04);
    box(fabricBlueMat, -4.92, 1.2, fz - 0.08, 0.03, 0.03, 0.05, false, true);
  }
  box(teakMat, -5.75, 0.012, -18.8, 0.52, 0.02, 1.4, false, true);
  addCollider(-5.42, -4.78, -19.65, -17.95, 1.55);
  addSign('TEMPAT WUDHU', '[E] BASUH MUKA', -4.92, 1.72, -18.8, 0.85, -Math.PI / 2, '#4ade80');
  interactables.push({
    id: 'west_wudhu_faucet',
    label: 'Keran Tempat Wudhu',
    hint: 'Basuh muka dengan air dingin untuk menjernihkan pikiran',
    position: new THREE.Vector3(-5.25, 1.05, -18.8),
    radius: 2.0,
    onInteract: () => callbacks.onWestRoomAction?.('mushola_wudhu'),
  });

  // ---------------------------------------------------------------------------
  // 5. KLINIK & RUANG LAKTASI (x: -4.7..0.2, z: -23.6..-15.2)
  // ---------------------------------------------------------------------------
  // White exam gurney + folded blanket + IV drip stand
  box(steelMat, -3.85, 0.34, -20.6, 0.82, 0.62, 1.88, true);
  box(whiteMat, -3.85, 0.72, -20.6, 0.88, 0.14, 1.94, true);
  box(creamMat, -3.85, 0.83, -21.25, 0.58, 0.09, 0.34, false, true); // pillow
  box(fabricBlueMat, -3.85, 0.82, -19.95, 0.84, 0.07, 0.56, false, true); // folded blanket
  addCollider(-4.34, -3.36, -21.62, -19.58, 0.95);

  // IV drip stand beside gurney head
  box(steelMat, -3.32, 0.04, -21.85, 0.36, 0.06, 0.36);
  box(steelMat, -3.32, 0.95, -21.85, 0.04, 1.82, 0.04, true);
  box(steelMat, -3.32, 1.84, -21.85, 0.26, 0.03, 0.03);
  box(clinicTealMat, -3.42, 1.66, -21.85, 0.09, 0.2, 0.05, false, true);
  addCollider(-3.5, -3.14, -22.04, -21.66, 1.85);

  // Hospital privacy curtain partition around gurney (open east entry)
  box(steelMat, -3.6, 2.24, -19.2, 1.75, 0.03, 0.03);
  box(steelMat, -2.75, 2.24, -20.35, 0.03, 0.03, 2.3);
  box(curtainMat, -2.75, 1.38, -19.55, 0.04, 1.68, 0.65, true);
  box(curtainMat, -4.1, 1.38, -19.2, 0.65, 1.68, 0.04, true);
  addCollider(-2.83, -2.67, -19.28, -19.12, 1.85);

  // Rolling stainless medicine trolley
  box(steelMat, -3.85, 0.46, -18.35, 0.68, 0.78, 0.48, true);
  box(whiteMat, -3.85, 0.9, -18.35, 0.64, 0.04, 0.44);
  box(whiteMat, -3.96, 1.0, -18.35, 0.26, 0.16, 0.2, false, true);
  box(redMat, -3.96, 1.09, -18.35, 0.1, 0.02, 0.04, false, true);
  box(hazardYellowMat, -3.68, 0.98, -18.35, 0.08, 0.14, 0.08, false, true);
  addCollider(-4.25, -3.45, -18.75, -17.95, 1.05);

  // Illuminated green cross "KLINIK K3 / RUANG LAKTASI" sign on north wall
  const clinicSignTex = makeCanvasTex(512, 192, (ctx) => {
    ctx.fillStyle = '#132c29';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 176);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(52, 48, 32, 96);
    ctx.fillRect(20, 80, 96, 32);
    ctx.fillStyle = '#ecfdf5';
    ctx.textAlign = 'left';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('KLINIK K3', 140, 84);
    ctx.fillStyle = '#99f6e4';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('& RUANG LAKTASI', 140, 130);
  });
  const clinicSignMat = new THREE.MeshStandardMaterial({
    map: clinicSignTex,
    emissiveMap: clinicSignTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.25,
    roughness: 0.5,
  });
  emissivePairs.push({ material: clinicSignMat, lightKey: 'westRoomsPods', baseIntensity: 0.25 });
  const clinicSign = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.65), clinicSignMat);
  clinicSign.position.set(-2.25, 2.32, -23.46);
  architecture.add(clinicSign);

  // Nurse intake desk + stool + standing scale
  box(whiteMat, -0.58, 0.4, -17.4, 0.78, 0.8, 1.72, true);
  box(clinicTealMat, -0.58, 0.82, -17.4, 0.82, 0.05, 1.76);
  box(darkMetalMat, -0.45, 1.08, -17.7, 0.08, 0.42, 0.54);
  box(clinicTealMat, -0.5, 1.08, -17.7, 0.02, 0.32, 0.44);
  box(whiteMat, -0.4, 1.0, -17.0, 0.24, 0.3, 0.38, false, true);
  box(redMat, -0.41, 1.02, -17.0, 0.14, 0.04, 0.04, false, true);
  box(redMat, -0.41, 1.02, -17.0, 0.04, 0.14, 0.04, false, true);
  box(steelMat, -1.24, 0.44, -17.4, 0.36, 0.08, 0.36, false, true);
  box(darkMetalMat, -1.24, 0.22, -17.4, 0.06, 0.4, 0.06, false, true);
  addCollider(-1.02, -0.14, -18.32, -16.48, 1.2);

  // Standing clinical scale
  box(whiteMat, -0.52, 0.05, -19.6, 0.46, 0.1, 0.46, true);
  box(steelMat, -0.34, 0.85, -19.6, 0.06, 1.6, 0.06);
  box(steelMat, -0.46, 1.56, -19.6, 0.28, 0.05, 0.14);
  addCollider(-0.82, -0.22, -19.9, -19.3, 1.75);

  // Curtained nursing armchair + mini ASI fridge (north-east corner of clinic)
  box(creamMat, -0.82, 0.32, -22.45, 0.82, 0.52, 0.78, true);
  box(creamMat, -0.48, 0.76, -22.45, 0.16, 0.58, 0.78, true);
  box(curtainMat, -1.75, 0.88, -22.2, 0.05, 1.75, 1.38, true);
  box(whiteMat, -0.45, 0.4, -21.15, 0.5, 0.78, 0.5, true);
  box(clinicTealMat, -0.71, 0.44, -21.15, 0.02, 0.66, 0.42);
  addCollider(-1.32, -0.32, -22.95, -21.95, 1.1);
  addCollider(-1.81, -1.69, -22.92, -21.48, 1.75);
  addCollider(-0.75, -0.15, -21.45, -20.85, 0.85);

  interactables.push({
    id: 'west_clinic_p3k',
    label: 'Kotak P3K & Obat Klinik K3',
    hint: 'Ambil vitamin, minyak kayu putih, dan perban untuk memulihkan kondisi',
    position: new THREE.Vector3(-0.55, 1.15, -17.4),
    radius: 2.1,
    onInteract: () => callbacks.onWestRoomAction?.('clinic_p3k'),
  });

  // ---------------------------------------------------------------------------
  // 6. STUDIO PODCAST & LIVE (x: 0.2..5.1, z: -23.6..-15.2)
  // ---------------------------------------------------------------------------
  // Dark pyramid acoustic foam wall panels (west, east, north walls)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 7; col++) {
      const fy = 0.88 + row * 0.48;
      const fz = -21.8 + col * 0.64;
      const fx = 0.85 + col * 0.6;
      box(row % 2 === col % 2 ? foamDarkMat : foamAccentMat, 0.315, fy, fz, 0.05, 0.4, 0.52, false, true);
      box(row % 2 === col % 2 ? foamAccentMat : foamDarkMat, 4.985, fy, fz, 0.05, 0.4, 0.52, false, true);
      box(row % 2 === col % 2 ? foamDarkMat : foamAccentMat, fx, fy, -23.47, 0.52, 0.4, 0.05, false, true);
    }
  }
  box(studioWallMat, 0.3, 1.8, -19.4, 0.02, 2.8, 6.2);
  box(studioWallMat, 5.0, 1.8, -19.4, 0.02, 2.8, 6.2);

  // Glowing cyan/magenta neon sign "ON AIR · BUDAYA KERJA"
  const neonTex = makeCanvasTex(640, 192, (ctx) => {
    ctx.fillStyle = '#0d0c18';
    ctx.fillRect(0, 0, 640, 192);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 620, 172);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(28, 42, 174, 108);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('ON AIR', 115, 110);
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('· BUDAYA KERJA ·', 418, 92);
    ctx.fillStyle = '#f472b6';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('PODCAST LEMBUR · LIVE', 418, 134);
  });
  const neonMat = new THREE.MeshStandardMaterial({
    map: neonTex,
    emissiveMap: neonTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.52,
    roughness: 0.35,
  });
  emissivePairs.push({ material: neonMat, lightKey: 'westRoomsPods', baseIntensity: 0.52 });
  box(darkMetalMat, 2.65, 2.38, -23.43, 2.34, 0.72, 0.06);
  const neonSign = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 0.66), neonMat);
  neonSign.position.set(2.65, 2.38, -23.395);
  architecture.add(neonSign);

  // Podcast table + 2 condenser boom mics + mixer LED sliders + 2 studio headphones
  box(warmWoodMat, 2.65, 0.78, -20.2, 2.15, 0.07, 1.05, true);
  for (const lx of [1.7, 3.6]) {
    box(darkMetalMat, lx, 0.38, -20.2, 0.08, 0.75, 0.92, true);
  }
  addCollider(1.52, 3.78, -20.78, -19.62, 1.15);

  // Two host broadcast chairs on north side of table
  for (const cx of [2.05, 3.25]) {
    box(foamDarkMat, cx, 0.48, -21.3, 0.52, 0.08, 0.52, true);
    box(foamDarkMat, cx, 0.84, -21.54, 0.5, 0.64, 0.07, true);
    box(darkMetalMat, cx, 0.24, -21.3, 0.07, 0.44, 0.07);
    box(darkMetalMat, cx, 0.05, -21.3, 0.44, 0.05, 0.44);
    addCollider(cx - 0.32, cx + 0.32, -21.65, -20.98, 1.1);
  }

  // 2 condenser boom mics & studio headphones
  for (const mx of [2.05, 3.25]) {
    box(darkMetalMat, mx, 0.96, -20.42, 0.04, 0.32, 0.04);
    box(darkMetalMat, mx, 1.14, -20.54, 0.035, 0.035, 0.28);
    box(goldMat, mx, 1.14, -20.7, 0.06, 0.11, 0.06, false, true);
    // Studio over-ear headphone resting on table
    box(foamDarkMat, mx - 0.34, 0.87, -20.08, 0.14, 0.12, 0.08, false, true);
    box(steelMat, mx - 0.34, 0.96, -20.08, 0.16, 0.03, 0.04, false, true);
  }

  // Mixer console with LED sliders
  box(darkMetalMat, 2.65, 0.85, -19.95, 0.62, 0.08, 0.42);
  const mixerLedMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  emissivePairs.push({ material: mixerLedMat, lightKey: 'westRoomsPods', baseIntensity: 0.45 });
  for (let i = 0; i < 6; i++) {
    box(mixerLedMat, 2.42 + i * 0.09, 0.9, -19.95, 0.024, 0.02, 0.18, false, true);
  }

  // Ring-light tripod + smartphone mount (offset right so center aisle stays clear)
  box(darkMetalMat, 3.55, 0.82, -18.15, 0.05, 1.64, 0.05, true);
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    box(
      darkMetalMat,
      3.55 + Math.cos(ang) * 0.18,
      0.22,
      -18.15 + Math.sin(ang) * 0.18,
      0.04,
      0.52,
      0.04,
      false,
      false,
      ang
    );
  }
  const ringLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  emissivePairs.push({ material: ringLightMat, lightKey: 'westRoomsPods', baseIntensity: 0.55 });
  const ringTorus = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 10, 24), ringLightMat);
  ringTorus.position.set(3.55, 1.84, -18.15);
  ringTorus.rotation.y = -0.35;
  architecture.add(ringTorus);
  box(darkMetalMat, 3.55, 1.84, -18.15, 0.08, 0.14, 0.025, false, false, -0.35);
  addCollider(3.25, 3.85, -18.45, -17.85, 1.85);

  interactables.push({
    id: 'west_studio_mixer',
    label: 'Konsol Mixer Studio Podcast',
    hint: 'Cek saluran audio & matikan siaran live budaya kerja',
    position: new THREE.Vector3(2.65, 0.95, -19.85),
    radius: 2.15,
    onInteract: () => callbacks.onWestRoomAction?.('studio_mixer'),
  });

  // ---------------------------------------------------------------------------
  // 7. RUANG FOTOKOPI & ATK (x: 5.1..10.0, z: -23.6..-15.2)
  // ---------------------------------------------------------------------------
  const scanBarMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x22c55e,
    emissiveIntensity: 0.5,
    roughness: 0.35,
  });
  emissivePairs.push({ material: scanBarMat, lightKey: 'westRoomsPods', baseIntensity: 0.5 });

  // 2 bulky photocopiers along West wall (facing East)
  for (const cz of [-17.2, -19.1]) {
    box(whiteMat, 5.68, 0.5, cz, 0.84, 1.0, 0.96, true);
    box(darkMetalMat, 5.68, 1.03, cz, 0.82, 0.06, 0.94);
    box(creamMat, 5.68, 1.12, cz, 0.78, 0.12, 0.88, true);
    box(scanBarMat, 6.08, 1.03, cz, 0.03, 0.03, 0.72);
    box(darkMetalMat, 6.05, 1.08, cz + 0.3, 0.14, 0.08, 0.22);
    for (let t = 0; t < 3; t++) {
      box(steelMat, 6.105, 0.24 + t * 0.22, cz, 0.02, 0.16, 0.68, false, true);
    }
    box(paperMat, 5.68, 1.2, cz - 0.1, 0.36, 0.04, 0.44, false, true);
    addCollider(5.22, 6.14, cz - 0.55, cz + 0.55, 1.25);
  }

  // Paper guillotine desk & overflowing shredder
  box(warmWoodMat, 5.75, 0.41, -21.2, 0.94, 0.82, 1.32, true);
  box(darkMetalMat, 5.75, 0.85, -21.05, 0.48, 0.05, 0.52);
  box(steelMat, 5.95, 0.9, -21.05, 0.04, 0.06, 0.58);
  box(redMat, 5.95, 0.92, -20.75, 0.05, 0.06, 0.14, false, true);
  box(paperMat, 5.65, 0.9, -21.55, 0.32, 0.15, 0.42, false, true);
  addCollider(5.24, 6.26, -21.92, -20.48, 1.05);

  box(darkMetalMat, 5.72, 0.46, -22.75, 0.68, 0.92, 0.68, true);
  box(paperMat, 5.72, 0.95, -22.75, 0.54, 0.12, 0.48, false, true);
  box(cartonMat, 6.15, 0.22, -22.9, 0.36, 0.44, 0.36, false, true);
  addCollider(5.32, 6.12, -23.15, -22.35, 1.05);

  // Tall steel racking along North wall and storage_rack alcove (leaves center aisle & {9.1, -18.8} clear)
  const buildSteelRack = (cx: number, cz: number, w: number, d: number, levels = 4) => {
    const h = 2.35;
    for (const sx of [-w / 2 + 0.04, w / 2 - 0.04]) {
      for (const sz of [-d / 2 + 0.04, d / 2 - 0.04]) {
        box(steelMat, cx + sx, h / 2, cz + sz, 0.06, h, 0.06, true);
      }
    }
    for (let i = 0; i < levels; i++) {
      const sy = 0.2 + i * 0.58;
      box(steelMat, cx, sy, cz, w, 0.04, d, true);
      const count = Math.max(1, Math.floor((w > d ? w : d) / 0.62));
      for (let b = 0; b < count; b++) {
        const offset = -((count - 1) * 0.55) / 2 + b * 0.55;
        const bx = w > d ? cx + offset : cx;
        const bz = w > d ? cz : cz + offset;
        box(
          (i + b) % 3 === 0 ? blueFolderMat : (i + b) % 2 === 0 ? cartonMat : paperMat,
          bx,
          sy + 0.2,
          bz,
          w > d ? 0.44 : w * 0.72,
          0.34,
          w > d ? d * 0.72 : 0.44,
          false,
          true
        );
      }
    }
    addCollider(cx - w / 2 - 0.02, cx + w / 2 + 0.02, cz - d / 2 - 0.02, cz + d / 2 + 0.02, 3.6);
  };

  buildSteelRack(8.15, -23.1, 2.95, 0.64); // North wall rack
  buildSteelRack(8.28, -18.8, 0.56, 2.7); // Island rack creating {9.1, -18.8} alcove
  buildSteelRack(9.76, -21.6, 0.3, 1.55); // North-East wall shallow rack flush to East wall

  // Yellow wet-floor cone (tucked in SE corner so door & alcove paths stay wide open)
  box(hazardYellowMat, 9.55, 0.34, -15.68, 0.28, 0.68, 0.28, true);
  box(darkMetalMat, 9.55, 0.03, -15.68, 0.36, 0.06, 0.36);
  addCollider(9.37, 9.73, -15.86, -15.5, 0.75);

  interactables.push({
    id: 'west_copier_terminal',
    label: 'Mesin Fotokopi & Antrean Revisi',
    hint: 'Periksa log cetak atau bersihkan antrean dokumen lembur',
    position: new THREE.Vector3(5.75, 1.12, -17.2),
    radius: 2.1,
    onInteract: () => callbacks.onWestRoomAction?.('storage_copier'),
  });

  // ---------------------------------------------------------------------------
  // 8. RUANG GENSET & TANGGA B2 (x: 13.8..23.4, z: 3.8..9.6)
  // ---------------------------------------------------------------------------
  // Yellow-black floor hazard stripes framing Genset B-04 & stairwell
  const hazardTex = makeCanvasTex(256, 64, (ctx) => {
    ctx.fillStyle = '#1b1d1b';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#eab308';
    for (let x = -64; x < 320; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 16, 0);
      ctx.lineTo(x + 48, 64);
      ctx.lineTo(x + 32, 64);
      ctx.closePath();
      ctx.fill();
    }
  });
  hazardTex.wrapS = hazardTex.wrapT = THREE.RepeatWrapping;
  hazardTex.repeat.set(6, 1);
  const hazardStripeMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.85 });
  for (const [hx, hz, hw, hd, hyaw] of [
    [19.6, 5.95, 3.7, 0.16, 0],
    [19.6, 8.25, 3.7, 0.16, 0],
    [17.8, 7.1, 2.45, 0.16, Math.PI / 2],
    [21.4, 7.1, 2.45, 0.16, Math.PI / 2],
    [14.65, 5.95, 1.45, 0.16, 0],
  ] as const) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(hw, hd), hazardStripeMat);
    stripe.position.set(hx, 0.008, hz);
    stripe.rotation.x = -Math.PI / 2;
    stripe.rotation.z = hyaw;
    architecture.add(stripe);
  }

  // Large yellow industrial diesel generator "GENSET B-04" at {x: 19.6, z: 7.1}
  box(darkMetalMat, 19.6, 0.14, 7.1, 3.25, 0.28, 1.68, true);
  box(hazardYellowMat, 19.6, 1.04, 7.1, 3.16, 1.52, 1.6, true);
  box(darkMetalMat, 21.19, 1.04, 7.1, 0.04, 1.18, 1.24); // radiator grille
  for (const dx of [-0.9, 0, 0.9]) {
    box(darkMetalMat, 19.6 + dx, 1.0, 6.29, 0.72, 1.1, 0.03);
    box(steelMat, 19.6 + dx + 0.26, 1.0, 6.265, 0.04, 0.14, 0.03, false, true);
  }
  addSign('GENSET B-04', '500 KVA · CADANGAN SOLAR', 19.6, 1.32, 6.26, 1.5, Math.PI, '#facc15', '#1f1d14');
  addCollider(17.95, 21.25, 6.22, 7.98, 1.85);

  // Overhead exhaust manifold connected to East wall louver
  const exhaustStack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 12), steelMat);
  exhaustStack.position.set(19.6, 2.1, 7.1);
  architecture.add(exhaustStack);
  const exhaustMuffler = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.85, 14), steelMat);
  exhaustMuffler.rotation.z = Math.PI / 2;
  exhaustMuffler.position.set(20.4, 2.48, 7.1);
  architecture.add(exhaustMuffler);
  const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 12), darkMetalMat);
  exhaustPipe.rotation.z = Math.PI / 2;
  exhaustPipe.position.set(22.2, 2.48, 7.1);
  architecture.add(exhaustPipe);
  for (const hx of [19.8, 21.6]) {
    box(darkMetalMat, hx, 3.04, 7.1, 0.06, 1.12, 0.06);
  }
  box(darkMetalMat, 23.28, 2.48, 7.1, 0.08, 0.72, 0.72);

  // Pressure gauge console + interactable 'west_genset_console'
  box(darkMetalMat, 17.35, 0.68, 6.95, 0.68, 1.36, 0.56, true);
  box(steelMat, 17.0, 1.04, 6.95, 0.04, 0.54, 0.48);
  const gaugeTex = makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#12201d';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('GENSET B-04', 128, 38);
    for (const [cx, label] of [
      [78, 'BAR'],
      [178, 'RPM'],
    ] as const) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx, 102, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, 102, 28, Math.PI * 0.85, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx, 102, 28, Math.PI * 1.85, Math.PI * 2.15);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(label, cx, 126);
    }
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('SOLAR: 62% · SIAGA', 128, 184);
    ctx.fillStyle = '#fde047';
    ctx.font = '16px monospace';
    ctx.fillText('TEKAN [E] PERIKSA', 128, 222);
  });
  const gaugeMat = new THREE.MeshStandardMaterial({
    map: gaugeTex,
    emissiveMap: gaugeTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });
  emissivePairs.push({ material: gaugeMat, lightKey: 'gensetBay', baseIntensity: 0.25 });
  const gaugeFace = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), gaugeMat);
  gaugeFace.position.set(16.975, 1.05, 6.95);
  gaugeFace.rotation.y = -Math.PI / 2;
  architecture.add(gaugeFace);
  addCollider(16.98, 17.72, 6.64, 7.26, 1.48);

  interactables.push({
    id: 'west_genset_console',
    label: 'Panel Kontrol Genset B-04',
    hint: 'Periksa tekanan bahan bakar & status pasokan cadangan lantai 13',
    position: new THREE.Vector3(17.35, 1.15, 6.95),
    radius: 2.2,
    onInteract: () => callbacks.onWestRoomAction?.('genset_console'),
  });

  // Service lift: shared physical bay for the B2 and rooftop access panels.
  for(const sx of [13.98,15.32])box(darkMetalMat,sx,1.2,7.8,.08,2.4,3.25,true);
  box(steelMat,14.65,1.18,6.2,1.3,2.36,.08,true);
  box(darkMetalMat,14.65,1.18,6.14,.035,2.34,.025);
  box(darkMetalMat,14.65,2.45,6.2,1.52,.12,.18);
  addSign('LIFT SERVIS','B2 / ROOFTOP · PANEL DI KANAN',14.65,2.74,6.12,1.45,Math.PI,'#c1e3d1','#142821','gensetBay',.18);
  addCollider(13.92,15.38,6.12,9.48,2.4);

  // Red CO2 fire extinguisher near entrance
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.68, 12), redMat);
  tank.position.set(14.35, 0.38, 4.55);
  architecture.add(tank);
  box(darkMetalMat, 14.35, 0.78, 4.55, 0.12, 0.12, 0.12);
  box(darkMetalMat, 14.48, 0.64, 4.55, 0.16, 0.08, 0.08, false, true);
  addCollider(14.12, 14.58, 4.32, 4.78, 1.3);

  // ---------------------------------------------------------------------------
  // 9. FINALIZE STATIC INSTANCED BATCHES & LIFECYCLE HOOKS
  // ---------------------------------------------------------------------------
  batches.forEach((batch) => {
    const instances = new THREE.InstancedMesh(unitBox, batch.material, batch.transforms.length);
    batch.transforms.forEach((matrix, idx) => instances.setMatrixAt(idx, matrix));
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
    instances.userData.westShadowCaster = batch.shadow;
    (batch.decorative ? decorations : architecture).add(instances);
  });

  const brightness = (key: string) => {
    const light = lights[key];
    if (!light?.visible) return 0;
    const baseline = fixturePairs.find((pair) => pair.light === light)?.baseline ?? 1;
    return THREE.MathUtils.clamp(light.intensity / baseline, 0, 1);
  };

  let quality: GraphicsQuality = 'medium';

  const update = (_dt: number, _elapsed: number) => {
    fixturePairs.forEach(({ light, material, baseline }) => {
      material.color.copy(light.color).multiplyScalar(
        light.visible ? THREE.MathUtils.clamp(light.intensity / baseline, 0, 1) * 0.85 : 0
      );
    });
    emissivePairs.forEach(({ material, lightKey, baseIntensity }) => {
      material.emissiveIntensity = brightness(lightKey) * baseIntensity;
    });
  };

  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    decorations.visible = q !== 'low';
    architecture.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = q === 'high' && mesh.userData.westShadowCaster === true;
      mesh.receiveShadow = q === 'high';
    });
    floorMeshes.forEach((floor) => {
      floor.receiveShadow = q === 'high';
    });
  };

  const reset = () => {
    setQuality(quality);
    update(0, 0);
  };

  setQuality(quality);
  update(0, 0);

  return { props, interactables, colliders, update, reset, setQuality };
}
