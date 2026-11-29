import * as THREE from 'three';
import type { HotelState, HotelEffect } from './hotel-case';
import type { Interactable } from './types';
import { tickVent, type VentAction, type VentCommand } from './hotel-vent-case';
import {
  VENT_AREAS as A,
  VENT_POINTS as P,
  VENT_DEPTH as D,
  ESCORT_PATH,
  ESCORT_END,
  pathAt,
  airflowPoint,
  escortLead,
  ventHeight,
  ventInside,
  type VentPoint,
} from './hotel-vent-layout';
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
  lines: string[],
  x: number,
  y: number,
  z: number,
  w?: number,
  h?: number,
  yaw?: number,
) => { mesh: THREE.Mesh; draw: (lines: string[]) => void };
interface VentTools {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  colliders: THREE.Box3[];
  interactables: Interactable[];
  props: Record<string, THREE.Object3D>;
  box: Box;
  label: Label;
  action: (c: VentCommand) => void;
}
export function buildVentWing({ scene, camera, colliders, interactables, props, box, label, action }: VentTools) {
  const floor = (key: keyof typeof A, h: number, color: number) => {
    const a = A[key];
    box(color, (a.minX + a.maxX) / 2, h - 0.08, (a.minZ + a.maxZ) / 2, a.maxX - a.minX, 0.16, a.maxZ - a.minZ);
  };
  floor('fan', D, 0x657873);
  floor('corridor', D, 0x586963);
  floor('post', D, 0x717366);
  floor('escapeThroat', D, 0x6d7868);
  floor('escapeHall', D, 0x667161);
  floor('peronLink', 0, 0x465e59);
  function stairs(x: number, w: number, z0: number, z1: number, h0: number, h1: number) {
    const angle = -Math.atan2(h1 - h0, z1 - z0),
      length = Math.hypot(z1 - z0, h1 - h0);
    const ramp = box(0x7c8071, x, (h0 + h1) / 2 - 0.07, (z0 + z1) / 2, w, 0.14, length);
    ramp.rotation.x = angle;
    for (let z = z0 + 0.35; z < z1; z += 0.72) {
      const y = h0 + ((h1 - h0) * (z - z0)) / (z1 - z0);
      box(0xc7ba7b, x, y + 0.011, z, w, 0.022, 0.075);
    }
    for (const dx of [-w / 2, w / 2]) {
      const rail = box(0xb9ae81, x + dx, (h0 + h1) / 2 + 0.97, (z0 + z1) / 2, 0.085, 0.085, length);
      rail.rotation.x = angle;
      for (let z = z0; z <= z1; z += 2.7) {
        box(0x8d8870, x + dx, h0 + ((h1 - h0) * (z - z0)) / (z1 - z0) + 0.48, z, 0.075, 0.96, 0.075);
      }
    }
  }
  stairs(18.3, 3.6, 29, 40, 3.3, D);
  stairs(51.35, 3.3, 12, 49, 0, D);
  const wallX = (x: number, a: number, b: number) => box(0x4e665b, x, D + 1.5, (a + b) / 2, 0.16, 3, b - a, true);
  const wallZ = (z: number, a: number, b: number) => box(0x50685e, (a + b) / 2, D + 1.5, z, b - a, 3, 0.16, true);
  wallX(12, 40, 48);
  wallX(49, 40, 48);
  wallZ(40, 12, 16.5);
  wallZ(40, 20.1, 49);
  wallZ(48, 12, 30.9);
  wallZ(48, 34.1, 49);
  wallX(42, 40, 42.85);
  wallX(42, 45.35, 45.88);
  wallX(42, 46.62, 48);
  // Inspection aperture in wall behind the door, above waist level.
  box(0x485a4d, 42, D + 0.59, 46.25, 0.2, 1.18, 0.75, true);
  box(0x485a4d, 42, D + 2.51, 46.25, 0.2, 0.98, 0.75, true);

  for (const y of [1.26, 1.99]) box(0x7b8376, 41.45, D + y, 46.25, 1.25, 0.085, 0.9);
  for (const z of [45.86, 46.64]) box(0x7b8376, 41.45, D + 1.63, z, 1.25, 0.78, 0.06);
  // A ceiling with low beams and pipes distinguishes the underground rooms.
  for (const [x, z, w, d] of [
    [30.5, 44, 37, 8],
    [42, 50.9, 21, 3.8],
  ]) {
    box(0x3b4a40, x, D + 3.25, z, w, 0.17, d);
  }
  for (const z of [40.5, 47.7]) for (const y of [2.42, 2.76]) box(0x7e7160, 29.6, D + y, z, 34, 0.13, 0.16);
  for (const x of [15.5, 22, 28.5, 34.5, 40, 46]) {
    box(0xb5c2a6, x, D + 2.95, 43.7, 0.78, 0.12, 0.32);
  }
  const fanRoot = new THREE.Group();
  fanRoot.position.set(12.3, D + 1.62, 42.2);
  fanRoot.rotation.y = Math.PI / 2;
  scene.add(fanRoot);
  const fanBlade = new THREE.Group();
  fanRoot.add(fanBlade);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    fanBlade.add(arm);
    box(0xaba58d, 0.04, 0.52, 0, 0.32, 0.92, 0.1, false, arm);
  }
  for (let i = 0; i < 9; i++) box(0x53635a, -0.98 + i * 0.24, 0, 0.09, 0.035, 1.98, 0.05, false, fanRoot);
  // The fence leaves sightlines across the safe demonstration.
  const fixedFence = new THREE.Box3(new THREE.Vector3(23.92, D, 40), new THREE.Vector3(24.08, D + 2.85, 43.0));
  const farFence = new THREE.Box3(new THREE.Vector3(23.92, D, 45.3), new THREE.Vector3(24.08, D + 2.85, 48));
  colliders.push(fixedFence, farFence);
  for (const [from, to] of [
    [40, 43],
    [45.3, 48],
  ]) {
    for (let z = from; z <= to; z += 0.36) box(0x91a193, 24, D + 1.35, z, 0.07, 2.7, 0.05);
    for (const y of [0.28, 1.35, 2.6]) box(0x91a193, 24, D + y, (from + to) / 2, 0.07, 0.047, to - from);
  }
  const gate = new THREE.Group();
  gate.position.set(24, D, 43);
  scene.add(gate);
  for (let z = 0; z <= 2.3; z += 0.32) box(0xc7aa68, 0, 1.3, z, 0.07, 2.6, 0.06, false, gate);
  box(0xd9bb75, 0, 1.4, 1.15, 0.07, 0.08, 2.3, false, gate);
  const gateBlock = new THREE.Box3();
  colliders.push(gateBlock);
  const postDoor = box(0x747a65, 42, D + 1.42, 44.1, 0.18, 2.84, 2.5);
  const postBlock = new THREE.Box3();
  colliders.push(postBlock);
  const exitDoor = box(0x8e8664, 32.5, D + 1.38, 48, 3.2, 2.76, 0.15);
  const exitBlock = new THREE.Box3();
  colliders.push(exitBlock);
  const latch = box(0xf6bd39, 42.25, D + 1.58, 44.52, 0.13, 0.27, 0.58);
  const latchBase = box(0x574f40, 42.19, D + 1.56, 44.52, 0.12, 0.52, 0.78);
  props.hotel_vent_latch29 = latch;
  // This suspended cable can be followed from the lens' initial east-facing view.
  // Its arc turns left with the camera until it reaches the inside latch.
  const cablePoints: THREE.Vector3[] = [];
  for (let angle = 0; angle <= 105; angle += 5) {
    const radians = angle * Math.PI / 180;
    cablePoints.push(new THREE.Vector3(42.88 + 1.62 * Math.cos(radians), D + 1.88, 46.25 - 1.62 * Math.sin(radians)));
  }
  cablePoints.push(new THREE.Vector3(42.35, D + 1.88, 44.52), new THREE.Vector3(42.35, D + 1.75, 44.52));
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePoints), 88, 0.029, 6, false),
    new THREE.MeshBasicMaterial({ color: 0xf5ca42 }),
  );
  cable.name = 'hotel_inspection_cable30';
  props.hotel_inspection_cable30 = cable;
  scene.add(cable);
  // Black rings and spaced brackets make the line read as a cable rather than a hint overlay.
  for (const degrees of [0, 30, 60, 90]) {
    const angle = degrees * Math.PI / 180;
    const x = 42.88 + 1.62 * Math.cos(angle), z = 46.25 - 1.62 * Math.sin(angle);
    box(0x625f48, x, D + 2.32, z, 0.045, 0.82, 0.045);
    box(0x3a4438, x, D + 1.88, z, 0.078, 0.073, 0.073);
  }
  box(0xcdab48, 41.82, D + 1.05, 44.07, 0.06, 0.96, 0.08);
  label(['B1 · RUANG KIPAS', 'TANGGA TEKNISI ↓'], 18.2, 5.6, 28.8, 3.2, 0.81, Math.PI);
  label(['KAMERA TONGKAT', 'ALAT INSPEKSI'], 13, D + 2.1, 44.2, 2.15, 0.65, Math.PI / 2);
  label(['GARIS AMAN · E', 'AMATI KISI DI BALIK PAGAR'], 21.65, D + 2.53, 42.9, 2.7, 0.66, Math.PI / 2);
  label(['POS TEKNISI', 'KAMERA → LUBANG KISI'], 41.5, D + 2.45, 45.55, 2.55, 0.65, -Math.PI / 2);
  label(['← KELUAR PERON', 'JALUR EVAKUASI'], 32.5, D + 2.4, 47.78, 2.8, 0.66, Math.PI);
  label(['LAPORAN TEKNISI', 'PANEL LAMPU LOBI'], 10.2, 2.2, 7.62, 2.1, 0.55);
  box(0x586c60, 13.22, D + 0.86, 44.2, 0.75, 1.72, 1.42, true);
  const stowedRod = box(0xccb977, 13.68, D + 1.15, 44.2, 0.08, 0.08, 1.12);
  const panelMeshes = [0, 1].map((i) => {
    const control = i === 0 ? P.panelA : P.panelB;
    const x = control.x + 0.82;
    box(0xb5a779, x, D + 0.032, 46.56, 0.13, 0.05, 2.4);
    const g = new THREE.Group();
    scene.add(g);
    box(0xb18e57, 0, 1.03, 0, 0.16, 1.69, 1.13, false, g);
    box(0xd3b974, 0, 0.35, 0, 0.4, 0.16, 1.25, false, g);
    for (const z of [-0.45, 0.45]) box(0x34453c, 0, 0.17, z, 0.23, 0.32, 0.22, false, g);
    box(0xd9be71, -0.29, 1.11, 0, 0.6, 0.1, 0.11, false, g);
    g.position.set(x, D, 45.9);
    label(
      ['SEKAT ' + (i === 0 ? 'A' : 'B'), 'GESER · SALURAN BIRU'],
      control.x,
      D + 1.96,
      control.z + 0.45,
      1.75,
      0.55,
      Math.PI,
    );
    const b = new THREE.Box3();
    colliders.push(b);
    return { g, x, b };
  });
  const lanes = [0, 1].map((i) => {
    const x = i === 0 ? 27.2 : 36.6;
    for (const z of [41.25, 44.3]) {
      box(z < 42 ? 0x7295a3 : 0xc6ad64, x, D + 0.008, z, 6.3, 0.016, 0.12);
    }
    const ribbon = new THREE.Group();
    ribbon.position.set(x - 0.65, D + 2.42, 43.0);
    scene.add(ribbon);
    box(0xb9ab80, x - 0.65, D + 2.46, 43.0, 0.12, 0.12, 0.31);
    box(0xf1ce69, 0, -0.50, 0, 0.055, 1.0, 0.26, false, ribbon);
    box(0xed7850, 0, -1.04, 0, 0.055, 0.1, 0.26, false, ribbon);
    return ribbon;
  });
  const dustGeometry = new THREE.BufferGeometry();
  const particles = new Float32Array(90 * 3);
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(particles, 3));
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({ color: 0xcac7a0, size: 0.076, transparent: true, opacity: 0.86 }),
  );
  dust.frustumCulled = false;
  scene.add(dust);
  function person(name: string, color: number) {
    const g = new THREE.Group();
    g.name = name;
    props[name] = g;
    scene.add(g);
    box(color, 0, 1.03, 0, 0.57, 1, 0.35, false, g);
    box(0xc6bca1, 0, 1.75, 0, 0.37, 0.4, 0.32, false, g);
    for (const side of [-1, 1]) {
      box(0x414b42, side * 0.15, 0.38, 0, 0.24, 0.76, 0.28, false, g);
      box(color, side * 0.37, 0.97, 0.03, 0.14, 0.82, 0.16, false, g);
    }
    return g;
  }
  const ghost = person('hotel_penunggu_kisi29', 0x6c8179);
  box(0x39483e, 0, 1.97, 0, 0.46, 0.12, 0.38, false, ghost);
  for (const x of [-0.09, 0.09]) box(0x2b342f, x, 1.81, 0.173, 0.055, 0.04, 0.03, false, ghost);
  const tech = person('hotel_technician29', 0xca8b47);
  box(0xd0aa56, 0, 1.98, 0, 0.44, 0.13, 0.39, false, tech);
  box(0xe0d48b, 0, 1.15, 0.187, 0.57, 0.08, 0.024, false, tech);
  const glove = box(0xdfbd77, 26, D + 0.12, 44.25, 0.33, 0.12, 0.28);
  const gloveThumb = box(0xdfbd77, 0, 0, 0, 0.14, 0.1, 0.12);
  glove.add(gloveThumb);
  gloveThumb.position.set(0.57, 0.05, 0.35);
  const note = box(0xe1d9ab, 10.05, 1.21, 7.94, 0.7, 0.62, 0.06);
  const restoredLight = new THREE.PointLight(0xffdda0, 0, 18, 1.65);
  restoredLight.position.set(10, 2.7, 10);
  scene.add(restoredLight);
  const fixtures = [6, 10, 14].map((x) => {
    const bulb = box(0xf2dba5, x, 2.88, 8.85, 0.72, 0.13, 0.33);
    bulb.material = new THREE.MeshBasicMaterial({ color: 0xffdf96 });
    return bulb;
  });
  const lampPanel = box(0x626f5d, 10.05, 1.15, 7.83, 0.95, 1.15, 0.18);
  const rodCam = new THREE.PerspectiveCamera(62, 1, 0.045, 80);
  let state: HotelState | null = null,
    player: VentPoint = P.demo,
    live = false;
  let escortWasStopped = false;
  const items: { a: VentAction; item: Interactable }[] = [];
  function target(a: VentAction, title: string, p: VentPoint, radius = 1.8) {
    const item: Interactable = {
      id: 'hotel_vent_' + a,
      label: title,
      hint: 'E / Interaksi',
      enabled: false,
      position: new THREE.Vector3(p.x, (ventHeight(p) ?? 0) + 1.4, p.z),
      radius,
      onInteract: () => action({ kind: 'vent', action: a }),
    };
    interactables.push(item);
    items.push({ a, item });
  }
  target('cabinet', 'Ambil Kamera Tongkat', P.cabinet);
  target('demo', 'Amati Hembusan dari Pagar Aman', P.demo);
  target('panelA', 'Geser Sekat A · Jalur Kipas', P.panelA);
  target('panelB', 'Geser Sekat B · Jalur Pos', P.panelB);
  target('scope', 'Masukkan Kamera ke Kisi Pos', P.scope, 1.5);
  target('release', 'Tarik Tali Gerendel Pos', P.release, 1.55);
  target('tech', 'Bicara dengan Teknisi', P.tech);
  target('note', 'Baca Laporan Teknik · Penerangan Lobi', P.note, 1.4);
  const lensDir = new THREE.Vector3(),
    spot = new THREE.Vector3(),
    ray = new THREE.Raycaster();
  function probeCamera() {
    const c = state?.vent.probe;
    if (!c) return camera;
    rodCam.aspect = camera.aspect;
    rodCam.updateProjectionMatrix();
    rodCam.position.set(c.extended ? 42.88 : 41.22, D + 1.6, 46.25);
    rodCam.rotation.set((c.pitch * Math.PI) / 18, -Math.PI / 2 + (c.yaw * Math.PI) / 12, 0, 'YXZ');
    rodCam.updateMatrixWorld(true);
    return rodCam;
  }
  function framedLatch() {
    const c = probeCamera();
    if (!state?.vent.probe.extended) return false;
    const projected = latch.getWorldPosition(spot).project(c);
    // The 15° detents must remain usable on narrow portrait screens too.
    const horizontal = Math.abs(projected.x) * Math.min(1, c.aspect);
    if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > .95 || horizontal > 0.31 || Math.abs(projected.y) > 0.25)
      return false;
    // Ray to the latch must leave the duct and really hit the hardware first.
    scene.updateMatrixWorld(true);
    const point = latch.getWorldPosition(spot);
    ray.set(c.position, lensDir.copy(point).sub(c.position).normalize());
    ray.far = c.position.distanceTo(point) + 0.4;
    const hits = ray.intersectObjects([latch, latchBase, postDoor], false).filter((h) => h.object.visible);
    return hits[0]?.object === latch;
  }
  function ghostPhoto() {
    if (!ghost.visible || !state?.active) return false;
    camera.updateMatrixWorld(true);
    const head = ghost.position.clone().add(new THREE.Vector3(0, 1.77, 0));
    const projected = head.clone().project(camera);
    if (
      Math.abs(projected.x) > 0.68 ||
      Math.abs(projected.y) > 0.68 ||
      projected.z < -1 ||
      projected.z > 1 ||
      head.distanceTo(camera.position) > 18
    )
      return false;
    scene.updateMatrixWorld(true);
    ray.set(camera.position, lensDir.copy(head).sub(camera.position).normalize());
    ray.far = camera.position.distanceTo(head) + 0.3;
    const hit = ray
      .intersectObjects(
        scene.children.filter((n) => n.visible && n !== dust),
        true,
      )
      .find((h) => h.object.visible && h.object instanceof THREE.Mesh);
    return hit?.object.parent === ghost;
  }
  function dynamicDoor(leaf: THREE.Mesh, block: THREE.Box3, open: boolean) {
    leaf.visible = !open;
    if (open) block.makeEmpty();
    else block.setFromCenterAndSize(leaf.position, leaf.scale);
  }
  function sync(s: HotelState | null, p: VentPoint, active: boolean) {
    const changed = s !== state;
    if (changed) escortWasStopped = false;
    state = s;
    player = p;
    live = active;
    const v = s?.vent;
    const clock = v?.flow.clock ?? 0;
    gate.rotation.y = v?.demo === 'done' ? -Math.PI / 2 : 0;
    if (v?.demo === 'done') gateBlock.makeEmpty();
    else gateBlock.set(new THREE.Vector3(23.9, D, 43), new THREE.Vector3(24.1, D + 2.8, 45.3));
    dynamicDoor(postDoor, postBlock, v?.postOpen ?? false);
    dynamicDoor(exitDoor, exitBlock, v?.technician === 'following' || v?.restored === true);
    stowedRod.visible = !v?.rod;
    note.visible = !!v?.restored;
    lampPanel.visible = true;
    restoredLight.intensity = v?.restored ? 38 : 0;
    fixtures.forEach((f) => (f.visible = !!v?.restored));
    panelMeshes.forEach(({ g, x, b }, i) => {
      const diverted = i === 0 ? v?.panels.a : v?.panels.b;
      if (changed || !s) g.position.set(x, D, diverted ? 47.2 : 45.9);
      g.rotation.y = -0.46 + (0.94 * (g.position.z - 45.9)) / 1.3;
      b.setFromCenterAndSize(new THREE.Vector3(x, D + 0.95, g.position.z), new THREE.Vector3(0.56, 1.9, 1.13));
    });
    const gpos = airflowPoint(Math.min(1, Math.max(0, (clock - 2.5) / 5.3)), !!v?.flow.a, !!v?.flow.b);
    ghost.visible = !!v && v.demo !== 'new' && clock >= 2.5 && clock < 7.8 && !v.restored;
    ghost.position.set(gpos.x, D, gpos.z);
    ghost.rotation.y = -Math.PI / 2;
    glove.position.set(25.2 + Math.min(1, Math.max(0, (clock - 2.2) / 2.2)) * 4.5, D + 0.14, gpos.z - 0.14);
    const activeAir = !!v && v.demo !== 'new' && !v.restored;
    lanes.forEach((ribbon, i) => {
      const diverted = i === 0 ? v?.flow.a : v?.flow.b;
      const alert = clock < 2.5 ? clock / 2.5 : clock < 7.8 ? 1 : Math.max(0, (9 - clock) / 1.2);
      const bend = alert * (1.04 + Math.sin(clock * 8 + i) * 0.09);
      ribbon.rotation.x = activeAir ? bend * (diverted ? 1 : -1) : 0.045;
    });
    dust.visible = activeAir && !!ventLocationNear(p);
    if (dust.visible) {
      for (let i = 0; i < 90; i++) {
        const t = (clock * (clock < 2.5 ? 0.055 : 0.14) + i / 90) % 1;
        const pt = airflowPoint(t, !!v?.flow.a, !!v?.flow.b);
        particles[i * 3] = pt.x;
        particles[i * 3 + 1] = D + 0.35 + (i % 7) * 0.17;
        particles[i * 3 + 2] = pt.z + Math.sin(i * 4.1 + clock) * 0.23;
      }
      dustGeometry.attributes.position.needsUpdate = true;
    }
    const td = v?.escortDistance ?? 0,
      lead = pathAt(ESCORT_PATH, td);
    tech.position.set(lead.x, ventHeight(lead) ?? 0, lead.z);
    if (v?.technician === 'following') {
      const next = pathAt(ESCORT_PATH, Math.min(td + 0.15, ESCORT_END));
      tech.rotation.y = Math.atan2(next.x - lead.x, next.z - lead.z);
    } else tech.rotation.y = -Math.PI / 2;
    for (const { a, item } of items) {
      item.enabled = active && !!s?.active;
      if (a === 'note') item.enabled = item.enabled && !!v?.restored;
      if (a === 'tech') item.enabled = item.enabled && v?.technician === 'trapped';
      if (a === 'demo') item.enabled = item.enabled && v?.demo !== 'done';
      if (a === 'cabinet') item.enabled = item.enabled && !v?.rod;
      if (a === 'panelA' || a === 'panelB') item.enabled = item.enabled && !v?.postOpen;
      if (a === 'release' || a === 'scope') item.enabled = item.enabled && !v?.postOpen;
    }
  }
  function can(a: VentAction, probeOpen: boolean) {
    if (['up', 'down', 'left', 'right', 'extend', 'inspect'].includes(a))
      return probeOpen && Math.hypot(player.x - P.scope.x, player.z - P.scope.z) <= 1.9;
    const found = items.find((i) => i.a === a);
    return !!(
      found &&
      live &&
      found.item.enabled &&
      Math.hypot(found.item.position.x - player.x, found.item.position.z - player.z) <= found.item.radius + 0.2
    );
  }
  function tick(s: HotelState, dt: number, p: VentPoint): HotelEffect | null {
    panelMeshes.forEach(({ g }, i) => {
      const distance = ((i === 0 ? s.vent.panels.a : s.vent.panels.b) ? 47.2 : 45.9) - g.position.z;
      g.position.z += Math.sign(distance) * Math.min(Math.abs(distance), dt * 2.6);
    });
    if (ventLocationNear(p)) fanBlade.rotation.z += dt * 2.2;
    const effect = tickVent(s, dt, p);
    if (effect) return effect;
    const waiting = escortStopped(s, p);
    const justStopped = waiting && !escortWasStopped;
    escortWasStopped = waiting;
    if (justStopped) {
      const point = pathAt(ESCORT_PATH, s.vent.escortDistance);
      return {
        ok: true,
        message: 'Teknisi: “Tunggu, saya tertinggal.” Ikuti penunjuk kecil untuk menemuinya kembali.',
        cue: 'step',
        cuePosition: {x:point.x, y:(ventHeight(point) ?? 0) + 1.4, z:point.z},
      };
    }
    return null;
  }
  function escortStopped(s: HotelState, p: VentPoint) {
    if (s.vent.technician !== 'following' || s.vent.restored) return false;
    const point = pathAt(ESCORT_PATH, s.vent.escortDistance);
    return Math.hypot(point.x - p.x, point.z - p.z) > 8 || escortLead(p) === null;
  }
  function escortHint(): {x:number;y:number;angle:number;distance:number}|null {
    if (!live || !state || !escortStopped(state, player)) return null;
    const point = pathAt(ESCORT_PATH, state.vent.escortDistance);
    camera.updateMatrixWorld(true);
    const relative = new THREE.Vector3(point.x, (ventHeight(point) ?? 0) + 1.45, point.z).applyMatrix4(camera.matrixWorldInverse);
    // Camera-space directions remain stable for targets behind the player.
    // A target directly behind points down, asking the player to turn around.
    let dx = relative.x / Math.max(.1, camera.aspect), dy = relative.z;
    if (Math.hypot(dx, dy) < .01) dy = -.7;
    const length = Math.hypot(dx, dy);
    dx /= length; dy /= length;
    const edge = Math.min(.36 / Math.max(.001, Math.abs(dx)), .23 / Math.max(.001, Math.abs(dy)));
    return {x:.5 + dx * edge, y:.5 + dy * edge, angle:Math.atan2(dy, dx), distance:Math.round(Math.hypot(point.x - player.x, point.z - player.z))};
  }
  function ventLocationNear(p: VentPoint) {
    return ventInside(p, 'fan') || ventInside(p, 'corridor') || ventInside(p, 'post');
  }
  return { sync, can, tick, probeCamera, framedLatch, ghostPhoto, escortHint };
}
