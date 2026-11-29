import * as THREE from 'three';
import { CASE_FILES } from './investigation';
import type { CaseFileId, InvestigationState } from './investigation';
import type { GraphicsQuality, Interactable, WorldCallbacks } from './types';

/** Continuous, collision-bounded east wing; every registered root remains stationary. */
export function buildAnnexWorld(
  root: THREE.Group,
  _camera: THREE.PerspectiveCamera,
  callbacks: WorldCallbacks,
  lights: Record<string, THREE.Light>
): {
  props: Record<string, THREE.Object3D>;
  interactables: Interactable[];
  colliders: THREE.Box3[];
  roomBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  update(dt: number, elapsed: number): void;
  reset(): void;
  setState(state: InvestigationState): void;
  setQuality(q: GraphicsQuality): void;
  setBossActive(active: boolean): void;
} {
  const props: Record<string, THREE.Object3D> = {};
  const interactables: Interactable[] = [];
  const colliders: THREE.Box3[] = [];
  const architecture = new THREE.Group();
  architecture.name = 'annex_architecture';
  root.add(architecture);
  props[architecture.name] = architecture;
  const files = new THREE.Group();
  files.name = 'annex_files';
  root.add(files);
  props[files.name] = files;
  const decorations = new THREE.Group();
  architecture.add(decorations);
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const mat = (color: THREE.ColorRepresentation, roughness = 0.85, metalness = 0.05) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wallMaterial = mat(0x7d8980);
  const vaultWallMaterial = mat(0x667872);
  const trimMaterial = mat(0x263d3d, 0.76, 0.35);
  const rackMaterial = mat(0x23363c, 0.65, 0.45);
  const blackMaterial = mat(0x101f25);
  const handleMaterial = mat(0x9aa89e, 0.4, 0.6);
  const cabinetMaterial = mat(0x777768, 0.8, 0.23);
  const paperMaterial = mat(0xc5bda1, 0.98, 0);
  const amberMaterial = mat(0x9a8558, 0.85, 0);
  const blueBinderMaterial = mat(0x496d72);
  const greenLed = new THREE.MeshStandardMaterial({
    color: 0x78ae9d, emissive: 0x78ae9d, emissiveIntensity: 0.3,
  });
  const amberLed = new THREE.MeshStandardMaterial({
    color: 0xbda66a, emissive: 0xbda66a, emissiveIntensity: 0.25,
  });
  const floorMarkMaterial = new THREE.MeshStandardMaterial({
    color: 0x9c8f5a, emissive: 0x4c4328, emissiveIntensity: 0.08, roughness: 0.95,
  });

  interface BoxBatch {
    material: THREE.Material;
    shadow: boolean;
    decorative: boolean;
    matrices: THREE.Matrix4[];
  }
  const batches = new Map<string, BoxBatch>();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const batchBox = (
    material: THREE.Material, x: number, y: number, z: number,
    w: number, h: number, d: number, shadow = false, decorative = false, yaw = 0
  ) => {
    const key = `${material.uuid}:${shadow}:${decorative}`;
    let batch = batches.get(key);
    if (!batch) {
      batch = { material, shadow, decorative, matrices: [] };
      batches.set(key, batch);
    }
    position.set(x, y, z);
    scale.set(w, h, d);
    rotation.setFromAxisAngle(up, yaw);
    batch.matrices.push(new THREE.Matrix4().compose(position, rotation, scale));
  };
  const solid = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    const bounds = new THREE.Box3(
      new THREE.Vector3(minX, 0, minZ), new THREE.Vector3(maxX, 3.6, maxZ)
    );
    colliders.push(bounds);
    return bounds;
  };
  const wall = (x: number, z: number, w: number, d: number, material = wallMaterial) => {
    batchBox(material, x, 1.8, z, w, 3.6, d, true);
    batchBox(trimMaterial, x, 0.07, z, w + 0.025, 0.14, d + 0.025);
    solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  };

  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = floorCanvas.height = 256;
  const floorContext = floorCanvas.getContext('2d');
  if (floorContext) {
    floorContext.fillStyle = '#52635f';
    floorContext.fillRect(0, 0, 256, 256);
    floorContext.strokeStyle = '#3d4f4b';
    floorContext.lineWidth = 3;
    floorContext.strokeRect(1.5, 1.5, 253, 253);
    floorContext.strokeStyle = 'rgba(168, 177, 155, 0.08)';
    floorContext.lineWidth = 1;
    for (let i = 0; i < 30; i++) {
      const x = (i * 73 + 19) % 246;
      const y = (i * 47 + 31) % 246;
      floorContext.beginPath();
      floorContext.moveTo(x, y);
      floorContext.lineTo(x + 4 + i % 11, y + 1);
      floorContext.stroke();
    }
  }
  const floorTexture = new THREE.CanvasTexture(floorCanvas);
  floorTexture.colorSpace = THREE.SRGBColorSpace;
  floorTexture.wrapS = floorTexture.wrapT = THREE.RepeatWrapping;
  floorTexture.repeat.set(8, 10.66);
  const floorMaterial = new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.88 });
  const ceilingMaterial = mat(0x8b978a, 0.95, 0);
  const floorMeshes: THREE.Mesh[] = [];
  const addSlab = (x: number, z: number, w: number, d: number) => {
    const geometry = new THREE.PlaneGeometry(w, d);
    const floor = new THREE.Mesh(geometry, floorMaterial);
    floor.position.set(x, 0.001, z);
    floor.rotation.x = -Math.PI / 2;
    architecture.add(floor);
    floorMeshes.push(floor);
    const ceiling = new THREE.Mesh(geometry, ceilingMaterial);
    ceiling.position.set(x, 3.6, z);
    ceiling.rotation.x = Math.PI / 2;
    architecture.add(ceiling);
  };
  addSlab(11.7, -6.5, 4.2, 2.1);
  addSlab(18.6, -2.6, 9.6, 12.8);

  // Old east-wall segments need physical colliders now that the world bounds expand.
  solid(9.45, 9.75, -9.6, -7.55);
  solid(9.45, 9.75, -5.45, 9.6);
  // Global off-floor guards now come from the complete footprint union in office-rooms-world.

  wall(11.65, -7.625, 4.5, 0.15);
  wall(11.65, -5.375, 4.5, 0.15);
  wall(16.9, -9, 6.2, 0.2);
  wall(22.7, -9, 1.4, 0.2);
  batchBox(wallMaterial, 21, 3.125, -9, 2, 0.95, 0.2, true);
  wall(14.55, 3.8, 1.5, 0.2);
  wall(20.25, 3.8, 6.3, 0.2);
  batchBox(wallMaterial, 16.2, 3.125, 3.8, 1.8, 0.95, 0.2, true);
  for (const side of [-1, 1]) batchBox(trimMaterial, 16.2 + side * 0.94, 1.34, 3.8, 0.07, 2.68, 0.24);
  wall(23.4, -2.6, 0.2, 12.8);
  wall(13.8, -8.275, 0.2, 1.45);
  wall(13.8, -0.825, 0.2, 9.25);
  // The northern hall serves both rooms; neither door teleports the player.
  wall(14.45, -5.2, 1.3, 0.18);
  wall(18.5, -5.2, 3.2, 0.18);
  wall(22.65, -5.2, 1.5, 0.18);
  wall(18.6, -0.7, 0.18, 9);
  wall(19.35, -0.3, 1.5, 0.2, vaultWallMaterial);
  wall(22.65, -0.3, 1.5, 0.2, vaultWallMaterial);
  for (const x of [16, 21]) {
    // Door headers are above the player and intentionally have no XZ-only collider.
    batchBox(wallMaterial, x, 3.125, -5.2, 1.8, 0.95, 0.18, true);
    for (const side of [-1, 1]) batchBox(trimMaterial, x + side * 0.94, 1.34, -5.2,
      0.07, 2.68, 0.24);
  }
  batchBox(vaultWallMaterial, 21, 3.125, -0.3, 1.8, 0.95, 0.2, true);
  for (const side of [-1, 1]) {
    batchBox(trimMaterial, 21 + side * 0.95, 1.35, -0.3, 0.1, 2.7, 0.3);
    batchBox(trimMaterial, 9.58, 1.35, -6.5 + side * 1.02, 0.34, 2.7, 0.08);
  }
  batchBox(trimMaterial, 9.58, 2.73, -6.5, 0.34, 0.12, 2.12);

  // Repeated racks, front panels, handles, LEDs and paper stacks share instanced draws.
  const racks = [
    { x: 14.42, z: -3.65, facing: 1 }, { x: 14.42, z: -1.55, facing: 1 },
    { x: 14.42, z: 0.55, facing: 1 }, { x: 14.42, z: 2.65, facing: 1 },
    { x: 17.9, z: -3.65, facing: -1 }, { x: 17.9, z: 2.65, facing: -1 },
  ];
  racks.forEach(({ x, z, facing }) => {
    batchBox(rackMaterial, x, 1.12, z, 0.64, 2.24, 1.18, true);
    batchBox(blackMaterial, x + facing * 0.329, 1.14, z, 0.025, 2.02, 1.04);
    for (let row = 0; row < 7; row++) {
      const y = 0.34 + row * 0.26;
      batchBox(trimMaterial, x + facing * 0.347, y, z, 0.025, 0.2, 0.94);
      batchBox(handleMaterial, x + facing * 0.366, y + 0.02, z + 0.2, 0.035, 0.017, 0.29);
      for (let led = 0; led < 5; led++) {
        batchBox(led === 4 ? amberLed : greenLed,
          x + facing * 0.367, y - 0.042, z - 0.36 + led * 0.047, 0.018, 0.019, 0.019);
      }
    }
    solid(x - 0.35, x + 0.35, z - 0.62, z + 0.62);
  });
  // Cable trays stay along room edges and overhead, away from traversable aisles.
  batchBox(blackMaterial, 15.03, 0.024, -0.5, 0.055, 0.035, 8.1);
  batchBox(trimMaterial, 15.02, 3.24, -0.5, 0.24, 0.08, 8.1);
  batchBox(trimMaterial, 16.3, 3.24, -4.34, 2.8, 0.08, 0.24);
  for (let i = 0; i < 11; i++) batchBox(handleMaterial, 15.02, 3.2, -4.2 + i * 0.72,
    0.25, 0.06, 0.022, false, true);

  // Archive drawers, binders and a grounded ledger workstation.
  for (const z of [-4.15, -2.82, -1.49]) {
    batchBox(cabinetMaterial, 22.91, 0.96, z, 0.58, 1.92, 0.98, true);
    for (let row = 0; row < 5; row++) {
      const y = 0.22 + row * 0.35;
      batchBox(trimMaterial, 22.605, y, z, 0.022, 0.31, 0.88);
      batchBox(handleMaterial, 22.575, y + 0.02, z, 0.05, 0.025, 0.22);
      batchBox(paperMaterial, 22.586, y + 0.03, z - 0.27, 0.01, 0.05, 0.11);
    }
    solid(22.59, 23.23, z - 0.52, z + 0.52);
  }
  batchBox(cabinetMaterial, 18.98, 0.84, -3.25, 0.55, 1.68, 1.45, true);
  for (let i = 0; i < 9; i++) batchBox(i % 3 === 0 ? blueBinderMaterial : paperMaterial,
    19.015, 1.01 + (i % 2) * 0.34, -3.83 + i * 0.14, 0.38, 0.28, 0.105, false, true);
  solid(18.68, 19.28, -4.01, -2.49);
  batchBox(cabinetMaterial, 22, 0.47, -3, 0.68, 0.94, 0.58, true);
  batchBox(paperMaterial, 22, 0.958, -3, 0.73, 0.028, 0.63);
  solid(21.63, 22.37, -3.32, -2.68);
  for (let i = 0; i < 5; i++) batchBox(paperMaterial, 21.91, 0.985 + i * 0.008, -2.98,
    0.3, 0.005, 0.38, false, true, (i % 3 - 1) * 0.04);

  // A compact diagnostic pedestal leaves both sides of the server aisle traversable.
  batchBox(trimMaterial, 16.1, 0.48, 0.6, 0.38, 0.96, 0.4, true);
  batchBox(handleMaterial, 16.1, 0.98, 0.6, 0.49, 0.04, 0.46);
  solid(15.88, 16.32, 0.37, 0.83);
  // Vault evidence rests on a low secure table, with a physical master-tape cassette.
  batchBox(trimMaterial, 21.2, 0.41, 2.2, 1.08, 0.82, 0.64, true);
  batchBox(cabinetMaterial, 21.2, 0.84, 2.2, 1.18, 0.055, 0.74);
  batchBox(blackMaterial, 21.2, 0.925, 2.2, 0.23, 0.115, 0.17);
  batchBox(paperMaterial, 21.2, 0.985, 2.2, 0.17, 0.009, 0.11);
  solid(20.59, 21.81, 1.79, 2.61);
  batchBox(trimMaterial, 21.1, 1.15, 3.48, 3.4, 2.3, 0.32, true);
  solid(19.36, 22.84, 3.29, 3.69);
  for (let i = 0; i < 10; i++) batchBox(i % 2 ? blueBinderMaterial : paperMaterial,
    19.68 + i * 0.27, 1.06 + (i % 2) * 0.45, 3.265, 0.16, 0.31, 0.23, false, true);

  // Entry memo: a small podium beside, rather than inside, the corridor opening.
  batchBox(trimMaterial, 8.65, 0.49, -7.65, 0.34, 0.98, 0.38, true);
  solid(8.45, 8.85, -7.87, -7.43);
  // Low-key emergency wayfinding on the actual walking surfaces.
  for (let x = 9.85; x < 21.4; x += 0.62) batchBox(floorMarkMaterial, x, 0.008, -6.5,
    0.27, 0.012, 0.075);
  for (const x of [16, 21]) {
    for (let z = -6.05; z < -4.65; z += 0.52) batchBox(floorMarkMaterial, x, 0.008, z,
      0.075, 0.012, 0.24);
  }
  for (let i = 0; i < 7; i++) batchBox(floorMarkMaterial, 20.2 + i * 0.25, 0.008, -0.87,
    0.12, 0.012, 0.25, false, false, -0.3);

  const makeTextTexture = (title: string, subtitle: string, accent = '#96b7ab') => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#142b2c';
      context.fillRect(0, 0, 512, 192);
      context.fillStyle = accent;
      context.fillRect(0, 0, 8, 192);
      context.textAlign = 'center';
      context.font = 'bold 40px sans-serif';
      context.fillText(title, 260, 82, 468);
      context.fillStyle = '#b7c4ad';
      context.font = '25px monospace';
      context.fillText(subtitle, 260, 136, 468);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  const addSign = (title: string, subtitle: string, x: number, y: number, z: number,
    w: number, yaw: number, accent?: string) => {
    const texture = makeTextTexture(title, subtitle, accent);
    const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.375), material);
    sign.position.set(x, y, z);
    sign.rotation.y = yaw;
    architecture.add(sign);
  };
  addSign('SAYAP TIMUR →', 'SERVER / ARSIP INTERNAL', 9.415, 2.84, -6.5, 1.65, -Math.PI / 2);
  addSign('AKSES INTERNAL', 'LANJUTKAN KE KORIDOR', 13.935, 2.76, -6.5, 1.65, -Math.PI / 2);
  addSign('RUANG SERVER', 'OPERASIONAL IT', 16, 2.95, -5.31, 1.52, Math.PI);
  addSign('RUANG ARSIP', 'FINANCE / DOKUMEN', 21, 2.95, -5.31, 1.52, Math.PI, '#c8b37c');
  addSign('RUANG BUKTI', 'AKSES TERBATAS', 21, 2.98, -0.415, 1.52, Math.PI, '#c8b37c');

  // The added lights participate in the host world's existing snapshot/blackout lifecycle.
  const scene = root.parent ?? root;
  const fixturePairs: Array<{ light: THREE.PointLight; material: THREE.MeshBasicMaterial; baseline: number }> = [];
  const addLight = (key: string, color: number, strength: number, distance: number,
    x: number, z: number) => {
    const light = new THREE.PointLight(color, strength, distance, 1.5);
    light.position.set(x, 3.13, z);
    scene.add(light);
    lights[key] = light;
    const material = new THREE.MeshBasicMaterial({ color });
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 0.2), material);
    fixture.position.set(x, 3.55, z);
    architecture.add(fixture);
    fixturePairs.push({ light, material, baseline: strength });
  };
  addLight('annexHall', 0xc2d7bd, 1.25, 12, 17.9, -6.8);
  addLight('annexServer', 0x91c7d0, 1.35, 10, 16.25, -0.5);
  addLight('annexArchive', 0xe0c68e, 1.12, 8, 21.1, -3);
  addLight('annexVault', 0xa7c1b3, 0.95, 7, 21.1, 1.8);
  // One small corridor fill keeps the original doorway legible without any shadows.
  addLight('annexPassage', 0xb9cdb9, 0.8, 6.5, 11.55, -6.5);

  const gate = new THREE.Group();
  gate.name = 'annex_vault_gate';
  gate.position.set(21, 0, -0.3);
  root.add(gate);
  props[gate.name] = gate;
  const gateMaterial = mat(0x53696a, 0.5, 0.62);
  const gateDoors: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.64, 0.13), gateMaterial);
    door.position.set(side * 0.45, 1.32, 0);
    door.userData.annexShadowCaster = true;
    gate.add(door);
    const inset = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.21, 0.014), trimMaterial);
    inset.position.z = -0.074;
    door.add(inset);
    gateDoors.push(door);
  }
  const keypadTexture = makeTextTexture('KUNCI A → B → C', 'PANEL ARSIP / [E]', '#c8b37c');
  const keypadMaterial = new THREE.MeshStandardMaterial({
    map: keypadTexture, emissiveMap: keypadTexture, emissive: 0xffffff,
    emissiveIntensity: 0.12, roughness: 0.6,
  });
  const keypad = new THREE.Mesh(new THREE.PlaneGeometry(0.53, 0.2), keypadMaterial);
  keypad.position.set(0.15, 0.1, -0.086);
  keypad.rotation.y = Math.PI;
  gateDoors[0].add(keypad);
  interactables.push({
    id: 'case_vault', label: 'Panel Brankas Arsip · Kunci A → B → C',
    hint: 'Baca memo, log server dan buku besar untuk menyusun tiga digit',
    position: new THREE.Vector3(21, 1.42, -0.6), radius: 1.85,
    onInteract: () => callbacks.onOpenCaseVault?.(),
  });
  const closedGate = new THREE.Box3(
    new THREE.Vector3(20.04, 0, -0.42), new THREE.Vector3(21.96, 2.7, -0.18)
  );
  // This exact Box3 is shared with the main world, so makeEmpty updates live collision.
  const gateCollider = closedGate.clone();
  colliders.push(gateCollider);
  let doorAmount = 0;
  let targetOpen = false;
  let bossActive = false;
  let collected: CaseFileId[] = [];
  let quality: GraphicsQuality = 'medium';
  const fileMaterials = new Map<CaseFileId, THREE.MeshStandardMaterial>();
  const filePips = new Map<CaseFileId, THREE.Mesh>();
  const fileLightKey: Record<CaseFileId, string> = {
    memo: 'annexPassage', server_log: 'annexServer', ledger: 'annexArchive', master_tape: 'annexVault',
  };
  for (const id of Object.keys(CASE_FILES) as CaseFileId[]) {
    const definition = CASE_FILES[id];
    const folder = new THREE.Group();
    folder.position.set(definition.position.x, 0, definition.position.z);
    files.add(folder);
    const texture = makeTextTexture(id === 'master_tape' ? 'MASTER / JAM NOL' : `PETUNJUK ${
      id === 'memo' ? 'A' : id === 'server_log' ? 'B' : 'C'
    }`, id === 'master_tape' ? 'BERKAS INDUK' : 'DOKUMEN INTERNAL / [E]', '#c2b680');
    const material = new THREE.MeshStandardMaterial({
      map: texture, emissiveMap: texture, emissive: 0xffffff,
      emissiveIntensity: 0.08, roughness: 0.94,
    });
    fileMaterials.set(id, material);
    const document = new THREE.Mesh(new THREE.PlaneGeometry(id === 'server_log' ? 0.46 : 0.42, 0.29), material);
    document.position.y = id === 'memo' ? 1.17 : id === 'server_log' ? 1.15 : 1.08;
    document.rotation.x = -0.35;
    document.rotation.y = id === 'memo' || id === 'ledger' ? -Math.PI / 2 : Math.PI;
    folder.add(document);
    const pipMaterial = new THREE.MeshStandardMaterial({
      color: 0xd0bd83, emissive: 0xd0bd83, emissiveIntensity: 0.15,
    });
    const pip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), pipMaterial);
    pip.position.y = document.position.y + 0.21;
    folder.add(pip);
    filePips.set(id, pip);
    interactables.push({
      id: `case_${id}`, label: `Baca ${definition.title}`,
      hint: 'Arsip investigasi · Bisa dibaca kembali setelah ditemukan',
      position: new THREE.Vector3(definition.position.x, document.position.y, definition.position.z),
      radius: 1.7, onInteract: () => callbacks.onReadCaseFile?.(id),
    });
  }

  // Finalize static instancing once; rack LEDs and drawer clutter do not add per-item draws.
  batches.forEach((batch) => {
    const instances = new THREE.InstancedMesh(boxGeometry, batch.material, batch.matrices.length);
    batch.matrices.forEach((matrix, index) => instances.setMatrixAt(index, matrix));
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
    instances.userData.annexShadowCaster = batch.shadow;
    (batch.decorative ? decorations : architecture).add(instances);
  });

  const brightness = (key: string) => {
    const light = lights[key];
    if (!light?.visible) return 0;
    const baseline = fixturePairs.find((pair) => pair.light === light)?.baseline ?? 1;
    return THREE.MathUtils.clamp(light.intensity / baseline, 0, 1);
  };
  const syncDoor = () => {
    gateDoors[0].position.x = -0.45 - doorAmount * 0.98;
    gateDoors[1].position.x = 0.45 + doorAmount * 0.98;
    if (doorAmount >= 0.9) gateCollider.makeEmpty();
    else gateCollider.copy(closedGate);
  };
  const setState = (state: InvestigationState) => {
    targetOpen = state.vaultUnlocked;
    collected = [...state.collected];
    fileMaterials.forEach((material, id) => {
      material.color.setHex(collected.includes(id) ? 0xa4b5a8 : 0xffffff);
      const pip = filePips.get(id)!;
      const pipMaterial = pip.material as THREE.MeshStandardMaterial;
      const color = collected.includes(id) ? 0x708f83 : 0xd0bd83;
      pipMaterial.color.setHex(color);
      pipMaterial.emissive.setHex(color);
    });
    const terminal = interactables.find((item) => item.id === 'case_vault');
    if (terminal) terminal.hint = targetOpen ? 'Brankas terbuka · Masuk untuk mengambil master arsip'
      : 'Baca memo, log server dan buku besar untuk menyusun tiga digit';
  };
  const update = (dt: number, _elapsed: number) => {
    const difference = (targetOpen ? 1 : 0) - doorAmount;
    doorAmount = Math.abs(difference) < 0.001 ? (targetOpen ? 1 : 0)
      : doorAmount + difference * Math.min(1, Math.max(0, dt) * 5);
    syncDoor();
    fixturePairs.forEach(({ light, material, baseline }) => {
      material.color.copy(light.color).multiplyScalar(light.visible
        ? THREE.MathUtils.clamp(light.intensity / baseline, 0, 1) * 0.85 : 0);
    });
    greenLed.emissiveIntensity = brightness('annexServer') * 0.3;
    amberLed.emissiveIntensity = brightness('annexServer') * 0.25;
    floorMarkMaterial.emissiveIntensity = brightness('annexHall') * 0.08;
    keypadMaterial.emissiveIntensity = brightness('annexArchive') * 0.12;
    fileMaterials.forEach((material, id) => {
      material.emissiveIntensity = brightness(fileLightKey[id]) * (collected.includes(id) ? 0.025 : 0.08);
      const pip = filePips.get(id)!;
      pip.visible = !bossActive;
      (pip.material as THREE.MeshStandardMaterial).emissiveIntensity = brightness(fileLightKey[id]) * 0.13;
    });
  };
  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    decorations.visible = q !== 'low';
    for (const container of [architecture, gate]) {
      container.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = q === 'high' && mesh.userData.annexShadowCaster === true;
        mesh.receiveShadow = q === 'high';
      });
    }
    floorMeshes.forEach((floor) => { floor.receiveShadow = q === 'high'; });
  };
  const setBossActive = (active: boolean) => {
    bossActive = active;
    filePips.forEach((pip) => { pip.visible = !active; });
  };
  const reset = () => {
    targetOpen = false;
    doorAmount = 0;
    bossActive = false;
    collected = [];
    syncDoor();
    setQuality(quality);
    update(0, 0);
  };
  syncDoor();
  setQuality(quality);
  return {
    props, interactables, colliders,
    roomBounds: { minX: -9.2, maxX: 23, minZ: -9.2, maxZ: 9.2 },
    update, reset, setState, setQuality, setBossActive,
  };
}
