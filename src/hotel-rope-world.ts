import * as THREE from 'three';
import type { HotelState } from './hotel-case';
import type { Interactable } from './types';
import { ROPE_AREAS, ROPE_POINTS as P, ropeHeight, type RopePoint } from './hotel-rope-layout';
import { tickRope, ropeDeparted, ropeRigStatus, ropeHookInspection, ropeCrateStatus, ropeActionPoint, type RopeAction, type RopeCommand } from './hotel-rope-case';

interface Tools {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  colliders: THREE.Box3[];
  interactables: Interactable[];
  props: Record<string, THREE.Object3D>;
  box(color: number, x: number, y: number, z: number, width: number, height: number, depth: number, solid?: boolean, parent?: THREE.Object3D): THREE.Mesh;
  label(lines: string[], x: number, y: number, z: number, width?: number, height?: number, yaw?: number): { mesh: THREE.Mesh; draw(lines: string[]): void };
  action(command: RopeCommand): void;
}

const WALL = 0x667570, STEEL = 0x354f4c, WOOD = 0x9c7b4d;
const BRASS = 0xcbb270, PAPER = 0xf1e0b4, WEST = -Math.PI / 2;
const ANCHOR_Y = 3.5, WAIST_Y = 1.1, ANCHOR_Z = 43;

export function buildRopeWing({ scene, camera, colliders, interactables, props, box, label, action }: Tools) {
  function named<T extends THREE.Object3D>(object: T, id: string): T {
    object.name = 'hotel_rope_' + id + '35';
    props[object.name] = object;
    return object;
  }
  function group(id: string, x: number, y: number, z: number) {
    const object = named(new THREE.Group(), id);
    object.position.set(x, y, z); scene.add(object);
    return object;
  }
  function wallX(x: number, z0: number, z1: number, height = 4.2) {
    return box(WALL, x, height / 2, (z0 + z1) / 2, .16, height, z1 - z0, true);
  }
  function wallZ(z: number, x0: number, x1: number, height = 4.2) {
    return box(WALL, (x0 + x1) / 2, height / 2, z, x1 - x0, height, .16, true);
  }
  function sign(lines: string[], x: number, y: number, z: number, width = 2.7, height = .62, yaw = Math.PI) {
    return label(lines, x, y, z, width, height, yaw);
  }
  function outline(mesh: THREE.Mesh) {
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0xffe69c, toneMapped: false }));
    edge.scale.setScalar(1.1); edge.visible = false; mesh.add(edge);
    return (visible: boolean) => { edge.visible = visible; };
  }

  for (const area of Object.values(ROPE_AREAS)) {
    box(0x69716a, (area.minX + area.maxX) / 2, -.1, (area.minZ + area.maxZ) / 2,
      area.maxX - area.minX, .2, area.maxZ - area.minZ);
  }
  box(0x344b48, 91, 4.45, 46.9, 30, .24, 18.2);
  wallX(76, 35, 58, 3.4);
  wallX(82, 35, 38);
  wallZ(38, 82, 86);
  wallZ(38, 89, 106);
  wallX(106, 38, 52.2);
  wallX(106, 54.8, 56);
  // Continue from the 06.45 courtyard into Rumah Troli, with a separate return loop.
  wallZ(56, 82, 90.2);
  wallZ(56, 93, 100);
  wallZ(56, 103, 106);
  wallX(82, 54, 54.65, 1.25);
  wallX(82, 56.25, 58, 1.25);
  wallZ(58, 76, 82, 1.25);
  wallZ(54, 76, 78.05);
  wallZ(54, 80.95, 82);
  // The glazed control side stays physically separate from the reach of the rope.
  const pane = named(new THREE.Mesh(new THREE.BoxGeometry(.04, 2.55, 8.7), new THREE.MeshStandardMaterial({ color: 0x91b5a4, transparent: true, opacity: .11, roughness: .28, depthWrite: false })), 'glass');
  pane.position.set(82, 2.15, 42.35); scene.add(pane);
  box(STEEL, 82, .32, 42.35, .12, .64, 8.7, true);
  colliders.push(new THREE.Box3(new THREE.Vector3(81.95, 0, 38), new THREE.Vector3(82.05, 4.0, 46.7)));
  for (const z of [38, 40.9, 43.8, 46.7]) box(BRASS, 81.96, 2.2, z, .08, 3.2, .045);
  for (const y of [.72, 3.7]) box(BRASS, 81.96, y, 42.35, .08, .055, 8.7);
  wallX(82, 48.7, 51.2);
  wallX(82, 53.2, 54);
  sign(['AREA KERJA PETI', 'LEWAT PINTU SELATAN'], 81.83, 3.43, 47.7, 2.6, .55, WEST);

  // The inside latch opens a second loop through the former distribution hall.
  wallX(86, 32.2, 38);
  wallX(89, 32.2, 38);
  const shortcut = group('shortcut', 86, 0, 34.4);
  const shortcutLeaf = box(0x4b7165, 1.5, 1.4, 0, 3, 2.8, .13, false, shortcut);
  const shortcutBlock = new THREE.Box3(); colliders.push(shortcutBlock);
  sign(['JALAN PINTAS', 'KANTOR DISTRIBUSI'], 87.5, 3.16, 34.55, 2.7, .55, 0);

  sign(['BALAI MUAT PAGI', 'UJUNG TALI'], 79.5, 3.1, 35.55, 4.2, .85);
  const briefing = named(box(WOOD, P.briefing.x, 1.45, P.briefing.z, 1.6, .85, .08), 'briefing');
  sign(['BACA TUGAS PORTER', 'AMATI TALI DARI POS'], P.briefing.x, 1.48, P.briefing.z - .06, 1.55, .68);
  sign(['POS PENGEREK', 'AMATI DARI BALIK KACA'], 76.14, 2.5, 40.8, 3.0, .68, -WEST);
  for (const dx of [-.16, .16]) {
    const print = box(BRASS, P.demo.x + dx, .014, P.demo.z, .14, .025, .4);
    print.rotation.y = -.45;
  }

  for (const z of [42.6, 43.4]) box(STEEL, 95, 3.87, z, 11.2, .16, .13);
  for (const x of [89.45, 100.55]) {
    box(STEEL, x, 4.12, 43, .17, .55, 2.2);
    box(BRASS, x, .014, 43, .16, .027, 1.0);
  }
  const anchor = group('anchor', 90, ANCHOR_Y, ANCHOR_Z);
  box(0xb08e4d, 0, 0, 0, .88, .34, .8, false, anchor);
  for (const x of [-.3, .3]) for (const z of [-.4, .4]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(.16, .045, 7, 14), new THREE.MeshStandardMaterial({ color: 0x273a38 }));
    wheel.rotation.y = Math.PI / 2; wheel.position.set(x, .17, z); anchor.add(wheel);
  }
  const cableEye = new THREE.Mesh(new THREE.TorusGeometry(.16, .04, 7, 16), new THREE.MeshStandardMaterial({ color: BRASS }));
  cableEye.position.y = -.14; anchor.add(cableEye);

  const controls = new Map<RopeAction, THREE.Mesh>();
  const controlActions: [RopeAction, string][] = [
    ['anchorLeft', 'JANGKAR KIRI'], ['anchorRight', 'JANGKAR KANAN'],
    ['short', 'TALI PENDEK'], ['long', 'TALI PANJANG'],
  ];
  for (const [index, [operation, title]] of controlActions.entries()) {
    const point = ropeActionPoint(operation);
    const knob = named(box(index < 2 ? BRASS : 0x94b9a2, point.x, .98, point.z, .16, .5, .17), operation);
    box(STEEL, point.x + .22, .21, point.z, .34, .42, .34);
    box(STEEL, point.x + .22, .66, point.z, .065, .75, .07);
    sign([title], point.x + .02, .68, point.z, .5, .32, WEST);
    controls.set(operation, knob);
  }
  const drum = named(new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .48, 18), new THREE.MeshStandardMaterial({ color: WOOD })), 'drum');
  drum.rotation.z = Math.PI / 2; drum.position.set(80.9, 1.04, 43.1); scene.add(drum);
  const stateBoard = sign(['TAMBAT', 'TALI'], 81.81, 2.75, 43.6, 3.65, 1.05, WEST);

  const porter = group('porter', 90, 0, 43);
  const boots = [-.16, .16].map(x => box(0x283a37, x, .27, .03, .23, .54, .33, false, porter));
  box(0x8b9d8c, 0, 1.05, 0, .66, 1.04, .38, false, porter);
  box(0x465b50, 0, 1.11, .21, .68, .17, .07, false, porter);
  named(box(BRASS, 0, WAIST_Y, .24, .17, .16, .06, false, porter), 'buckle');
  const arms = [-.44, .44].map(x => box(0xa8b7a0, x, 1.0, 0, .18, .9, .2, false, porter));
  for (const x of [-.44, .44]) box(PAPER, x, .48, .025, .15, .2, .16, false, porter);
  const head = named(box(0xd9dbbc, 0, 1.8, .04, .4, .48, .35, false, porter), 'head');
  for (const x of [-.09, .09]) box(0x263b33, x, 1.84, .225, .045, .035, .015, false, porter);
  box(0x9a5143, 0, 2.08, .035, .51, .16, .42, false, porter);
  box(0x532f2a, 0, 2.03, .22, .52, .055, .23, false, porter);

  const ropeGroup = group('tether', 0, 0, 0);
  const lineMaterial = new THREE.MeshStandardMaterial({ color: 0xd9c18a, roughness: .88 });
  const lineGeometry = new THREE.CylinderGeometry(.025, .025, 1, 6);
  const segments = Array.from({ length: 20 }, () => { const line = new THREE.Mesh(lineGeometry, lineMaterial); ropeGroup.add(line); return line; });
  const reach = named(new THREE.Mesh(new THREE.RingGeometry(.985, 1, 72), new THREE.MeshBasicMaterial({ color: 0xc4ad6c, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false })), 'reach_arc');
  reach.rotation.x = -Math.PI / 2; scene.add(reach);
  const ropeStart = new THREE.Vector3(), ropeEnd = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const ropePoints = Array.from({ length: 21 }, () => new THREE.Vector3());
  const ropeDirection = new THREE.Vector3();
  function drawTether(length: number) {
    ropeStart.set(anchor.position.x, ANCHOR_Y, ANCHOR_Z);
    ropeEnd.set(porter.position.x, WAIST_Y, porter.position.z);
    const direct = ropeStart.distanceTo(ropeEnd), available = Math.max(direct, length);
    const dx = ropeEnd.x - ropeStart.x, dz = ropeEnd.z - ropeStart.z;
    const span = Math.hypot(dx, dz), px = span > .01 ? -dz / span : 1, pz = span > .01 ? dx / span : 0;
    const sag = Math.min(.8, (available - direct) * .2);
    // Match the sampled cable to its paid-out length, reusing all mesh buffers.
    function measure(amount: number, write = false) {
      let previousX = ropeStart.x, previousY = ropeStart.y, previousZ = ropeStart.z, total = 0;
      for (let i = 0; i <= 20; i++) {
        const t = i / 20, bow = Math.sin(Math.PI * t);
        const x = ropeStart.x + dx * t + px * amount * bow;
        const y = ropeStart.y + (ropeEnd.y - ropeStart.y) * t - sag * bow;
        const z = ropeStart.z + dz * t + pz * amount * bow;
        total += Math.hypot(x - previousX, y - previousY, z - previousZ);
        if (write) ropePoints[i].set(x, y, z);
        previousX = x; previousY = y; previousZ = z;
      }
      return total;
    }
    let low = 0, high = available / 2;
    for (let pass = 0; pass < 12; pass++) {
      const middle = (low + high) / 2;
      if (measure(middle) > available) high = middle; else low = middle;
    }
    measure((low + high) / 2, true);
    for (let i = 0; i < segments.length; i++) {
      ropeDirection.copy(ropePoints[i + 1]).sub(ropePoints[i]);
      segments[i].position.copy(ropePoints[i]).add(ropePoints[i + 1]).multiplyScalar(.5);
      segments[i].scale.y = ropeDirection.length();
      segments[i].quaternion.setFromUnitVectors(up, ropeDirection.normalize());
    }
    lineMaterial.color.setHex(direct >= length - .1 ? 0xf0d69c : 0xb7aa79);
  }

  // A guided two-hook spreader hangs above two matching eyes on the crate.
  for (const x of [92, 94, 96]) box(BRASS, x, .013, 49, .17, .025, .7);
  for (const z of [48.2, 49.8]) box(STEEL, 94, .025, z, 7, .05, .07);
  for (const x of [92.05, 95.95]) for (let z = 47.8; z < 55.4; z += .7) {
    const stripe = box(BRASS, x, .019, z, .16, .035, .42); stripe.rotation.y = -.35;
  }
  for (const x of [90.5, 97.5]) {
    const wait = named(new THREE.Mesh(new THREE.RingGeometry(.38, .43, 20), new THREE.MeshBasicMaterial({color:0xd7c78c,side:THREE.DoubleSide})), 'waiting_' + x);
    wait.rotation.x = -Math.PI / 2; wait.position.set(x, .027, 52.3); scene.add(wait);
  }
  const crate = group('crate', 94, 0, 49);
  const crateBody = box(WOOD, 0, .63, 0, 2.85, 1.26, 1.55, false, crate);
  for (const x of [-1.12, 1.12]) box(STEEL, x, .67, .79, .12, 1.23, .045, false, crate);
  const lid = group('lid', 94, 1.28, 49.76);
  const lidLeaf = box(0xb99a65, 0, 0, -.76, 2.9, .12, 1.55, false, lid);
  [-.8, .8].forEach((x, index) => {
    const eye = new THREE.Mesh(new THREE.TorusGeometry(.14, .04, 6, 16), new THREE.MeshStandardMaterial({ color: BRASS }));
    eye.rotation.x = Math.PI / 2; eye.position.set(x, 1.35, 0); crate.add(eye); named(eye, 'socket' + (index + 1));
  });
  const crateBlock = new THREE.Box3(); colliders.push(crateBlock);
  const bar = group('hook_bar', 92, 1.94, 49);
  const barBody = box(STEEL, 0, 0, 0, 2.15, .16, .2, false, bar);
  const hooks = [-.8, .8].map((x, index) => {
    box(BRASS, x, -.27, 0, .07, .5, .07, false, bar);
    const hook = named(box(BRASS, x, -.52, .04, .17, .09, .16, false, bar), 'hook' + (index + 1));
    hook.material = (hook.material as THREE.MeshStandardMaterial).clone();
    return hook;
  });
  const original = named(box(PAPER, 94, .94, 54, .75, .035, .5), 'original');
  const barControls: [RopeAction, string][] = [['barLeft','GESER KIRI'],['barRight','GESER KANAN'],['rotateLeft','PUTAR KIRI'],['rotateRight','PUTAR KANAN']];
  for (const [operation, title] of barControls) {
    const point = ropeActionPoint(operation);
    const control = named(box(BRASS, point.x, 1.04, point.z, .13, .4, .14), operation);
    controls.set(operation, control);
    sign([title], point.x, .68, point.z, .62, .3, Math.PI);
  }
  const haul = named(box(0x8ca99c, P.haul.x, .98, P.haul.z, .23, .45, .22), 'haul');
  sign(['TARIK PETI', 'DUA KAIT HARUS TERPASANG'], P.haul.x, 1.9, P.haul.z + .28, 2.7, .55);
  const haulBoard = sign(['GARIS MUATAN', 'TUNGGU DI LUAR GARIS'], 94, 2.45, 47.58, 3.7, .65);
  sign(['PALANG DUA KAIT', 'SEJAJARKAN DENGAN MATA PETI'], 94, 3.08, 50.1, 3.4, .68);
  sign(['MEJA KERJA', 'BUKA PETI SETELAH TIBA'], 94, 2.6, 55.8, 3.2, .66);

  named(box(STEEL, 79.6, .85, 51.05, 1.35, .07, 2.6), 'tray');
  box(WOOD, 79.6, .7, 51.05, 1.4, .18, 2.7, true);
  const originalSlot = named(box(0x68776c, 80.0, .9, P.placeOriginal.z, .56, .04, .43), 'original_slot');
  const receiptSlot = named(box(0x68776c, 80.0, .9, P.placeReceipt.z, .56, .04, .43), 'receipt_slot');
  const placedOriginal = named(box(PAPER, 80.0, .94, P.placeOriginal.z, .5, .035, .4), 'placed_original');
  const placedReceipt = named(box(0xddcd94, 80.0, .94, P.placeReceipt.z, .38, .035, .43), 'placed_receipt');
  const stamp = named(box(0x823f36, 80.0, 1.15, P.stamp.z, .23, .42, .22), 'stamp');
  const copy = named(box(0xf5e8c7, 80.0, .96, P.copy.z, .61, .035, .45), 'copy');
  sign(['PENGESAHAN PORTER', 'ASLI + TANDA TERIMA'], 78.7, 2.05, 51.0, 2.9, .68, -WEST);
  const exit = group('exit', 78.05, 0, 54);
  const exitLeaf = box(0x477365, 1.45, 1.45, 0, 2.9, 2.9, .14, false, exit);
  const exitHandle = named(box(BRASS, 1.45, 1.2, -.18, .17, .28, .14, false, exit), 'exit_handle');
  const exitBlock = new THREE.Box3(); colliders.push(exitBlock);
  sign(['GERBANG PAGI', 'AMBIL SALINAN SERAH TERIMA'], 79.5, 3.1, 53.84, 2.8, .58);
  const reportBook = named(box(PAPER, P.report.x, .93, P.report.z + .35, .65, .04, .44), 'report');
  box(WOOD, P.report.x, .78, P.report.z + .35, 1.9, .17, .65, true);
  sign(['LAPORAN PORTER', '06.45'], P.report.x, 2.1, P.report.z + .6, 2.6, .64);
  const porterGate = group('porter_gate', 105.2, 0, 52.2);
  const porterGateLeaf = box(0x45695e, 0, 1.35, 1.3, .12, 2.7, 2.6, false, porterGate);
  const porterGateBlock = new THREE.Box3(); colliders.push(porterGateBlock);
  sign(['PORTER PAGI', 'JALUR KELUAR'], 105.87, 2.9, 53.5, 2.4, .58, WEST);

  for (const [x, z] of [[78.5, 39], [88, 40], [98, 40], [89, 52.5], [101, 52.5]]) {
    box(0xf2d8a4, x, 4.23, z, .85, .13, .45);
    const light = new THREE.PointLight(0xffe0ae, 28, 15, 1.7);
    light.position.set(x, 4.08, z); scene.add(light);
  }

  const itemProps: Partial<Record<RopeAction, THREE.Mesh>> = {
    briefing, hook1: hooks[0], hook2: hooks[1], haul, openCrate: lidLeaf, original,
    placeOriginal: originalSlot, placeReceipt: receiptSlot, stamp, copy, exit: exitHandle,
    shortcut: shortcutLeaf, report: reportBook,
  };
  for (const [operation, mesh] of controls) itemProps[operation] = mesh;
  const definitions: [RopeAction, string, string][] = [
    ['briefing','Baca Tugas Balai Muat','Baca tugas'], ['demo','Amati Penunggu Katrol','Amati'],
    ['anchorLeft','Geser Jangkar ke Kiri','Jangkar kiri'], ['anchorRight','Geser Jangkar ke Kanan','Jangkar kanan'],
    ['short','Gulung Tali Pendek','Tali pendek'], ['long','Ulur Tali Panjang','Tali panjang'],
    ['barLeft','Geser Palang Kait ke Kiri','Palang kiri'], ['barRight','Geser Palang Kait ke Kanan','Palang kanan'],
    ['rotateLeft','Putar Palang Kait ke Kiri','Putar kiri'], ['rotateRight','Putar Palang Kait ke Kanan','Putar kanan'],
    ['hook1','Pasang atau Lepas Kait Kiri','Kait kiri'], ['hook2','Pasang atau Lepas Kait Kanan','Kait kanan'],
    ['inspectHook1','Periksa Kait Kiri','Periksa kait kiri'], ['inspectHook2','Periksa Kait Kanan','Periksa kait kanan'],
    ['haul','Tarik Peti ke Meja Kerja','Tarik peti'], ['openCrate','Buka Peti Porter','Buka peti'],
    ['original','Baca Lembar Asli Porter','Lembar asli'], ['placeOriginal','Letakkan Lembar Asli','Letak asli'],
    ['placeReceipt','Letakkan Tanda Terima 06.30','Letak tanda terima'], ['stamp','Cap Pengesahan Porter','Cap pengesahan'],
    ['copy','Ambil Salinan 06.45','Ambil salinan'], ['exit','Buka Gerbang Pagi','Buka gerbang'],
    ['shortcut','Buka Kait Jalan Pintas','Jalan pintas'], ['report','Catat Laporan 06.45','Laporan 06.45'],
  ];
  const items = new Map<RopeAction, Interactable>();
  for (const [operation, title, shortLabel] of definitions) {
    const point = ropeActionPoint(operation);
    const item: Interactable = {
      id: 'hotel_rope_' + operation, label: title, shortLabel,
      hint: 'Ujung Tali · E / Interaksi', radius: operation === 'demo' ? 1.2 : 1.5,
      position: new THREE.Vector3(point.x, 1.2, point.z), enabled: false,
      onInteract: () => action({ kind: 'rope', action: operation }),
    };
    const prop = itemProps[operation]; if (prop) item.setTargetOutline = outline(prop);
    items.set(operation, item); interactables.push(item);
  }
  let current: HotelState | null = null, player: RopePoint = P.entry, live = false, boardKey = '', haulKey = '';
  function sync(state: HotelState | null, position: RopePoint, active: boolean) {
    current = state; player = position; live = active;
    const value = state?.rope;
    anchor.position.x = value?.anchor.x ?? 90;
    const length = value?.rope.length ?? 8;
    reach.position.set(anchor.position.x, .018, ANCHOR_Z);
    reach.scale.setScalar(Math.sqrt(Math.max(0, length * length - (ANCHOR_Y - WAIST_Y) ** 2)));
    const pose = value?.ghost ?? { x: 90, z: 43, yaw: 0 };
    porter.position.set(pose.x, 0, pose.z); porter.rotation.y = pose.yaw;
    porter.visible = !!value?.briefed;
    const released = !!value?.stamped;
    ropeGroup.visible = reach.visible = !!value?.briefed && !released;
    if (ropeGroup.visible) drawTether(length);
    const elapsed = state?.elapsed ?? 0;
    const moving = !!value && (released ? !ropeDeparted(value) && value.departureDistance > 0 : Math.hypot(pose.x - player.x, pose.z - player.z) > .7);
    boots.forEach((boot, i) => boot.rotation.x = moving ? .25 * Math.sin(elapsed * 7 + i * Math.PI) : 0);
    arms.forEach((arm, i) => arm.rotation.x = moving ? -.12 * Math.sin(elapsed * 7 + i * Math.PI) : 0);
    drum.rotation.x = length * 2;
    const travel = value?.crate.travel ?? 0;
    crate.position.z = 49 + travel * 5;
    lid.position.z = crate.position.z + .76;
    lid.rotation.x = value?.crate.open ? -1.7 : 0;
    crate.updateMatrixWorld(true); crateBlock.setFromObject(crateBody);
    const slide = value?.bar.slide ?? 0, yaw = ((value?.bar.yaw ?? 0) - 1) * Math.PI / 2;
    bar.position.set(92 + slide * 2, 1.94, crate.position.z); bar.rotation.y = -yaw;
    hooks.forEach((hook, i) => {
      hook.rotation.y = value?.hooks[i] ? Math.PI / 2 : 0; hook.position.y = value?.hooks[i] ? -.59 : -.52;
      const status = value ? ropeHookInspection(value, i as 0 | 1).phase : 'misaligned';
      (hook.material as THREE.MeshStandardMaterial).color.setHex(status === 'locked' ? 0xa4d0b0 : status === 'ready' ? 0xf5df93 : 0xa56b4d);
      // Socket and hook share a readiness colour; the lowered crosswise hook
      // additionally distinguishes locked from aligned when sound is muted.
      const socket = props['hotel_rope_socket' + (i + 1) + '35'] as THREE.Mesh;
      (socket.material as THREE.MeshStandardMaterial).color.setHex(status === 'locked' ? 0xa4d0b0 : status === 'ready' ? 0xf5df93 : BRASS);
    });
    original.visible = !!value?.crate.open && !value.originalRead;
    placedOriginal.visible = !!value?.placedOriginal;
    placedReceipt.visible = !!value?.placedReceipt;
    stamp.position.y = value?.stamped ? .99 : 1.15;
    copy.visible = !!value?.stamped && !value.copyTaken;
    exit.rotation.y = value?.exitOpen ? -Math.PI / 2 : 0;
    exit.updateMatrixWorld(true); exitBlock.setFromObject(exitLeaf);
    porterGate.rotation.y = released ? Math.PI / 2 : 0;
    porterGate.updateMatrixWorld(true); porterGateBlock.setFromObject(porterGateLeaf);
    shortcut.rotation.y = value?.shortcutOpen ? Math.PI / 2 : 0;
    shortcut.updateMatrixWorld(true); shortcutBlock.setFromObject(shortcutLeaf);
    const rig = value && ropeRigStatus(value);
    const key = [Math.round(anchor.position.x * 10), Math.round(length * 10), value?.anchor.target, value?.rope.target, value?.rigBlocked, released].join('|');
    if (key !== boardKey) {
      boardKey = key;
      stateBoard.draw(released ? ['✓ PORTER DILEPAS', 'AMBIL SALINAN 06.45'] : rig ? [rig.anchor + ' · ' + rig.anchorReading, rig.rope + ' · ' + rig.ropeReading, rig.blocked ? '! TARIKAN TERTAHAN' : 'AMATI BUSUR DARI POS AMAN'] : ['TAMBAT', 'TALI']);
    }
    const hauling = value ? ropeCrateStatus(value, position) : 'GARIS MUATAN';
    if (hauling !== haulKey) { haulKey = hauling; haulBoard.draw([hauling, value?.crate.moving ? 'TUNGGU DI LUAR GARIS MUATAN' : 'DUA KAIT SEBELUM MENARIK']); }
    for (const [operation, item] of items) {
      if (value && operation === 'haul') {
        item.label = value.crate.target === 1 ? 'Kembalikan Peti ke Awal' : 'Tarik Peti ke Meja Kerja';
        item.shortLabel = value.crate.target === 1 ? 'Kembali ke awal' : 'Tarik peti';
        item.hint = hauling + ' · E / Interaksi';
      }
      if (value && (operation === 'hook1' || operation === 'hook2')) {
        const index = operation === 'hook1' ? 0 : 1;
        item.shortLabel = (value.hooks[index] ? 'Lepas kait ' : 'Pasang kait ') + (index ? 'kanan' : 'kiri');
        item.label = item.shortLabel;
        item.hint = ropeHookInspection(value, index).title + ' · E / Interaksi';
      }
      if (value && (operation === 'inspectHook1' || operation === 'inspectHook2')) item.hint = ropeHookInspection(value, operation === 'inspectHook1' ? 0 : 1).title + ' · E / Interaksi';
      if (rig && (operation === 'anchorLeft' || operation === 'anchorRight')) {
        const selected = value!.anchor.target === (operation === 'anchorLeft' ? 90 : 100);
        item.hint = rig.anchor + ' · ' + rig.anchorReading;
        item.shortLabel = selected ? (rig.blocked && rig.anchorMoving ? '! Tambat tertahan · ' : rig.anchorMoving ? '↔ Tambat ke ' : '✓ Tambat di ') + (value!.anchor.target === 90 ? 'kiri' : 'kanan') : operation === 'anchorLeft' ? 'Tambat kiri' : 'Tambat kanan';
      }
      if (rig && (operation === 'short' || operation === 'long')) {
        const selected = value!.rope.target === (operation === 'short' ? 3.5 : 8);
        item.hint = rig.rope + ' · ' + rig.ropeReading;
        item.shortLabel = selected ? rig.blocked && rig.ropeMoving ? '! Tali tertahan' : rig.ropeMoving ? value!.rope.target === 3.5 ? '↻ Menggulung' : '↻ Mengulur' : value!.rope.target === 3.5 ? '✓ Tali pendek' : '✓ Tali panjang' : operation === 'short' ? 'Gulung tali' : 'Ulur tali';
      }
      if (value && operation === 'copy') item.shortLabel = ropeDeparted(value) ? 'Ambil salinan' : 'Tunggu porter';
      let available = !!value && active && !!state?.active;
      if (value) {
        switch (operation) {
          case 'briefing': available &&= !value.briefed; break;
          case 'demo': available &&= value.briefed && value.demo === 'new'; break;
          case 'anchorLeft': case 'anchorRight': case 'short': case 'long':
            available &&= value.demo === 'done' && !value.stamped; break;
          case 'barLeft': case 'barRight': case 'rotateLeft': case 'rotateRight': case 'hook1': case 'hook2':
            available &&= value.demo === 'done' && value.crate.travel === 0; break;
          case 'inspectHook1': case 'inspectHook2': available &&= value.demo === 'done'; break;
          case 'haul': available &&= value.demo === 'done' && !value.crate.open; break;
          case 'openCrate': available &&= value.crate.travel === 1 && !value.crate.open; break;
          case 'original': available &&= !!value.crate.open; break;
          case 'placeOriginal': available &&= value.originalRead && !value.placedOriginal; break;
          case 'placeReceipt': available &&= value.originalRead && !value.placedReceipt; break;
          case 'stamp': available &&= value.placedOriginal && value.placedReceipt && !value.stamped; break;
          case 'copy': available &&= value.stamped && !value.copyTaken; break;
          case 'exit': available &&= value.copyTaken && !value.exitOpen; break;
          case 'shortcut': available &&= value.briefed && !value.shortcutOpen && position.z > 34.4; break;
          case 'report': available &&= value.exitOpen; break;
        }
      }
      item.enabled = available;
    }
  }
  function can(operation: RopeAction, panelOpen = false) {
    const item = items.get(operation);
    const inspectorTool = ['hook1','hook2','barLeft','barRight','rotateLeft','rotateRight'].includes(operation);
    return !!(current?.active && item && (live && item.enabled || panelOpen && inspectorTool) && Math.hypot(player.x - item.position.x, player.z - item.position.z) <= item.radius + .18);
  }
  const ray = new THREE.Raycaster(), target = new THREE.Vector3(), direction = new THREE.Vector3();
  function ghostPhoto() {
    if (!live || !porter.visible) return false;
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    head.getWorldPosition(target); direction.copy(target).project(camera);
    if (Math.abs(direction.x) > .8 || Math.abs(direction.y) > .85 || direction.z < -1 || direction.z > 1 || target.distanceTo(camera.position) > 24) return false;
    ray.set(camera.position, direction.copy(target).sub(camera.position).normalize()); ray.far = target.distanceTo(camera.position) + .3;
    const hit = ray.intersectObjects(scene.children.filter(object => object.visible), true).find(intersection => {
      const mesh = intersection.object as THREE.Mesh;
      return mesh.isMesh && mesh.visible && !(mesh.material instanceof THREE.MeshStandardMaterial && mesh.material.transparent && mesh.material.opacity < .3);
    });
    let parent: THREE.Object3D | null = hit?.object ?? null;
    while (parent) { if (parent === porter) return true; parent = parent.parent; }
    return false;
  }
  sync(null, P.entry, false);
  return {
    sync, can,
    tick: (state: HotelState, dt: number, position: RopePoint) => tickRope(state, dt, position, point => !colliders.some(collider => !collider.isEmpty()
      && collider.max.y > .05 && collider.min.y < 2.2
      && point.x + .34 > collider.min.x && point.x - .34 < collider.max.x
      && point.z + .34 > collider.min.z && point.z - .34 < collider.max.z)),
    ghostPhoto,
    isWatching: () => !!(live && current?.rope.demo === 'watch'),
    groundHeightAt: ropeHeight,
  };
}
