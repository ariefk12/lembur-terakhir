import * as THREE from 'three';
import type { HotelEffect, HotelState } from './hotel-case';
import type { Interactable } from './types';
import { tickPlatform, platformHumanPoint, platformActorPoint, platformCratePoint, type PlatformAction, type PlatformCommand } from './hotel-platform-case';
import * as L from './hotel-platform-layout';

type Point = { x: number; z: number };
type Box = (color: number, x: number, y: number, z: number, width: number, height: number, depth: number, solid?: boolean, parent?: THREE.Object3D) => THREE.Mesh;
type Label = (lines: string[], x: number, y: number, z: number, width?: number, height?: number, yaw?: number) => { mesh: THREE.Mesh; draw: (lines: string[]) => void };
interface Tools {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  colliders: THREE.Box3[];
  interactables: Interactable[];
  props: Record<string, THREE.Object3D>;
  box: Box;
  label: Label;
  action: (command: PlatformCommand) => void;
}

/** One physical inspection lane. The player remains inside the safe post while the queue approaches. */
export function buildPlatformWing({ scene, camera, colliders, interactables, props, box, label, action }: Tools) {
  const name = (object: THREE.Object3D, id: string) => { object.name = id; props[id] = object; return object; };
  const wx = (x: number, z0: number, z1: number, color = 0x596c64) => box(color, x, 1.55, (z0 + z1) / 2, .16, 3.1, z1 - z0, true);
  const wz = (z: number, x0: number, x1: number, color = 0x596c64) => box(color, (x0 + x1) / 2, 1.55, z, x1 - x0, 3.1, .16, true);
  const fenceX = (x: number, z0: number, z1: number) => {
    colliders.push(new THREE.Box3(new THREE.Vector3(x - .06, 0, z0), new THREE.Vector3(x + .06, 2.25, z1)));
    for (let z = z0; z <= z1; z += .4) box(0x7c8d82, x, 1.1, z, .065, 2.2, .065);
    for (const y of [.35, 1.1, 2.15]) box(0xa0a48a, x, y, (z0 + z1) / 2, .08, .06, z1 - z0);
  };
  const fenceZ = (z: number, x0: number, x1: number) => {
    colliders.push(new THREE.Box3(new THREE.Vector3(x0, 0, z - .06), new THREE.Vector3(x1, 2.25, z + .06)));
    for (let x = x0; x <= x1; x += .4) box(0x7c8d82, x, 1.1, z, .065, 2.2, .065);
    for (const y of [.35, 1.1, 2.15]) box(0xa0a48a, (x0 + x1) / 2, y, z, x1 - x0, .06, .08);
  };

  // New ground-level footprint deliberately stays north of the existing hotel ramp and B1 exit.
  for (const { minX: x0, maxX: x1, minZ: z0, maxZ: z1 } of Object.values(L.PLATFORM_AREAS)) box(0x596b63, (x0 + x1) / 2, -.08, (z0 + z1) / 2, x1 - x0, .16, z1 - z0);
  box(0x374f4b, 38.5, -.03, 0, 8, .02, 2.6);
  for (let x = 30; x < 42; x += .8) box(0xe0c579, x, .012, 1.35, .5, .025, .18);
  for (let z = 2; z < 10; z += .8) box(0xb4be9a, 30.5, .012, z, .18, .025, .5);
  // Both post entrances are full-height openings; the north wall leads to the safe crosswalk.
  wz(9, 32, 34); wz(9, 36, 38);
  wx(32, 2, 4); wx(32, 6.2, 9);
  wz(2, 32, 34.1); wz(2, 36.1, 38);
  wx(38, 2, 5); wx(38, 7.8, 9);
  const windowSill = box(0x596c64, 38, .33, 6.4, .17, .66, 2.8, true);
  name(windowSill, 'hotel_platform_sill31');
  box(0x596c64, 38, 2.73, 6.4, .17, .74, 2.8, true);
  // The transparent opening is a real body barrier while leaving a sightline to the plate.
  colliders.push(new THREE.Box3(new THREE.Vector3(37.91, .64, 5), new THREE.Vector3(38.09, 2.42, 7.8)));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.7), new THREE.MeshBasicMaterial({ color: 0x9fd2cc, transparent: true, opacity: .055, side: THREE.DoubleSide, depthWrite: false }));
  glass.rotation.y = Math.PI / 2; glass.position.set(38.01, 1.51, 6.4); scene.add(glass);
  box(0x344b48, 35, 3.18, 5.55, 6.35, .18, 7.35);
  for (const x of [32.15, 37.85]) box(0x8b9380, x, 1.6, 8.87, .16, 3.2, .16);
  label(['POS PEMERIKSAAN PERON', 'MASUK · PAPAN PIJAK →'], 35, 2.55, 9.12, 4.5, .78);
  label(['← PENGINAPAN', 'POS PEMERIKSAAN ↑'], 32.9, 2.3, 10.2, 3.5, .74);
  label(['JALUR AMAN', 'KEMBALI KE PENGINAPAN ↓'], 30.65, 2.3, 3.0, 2.3, .68);
  label(['LINTASAN PENUMPANG', 'PALANG MANUAL'], 40.25, 2.8, 2.55, 3.5, .7);
  fenceZ(10, 38, 48); fenceX(48, 2, 5.5); fenceX(48, 9.5, 10); fenceZ(2, 42.5, 48);
  fenceX(42.5, 2, 6.4); fenceX(42.5, 8.5, 10);
  // A one-metre high queue rail reads as a passage, not an invisible door across the actor path.
  for (const z of [6.35, 8.55]) box(0xc1ad77, 42.5, .7, z, .14, 1.4, .14, true);
  const canopy = box(0x253e3d, 43.5, 3.6, 6, 9, .15, 8.2);
  for (const x of [39.1, 47.75]) box(0x879084, x, 1.8, 9.75, .14, 3.6, .14, true);
  name(canopy, 'hotel_platform_canopy30');
  for (let z = 2.3; z < 10; z += .55) box(0x728174, 47.75, 3.65, z, .24, .1, .1);
  box(0x304843, 47.75, 3.43, 6, .13, .17, 8);
  label(['ANTRE DI BELAKANG GARIS', 'SATU ORANG DI PAPAN'], 46, 2.25, 2.2, 3.2, .65);

  const plateRoot = new THREE.Group(); plateRoot.position.set(40.4, .12, 6.4); scene.add(plateRoot);
  name(plateRoot, 'hotel_platform_plate30');
  box(0xb5a673, 0, 0, 0, 2.45, .14, 2.2, false, plateRoot);
  for (let x = -1.05; x <= 1.05; x += .35) box(0x59605b, x, .078, 0, .055, .022, 1.95, false, plateRoot);
  for (const x of [-1.1, 1.1]) box(0xf0d178, x, .085, 0, .1, .025, 2.05, false, plateRoot);
  // A moving high-contrast edge and pointer can be read from the serving window.
  // Both move with the real spring plate, rather than displaying an inferred answer.
  for (let z = -1.02; z <= 1.02; z += .17)
    box(Math.round((z + 1.02) / .17) % 2 ? 0x253c35 : 0xf7e6a3, -1.236, 0, z, .022, .13, .145, false, plateRoot);
  const platePointer = box(0xe6d89a, -1.3, .65, 1, .07, 1.2, .07, false, plateRoot);
  name(platePointer, 'hotel_platform_plate_pointer31');
  name(box(0xf0b86b, -1.32, 1.27, 1, .2, .07, .1, false, plateRoot), 'hotel_platform_pointer_tip31');
  const plateScale = new THREE.Group(); plateScale.position.set(39.05, 1.18, 7.18); scene.add(plateScale);
  box(0x233a34, 0, 0, 0, .045, .64, .16, false, plateScale);
  name(plateScale, 'hotel_platform_plate_scale31');
  for (let y = .9; y <= 1.47; y += .07)
    box(0xf5e8b0, -.032, y - 1.18, 0, .02, .015, y < 1.1 ? .14 : .1, false, plateScale);
  box(0x293b33, 40.4, .02, 6.4, 2.6, .04, 2.35);
  const linkage = box(0xbc9855, 38.8, .16, 6.4, 1.2, .075, .11);
  const gauge = new THREE.Group(); gauge.position.set(38.5, 1.6, 6.05); gauge.scale.setScalar(.52); gauge.rotation.y = -Math.PI / 2; scene.add(gauge);
  name(gauge, 'hotel_platform_gauge31');
  const dialFace = new THREE.Mesh(new THREE.CircleGeometry(.45, 32), new THREE.MeshBasicMaterial({ color: 0xd9d1aa, side: THREE.DoubleSide })); gauge.add(dialFace);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(.46, .04, 6, 28), new THREE.MeshStandardMaterial({ color: 0x4c5d50, roughness: .8 })); gauge.add(bezel);
  const needlePivot = new THREE.Group(); needlePivot.position.z = .045; gauge.add(needlePivot);
  box(0x973d30, 0, .17, 0, .04, .36, .035, false, needlePivot);
  name(needlePivot, 'hotel_platform_needle30');
  for (let angle = -1.1; angle <= 1.1; angle += .275) {
    const tick = box(0x3b4e42, Math.sin(angle) * .36, Math.cos(angle) * .36, .035, .018, .065, .025, false, gauge);
    tick.rotation.z = -angle;
  }
  label(['0       BEBAN', 'AMATI PAPAN & JARUM'], 37.86, 2.76, 5.35, 1.75, .42, -Math.PI / 2);
  const plateSign = label(['PAPAN PIJAK', 'KOSONG'], 40.4, 2.3, 9.86, 2.9, .65, Math.PI);
  const crate = new THREE.Group(); scene.add(crate); name(crate, 'hotel_platform_testcrate30');
  box(0xa78652, 0, .32, 0, .68, .64, .68, false, crate);
  for (const x of [-.27, .27]) box(0x4f5c4c, x, .32, .348, .06, .64, .025, false, crate);
  box(0xf0dfac, 0, .35, .365, .3, .19, .02, false, crate);
  const crateBoom = box(0x6f7e71, 40.5, 2.8, 7.6, .12, .12, 3.15);
  for (const x of [39.15, 41.7]) {
    box(0x6f7e71, x, 1.4, 9.05, .13, 2.8, .13, true);
    box(0xb1a878, (x + 40.5) / 2, 2.8, 9.05, Math.abs(x - 40.5), .12, .13);
  }
  const crateCable = box(0x574e3c, 40.5, 1.75, 8.7, .035, 2.1, .035);
  name(crateBoom, 'hotel_platform_demo_arm30');

  // Baki rotates about a vertical axle. Its near and far pockets really trade places.
  box(0x827657, 37.53, .85, 6.4, 1.05, .15, 1.65, true);
  const trayRoot = new THREE.Group(); trayRoot.position.set(37.9, 1.0, 6.4); scene.add(trayRoot);
  box(0x9b936f, 0, 0, 0, 1.25, .1, .95, false, trayRoot);
  box(0x405349, 0, .17, 0, .06, .32, .95, false, trayRoot);
  for (const z of [-.44, .44]) box(0xd1c398, 0, .1, z, 1.24, .1, .05, false, trayRoot);
  const trayItem = new THREE.Group(); trayRoot.add(trayItem); trayItem.position.set(-.33, .075, 0);
  const ticket = box(0xe6d6a0, 0, 0, 0, .36, .018, .23, false, trayItem);
  const stamp = box(0x526a59, -.06, .015, 0, .07, .01, .16, false, trayItem);
  const disk = new THREE.Mesh(new THREE.RingGeometry(.065, .095, 24), new THREE.MeshBasicMaterial({ color: 0x2e654d, side: THREE.DoubleSide }));
  trayItem.add(disk); disk.position.y = .024; disk.rotation.x = -Math.PI / 2;
  box(0x4b5c4d, 37.1, 1.18, 7.11, .12, .25, .12);
  const crank = new THREE.Group(); crank.position.set(37.1, 1.31, 7.11); scene.add(crank);
  box(0xc6b17b, 0, 0, .16, .055, .055, .38, false, crank);
  box(0x9d774f, 0, .12, .33, .08, .28, .08, false, crank);
  name(trayRoot, 'hotel_platform_tray30'); name(trayItem, 'hotel_platform_trayitem30');
  const traySign = label(['LACI PUTAR', 'KARCIS → ENGKOL → PERIKSA'], 37.83, 2.76, 7.35, 1.75, .42, -Math.PI / 2);

  const gateRoot = new THREE.Group(); gateRoot.position.set(38.2, 1.0, 3.4); scene.add(gateRoot);
  box(0x695d46, 38.2, .75, 3.4, .25, 1.5, .36, true);
  const gateArm = box(0xe0c789, 2.02, 0, 0, 4.04, .22, .16, false, gateRoot);
  for (let x = .55; x <= 3.75; x += .75) box(0x805d48, x, .006, .087, .23, .21, .025, false, gateRoot);
  name(gateRoot, 'hotel_platform_gate30');
  const gateBlock = new THREE.Box3(); colliders.push(gateBlock);
  box(0x738075, 42.35, .6, 3.4, .15, 1.2, .3, true);
  const latch = box(0xe2bb6c, 37.94, 1.13, 3.4, .3, .15, .28);
  name(latch, 'hotel_platform_latch30');
  box(0x7d806b, 36.5, .67, 3.13, 2.3, .1, .2);
  const counterweight = new THREE.Group(); scene.add(counterweight);
  box(0x9c7653, 0, .72, 0, .55, .62, .46, false, counterweight);
  for (const z of [-.25, .25]) box(0xd8c58d, 0, 1.03, z, .64, .09, .1, false, counterweight);
  name(counterweight, 'hotel_platform_weight30');
  for (let x = 35.4; x < 37.7; x += .55) box(0xd3c28d, x, .74, 3.13, .06, .08, .3);
  const railNumber = (digit: number, x: number) => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#263d34'; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#ebdb9f'; ctx.lineWidth = 5; ctx.strokeRect(5, 5, 118, 118);
    ctx.fillStyle = '#f6e3a4'; ctx.font = 'bold 94px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(digit), 64, 68);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const marker = new THREE.Mesh(new THREE.PlaneGeometry(.33, .33), new THREE.MeshBasicMaterial({map:texture, side:THREE.DoubleSide}));
    marker.rotation.x = -Math.PI / 2; marker.position.set(x, .737, 3.47); scene.add(marker);
    name(marker, 'hotel_platform_detent31_' + digit);
    // Upright numerals on the rail's player-facing side remain legible at eye height.
    const front = new THREE.Mesh(new THREE.PlaneGeometry(.29, .29), marker.material);
    front.position.set(x, .52, 3.252); scene.add(front);
  };
  [0, 1, 2].forEach((digit) => railNumber(digit, 35.45 + digit * 1.03));
  box(0xb2b992, 37.55, 1.31, 3.58, .055, .86, .055);
  const closedFlag = new THREE.Group(); closedFlag.position.set(37.55, 1.66, 3.58); scene.add(closedFlag);
  box(0xe7cf81, .15, -.19, 0, .36, .29, .035, false, closedFlag);
  box(0x365a43, .15, -.19, .024, .25, .07, .012, false, closedFlag);
  name(closedFlag, 'hotel_platform_closed_flag31');
  label(['BENDERA TURUN', 'PALANG RAPAT · GERENDEL SIAP'], 37.62, 2.0, 4.02, 1.9, .43);
  label(['GESER PEMBERAT · E', '0 TUTUP / 1 TAHAN / 2 BUKA'], 36.4, 2.25, 2.13, 2.7, .63);
  const gateSign = label(['PALANG TERTUTUP', 'PERIKSA PENUMPANG DAHULU'], 40.2, 2.35, 3.46, 3, .65);

  function person(id: string, coat: number) {
    const root = new THREE.Group(); scene.add(root); name(root, id);
    box(coat, 0, 1.04, 0, .56, 1.04, .36, false, root);
    box(0xbfb79e, 0, 1.77, 0, .37, .39, .34, false, root);
    box(0x354840, 0, 1.99, 0, .45, .12, .41, false, root);
    box(0xdac78c, 0, 1.3, .19, .2, .1, .02, false, root);
    const legs = [-1, 1].map(side => box(0x344c45, side * .15, .38, 0, .21, .76, .27, false, root));
    const arms = [-1, 1].map(side => box(coat, side * .37, 1.04, .025, .15, .82, .19, false, root));
    for (const side of [-1, 1]) box(0x26392e, side * .09, 1.81, .182, .045, .034, .025, false, root);
    return { root, legs, arms };
  }
  const human = person('hotel_platform_passenger30', 0x8e9682);
  const mimic = person('hotel_platform_mimic30', 0x8e9682);
  const mimicMouth = box(0x182c25, 0, 1.65, .184, .17, .09, .025, false, mimic.root);
  const paleHands = mimic.arms.map((arm, index) => box(0xc9cfb7, index ? .37 : -.37, .59, .04, .13, .16, .17, false, mimic.root));
  for (const x of [33.3, 34.7]) box(0x7d7556, x, .37, -.85, .14, .74, .14, true);
  box(0x9b8e65, 34, .76, -.85, 2.4, .13, .64, true);
  box(0xa1936b, 34, 1.15, -1.15, 2.4, .55, .13, true);
  const testimony = label(['TEMPAT TUNGGU AMAN', 'KESAKSIAN PENUMPANG'], 34, 2.05, -1.79, 3.2, .68);
  const safeLight = new THREE.PointLight(0xffd18b, 0, 9, 1.7); safeLight.position.set(34, 2.75, .1); scene.add(safeLight);
  box(0xccbc8f, 34, 2.9, .1, .7, .12, .33);
  const postLight = new THREE.PointLight(0xffd89e, 18, 9, 1.8); postLight.position.set(35.5, 2.75, 5.2); scene.add(postLight);
  const laneLight = new THREE.PointLight(0xb4d4ce, 19, 11, 1.8); laneLight.position.set(43.5, 3.1, 6); scene.add(laneLight);

  // State-dependent behavior follows the domain below, keeping reloads and physical rendering in step.
  let state: HotelState | null = null, player: Point = { x: 30, z: 11 }, live = false;
  let lastSign = '';
  const items: { action: PlatformAction; item: Interactable }[] = [];
  const targets = new Map<PlatformAction, Interactable>();
  function target(a: PlatformAction, title: string, p: Point, radius = 1.65) {
    const item: Interactable = { id: 'hotel_platform_' + a, label: title, hint: 'E / Interaksi', enabled: false, position: new THREE.Vector3(p.x, 1.35, p.z), radius, onInteract: () => action({ kind: 'platform', action: a }) };
    items.push({ action: a, item }); targets.set(a, item); interactables.push(item);
  }

  const P = L.PLATFORM_POINTS;
  target('briefing', 'Baca Tugas Pemeriksaan · 05.30', P.briefing, 1.6);
  target('demo', 'Uji Koper · Amati Papan dan Jarum', P.demo, 1.3);
  // Three tray actions share one physical control; only the next available action is enabled.
  target('ticket', 'Letakkan Karcis di Laci', P.tray, 1.4);
  target('turn', 'Putar Engkol Laci', P.tray, 1.4);
  target('inspect', 'Periksa Karcis Balasan', P.tray, 1.4);
  target('recall', 'Keluarkan Karcis Kosong · Panggil Peniru', P.tray, 1.4);
  target('weight', 'Geser Pemberat Palang', P.weight, 1.3);
  target('seal', 'Pasang Gerendel Pengaman', P.seal, 1.15);
  target('report', 'Bicara dengan Sari · Kesaksian Peron', P.report, 1.9);
  const briefingBoard = label(['TUGAS POS · 05.30', 'E · BACA PETUNJUK'], 32.65, 1.55, 8.02, 1.8, .6, Math.PI / 2);
  box(0x776f51, 32.55, .73, 8.0, .7, .12, 1.5, true);
  box(0x776f51, 32.55, .35, 7.5, .5, .7, .14, true);
  box(0x776f51, 32.55, .35, 8.5, .5, .7, .14, true);
  // The book floats over its tabletop at readable eye height without blocking either doorway.
  const ray = new THREE.Raycaster(), view = new THREE.Vector3(), head = new THREE.Vector3();
  function sync(s: HotelState | null, p: Point, active: boolean) {
    state = s; player = p; live = active;
    const v = s?.platform;
    items.forEach(({ item }) => item.enabled = !!v && active && !!s?.active);
    if (!v) {
      human.root.visible = mimic.root.visible = false;
      gateRoot.rotation.z = 0;
      gateRoot.updateMatrixWorld(true);
      gateBlock.setFromObject(gateArm);
      closedFlag.rotation.z = 0;
      return;
    }
    const t = v.tray;
    plateRoot.position.y = .12 - v.plateDepth * .14;
    linkage.rotation.z = -v.plateDepth * .12;
    needlePivot.rotation.z = 1.1 - v.plateDepth * 2.2;
    const crateAt = platformCratePoint(v);
    const crateLoaded = v.demo === 'watch' && crateAt.z < 7.5;
    crate.position.set(crateAt.x, crateLoaded ? .19 - v.plateDepth * .14 : .06, crateAt.z);
    crateCable.position.set(crateAt.x, (2.8 + crate.position.y + .65) / 2, crateAt.z);
    crateCable.scale.y = 2.8 - crate.position.y - .65;
    trayRoot.rotation.y = t.angle * Math.PI;
    crank.rotation.y = -t.angle * Math.PI * 4;
    trayItem.visible = t.item !== 'none';
    ticket.visible = t.item !== 'none';
    stamp.visible = t.item === 'ticket';
    disk.visible = t.item === 'disc';
    gateRoot.rotation.z = v.gate * Math.PI / 2;
    gateRoot.updateMatrixWorld(true);
    gateBlock.setFromObject(gateArm);
    // A raised flag means the arm has not finished closing, even at weight detent 0.
    closedFlag.rotation.z = v.gate === 0 ? 0 : -Math.PI / 2;
    // At the raised detent the remaining vertical arm stays beside the lane, not across it.
    latch.rotation.y = v.phase === 'done' ? 0 : Math.PI / 2;
    counterweight.position.set(35.45 + v.weight * 1.03, 0, 3.13);
    human.root.visible = true;
    const humanAt = platformHumanPoint(v);
    const nearPlate = Math.abs(humanAt.x - P.plate.x) < .85 && Math.abs(humanAt.z - P.plate.z) < .95;
    human.root.position.set(humanAt.x, nearPlate ? .19 - v.plateDepth * .14 : 0, humanAt.z);
    const humanApproaching = v.demo === 'done' && v.human === 'waiting' && v.approach.human < 1;
    if (humanApproaching) {
      const next = humanAt.x > 42.5 ? { x: 42.5, z: 7.5 } : P.plate;
      human.root.rotation.y = Math.atan2(next.x - humanAt.x, next.z - humanAt.z);
    } else if (v.human === 'crossing') {
      const ahead = L.pointAt(L.PLATFORM_HUMAN_PATH, v.humanDistance + .2);
      human.root.rotation.y = Math.atan2(ahead.x - humanAt.x, ahead.z - humanAt.z);
    } else human.root.rotation.y = v.human === 'safe' ? Math.PI / 2 : -Math.PI / 2;
    human.legs.forEach((leg, i) => leg.rotation.x = v.human === 'crossing' || humanApproaching ? Math.sin((humanApproaching ? v.approach.human * 5 : v.humanDistance) * 5 + i * Math.PI) * .23 : 0);
    const exchanging = t.angle === 1 && t.item === 'ticket';
    human.arms.forEach(arm => arm.rotation.x = v.phase === 'human' && exchanging ? -.8 : 0);
    mimic.root.visible = true;
    const mimicAt = platformActorPoint(v);
    const mimicNearPlate = Math.abs(mimicAt.x - P.plate.x) < .85 && Math.abs(mimicAt.z - P.plate.z) < .95;
    mimic.root.position.set(mimicAt.x, mimicNearPlate && v.mimic !== 'queued' ? .19 : 0, mimicAt.z);
    const mimicApproaching = v.mimic === 'waiting' && v.approach.mimic < 1;
    if (mimicApproaching) {
      const next = mimicAt.x > 42.5 ? { x: 42.5, z: 7.5 } : P.plate;
      mimic.root.rotation.y = Math.atan2(next.x - mimicAt.x, next.z - mimicAt.z);
    } else if (['crossing', 'loose', 'returning'].includes(v.mimic)) {
      const next = L.pointAt(L.PLATFORM_GHOST_PATH, v.ghostDistance + (v.mimic === 'returning' ? -.18 : .18));
      mimic.root.rotation.y = Math.atan2(next.x - mimicAt.x, next.z - mimicAt.z);
      mimic.root.position.y = 0;
    } else mimic.root.rotation.y = -Math.PI / 2;
    const escaped = ['loose', 'returning'].includes(v.mimic);
    mimic.legs.forEach((leg, i) => leg.rotation.x = mimicApproaching ? Math.sin(v.approach.mimic * 25 + i * Math.PI) * .23 : 0);
    mimicMouth.visible = escaped;
    paleHands.forEach(hand => hand.visible = escaped);
    mimic.arms.forEach(arm => arm.rotation.x = escaped ? -.85 : v.phase === 'mimic' && exchanging ? -.8 : 0);
    safeLight.intensity = v.human === 'safe' ? 23 : 0;
    const enable = (a: PlatformAction, enabled: boolean) => { targets.get(a)!.enabled &&= enabled; };
    enable('briefing', !v.started || v.demo === 'new');
    enable('demo', v.started && v.demo !== 'done');
    const waiting = v.phase === 'human' ? v.human === 'waiting' : v.phase === 'mimic' && v.mimic === 'waiting';
    enable('ticket', v.demo === 'done' && waiting && t.item === 'none' && (v.phase === 'human' ? v.approach.human : v.approach.mimic) === 1);
    enable('turn', t.angle === t.target && ((t.angle === 0 && t.item === 'ticket') || (t.angle === 1 && ['disc', 'blank'].includes(t.item) && v.mimic !== 'returning')));
    enable('inspect', t.angle === 0 && t.target === 0 && ['disc', 'blank'].includes(t.item) && !t.checked);
    enable('recall', v.phase === 'mimic' && t.checked && ['loose', 'crossing'].includes(v.mimic));
    enable('weight', v.demo === 'done' && t.checked && v.phase !== 'done' && v.human !== 'crossing');
    enable('seal', v.phase === 'mimic' && t.checked && t.item === 'blank' && v.mimic === 'waiting');
    enable('report', v.human === 'safe');
    targets.get('weight')!.label = v.weight === 0 ? 'Geser Pemberat · 0 → 1' : v.weight === 1 ? 'Geser Pemberat · 1 → 2 Buka' : 'Geser Pemberat · 2 → 0 Tutup';
    targets.get('turn')!.label = t.target === 0 ? 'Putar Engkol · Kirim Karcis' : 'Putar Engkol · Ambil Balasan';
    const signKey = [v.demo, v.phase, v.human, v.mimic, t.item, t.target, t.checked, v.weight, v.gate === 0, v.gate === 1, v.plateDepth > .7].join('|');
    if (signKey !== lastSign) {
      lastSign = signKey;
      plateSign.draw(['PAPAN PIJAK', v.plateDepth > .7 ? 'BERBEBAN · JARUM BERGERAK' : 'RATA · JARUM DI NOL']);
      const trayText = t.item === 'none' ? 'E · LETAKKAN KARCIS' : t.item === 'ticket' ? t.target === 0 ? 'E · PUTAR KE LUAR' : 'TUNGGU BARANG BALASAN' : t.target === 1 ? v.mimic === 'returning' ? 'KARCIS MEMANGGIL SOSOK' : 'E · PUTAR KE DALAM' : !t.checked ? 'E · PERIKSA CAP' : t.item === 'disc' ? 'CAP LINGKARAN' : 'TANPA CAP';
      traySign.draw(['LACI PUTAR', trayText]);
      gateSign.draw([v.phase === 'done' ? 'PALANG DISEGEL' : v.gate === 1 ? 'PALANG TERBUKA' : v.gate === 0 ? 'PALANG TERTUTUP' : 'PALANG BERGERAK', v.phase === 'done' ? 'PENIRU TERTAHAN DI ANTREAN' : 'PEMBERAT · TAKIK ' + v.weight]);
      testimony.draw([v.human === 'safe' ? 'SARI · PETUGAS LOKET' : 'TEMPAT TUNGGU AMAN', v.human === 'safe' ? 'E · KESAKSIAN 05.30' : 'PENUMPANG YANG LOLOS PEMERIKSAAN']);
    }
  }
  function can(a: PlatformAction): boolean {
    const item = targets.get(a);
    return !!(live && state?.active && item?.enabled && Math.hypot(player.x - item.position.x, player.z - item.position.z) <= item.radius + .18);
  }
  function tick(s: HotelState, dt: number, p: Point): HotelEffect | null { return tickPlatform(s, dt, p); }
  function ghostPhoto(): boolean {
    if (!live || !state?.active || !mimic.root.visible || state.platform.mimic === 'queued') return false;
    camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
    head.copy(mimic.root.position).y += 1.76;
    const projected = view.copy(head).project(camera);
    if (Math.abs(projected.x) > .67 || Math.abs(projected.y) > .67 || projected.z < -1 || projected.z > 1 || head.distanceTo(camera.position) > 18) return false;
    ray.set(camera.position, view.copy(head).sub(camera.position).normalize()); ray.far = camera.position.distanceTo(head) + .25;
    const hits = ray.intersectObjects(scene.children.filter(object => object.visible && object !== glass), true);
    const hit = hits.find(h => h.object.visible && h.object instanceof THREE.Mesh);
    return hit?.object.parent === mimic.root;
  }
  function isWatching(): boolean {
    return !!(live && state?.platform.started && player.x > 35.6 && player.x < 38 && player.z > 5 && player.z < 8.6 && camera.getWorldDirection(view).x > .45);
  }
  sync(null, player, false);
  return { sync, can, tick, ghostPhoto, isWatching };
}
