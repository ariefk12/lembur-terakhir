import * as THREE from 'three';
import type { HotelEffect, HotelState } from './hotel-case';
import type { Interactable } from './types';
import * as L from './hotel-shutter-layout';
import { tickShutter, shutterGhostPoint, shutterKeyProfile, type ShutterAction, type ShutterCommand } from './hotel-shutter-case';

type Point = { x: number; z: number; yaw?: number; crouching?: boolean };
type Box = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, solid?: boolean, parent?: THREE.Object3D) => THREE.Mesh;
type Label = (lines: string[], x: number, y: number, z: number, w?: number, h?: number, yaw?: number) => { mesh: THREE.Mesh; draw: (lines: string[]) => void };
interface Tools {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; colliders: THREE.Box3[];
  interactables: Interactable[]; props: Record<string, THREE.Object3D>; box: Box; label: Label;
  action: (command: ShutterCommand) => void;
}

/** A real low-clearance workshop door, with a separate inside-only return passage. */
export function buildShutterWing({ scene, camera, colliders, interactables, props, box, label, action }: Tools) {
  function named<T extends THREE.Object3D>(object: T, id: string): T { object.name = id; props[id] = object; return object; }
  const wx = (x: number, a: number, b: number, c = 0x596259) => box(c, x, 1.65, (a + b) / 2, .16, 3.3, b - a, true);
  const wz = (z: number, a: number, b: number, c = 0x596259) => box(c, (a + b) / 2, 1.65, z, b - a, 3.3, .16, true);
  for (const b of Object.values(L.SHUTTER_AREAS)) box(0x666b5a, (b.minX + b.maxX) / 2, -.08, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, .16, b.maxZ - b.minZ);
  // The north crossing reaches this wing without passing the passenger inspection gate.
  wz(-2, 42.3, 76);
  wx(76, -2, 4); wx(76, 7.1, 10);
  wz(10, 48, 50.35); wz(10, 53.1, 76);
  wx(48, 1.4, 5.5);
  // West workshop doorway and south return strip are both full-height openings.
  wz(7.5, 48, 50.3); wz(7.5, 53.1, 63.4); wz(7.5, 66.6, 67);
  wx(58, -2, 1.8); wx(58, 5.6, 7.5);
  // A fixed wired sidelight occupies the upper left of the opening. Its
  // lower apron rolls away so an existing crouched save keeps its clearance.
  box(0x596259, 58, .64, 2.1, .16, 1.28, .6, true);
  const windowZ = 2.65, windowWidth = 1.7, sill = 1.28, header = 2.76;
  box(0x596259, 58, (3.3 + header) / 2, windowZ, .16, 3.3 - header, windowWidth, true);
  colliders.push(new THREE.Box3(new THREE.Vector3(57.92, sill, 1.8), new THREE.Vector3(58.08, header, 3.5)));
  const pane = named(new THREE.Mesh(new THREE.PlaneGeometry(windowWidth, header - sill),
    new THREE.MeshBasicMaterial({ color: 0x94c5ac, opacity: .065, transparent: true, side: THREE.DoubleSide, depthWrite: false })), 'hotel_shutter_observation_glass33');
  pane.position.set(58, (sill + header) / 2, windowZ); pane.rotation.y = Math.PI / 2; scene.add(pane);
  for (const y of [sill + .02, header - .02]) box(0x545e53, 58, y, windowZ, .14, .045, windowWidth);
  for (const z of [1.82, 3.48]) box(0x545e53, 58, (sill + header) / 2, z, .14, header - sill, .045);
  for (const z of [2.08, 2.5, 2.92, 3.32]) box(0x75877a, 57.99, (sill + header) / 2, z, .014, header - sill, .012);
  for (const y of [1.57, 1.92, 2.45]) box(0x75877a, 57.99, y, windowZ, .014, .012, windowWidth);
  box(0xc7b368, 56.95, .017, 1.05, .67, .025, .12);
  label(['TANDA AMAN', 'LIHAT MELALUI KACA'], 57.87, 2.98, 2.6, 1.62, .36, -Math.PI/2);
  wx(67, -2, 2.4); wx(67, 5.6, 10);
  const roof = named(box(0x343f35, 57.5, 3.44, 2.75, 19, .16, 9.5), 'hotel_shutter_roof32');
  box(0x3e493b, 57.5, 3.44, 8.75, 19, .16, 2.5);
  for (const x of [49, 57, 66]) box(0x7b7c60, x, 3.3, 2.75, .18, .24, 9.5);
  for (let x = 43; x <= 53; x += .75) box(0xd1bf7b, x, .012, 0, .34, .024, .12);
  for (let z = 2.7; z <= 5.4; z += .5) box(0xe6cb7a, 57.5, .018, z, .18, .028, .26);
  label(['BENGKEL SERVIS →', 'PINTU SETENGAH · 06.00'], 47.0, 2.45, -.95, 3, .55, -Math.PI / 2);
  label(['BENGKEL PERKAKAS', 'DONGKRAK / KUNCI SERVIS'], 52.9, 3.08, -1.84, 4.0, .37);
  label(['JALUR KEMBALI KE PERON', 'KAIT TERBUKA DARI DALAM →'], 59.2, 2.5, 9.82, 4.2, .54, Math.PI);

  const panel = named(new THREE.Group(), 'hotel_shutter_panel32'); scene.add(panel);
  box(0x9e9b7a, 58, 1.65, 4.55, .14, 3.3, 2.1, false, panel);
  for (let y = .12; y < 3.3; y += .22) box(y < 1 ? 0xc3ad6e : 0x747f69, 57.91, y, 4.55, .045, .05, 2.07, false, panel);
  box(0xe7c778, 57.87, .05, 4.55, .08, .1, 2.1, false, panel);
  const apron = box(0xa49e76, 58, .64, 2.95, .14, sill, 1.1);
  const doorBlock = named(new THREE.Object3D(), 'hotel_shutter_clearance32');
  const rollingCollider = new THREE.Box3(); colliders.push(rollingCollider);
  for (const z of [1.74, 5.7]) box(0x454e3e, 58, 1.7, z, .32, 3.4, .18, true);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, 3.8, 16), new THREE.MeshStandardMaterial({ color: 0x7d8066, roughness: .8 }));
  barrel.rotation.x = Math.PI / 2; barrel.position.set(58, 3.5, 4); scene.add(barrel); named(barrel, 'hotel_shutter_barrel32');
  const openingSign = label(['PINTU ROL', 'TERTUTUP · 0 cm'], 57.77, 2.95, 4, 2.6, .48, -Math.PI / 2);
  const jack = named(new THREE.Group(), 'hotel_shutter_jack32'); scene.add(jack); jack.position.set(56.65, 0, 5.95);
  box(0x905c3f, 0, .12, 0, .55, .24, .55, false, jack);
  const piston = box(0xb8b693, 0, .38, 0, .12, .64, .12, false, jack);
  box(0x424d3b, 0, .73, 0, .42, .11, .38, false, jack);
  const pump = box(0xc9b57c, -.35, .63, 0, .08, 1.1, .08, false, jack); pump.rotation.z = -.55;
  const clamp = named(new THREE.Group(), 'hotel_shutter_clamp32'); scene.add(clamp);
  box(0xd8b356, 0, .16, 0, .38, .08, .25, false, clamp); box(0xd8b356, 0, -.16, 0, .38, .08, .25, false, clamp);
  box(0x505640, .16, 0, 0, .08, .4, .25, false, clamp); box(0xd1c194, -.12, 0, 0, .055, .46, .055, false, clamp);
  const clampHandle = box(0xd1c194, -.12, -.24, 0, .32, .055, .055, false, clamp);
  label(['DONGKRAK / PENJEPIT', 'RENDAH: MERUNDUK · TINGGI: IA LEWAT'], 56.7, 2.25, 6.78, 3.1, .6, Math.PI);
  // Parallel control levers are physical targets, not invisible commands at the door.
  const handles: THREE.Mesh[] = [];
  for (const [i, c] of [0x7ba897, 0xd3ac60, 0xa2634d].entries()) {
    box(0x3b493b, 56.65 + i * .43, .79, 6.8, .3, .23, .24);
    const lever = box(c, 56.65 + i * .43, 1.07, 6.8, .09, .46, .09); lever.rotation.z = -.18; handles.push(lever);
  }
  const recallBell = named(new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8), new THREE.MeshStandardMaterial({ color: 0xb5a173, roughness: .6 })), 'hotel_shutter_recall_bell32');
  recallBell.position.set(54.9, 1.12, 5.6); scene.add(recallBell);
  box(0x777354, 54.9, .5, 5.6, .08, 1, .08);
  label(['LONCENG AMBANG', 'PANGGIL KEMBALI SEBELUM MENUTUP'], 54.7, 2.0, 6.07, 2.65, .52, Math.PI);

  const bench = named(new THREE.Group(), 'hotel_shutter_workbench32'); scene.add(bench); bench.position.set(54, 0, 1.5);
  box(0x968363, 0, .84, 0, 3.25, .16, 1.5, false, bench);
  for (const x of [-1.34, 1.34]) for (const z of [-.54, .54]) box(0x5e614a, x, .4, z, .14, .8, .14, false, bench);
  colliders.push(new THREE.Box3(new THREE.Vector3(52.36, 0, .74), new THREE.Vector3(55.64, .92, 2.26)));
  box(0x4f5a44, .0, 1.02, .45, .78, .25, .3, false, bench);
  const key = named(new THREE.Group(), 'hotel_shutter_key32'); scene.add(key); key.position.set(54, 1.25, 1.65); key.rotation.y = Math.PI;
  const keyMaterial = new THREE.MeshStandardMaterial({ color: 0xa9b4a2, roughness: .55, metalness: .35 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(.21, .075, 8, 20), keyMaterial); bow.position.x = -.63; key.add(bow);
  const keySpine = box(0xa9b4a2, .07, 0, 0, 1.2, .065, .16, false, key); keySpine.material = keyMaterial;
  const teeth = [0, 1, 2, 3, 4].map(i => {
    const tooth = box(0xa9b4a2, -.37 + i * .21, -.13, 0, .17, .26, .16, false, key); tooth.material = keyMaterial; return tooth;
  });
  const file = named(box(0xbac0a5, 55.05, .98, 1.6, .09, .055, .82), 'hotel_shutter_file32');
  file.rotation.y = -.4; box(0x7d6544, 55.19, .98, 1.93, .17, .1, .32);
  const profile = named(new THREE.Group(), 'hotel_shutter_impression32'); profile.position.set(64.2, 1.16, -.93); scene.add(profile);
  box(0xb7ac7d, 0, 0, 0, 1.95, .65, .18, false, profile);
  const profileTeeth = [0, 1, 2, 3, 4].map(i => box(0x384a3c, -.6 + i * .3, 0, .1, .25, .35, .05, false, profile));
  box(0x756c4d, 64.2, .5, -1.0, 1.9, 1, .65, true);
  label(['CETAKAN KUNCI SERVIS', 'LIMA TAKIK · E / PERIKSA'], 64.2, 2.1, -1.79, 2.8, .52);
  const benchSign = label(['MEJA PEMBENTUK KUNCI', 'CETAKAN → BLANKO → KIKIR → COBA'], 54.7, 2.4, -1.79, 3.0, .5);

  const gate = named(new THREE.Group(), 'hotel_shutter_service_gate32'); gate.position.set(67, 0, 2.4); scene.add(gate);
  const gateLeaf = box(0x61725d, 0, 1.42, 1.6, .16, 2.84, 3.2, false, gate);
  for (const z of [.12, .65, 1.18, 1.71, 2.24, 2.77, 3.12]) box(0xc1b58a, -.1, 1.61, z, .06, 2.4, .055, false, gate);
  box(0xddd0a1, -.17, 1.12, 2.75, .17, .26, .27, false, gate);
  const gateBlock = new THREE.Box3(); colliders.push(gateBlock);
  label(['PINTU SERVIS MENUJU PAGI', 'COBA KUNCI PADA LUBANG INI'], 66.8, 2.95, 4, 3.0, .55, -Math.PI / 2);
  const shortcut = named(new THREE.Group(), 'hotel_shutter_shortcut32'); shortcut.position.set(63.4, 0, 7.5); scene.add(shortcut);
  const shortcutLeaf = box(0x8e8664, 1.6, 1.4, 0, 3.2, 2.8, .16, false, shortcut);
  box(0xd6c592, 2.8, 1.24, -.13, .32, .09, .16, false, shortcut);
  const shortcutBlock = new THREE.Box3(); colliders.push(shortcutBlock);
  label(['KAIT PINTU PERON', 'E · BUKA DARI DALAM GUDANG'], 65, 2.4, 7.29, 2.8, .55, Math.PI);

  const ghost = named(new THREE.Group(), 'hotel_penjaga_ambang32'); scene.add(ghost);
  box(0x758574, 0, 1.12, 0, .58, 1.5, .4, false, ghost);
  box(0xc4c7b0, 0, 2.22, 0, .33, .48, .32, false, ghost);
  box(0x304336, 0, 2.0, 0, .43, .35, .38, false, ghost);
  for (const x of [-.08, .08]) box(0x243126, x, 2.29, .173, .05, .037, .025, false, ghost);
  box(0x203225, 0, 2.11, .174, .14, .105, .025, false, ghost);
  const limbs = [-1, 1].map(side => {
    box(0x3d5140, side * .15, .21, 0, .22, .42, .31, false, ghost);
    return box(0xa9b99c, side * .41, 1.10, .04, .15, 1.45, .2, false, ghost);
  });
  const shadow = named(box(0x293d2d, 63, .018, 4, .79, .025, .5), 'hotel_shutter_ghost_shadow32');
  label(['JANGAN ANGKAT PENUH', 'PENJAGA AMBANG LEBIH TINGGI DARI CELAH'], 61.9, 2.8, 4, 2.7, .5, -Math.PI / 2);
  // A single sky follows the viewpoint through both outdoor yards. Its warmest
  // band faces east, where the sun rises behind the distant courier shelter.
  const skyGeometry = new THREE.SphereGeometry(1, 40, 24);
  const vertices = skyGeometry.getAttribute('position');
  const colors: number[] = [];
  const horizon = new THREE.Color(0xaabbac), dawnGold = new THREE.Color(0xffc998);
  const zenith = new THREE.Color(0x526e86), skyColor = new THREE.Color();
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i);
    const east = Math.max(0, vertices.getX(i) * .96 + vertices.getZ(i) * .26);
    const warmth = Math.pow(east, 3) * Math.exp(-Math.pow((y - .11) / .23, 2));
    skyColor.copy(horizon).lerp(dawnGold, warmth * .93);
    skyColor.lerp(zenith, THREE.MathUtils.smoothstep(y, .02, .84));
    colors.push(skyColor.r, skyColor.g, skyColor.b);
  }
  skyGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const skyMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, transparent: true, depthWrite: false });
  const sky = named(new THREE.Mesh(skyGeometry, skyMaterial), 'hotel_shutter_dawn_sky32');
  sky.scale.setScalar(camera.far * .96); sky.renderOrder = -20; scene.add(sky);
  const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffe5b8, fog: false, transparent: true, depthWrite: false });
  const sun = named(new THREE.Mesh(new THREE.CircleGeometry(.027, 32), sunMaterial), 'hotel_shutter_dawn_sun32');
  sun.position.set(.95, .185, .24).normalize().multiplyScalar(.985);
  sun.lookAt(0, 0, 0); sun.renderOrder = -19; sky.add(sun);
  for (const z of [-.9, 8.9]) {
    box(0x697b5d, 73.5, .22, z, 3.6, .44, .85, true);
    for (let i = 0; i < 5; i++) box(0x506d48, 72 + i * .7, .7 + (i % 2) * .16, z, .44, .84, .5);
  }
  const puddle = named(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.7), new THREE.MeshStandardMaterial({ color: 0x607f7a, roughness: .16, metalness: .3, transparent: true, opacity: .65 })), 'hotel_shutter_dawn_puddle32');
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(72, .009, 6.4); scene.add(puddle);
  const report = named(box(0xe8d6ad, 73, .94, 4, .65, .035, .44), 'hotel_shutter_report32');
  box(0x928465, 73, .48, 4, 1.6, .92, .74, true);
  const reportSign = label(['LAPORAN SERAH TERIMA', 'PINTU SERVIS · 06.00'], 73, 2.1, 3.45, 2.6, .55);
  const dawnLight = new THREE.PointLight(0xffd1a0, 0, 21, 1.5); dawnLight.position.set(73.5, 4.7, 4); scene.add(dawnLight);
  const hallLights = [[50.5, 0], [54.7, 4.6], [61, 1], [64.5, 6.4], [58, 8.7]].map(([x, z]) => {
    box(0xccca9f, x, 3.22, z, .75, .11, .3);
    const light = new THREE.PointLight(0xd9d2a6, 13, 11, 1.8); light.position.set(x, 3.1, z); scene.add(light); return light;
  });

  label(['TUGAS SERVIS · E / BACA', 'CELAH RENDAH / KUNCI / JALUR PAGI'], 50.4, 1.86, -1.8, 2.55, .85);
  const P = L.SHUTTER_POINTS, items = new Map<ShutterAction, Interactable>();
  function target(a: ShutterAction, title: string, point: Point, radius = 1.6) {
    const item: Interactable = { id: 'hotel_shutter_' + a, label: title, hint: 'Pintu Setengah · E / Interaksi', position: new THREE.Vector3(point.x, 1.26, point.z), radius, enabled: false, onInteract: () => action({ kind: 'shutter', action: a }) };
    interactables.push(item); items.set(a, item);
  }
  target('briefing', 'Baca Tugas Bengkel · Pintu Setengah', P.briefing, 1.8);
  target('demo', 'Amati Penjaga Ambang dari Celah Rendah', { x: 56.4, z: 2.6 }, 2.45);
  target('low', 'Dongkrak Pintu · Celah Rendah', { x: 56.65, z: 6.8 }, 1.5);
  target('high', 'Dongkrak Pintu · Angkat Penuh', { x: 57.08, z: 6.8 }, 1.5);
  target('close', 'Turunkan Pintu Rol', { x: 57.51, z: 6.8 }, 1.5);
  (['low', 'high', 'close'] as const).forEach((action, index) => {
    const item = items.get(action)!;
    item.shortLabel = ['Rendah', 'Penuh', 'Turun'][index];
    const handle = handles[index];
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(handle.geometry), new THREE.LineBasicMaterial({color: 0xffeca1, toneMapped: false}));
    outline.scale.setScalar(1.12); outline.visible = false; handle.add(outline);
    item.setTargetOutline = selected => { outline.visible = selected; };
  });
  target('clamp', 'Pasang / Lepas Penjepit Pengaman', P.clamp, 1.5);
  target('recall', 'Bunyikan Lonceng · Panggil Penjaga Kembali', P.recall, 1.6);
  target('impression', 'Periksa Cetakan Kunci · Lima Takik', P.impression, 1.7);
  target('bench', 'Meja Pembentuk Kunci · Pilih dan Kikir', P.bench, 1.7);
  target('testKey', 'Coba Kunci di Pintu Servis', P.lock, 1.7);
  target('shortcut', 'Buka Kait Jalur Kembali dari Dalam', P.shortcut, 1.7);
  target('report', 'Baca Laporan Serah Terima · 06.00', P.report, 1.7);

  let state: HotelState | null = null, player: Point = { x: 30, z: 11 }, live = false, signKey = '';
  const workshopActions: readonly ShutterAction[] = ['blankSteel', 'blankBrass', 'file0', 'file1', 'file2', 'file3', 'file4', 'resetKey'];
  const ray = new THREE.Raycaster(), view = new THREE.Vector3(), head = new THREE.Vector3();
  function sync(s: HotelState | null, p: Point, active: boolean) {
    state = s; player = p; live = active;
    const v = s?.shutter;
    for (const item of items.values()) item.enabled = !!v && active && !!s?.active;
    if (!v) {
      ghost.visible = shadow.visible = report.visible = key.visible = sun.visible = false;
      panel.position.y = 0; panel.scale.y = 1; apron.visible = true; apron.position.y = sill / 2; apron.scale.y = sill; dawnLight.intensity = 0;
      gate.rotation.y = shortcut.rotation.y = 0;
      gate.updateMatrixWorld(true); shortcut.updateMatrixWorld(true);
      gateBlock.setFromObject(gateLeaf); shortcutBlock.setFromObject(shortcutLeaf);
      rollingCollider.set(new THREE.Vector3(57.9, 0, 2.4), new THREE.Vector3(58.1, 3.3, 5.6));
      sky.visible = false; signKey = ''; return;
    }
    const opening = v.door.opening;
    const apronHeight = Math.max(0, sill - opening);
    apron.visible = apronHeight > .001; apron.scale.y = apronHeight; apron.position.y = opening + apronHeight / 2;
    panel.position.y = opening; panel.scale.y = (3.3 - opening) / 3.3;
    rollingCollider.set(new THREE.Vector3(57.9, opening, 2.4), new THREE.Vector3(58.1, 3.3, 5.6));
    doorBlock.position.set(58, opening, 4); doorBlock.userData.opening = opening;
    barrel.rotation.z = opening * 2.8;
    piston.scale.y = 1 + opening * .5; pump.rotation.z = -.55 + Math.sin(opening * 10) * .12;
    clamp.position.set(v.door.clamp ? 57.79 : 56.2, v.door.clamp ? opening + .07 : .98, v.door.clamp ? 5.55 : 5.95);
    clampHandle.rotation.y = v.door.clamp ? Math.PI / 4 : 0;
    const opened = v.dawn;
    gate.rotation.y = v.exitOpen ? -Math.PI / 2 : 0; gate.updateMatrixWorld(true); gateBlock.setFromObject(gateLeaf);
    shortcut.rotation.y = v.shortcut ? Math.PI / 2 : 0; shortcut.updateMatrixWorld(true); shortcutBlock.setFromObject(shortcutLeaf);
    key.visible = v.key.blank !== 'none';
    keyMaterial.color.setHex(v.key.blank === 'brass' ? 0xd3ae64 : 0xb0b7ad);
    teeth.forEach((tooth, i) => { const h = .26 - v.key.teeth[i] * .075; tooth.scale.y = h / .26; tooth.position.y = -h / 2; });
    const pattern = shutterKeyProfile(s!.seed);
    profileTeeth.forEach((tooth, i) => { const h = .35 - pattern[i] * .075; tooth.scale.y = h / .35; tooth.position.y = -.1 + h / 2; });
    const point = shutterGhostPoint(v);
    ghost.visible = shadow.visible = !!point && !opened;
    if (point) {
      ghost.position.set(point.x, 0, point.z); ghost.rotation.y = v.ghost === 'returning' ? Math.PI / 2 : -Math.PI / 2;
      shadow.position.set(point.x, .018, point.z);
      limbs.forEach((limb, i) => limb.rotation.x = v.ghost === 'blocked' || v.ghost === 'contained' ? -.27 : Math.sin(s!.elapsed * 8 + i * Math.PI) * .13);
    }
    const morning = opened || !!s?.water.started || !!s?.mail.started || !!s?.rope.started || !!s?.brake.started || !!s?.shade.started || !!s?.turn.started || !!s?.clock.started || !!s?.magnet.started || !!s?.trail.started || !!s?.witness.started || !!s?.meal.started || !!s?.collar.started || !!s?.loft.started || !!s?.shred.started || !!s?.print.started;
    report.visible = opened; sun.visible = morning; dawnLight.intensity = morning ? 64 : 0;
    const skyAmount = morning ? THREE.MathUtils.smoothstep(p.x, 61, 70) : 0;
    sky.position.copy(camera.position); sky.visible = skyAmount > 0;
    sunMaterial.opacity = skyMaterial.opacity = skyAmount;
    (puddle.material as THREE.MeshStandardMaterial).color.setHex(morning ? 0x9ab7a9 : 0x607f7a);
    hallLights.forEach(light => { light.intensity = opened ? 19 : 13; });
    const enable = (a: ShutterAction, enabled: boolean) => { items.get(a)!.enabled &&= enabled; };
    enable('briefing', !v.started || v.demo === 'new'); enable('demo', v.demo !== 'done');
    for (const a of ['low', 'high', 'close', 'clamp', 'recall'] as const) enable(a, v.demo === 'done' && !opened);
    enable('impression', !v.key.impression); enable('bench', !opened);
    enable('testKey', !opened); enable('shortcut', !v.shortcut && p.z < 7.4); enable('report', opened);
    const signature = JSON.stringify([v.door.target, Math.round(opening * 100), v.door.clamp, v.ghost, v.key.impression, v.key.blank, v.key.teeth, opened]);
    if (signature !== signKey) {
      signKey = signature;
      openingSign.draw(['PINTU ROL · ' + Math.round(opening * 100) + ' cm', v.door.clamp ? 'PENJEPIT TERPASANG · MERUNDUK' : opening > 2.5 ? 'TERBUKA PENUH · PENJAGA BISA LEWAT' : opening > .1 ? 'DONGKRAK SAJA · PASANG PENJEPIT' : 'TERTUTUP']);
      benchSign.draw(['MEJA PEMBENTUK KUNCI', opened ? 'KUNCI PAS · PINTU SERVIS TERBUKA' : v.key.blank !== 'none' ? 'LIMA TAKIK TERLIHAT PADA BLANKO' : 'CETAKAN → BLANKO → KIKIR → COBA']);
      reportSign.draw(['LAPORAN SERAH TERIMA', opened ? 'PAGI TIBA · 06.00 · E / BACA' : 'PINTU SERVIS BELUM TERBUKA']);
    }
  }
  function can(a: ShutterAction, workshopOpen = false): boolean {
    if (!state?.active) return false;
    if (workshopActions.includes(a)) return workshopOpen && Math.hypot(player.x - P.bench.x, player.z - P.bench.z) <= 1.9;
    const item = items.get(a);
    return !!(live && item?.enabled && Math.hypot(player.x - item.position.x, player.z - item.position.z) <= item.radius + .18);
  }
  function tick(s: HotelState, dt: number, p: Point): HotelEffect | null { return tickShutter(s, dt, p); }
  function ghostPhoto(): boolean {
    if (!live || !state?.active || !ghost.visible) return false;
    camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
    // A low shutter hides the head but leaves actual feet and hem visible. Each
    // candidate still needs a real mesh sightline through the opening.
    for (const y of [2.22, 1.1, .46]) {
      head.copy(ghost.position).y += y;
      const projected = view.copy(head).project(camera);
      if (Math.abs(projected.x) > .7 || Math.abs(projected.y) > .75 || projected.z < -1 || projected.z > 1 || head.distanceTo(camera.position) > 15) continue;
      ray.set(camera.position, view.copy(head).sub(camera.position).normalize()); ray.far = camera.position.distanceTo(head) + .15;
      const hit = ray.intersectObjects(scene.children.filter(o => o.visible && o !== shadow), true).find(h => h.object !== pane && h.object.visible && h.object instanceof THREE.Mesh);
      if (hit?.object.parent === ghost) return true;
    }
    return false;
  }
  function isWatching(): boolean {
    return !!(live && state?.shutter.started && !state.shutter.dawn && player.x > 54 && player.x < 58 && player.z > .7 && player.z < 6.4 && camera.getWorldDirection(view).x > .4);
  }
  sync(null, player, false);
  return { sync, can, tick, ghostPhoto, isWatching };
}
