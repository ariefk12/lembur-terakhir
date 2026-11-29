import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { Interactable } from './types';
import type { HotelState, HotelEffect } from './hotel-case';
import {
  SERVICE_HEIGHT as H,
  SERVICE_POINTS as P,
  SERVICE_AREAS as A,
  guardianPoint,
  insideService,
  mirrorYaw,
  MIRROR_RAIL,
  MIRROR_Z,
  type ServicePoint,
  type ServiceFloor,
} from './hotel-service-layout';
import { tickService, type ServiceCommand } from './hotel-service';
type Box = (
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  solid?: boolean,
  parent?: THREE.Object3D,
) => THREE.Mesh;
type Label = (
  text: string[],
  x: number,
  y: number,
  z: number,
  width?: number,
  height?: number,
  yaw?: number,
) => { mesh: THREE.Mesh; draw: (text: string[]) => void };
interface Tools {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  colliders: THREE.Box3[];
  interactables: Interactable[];
  props: Record<string, THREE.Object3D>;
  box: Box;
  label: Label;
  action: (a: ServiceCommand) => void;
  panel: () => void;
  aim: (target: ServicePoint) => void;
}
export function buildServiceWing({
  scene,
  camera,
  colliders,
  interactables,
  props,
  box,
  label,
  action,
  panel,
  aim,
}: Tools) {
  const floors: ServiceFloor[] = [1, 2, 4],
    second = H[2],
    roof = H[4];
  const floor = (area: keyof typeof A, h: number, color: number) => {
    const r = A[area];
    box(color, (r.minX + r.maxX) / 2, h - 0.07, (r.minZ + r.maxZ) / 2, r.maxX - r.minX, 0.14, r.maxZ - r.minZ);
  };
  const wallX = (x: number, a: number, b: number, h: number) =>
    box(0x61756b, x, h + 1.45, (a + b) / 2, 0.14, 2.9, b - a, true);
  const wallZ = (z: number, a: number, b: number, h: number) =>
    box(0x61756b, (a + b) / 2, h + 1.45, z, b - a, 2.9, 0.14, true);
  for (const area of ['laundry', 'machine'] as const)
    floor(area, second, area === 'machine' ? 0x687773 : 0x728483);
  for (const area of ['roof', 'roofWalk', 'roofLanding'] as const) floor(area, roof, 0x656b65);
  floor('peron', 0, 0x465e59);
  function ramp(x: number, w: number, from: number, to: number, h: number) {
    const slab = box(0x938968, x, h / 2 - 0.09, (from + to) / 2, w, 0.16, Math.hypot(to - from, h));
    slab.rotation.x = -Math.atan2(h, to - from);
    for (let z = from + 0.32; z < to; z += 0.7)
      box(0xdfcc86, x, ((z - from) / (to - from)) * h + 0.014, z, w, 0.025, 0.07);
    for (const dx of [-w / 2, w / 2]) {
      const rail = box(0xbcad80, x + dx, h / 2 + 1, (from + to) / 2, 0.09, 0.09, Math.hypot(to - from, h));
      rail.rotation.x = slab.rotation.x;
      for (let z = from; z <= to; z += 2)
        box(0x997e57, x + dx, ((z - from) / (to - from)) * h + 0.49, z, 0.08, 1, 0.08);
    }
  }
  ramp(6.5, 3, 14, 21, second);
  ramp(37.5, 3, 12, 25, roof);
  wallX(24, 18, 29, second);
  wallZ(29, 4, 16.5, second);
  wallZ(29,20.1,24,second);
  wallX(4, 21, 29, second);
  wallZ(18, 12, 17.35, second);
  wallZ(18, 20.65, 24, second);
  wallZ(21, 4, 5, second);
  wallZ(21, 8, 12, second);
  wallX(12, 18, 22.8, second);
  wallX(12, 25.3, 29, second);
  const barricade = (x: number, z: number, w: number, d: number, base: number) => {
    const leaf = box(0x946f50, x, base + 1.22, z, w, 2.44, d);
    const b = new THREE.Box3();
    colliders.push(b);
    return (open: boolean) => {
      leaf.visible = !open;
      if (open) b.makeEmpty();
      else b.setFromCenterAndSize(leaf.position, leaf.scale);
    };
  };
  const machineDoor = barricade(12, 24.05, 0.17, 2.5, second);
  const backLatch = barricade(6.5, 21.1, 3, 0.15, second);
  const fireLatch = barricade(37.5, 25.3, 3, 0.15, roof);
  // The roof landing is separated from the descending flight except at its top.
  box(0x7d7663, 35.95, roof + 0.59, 19.65, 0.14, 1.18, 10.6, true);
  for (const [x, z, w, d] of [
    [30.5, 27.95, 11, 0.12],
    [25.05, 21, 0.12, 6.4],
    [34.6, 14.35, 2.8, 0.12],
    [37.45, 27.95, 3.1, 0.12],
    [38.95, 26.5, 0.12, 3],
  ]) {
    box(0x979379, x, roof + 0.55, z, w, 1.1, d, true);
  }
  label(['LIFT SERVIS →', 'LANTAI 2 · LAUNDRY'], 15, 2.1, 13.8, 3, 0.8, Math.PI);
  label(['LAUNDRY', 'SAKSI SHIFT PAGI →'], 20.4, second + 2.35, 19.9, 2.5, 0.7, Math.PI);
  label(['RUANG MESIN', 'TUAS · GARIS KUNING'], 12.12, second + 2.4, 24, 2.2, 0.75, Math.PI / 2);
  label(['TANGGA KE LOBI', 'GERENDEL DALAM'], 6.5, second + 2.55, 21.4, 2.6, 0.7);
  label(['TERAS ATAP', 'ANTENA · LOG 05.12'], 28.8, roof + 2.5, 21.4, 3, 0.85, Math.PI);
  label(['TANGGA KE PERON', 'BUKA GERENDEL'], 37.5, roof + 2.25, 25.35, 2.6, 0.7);
  // Distinct machines, transmission and wire antenna supply world landmarks.
  for (const x of [21.65, 23.1]) {
    box(0xa4afa2, x, second + 0.68, 27.8, 1.25, 1.36, 1.25, true);
    const drum = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.075, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x415356 }),
    );
    drum.position.set(x, second + 0.66, 27.16);
    scene.add(drum);
  }
  for (const x of [5.4, 7.3]) {
    box(0x65765d, x, second + 0.7, 26.65, 1.5, 1.4, 1, true);
    box(0xad8c53, x, second + 1.15, 26.06, 0.55, 0.28, 0.16);
  }
  const powerLamp = box(0xd3a552, 7.7, second + 1.62, 26.25, 0.22, 0.24, 0.14);
  label(['MOTOR D-2', 'SAKELAR TERAS ATAP'], 7.7, second + 2.35, 26.5, 2, 0.66, Math.PI);
  box(0x9d9a8b, 29, roof + 2.1, 24.2, 0.13, 4.2, 0.13, true);
  for (const y of [2.8, 3.25, 3.7]) box(0x9d9a8b, 29, roof + y, 24.2, 2.8, 0.07, 0.1);
  box(0x786444, 29, roof + 0.75, 23.85, 1.6, 1.5, 0.55, true);
  box(0xc7bc96, 29, roof + 1.52, 23.85, 0.76, 0.05, 0.4);
  const witness = new THREE.Group();
  witness.position.set(22.6, second, 20.6);
  scene.add(witness);
  const uniform = box(0x748a75, 0, 1, 0, 0.53, 0.98, 0.34, false, witness);
  box(0xc7a883, 0, 1.68, 0, 0.38, 0.38, 0.34, false, witness);
  const uniformMaterials = {
    neutral: uniform.material,
    rini: new THREE.MeshStandardMaterial({ color: 0x9a6957 }),
    clerk: new THREE.MeshStandardMaterial({ color: 0x657895 }),
  };
  box(0x485449, 0, 1.91, 0, 0.4, 0.1, 0.35, false, witness);
  for (const xi of [-0.15, 0.15]) box(0x3d4c43, xi, 0.35, 0, 0.21, 0.7, 0.29, false, witness);
  const witnessBadge = label(
    ['PETUGAS LAUNDRY', 'BURUH SHIFT PAGI'],
    23.2,
    second + 2.25,
    20.5,
    2,
    0.62,
    -Math.PI / 2,
  );
  const cab = new THREE.Group();
  scene.add(cab);
  props.hotel_lift28 = cab;
  box(0x777b68, 19, -0.06, 16, 3.2, 0.12, 4.04, false, cab);
  box(0xa49c7c, 17.48, 1.42, 16, 0.1, 2.84, 4, false, cab);
  box(0xd4ceab, 19, 2.88, 16, 3.2, 0.1, 4.04, false, cab);
  const cabinWall = new THREE.Box3();
  colliders.push(cabinWall);
  function gate(f: ServiceFloor) {
    const east = f === 4;
    const base = H[f],
      x = east ? 20.58 : 19,
      z = f === 1 ? 14 : f === 2 ? 18 : 16;
    const width = east ? 3.36 : 3.12;
    const panels = [-1, 1].map(() =>
      box(0x7a877b, x, base + 1.4, z, east ? 0.14 : width / 2, 2.8, east ? width / 2 : 0.14),
    );
    const collider = new THREE.Box3();
    colliders.push(collider);
    return (fraction: number) => {
      panels.forEach((leaf, i) => {
        leaf.visible = fraction < 0.99;
        const offset = (i === 0 ? -1 : 1) * width * (0.25 + 0.48 * fraction);
        if (east) leaf.position.z = z + offset;
        else leaf.position.x = x + offset;
      });
      if (fraction > 0.98) collider.makeEmpty();
      else
        collider.setFromCenterAndSize(
          new THREE.Vector3(x, base + 1.4, z),
          new THREE.Vector3(east ? 0.15 : width, 2.8, east ? width : 0.15),
        );
    };
  }
  const gates = { 1: gate(1), 2: gate(2), 4: gate(4) };
  const cabSideBlocks = [new THREE.Box3(), new THREE.Box3(), new THREE.Box3()];
  colliders.push(...cabSideBlocks);
  const cabSideLeaves = [
    box(0x7a877b, 19, 1.4, 14, 3.08, 2.8, 0.1, false, cab),
    box(0x7a877b, 19, 1.4, 18, 3.08, 2.8, 0.1, false, cab),
    box(0x7a877b, 20.55, 1.4, 16, 0.1, 2.8, 4, false, cab),
  ];
  const panelFace = label(
    ['LIFT SERVIS', '1 · LOBI | 2 · LAUNDRY | 4 · ATAP'],
    17.56,
    1.8,
    16,
    2.65,
    0.7,
    Math.PI / 2,
  ).mesh;
  scene.remove(panelFace);
  cab.add(panelFace);
  for (const f of floors) {
    const p = f === 1 ? P.hall1 : f === 2 ? P.hall2 : P.hall4;
    box(0xc4ad73, p.x + 0.65, H[f] + 1.4, p.z, 0.2, 0.33, 0.2);
    label(
      ['PANGGIL LIFT', f === 1 ? 'LOBI' : f === 2 ? 'LAUNDRY' : 'TERAS ATAP'],
      p.x + 0.75,
      H[f] + 2.25,
      p.z,
      1.5,
      0.6,
      f === 2 ? 0 : f === 1 ? Math.PI : Math.PI / 2,
    );
  }
  const mirrorCart = new THREE.Group();
  scene.add(mirrorCart);
  props.hotel_mirror_cart28 = mirrorCart;
  const platform = box(0x7d7867, 0, 0.21, 0, 2.3, 0.18, 0.6, false, mirrorCart);
  const platformCollider = new THREE.Box3();
  colliders.push(platformCollider);
  const swivel = new THREE.Group();
  mirrorCart.add(swivel);
  for (const x of [-0.85, 0.85]) {
    box(0x373d39, x, 0.085, 0, 0.18, 0.16, 0.23, false, mirrorCart);
    box(0xa99d7c, x, 0.49, 0, 0.11, 0.55, 0.11, false, mirrorCart);
  }
  // Single planar reflection. The guardian's layer is visible to this camera alone.
  const mirror = new Reflector(new THREE.PlaneGeometry(2.65, 1.82), {
    color: 0xb8d3c7,
    clipBias: 0.003,
    textureWidth: 288,
    textureHeight: 256,
    multisample: 0,
  });
  mirror.camera.layers.enable(1);
  mirror.position.y = 1.64;
  swivel.add(mirror);
  for (const x of [-1.37, 1.37]) box(0xd8c696, x, 1.64, 0, 0.09, 1.97, 0.1, false, swivel);
  for (const y of [0.69, 2.59]) box(0xd8c696, 0, y, 0, 2.82, 0.085, 0.1, false, swivel);
  for (const z of [MIRROR_Z - 0.19, MIRROR_Z + 0.19]) box(0xa79b68, 16.9, second + 0.013, z, 6.3, 0.026, 0.07);
  const indicator = box(0xeaba57, 0, 0.56, 0.28, 0.08, 0.055, 0.52, false, swivel);
  const alignment = box(0xf4d075, MIRROR_RAIL[2] + 0.19, second + 0.035, MIRROR_Z - 0.71, 0.105, 0.048, 0.5);
  alignment.rotation.y = mirrorYaw(1);
  indicator.name = 'Indikator engsel cermin';
  for (const x of MIRROR_RAIL) box(0xe1c65a, x, second + 0.02, MIRROR_Z - 0.56, 0.17, 0.035, 0.6);
  box(0xcfb856, 13.24, second + 0.018, 24.6, 0.65, 0.032, 0.75);
  box(0xdca855, 13.6, second + 0.42, 25, 0.12, 0.84, 0.12);
  box(0xe2c798, 13.61, second + 0.86, 25, 0.42, 0.12, 0.1);
  label(['TUAS PINTU', 'PANTULAN HARUS TERLIHAT'], 12.15, second + 2.3, 25.6, 1.75, 0.57, Math.PI / 2);
  label(['JEJAK AMAN', 'E · UJI PANTULAN'], 20.2, second + 2.4, 25.3, 1.75, 0.65, Math.PI);
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0x96dde0,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.9), glassMat);
  glass.position.set(20.1, second + 1.25, 23.6);
  scene.add(glass);
  const safetyGlass = new THREE.Box3(
    new THREE.Vector3(18, second + 0.2, 23.56),
    new THREE.Vector3(22.2, second + 2.3, 23.64),
  );
  colliders.push(safetyGlass);
  label(['KACA PENGAMAN', 'MASUK DARI SAMPING →'], 22.3, second + 2.48, 23.54, 2.2, 0.54, Math.PI);
  for (const x of [18, 22.2]) box(0x809994, x, second + 1.15, 23.6, 0.08, 2.3, 0.08, true);
  box(0x9eb3a7, 20.1, second + 0.27, 23.6, 4.2, 0.09, 0.09);
  const guardian = new THREE.Group();
  scene.add(guardian);
  props.hotel_guardian_mirror28 = guardian;
  box(0x355143, 0, 0.92, 0, 0.6, 1.6, 0.34, false, guardian);
  const face = box(0xe0d4b8, 0, 1.83, 0, 0.4, 0.46, 0.34, false, guardian);
  face.material = new THREE.MeshStandardMaterial({ color: 0xe0d4b8, emissive: 0x6a6950, emissiveIntensity: 0.7 });
  box(0x26362e, 0, 2.06, 0, 0.48, 0.09, 0.39, false, guardian);
  for (const dx of [-0.1, 0.1]) box(0x453c32, dx, 1.87, 0.179, 0.067, 0.055, 0.024, false, guardian);
  for (const dx of [-0.36, 0.36]) box(0x738471, dx, 0.94, 0.055, 0.15, 1.18, 0.2, false, guardian);
  guardian.traverse((o) => o.layers.set(1));
  const reference = new THREE.Vector3(),
    normal = new THREE.Vector3(),
    reflected = new THREE.Vector3(),
    delta = new THREE.Vector3(),
    via = new THREE.Vector3(),
    local = new THREE.Vector3();
  const blockingRay = new THREE.Ray(),
    hit = new THREE.Vector3();
  function clearPath(from: THREE.Vector3, to: THREE.Vector3): boolean {
    const distance = from.distanceTo(to);
    blockingRay.set(from, delta.copy(to).sub(from).normalize());
    return !colliders.some(
      (b) =>
        b !== safetyGlass &&
        !b.isEmpty() &&
        blockingRay.intersectBox(b, hit) &&
        from.distanceTo(hit) > 0.05 &&
        from.distanceTo(hit) < distance - 0.1,
    );
  }
  function watches(photograph = false): boolean {
    if (!current?.active || !guardian.visible || !insideService(camera.position, 'laundry')) return false;
    camera.updateMatrixWorld(true);
    mirrorCart.updateMatrixWorld(true);
    mirror.getWorldPosition(reference);
    normal.set(0, 0, 1).transformDirection(mirror.matrixWorld);
    if (delta.copy(camera.position).sub(reference).dot(normal) <= 0) return false;
    const head = new THREE.Vector3(guardian.position.x, second + 1.83, guardian.position.z);
    reflected.copy(head).addScaledVector(normal, -2 * delta.copy(head).sub(reference).dot(normal));
    delta.copy(reflected).sub(camera.position);
    const t = normal.dot(via.copy(reference).sub(camera.position)) / normal.dot(delta);
    if (!(t > 0 && t < 1)) return false;
    via.copy(camera.position).addScaledVector(delta, t);
    mirror.worldToLocal(local.copy(via));
    if (Math.abs(local.x) > 1.31 || Math.abs(local.y) > 0.9) return false;
    local.copy(via).project(camera);
    const frame = photograph ? 0.68 : 0.96;
    return (
      Math.abs(local.x) <= frame &&
      Math.abs(local.y) <= frame &&
      local.z >= -1 &&
      local.z <= 1 &&
      clearPath(camera.position, via) &&
      clearPath(via, head)
    );
  }
  type Item = { item: Interactable; pos: () => ServicePoint; cmd: ServiceCommand | null; floor: ServiceFloor };
  const items: Item[] = [];
  let current: HotelState | null = null,
    player: ServicePoint = P.hall1,
    active = false;
  const register = (
    id: string,
    title: string,
    point: ServicePoint | (() => ServicePoint),
    floor: ServiceFloor,
    cmd: ServiceCommand | null,
    radius = 1.7,
  ) => {
    const pos = typeof point === 'function' ? point : () => point;
    const p = pos();
    const item: Interactable = {
      id: 'hotel_service_' + id,
      label: title,
      hint: 'E / Interaksi',
      position: new THREE.Vector3(p.x, H[floor] + 1.35, p.z),
      radius,
      enabled: false,
      onInteract: () => (cmd ? action(cmd) : panel()),
    };
    interactables.push(item);
    items.push({ item, pos, cmd, floor });
  };
  for (const f of floors)
    register(
      'hall' + f,
      'Panggil Lift Servis · ' + (f === 1 ? 'Lobi' : f === 2 ? 'Laundry' : 'Atap'),
      P[('hall' + f) as 'hall1' | 'hall2' | 'hall4'],
      f,
      { kind: 'service', action: 'call', floor: f },
      1.45,
    );
  register('panel', 'Panel Kabin · Pilih Lantai', P.lift, 1, null, 2);
  const mk = (
    a: ServiceCommand['action'],
    title: string,
    p: ServicePoint | (() => ServicePoint),
    f: ServiceFloor = 2,
    r = 1.7,
  ) => register(a, title, p, f, { kind: 'service', action: a }, r);
  mk('witness', 'Sapa Petugas Laundry', P.witness);
  mk('demo', 'Jejak Aman · Amati Penjaga', P.demo, 2, 1.45);
  const cartPoint = () => ({ x: mirrorCart.position.x, z: MIRROR_Z - 0.92 });
  mk('push', 'Dorong Troli → Ruang Mesin', cartPoint);
  mk('pull', 'Tarik Troli → Laundry', cartPoint);
  mk('turn', 'Putar Cermin · 15°', cartPoint);
  mk('release', 'Tarik Tuas Pintu Mesin', P.release, 2, 1.55);
  mk('machine', 'Motor D-2 · Beri Daya ke Atap', P.machine);
  mk('laundryLatch', 'Buka Kait Tangga Lobi', P.laundryLatch);
  mk('roofNote', 'Buku Antena · Panggilan 05.12', P.roofNote, 4);
  mk('roofLatch', 'Lepas Gerendel Tangga Peron', P.roofLatch, 4);
  const inCab = () => player.x > 17.95 && player.x < 20.1 && player.z > 14.56 && player.z < 17.46;
  const locationFloor = (p: ServicePoint): ServiceFloor | 3 => {
    if (insideService(p, 'lift') && p.z > 13.99 && p.z < 18.01 && p.x < 20.58) {
      const y = current?.service.lift.height ?? 0;
      return y < 1.65 ? 1 : y < 5.4 ? 2 : 4;
    }
    if (
      insideService(p, 'machine') ||
      insideService(p, 'laundry') ||
      (insideService(p, 'laundryRamp') && p.z > 17.5)
    )
      return 2;
    if (
      insideService(p, 'roof') ||
      insideService(p, 'roofWalk') ||
      insideService(p, 'roofLanding') ||
      (insideService(p, 'roofRamp') && p.z > 18.5)
    )
      return 4;
    return p.z < 0 ? 3 : 1;
  };
  function sync(s: HotelState | null, p: ServicePoint, live: boolean) {
    const changed = s !== current;
    current = s;
    player = p;
    active = !!s?.active && live;
    const v = s?.service;
    const l = v?.lift ?? { height: 0, door: 1, targetFloor: 1, phase: 'open' };
    cab.position.y = l.height;
    cabinWall.setFromCenterAndSize(new THREE.Vector3(17.48, l.height + 1.42, 16), new THREE.Vector3(0.1, 2.84, 4));
    floors.forEach((f, i) => {
      const same = Math.abs(H[f] - l.height) < 0.001,
        open = same ? l.door : 0;
      gates[f](open);
      const leaf = cabSideLeaves[i];
      leaf.visible = !same;
      if (same) cabSideBlocks[i].makeEmpty();
      else
        cabSideBlocks[i].setFromCenterAndSize(
          new THREE.Vector3(leaf.position.x, l.height + 1.4, leaf.position.z),
          leaf.scale,
        );
    });
    machineDoor(v?.machineOpen ?? false);
    backLatch(v?.laundryLatch ?? false);
    fireLatch(v?.roofLatch ?? false);
    guardian.visible = !!v && v.demo !== 'new' && !v.machineOpen;
    const g = guardianPoint(v?.advance ?? 0);
    guardian.position.set(g.x, second, g.z);
    guardian.rotation.y = Math.atan2(16.9 - g.x, MIRROR_Z - g.z);
    if (changed || !s) {
      mirrorCart.position.set(MIRROR_RAIL[v?.rail ?? 0], second, MIRROR_Z);
      swivel.rotation.y = mirrorYaw(v?.rotation ?? 0);
    }
    platformCollider.setFromCenterAndSize(platform.position.clone().add(mirrorCart.position), platform.scale);
    mirror.visible = !!s?.active && insideService(p, 'laundry');
    const subject =
      s?.baggageOutcome === 'rini'
        ? 'RINI'
        : s?.baggageOutcome === 'clerk'
          ? 'PETUGAS PENITIPAN'
          : 'PETUGAS LAUNDRY';
    if (witnessBadge.mesh.userData.subject !== subject) {
      witnessBadge.mesh.userData.subject = subject;
      witnessBadge.draw([subject, 'E · KESAKSIAN SHIFT']);
      uniform.material = uniformMaterials[s?.baggageOutcome ?? 'neutral'];
    }
    powerLamp.visible = !!v?.motor;
    for (const e of items) {
      const pt = e.pos();
      e.item.position.set(pt.x, (e.cmd ? H[e.floor] : l.height) + 1.35, pt.z);
      e.item.enabled = active && (e.cmd ? locationFloor(p) === e.floor : inCab() && l.phase === 'open');
      if (e.cmd?.action === 'call') e.item.enabled = e.item.enabled && !inCab();
      if (e.cmd?.action === 'push' || e.cmd?.action === 'pull' || e.cmd?.action === 'turn')
        e.item.enabled =
          e.item.enabled &&
          v?.demo === 'done' &&
          !v.machineOpen &&
          Math.abs(mirrorCart.position.x - MIRROR_RAIL[v.rail]) < 0.02 &&
          Math.abs(swivel.rotation.y - mirrorYaw(v.rotation)) < 0.015 &&
          (e.cmd.action !== 'push' || v.rail < 2) &&
          (e.cmd.action !== 'pull' || v.rail > 0);
    }
  }
  function can(c: ServiceCommand): boolean {
    if (c.action === 'ride') return !!current && inCab() && current.service.lift.phase === 'open';
    const entry = items.find((i) => i.cmd?.action === c.action && (c.action !== 'call' || c.floor === i.floor));
    if (!entry || !active || !entry.item.enabled) return false;
    const pt = entry.pos();
    return Math.hypot(player.x - pt.x, player.z - pt.z) <= entry.item.radius + 0.25;
  }
  function tick(s: HotelState, dt: number, p: ServicePoint): HotelEffect | null {
    const travel = MIRROR_RAIL[s.service.rail] - mirrorCart.position.x;
    mirrorCart.position.x += Math.sign(travel) * Math.min(Math.abs(travel), dt * 4.6);
    const angle = mirrorYaw(s.service.rotation) - swivel.rotation.y;
    swivel.rotation.y += Math.sign(angle) * Math.min(Math.abs(angle), dt * 1.9);
    if (insideService(p, 'machine')) s.service.visited.machine = true;
    if (insideService(p, 'laundry')) s.service.visited.laundry = true;
    if (insideService(p, 'roof')) s.service.visited.roof = true;
    const demoSafe = insideService(p, 'laundry') && p.x >= 17.7 && p.z >= 23.68;
    return tickService(s, dt, watches(), demoSafe, insideService(p, 'laundry') && p.x < 17.7);
  }
  return {
    sync,
    can,
    tick,
    watches,
    locationFloor,
    setBatterySaver:(enabled:boolean)=>mirror.getRenderTarget().setSize(enabled?144:288,enabled?128:256),
    aimMirror: () => aim({ x: mirrorCart.position.x, z: MIRROR_Z }),
    inCab,
    props,
  };
}
