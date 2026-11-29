import * as THREE from 'three';
import type { HotelEffect, HotelState } from './hotel-case';
import type { Interactable } from './types';
import * as L from './hotel-echo-layout';
import { tickEcho, echoGhostPoint, type EchoAction, type EchoCommand } from './hotel-echo-case';

type Point = { x: number; z: number; yaw?: number };
type Box = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, solid?: boolean, parent?: THREE.Object3D) => THREE.Mesh;
type Label = (lines: string[], x: number, y: number, z: number, w?: number, h?: number, yaw?: number) => { mesh: THREE.Mesh; draw: (lines: string[]) => void };
interface Tools {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  colliders: THREE.Box3[];
  interactables: Interactable[];
  props: Record<string, THREE.Object3D>;
  box: Box;
  label: Label;
  action: (command: EchoCommand) => void;
}

/** A walkable archive with two sliding shelf rows and a protected demonstration booth. */
export function buildEchoWing({ scene, camera, colliders, interactables, props, box, label, action }: Tools) {
  function named<T extends THREE.Object3D>(object: T, id: string): T { object.name = id; props[id] = object; return object; }
  const wallX = (x: number, a: number, b: number, color = 0x4c625c) => box(color, x, 1.56, (a + b) / 2, .16, 3.12, b - a, true);
  const wallZ = (z: number, a: number, b: number, color = 0x4c625c) => box(color, (a + b) / 2, 1.56, z, b - a, 3.12, .16, true);
  const floor = (x0: number, x1: number, z0: number, z1: number, color = 0x586a62) => box(color, (x0 + x1) / 2, -.085, (z0 + z1) / 2, x1 - x0, .17, z1 - z0);
  floor(29, 35, -20.8, -1.8);
  floor(35, 48, -20.8, -4);
  floor(48, 52, -20.8, -1.8, 0x435b54);
  floor(29, 52, -4, -1.8, 0x657360);
  // Four real entrances: peron -> hall, hall -> archive, booth -> deck, archive -> east return.
  wallX(29, -20.8, -1.8);
  wallZ(-20.8, 29, 52);
  wallX(52, -20.8, -1.8);
  wallX(35, -20.8, -19.4);
  wallX(35, -17.2, -17);
  wallX(35, -8, -6.8);
  wallX(35, -4.6, -4);
  wallZ(-8, 29, 30.6); wallZ(-8, 33.4, 35);
  wallZ(-17, 29, 30.6); wallZ(-17, 33.4, 35);
  wallZ(-4, 35, 39.2); wallZ(-4, 41.8, 48);
  // The eastern return is latched from the inside. Its northern doorway stays open.
  wallX(48, -18.4, -13.6);
  wallX(48, -11.4, -4);
  wallZ(-4, 48, 48.65); wallZ(-4, 51.35, 52);
  const shortcut = named(box(0x8c8162, 50, 1.42, -4, 2.68, 2.84, .16), 'hotel_echo_shortcut31');
  const shortcutBlock = new THREE.Box3(); colliders.push(shortcutBlock);
  // The test booth has a full-height transparent body barrier, with no invisible collision across its door.
  box(0x4c625c, 35, .32, -12.5, .17, .64, 9, true);
  box(0x4c625c, 35, 2.91, -12.5, .17, .42, 9, true);
  const glass = named(new THREE.Mesh(new THREE.PlaneGeometry(9, 2.08), new THREE.MeshBasicMaterial({ color: 0xa4d2ca, transparent: true, opacity: .065, side: THREE.DoubleSide, depthWrite: false })), 'hotel_echo_glass31');
  glass.position.set(35.01, 1.67, -12.5); glass.rotation.y = Math.PI / 2; scene.add(glass);
  colliders.push(new THREE.Box3(new THREE.Vector3(34.91, .55, -17), new THREE.Vector3(35.09, 2.81, -8)));
  for (const z of [-16.9, -8.1]) box(0x9f9f83, 35, 1.6, z, .21, 3.2, .12);
  // High, narrow signs leave the pane and the actor's feet visible on a portrait phone.
  label(['RUANG GEMA', 'MASUK ARSIP · PEREKAM ←'], 32.0, 2.6, -2.02, 3.6, .6);
  label(['BILIK AMAN', 'AMATI PENGULANG LANGKAH →'], 34.78, 2.81, -11.25, 3.15, .43, -Math.PI / 2);
  label(['JALUR REKAM', 'MULAI DI GARIS KUNING'], 40.45, 2.63, -4.15, 3.3, .61, Math.PI);
  label(['← PERON', 'JALUR BALIK · KAIT DARI DALAM'], 50, 2.6, -3.82, 2.5, .62);
  label(['KAIT PINTU PERON', 'E · BUKA DARI SINI'], 50, 2.25, -4.19, 2.5, .56, Math.PI);
  // Cabinet alcove has only one opening. The second row physically covers it in its original detent.
  wallX(42, -20.8, -15.7, 0x5f6856);
  wallZ(-15.7, 35, 36.8, 0x5f6856); wallZ(-15.7, 39.2, 42, 0x5f6856);
  const archiveDoor = named(new THREE.Group(), 'hotel_echo_cabinet_door31');
  archiveDoor.position.set(39.09, 0, -19.75); scene.add(archiveDoor);
  const archiveLeaf = box(0x8b7855, -1.09, 1.27, 0, 2.18, 2.54, .18, false, archiveDoor);
  const archiveBlock = new THREE.Box3(); colliders.push(archiveBlock);
  box(0x5a6553, 36.83, 1.34, -19.92, .16, 2.68, .6, true);
  box(0x5a6553, 39.17, 1.34, -19.92, .16, 2.68, .6, true);
  box(0x5a6553, 38, 2.66, -19.92, 2.5, .13, .6);
  for (const y of [.5, 1.16, 1.82]) box(0xac9a71, 38, y, -20.03, 2.15, .055, .38);
  const original = named(new THREE.Group(), 'hotel_echo_original31'); scene.add(original);
  original.position.set(38, 1.12, -19.36);
  box(0x907653, 0, -.14, -.12, 1.85, .12, .6, false, original);
  for (let i = 0; i < 3; i++) {
    box([0xd9c087, 0xb6bb91, 0x9bba9d][i], (i - 1) * .49, 0, 0, .39, .18, .31, false, original);
    box(0x354d40, (i - 1) * .49, .097, 0, .19, .012, .11, false, original);
  }
  const archiveLatch = box(0xe0c169, -1.94, 1.18, .16, .25, .12, .16, false, archiveDoor);
  const archiveSign = label(['ARSIP ASLI · 05.45', 'RAK A TAHAN / RAK B BUKA'], 38, 2.95, -15.52, 2.7, .52);

  const rackRows = [-10, -15].map((z, i) => {
    const group = named(new THREE.Group(), `hotel_echo_rack_${i === 0 ? 'a' : 'b'}31`); scene.add(group);
    box(0x536359, 0, 1.3, 0, 6, 2.6, 1.2, false, group);
    box(0xb0a076, 0, .16, 0, 6.1, .17, 1.3, false, group);
    for (const y of [.42, 1.11, 1.8, 2.48]) {
      box(0xc0b28d, 0, y, 0, 5.9, .055, 1.28, false, group);
      if (y > 2.1) continue;
      for (let j = 0; j < 9; j++) {
        const x = -2.6 + j * .65;
        box([0x9b9173, 0x647d70, 0xb0a584][(j + i) % 3], x, y + .28, 0, .52, .48, .99, false, group);
        box(0xe6d8a8, x, y + .29, .507, .2, .11, .013, false, group);
        box(0xe6d8a8, x, y + .29, -.507, .2, .11, .013, false, group);
      }
    }
    for (const x of [-2.5, 2.5]) for (const side of [-1, 1]) box(0x2b4237, x, .1, side * .46, .25, .22, .28, false, group);
    group.position.set(i === 0 ? 44 : 39, 0, z);
    const block = new THREE.Box3(); colliders.push(block);
    const crank = new THREE.Group(); crank.position.set(i === 0 ? 36.4 : 45.5, 1.1, i === 0 ? -11.84 : -13.1); scene.add(crank);
    // Thin control stems are decorative. The recordable corridor stays free of
    // small solid props whose corners could fall between two recorded samples.
    box(0x8c8b68, crank.position.x, .78, crank.position.z, .12, 1.56, .12);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.31, .045, 8, 24), new THREE.MeshStandardMaterial({ color: 0xc6b078, roughness: .8 }));
    crank.add(ring); ring.rotation.x = Math.PI / 2;
    box(0xcfbd84, .24, .12, 0, .1, .34, .1, false, crank);
    const indicator = label([`RAK ${i === 0 ? 'A' : 'B'}`, i === 0 ? 'TUTUP JALUR REKAMAN' : 'BUKA PINTU ARSIP'], crank.position.x, 2.18, crank.position.z + (i === 0 ? -.14 : .14), 2.05, .56, i === 0 ? Math.PI : 0);
    for (const dz of [-.56, .56]) box(0xb1aa84, 41.5, .024, z + dz, 11.8, .032, .11);
    return { group, block, crank, indicator, z };
  });
  // Recording lane is recognisable by marks on the floor, not an opaque quest sheet.
  for (let z = -5.3; z > -13.4; z -= .6) {
    box(0xe3ca7b, 37.0, .018, z, .11, .025, .32);
    box(0x8fb8a4, 39.0, .018, z, .11, .025, .32);
  }
  box(0xe3ca7b, 38, .02, -5.3, 2, .03, .12);
  label(['REKAM LANGKAH KE UTARA', 'GARIS KUNING → RAK A'], 36.95, .48, -5.2, 2.45, .44, -Math.PI / 2);
  const manual = box(0xddd0a2, 31.98, 1.02, -4.9, .58, .04, .45);
  box(0x7c7658, 31.98, .5, -5.1, 1.5, 1, .72, true);
  label(['CATATAN RUANG GEMA', 'E · BACA CARA PEREKAM'], 31.98, 2.04, -5.35, 2.6, .6);
  box(0x6d7a66, 30.65, .95, -8.9, .8, 1.9, .85, true);
  const stowedRecorder = named(box(0xc1a369, 31.14, 1.15, -8.9, .18, .32, .56), 'hotel_echo_recorder31');
  box(0x263f37, 31.245, 1.19, -8.9, .02, .12, .28);
  label(['PEREKAM LAPANGAN', 'E · AMBIL'], 30.75, 2.26, -8.85, 1.8, .52, Math.PI / 2);

  // A real three-spool desk backs the forensic controls.
  box(0x8d7e5f, 31.8, .73, -19.15, 3.6, .15, 1.3, true);
  for (const x of [30.35, 33.25]) box(0x776e56, x, .35, -19.15, .15, .7, 1.1, true);
  const spools = [-1, 0, 1].map((offset, i) => {
    const spool = named(new THREE.Group(), 'hotel_echo_spool_' + i + '31'); spool.position.set(31.8 + offset, 1.07, -19.15); scene.add(spool);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .06, 20), new THREE.MeshStandardMaterial({ color: 0xbbad83, roughness: .7 })); spool.add(disc);
    box(0x304c3f, 0, .05, 0, .055, .09, .55, false, spool);
    box(0x304c3f, 0, .05, 0, .55, .09, .055, false, spool);
    box(0x435e4d, spool.position.x, .89, -19.15, .82, .16, .82);
    return spool;
  });
  const deckSign = label(['TIGA POTONGAN REKAMAN', 'ARSIP ASLI BELUM DIAMBIL'], 31.85, 2.62, -20.56, 3.7, .48);
  const finalReport = named(box(0xe8d6a8, 32.15, .835, -18.73, .58, .035, .38), 'hotel_echo_report31');
  const speaker = named(new THREE.Group(), 'hotel_echo_speaker31'); speaker.position.set(39, 2.5, -.7); scene.add(speaker);
  box(0x6c7866, 0, 0, 0, 1.15, .65, .45, false, speaker);
  for (let x = -.45; x <= .45; x += .12) box(0x2c463b, x, 0, .235, .045, .51, .025, false, speaker);
  box(0x7f896b, 39, 1.15, -.7, .12, 2.3, .12);
  const broadcastSign = label(['PENGUMUMAN RUANG GEMA', 'E · SAMBUNG REKAMAN ASLI'], 39, 1.61, -.58, 2.7, .55);
  const broadcastLamp = new THREE.PointLight(0xffd49a, 0, 10, 1.8); broadcastLamp.position.set(39, 2.9, -.8); scene.add(broadcastLamp);
  const fixtures = [[31.8, -5.5], [31.8, -12], [31.8, -18.8], [40.5, -7], [44.5, -12.5], [46, -18.6], [50, -12]].map(([x,z]) => {
    const light = new THREE.PointLight(0xbcd4c1, 12, 11, 1.8); light.position.set(x, 2.9, z); scene.add(light);
    box(0xc7cfaa, x, 3, z, .85, .1, .38);
    return light;
  });
  // Ceilings use beams rather than a hanging sign across the viewing aperture.
  box(0x263e35, 32, 3.22, -11.3, 6, .13, 19);
  box(0x293f35, 41.5, 3.38, -12.4, 13, .13, 16.8);
  for (const z of [-19.7, -12.5, -5]) box(0x6e7960, 41.5, 3.14, z, 13, .2, .2);

  const ghost = named(new THREE.Group(), 'hotel_pengulang_langkah31'); scene.add(ghost);
  box(0x819787, 0, 1.07, 0, .58, 1.09, .37, false, ghost);
  box(0xd1ccb0, 0, 1.79, 0, .38, .42, .33, false, ghost);
  for (const x of [-.09, .09]) box(0x283b2e, x, 1.84, .181, .049, .032, .024, false, ghost);
  box(0x2a3c31, 0, 1.66, .184, .17, .07, .024, false, ghost);
  const legs = [-1,1].map(side => box(0x475f4d, side * .15, .38, 0, .23, .76, .29, false, ghost));
  const arms = [-1,1].map(side => box(0x9cad94, side * .38, .98, .04, .14, .88, .18, false, ghost));
  const echoShadow = named(box(0x263c2f, 0, .025, 0, .65, .025, .46), 'hotel_echo_shadow31');
  const knock = named(new THREE.Group(), 'hotel_echo_knocker31'); knock.position.set(35.18, 1.32, -7.0); scene.add(knock);
  box(0xb69f69, 0, 0, 0, .1, .45, .25, false, knock);
  const knockRing = new THREE.Mesh(new THREE.TorusGeometry(.12, .025, 6, 16), new THREE.MeshStandardMaterial({ color: 0xd3bb7c, roughness: .7 }));
  knockRing.rotation.y = Math.PI / 2; knockRing.position.x = .09; knock.add(knockRing);
  label(['PINTU · KETUKAN', 'E · REKAM BUNYINYA'], 35.18, 2.15, -7.35, 1.65, .45, Math.PI / 2);
  label(['CATATAN KEJADIAN', 'PINTU → LANGKAH → RAK'], 31.9, 1.93, -20.56, 3.75, .48);
  const traceGeometry = new THREE.BufferGeometry();
  const traceLine = named(new THREE.Line(traceGeometry, new THREE.LineBasicMaterial({ color: 0xcacb89, transparent: true, opacity: .58, depthWrite: false })), 'hotel_echo_trace31');
  scene.add(traceLine); traceLine.frustumCulled = false;
  const items = new Map<EchoAction, Interactable>();
  function target(a: EchoAction, title: string, p: Point, radius = 1.6) {
    const item: Interactable = { id: 'hotel_echo_' + a, label: title, hint: 'Ruang Gema · E / Interaksi', position: new THREE.Vector3(p.x, 1.36, p.z), radius, enabled: false, onInteract: () => action({ kind: 'echo', action: a }) };
    interactables.push(item); items.set(a, item);
  }
  const P = L.ECHO_POINTS;
  target('briefing', 'Baca Catatan Ruang Gema', P.briefing, 1.8);
  target('recorder', 'Ambil Perekam Lapangan', P.recorder, 1.65);
  target('demo', 'Amati Pengulang di Balik Kaca', P.demo, 1.4);
  target('rackA', 'Putar Engkol Rak A · Tahan Jejak', P.rackA, 1.7);
  target('rackB', 'Putar Engkol Rak B · Buka Celah Arsip', P.rackB, 1.6);
  target('archive', 'Ambil Potongan Pita dari Laci Luar', P.archive, 1.55);
  target('console', 'Meja Rekonstruksi · Tiga Potongan', P.console, 1.5);
  target('shortcut', 'Buka Kait Pintu Peron dari Dalam', P.shortcut, 1.6);
  target('broadcast', 'Putar Pengumuman Asli di Peron', P.broadcast, 1.9);
  target('report', 'Baca Laporan Ruang Gema · 05.45', P.report, 1.6);
  target('knock', 'Ketuk Pintu · Rekam Bunyi', P.knock, 1.4);

  let state: HotelState | null = null, player: Point = { x: 30, z: 11 }, live = false;
  let signKey = '', traceKey = '', lastGhost = new THREE.Vector3();
  const ray = new THREE.Raycaster(), view = new THREE.Vector3(), head = new THREE.Vector3();
  const deckActions: readonly EchoAction[] = ['select0', 'select1', 'select2', 'reverse', 'swapLeft', 'swapRight', 'preview', 'seekBack', 'seekForward', 'reconstruct'];
  const portable: readonly EchoAction[] = ['record', 'stop', 'play'];
  function sync(s: HotelState | null, p: Point, active: boolean) {
    const changed = state !== s;
    state = s; player = p; live = active;
    const v = s?.echo;
    for (const item of items.values()) item.enabled = !!v && active && !!s?.active;
    if (!v) {
      ghost.visible = echoShadow.visible = traceLine.visible = original.visible = finalReport.visible = false;
      archiveDoor.rotation.y = 0; archiveDoor.updateMatrixWorld(true); archiveBlock.setFromObject(archiveLeaf);
      shortcut.visible = true; shortcutBlock.setFromCenterAndSize(shortcut.position, shortcut.scale);
      return;
    }
    const t = v.trace;
    for (const [index, row] of rackRows.entries()) {
      const fraction = index === 0 ? v.racks.positionA : v.racks.positionB;
      const bounds = L.echoRackBounds(fraction, index === 0 ? 'a' : 'b');
      row.group.position.set((bounds.minX + bounds.maxX) / 2, 0, row.z);
      row.block.set(new THREE.Vector3(bounds.minX - .05, 0, bounds.minZ - .05), new THREE.Vector3(bounds.maxX + .05, 2.6, bounds.maxZ + .05));
      row.crank.rotation.z = fraction * Math.PI * (index === 0 ? 8 : -8);
    }
    shortcut.visible = !v.shortcut;
    if (v.shortcut) shortcutBlock.makeEmpty(); else shortcutBlock.setFromCenterAndSize(shortcut.position, shortcut.scale);
    archiveDoor.rotation.y = v.broadcast ? Math.PI / 2 : 0;
    archiveDoor.updateMatrixWorld(true); archiveBlock.setFromObject(archiveLeaf);
    const ready = t.mode === 'playing' && t.blocked && t.blockedBy === 'a' && v.racks.positionA === 1 && v.racks.positionB === 1;
    original.visible = ready && !v.original;
    finalReport.visible = v.broadcast && v.broadcastClock === 7.2;
    stowedRecorder.visible = !v.recorder;
    const point = echoGhostPoint(v);
    ghost.visible = !!point && !v.broadcast;
    echoShadow.visible = ghost.visible;
    if (point) {
      ghost.position.set(point.x, 0, point.z);
      const dx = ghost.position.x - lastGhost.x, dz = ghost.position.z - lastGhost.z;
      if (changed || Math.hypot(dx, dz) > 1 || Math.hypot(dx, dz) < .00001) ghost.rotation.y = (point.yaw ?? 0) + Math.PI;
      else ghost.rotation.y = Math.atan2(dx, dz);
      echoShadow.position.set(point.x, .025, point.z);
      echoShadow.rotation.y = ghost.rotation.y;
      const walking = v.demo === 'watch' || t.mode === 'playing' && !t.blocked && t.delay === 0;
      const gait = v.demo === 'watch' ? v.demoClock : t.cursor;
      legs.forEach((leg, i) => leg.rotation.x = walking ? Math.sin(gait * 10 + i * Math.PI) * .28 : 0);
      arms.forEach(arm => arm.rotation.x = t.blocked ? -.85 : .12);
      lastGhost.copy(ghost.position);
    }
    const nextTraceKey = JSON.stringify([t.samples, v.broadcast]);
    if (nextTraceKey !== traceKey) {
      traceKey = nextTraceKey;
      const points = t.samples.map(sample => new THREE.Vector3(sample.x, .025, sample.z));
      traceGeometry.setFromPoints(points.length > 1 ? points : [new THREE.Vector3(), new THREE.Vector3()]);
    }
    traceLine.visible = v.recorder && t.samples.length > 1 && !v.broadcast;
    spools.forEach((spool, i) => {
      spool.rotation.y = v.deck.playing && v.deck.selected === i ? v.deck.position * (v.deck.reversed[i] ? -7 : 7) : 0;
      spool.scale.setScalar(v.original && v.deck.selected === i ? 1.08 : 1);
    });
    broadcastLamp.intensity = v.broadcast ? 26 : 0;
    fixtures.forEach((light, i) => { light.intensity = v.broadcast ? 20 : i >= 3 && t.mode === 'playing' ? 9 : 12; });
    const enable = (a: EchoAction, value: boolean) => { items.get(a)!.enabled &&= value; };
    enable('briefing', !v.started || v.demo === 'new');
    enable('recorder', !v.recorder);
    enable('demo', v.recorder && v.demo !== 'done');
    enable('rackA', v.demo === 'done' && !v.broadcast);
    enable('rackB', v.demo === 'done' && !v.broadcast);
    enable('archive', !v.original);
    enable('console', !v.broadcast);
    enable('shortcut', !v.shortcut && p.z < -4.15);
    enable('broadcast', !v.broadcast);
    enable('report', v.broadcast && v.broadcastClock === 7.2);
    enable('knock', !v.broadcast);
    items.get('rackA')!.label = v.racks.a ? 'Putar Engkol A · Buka Jalur Barat' : 'Putar Engkol A · Tahan Jejak Barat';
    items.get('rackB')!.label = v.racks.b ? 'Putar Engkol B · Tutup Celah Arsip' : 'Putar Engkol B · Buka Celah Arsip';
    const movingA = v.racks.positionA !== v.racks.a, movingB = v.racks.positionB !== v.racks.b;
    const key = [v.demo, v.original, v.reconstructed, v.broadcast, Math.floor(v.broadcastClock), v.racks.a, v.racks.b, movingA, movingB, t.blocked, ready].join('|');
    if (key !== signKey) {
      signKey = key;
      archiveSign.draw(['POTONGAN ARSIP ASLI', v.broadcast ? 'LEMARI TERBUKA · 05.45' : v.original ? 'PITA DIBAWA KE MEJA BARAT' : ready ? 'E · AMBIL DARI LACI LUAR' : 'RAK A TAHAN / RAK B BUKA']);
      rackRows[0].indicator.draw(['RAK A · ENGKOL', movingA ? 'RAK SEDANG BERGESER' : v.racks.a ? 'JALUR BARAT DITUTUP' : 'JALUR BARAT TERBUKA']);
      rackRows[1].indicator.draw(['RAK B · ENGKOL', movingB ? 'RAK SEDANG BERGESER' : v.racks.b ? 'CELAH ARSIP TERBUKA' : 'CELAH ARSIP TERTUTUP']);
      deckSign.draw(['TIGA POTONGAN REKAMAN', v.broadcast ? 'LAPORAN AKHIR · 05.45' : v.reconstructed ? 'PITA ASLI SIAP KE PERON' : v.original ? 'E · PUTAR / SUSUN DI MEJA' : 'AMBIL POTONGAN DI LACI UTARA']);
      broadcastSign.draw(['PENGUMUMAN RUANG GEMA', v.broadcast ? v.broadcastClock === 7.2 ? 'PENGUMUMAN ASLI · 05.45' : 'MEMUTAR · ' + v.broadcastClock.toFixed(0) + ' d' : v.reconstructed ? 'E · PUTAR PITA ASLI' : 'REKONSTRUKSI PITA DI MEJA']);
    }
  }
  function can(a: EchoAction, deckOpen = false): boolean {
    if (!state?.active) return false;
    if (deckActions.includes(a)) return deckOpen && Math.hypot(player.x - P.console.x, player.z - P.console.z) <= 1.8;
    if (portable.includes(a)) return live && state.echo.recorder && !deckOpen;
    const item = items.get(a);
    return !!(live && item?.enabled && Math.hypot(player.x - item.position.x, player.z - item.position.z) <= item.radius + .18);
  }
  function tick(s: HotelState, dt: number, p: Point, options: { tapeOnly?: boolean } = {}): HotelEffect | null {
    return tickEcho(s, dt, p, options);
  }
  function ghostPhoto(): boolean {
    if (!live || !state?.active || !ghost.visible) return false;
    camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
    head.copy(ghost.position).y += 1.78;
    const projected = view.copy(head).project(camera);
    if (Math.abs(projected.x) > .67 || Math.abs(projected.y) > .67 || projected.z < -1 || projected.z > 1 || head.distanceTo(camera.position) > 18) return false;
    ray.set(camera.position, view.copy(head).sub(camera.position).normalize()); ray.far = camera.position.distanceTo(head) + .25;
    const hit = ray.intersectObjects(scene.children.filter(object => object.visible && object !== glass && object !== traceLine), true).find(h => h.object.visible && h.object instanceof THREE.Mesh);
    return hit?.object.parent === ghost;
  }
  function isWatching(): boolean {
    return !!(live && state?.echo.started && state.echo.demo !== 'new' && player.x >= 29 && player.x < 35 && player.z > -17 && player.z < -8 && camera.getWorldDirection(view).x > .4);
  }
  sync(null, player, false);
  return { sync, can, tick, ghostPhoto, isWatching };
}
