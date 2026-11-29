import * as THREE from 'three';
import type { HotelState } from './hotel-case';
import type { Interactable } from './types';
import { MAIL_AREAS, MAIL_LOKETS, MAIL_POINTS as P, mailHeight, type MailPoint } from './hotel-mail-layout';
import { tickMail, mailReceiverStatus, type MailAction, type MailCommand } from './hotel-mail-case';

interface Tools {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  colliders: THREE.Box3[];
  interactables: Interactable[];
  props: Record<string, THREE.Object3D>;
  box(color: number, x: number, y: number, z: number, width: number, height: number, depth: number, solid?: boolean, parent?: THREE.Object3D): THREE.Mesh;
  label(lines: string[], x: number, y: number, z: number, width?: number, height?: number, yaw?: number): { mesh: THREE.Mesh; draw(lines: string[]): void };
  action(command: MailCommand): void;
}

const WALL = 0x697770, WOOD = 0x8f7654, BRASS = 0xc6ab62;
const DARK = 0x344843, PAPER = 0xf1dfaf, WEST = -Math.PI / 2;

export function buildMailWing({ scene, camera, colliders, interactables, props, box, label, action }: Tools) {
  function named<T extends THREE.Object3D>(object: T, id: string): T {
    object.name = 'hotel_mail_' + id + '34';
    props[object.name] = object;
    return object;
  }
  function group(id: string, x: number, y: number, z: number) {
    const object = named(new THREE.Group(), id);
    object.position.set(x, y, z);
    scene.add(object);
    return object;
  }
  function wallX(x: number, z0: number, z1: number, height = 3.5) {
    return box(WALL, x, height / 2, (z0 + z1) / 2, .16, height, z1 - z0, true);
  }
  function wallZ(z: number, x0: number, x1: number, height = 3.5) {
    return box(WALL, (x0 + x1) / 2, height / 2, z, x1 - x0, height, .16, true);
  }
  function sign(lines: string[], x: number, y: number, z: number, width = 2.7, height = .65, yaw = Math.PI) {
    return label(lines, x, y, z, width, height, yaw);
  }
  function outline(object: THREE.Mesh) {
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(object.geometry), new THREE.LineBasicMaterial({ color: 0xffe899, toneMapped: false }));
    lines.scale.setScalar(1.12);
    lines.visible = false;
    object.add(lines);
    return (selected: boolean) => { lines.visible = selected; };
  }

  for (const area of Object.values(MAIL_AREAS)) {
    box(area === MAIL_AREAS.courtyard ? 0x8a8872 : 0x66706a,
      (area.minX + area.maxX) / 2, -.1, (area.minZ + area.maxZ) / 2,
      area.maxX - area.minX, .2, area.maxZ - area.minZ);
  }
  // The office has one broad cross-corridor and three real counter branches.
  box(0x3b4b48, 90.5, 3.62, 24, 29, .2, 16);
  wallX(77, 13, 15);
  wallX(82, 13, 18);
  wallZ(16, 76, 77);
  wallX(76, 18, 35);
  wallZ(35, 76, 77.25, 1.1);
  wallZ(35, 80.9, 82, 1.1);
  wallX(82, 32, 35, 1.1);
  wallZ(18, 82, 105);
  wallX(105, 18, 32);
  wallZ(32, 82, 86);
  wallZ(32, 89, 105);
  for (const [x0, x1] of [[82, 84], [88, 92], [96, 100], [104, 105]]) {
    wallZ(24, x0, x1, .82);
  }
  for (const x of [84, 88, 92, 96, 100, 104]) wallX(x, 24, 29, .82);
  wallX(82, 24, 29);
  wallZ(31, 76, 78.05);
  wallZ(31, 80.95, 82);

  // This pane catches the first and last view of the receiver's demonstration.
  box(DARK, 82, .36, 20.35, .18, .72, 4.7, true);
  const pane = named(new THREE.Mesh(new THREE.BoxGeometry(.05, 2.5, 4.7), new THREE.MeshStandardMaterial({ color: 0x94beb1, transparent: true, opacity: .15, roughness: .3, depthWrite: false })), 'observation_glass');
  pane.position.set(82, 1.97, 20.35);
  scene.add(pane);
  colliders.push(new THREE.Box3(new THREE.Vector3(81.9, 0, 18), new THREE.Vector3(82.1, 3.4, 22.7)));
  for (const z of [18, 19.56, 21.13, 22.7]) box(BRASS, 81.95, 1.93, z, .1, 2.5, .045);
  for (const y of [.72, 1.96, 3.21]) box(BRASS, 81.95, y, 20.35, .1, .055, 4.7);
  box(DARK, 82, 3.23, 23.35, .18, .5, 1.3);
  sign(['LORONG LOKET', '11  /  12  /  13'], 81.86, 2.88, 23.35, 2.25, .58, WEST);
  for (const [x, z] of [[P.demo.x - .16, P.demo.z], [P.demo.x + .16, P.demo.z]]) {
    const print = box(BRASS, x, .013, z, .14, .026, .38);
    print.rotation.y = -.9;
  }
  sign(['BILIK PENGAMATAN', 'AMATI DARI BALIK KACA'], 76.15, 2.2, 20.4, 2.7, .62, -WEST);

  // A westbound staff passage loops back into the former workshop return lane.
  wallX(70, 13, 18, 1.45);
  wallX(73, 13, 15, 1.45);
  wallZ(15, 73, 76, 1.45);
  wallZ(18, 70, 76, 1.45);
  wallX(76, 15, 15.9);
  wallX(76, 17.7, 18);
  const shortcut = group('shortcut', 76, 0, 15.9);
  const shortcutLeaf = box(0x3f6b64, 0, 1.4, .9, .12, 2.8, 1.8, false, shortcut);
  box(BRASS, .09, 1.2, 1.55, .08, .25, .15, false, shortcut);
  const shortcutBlock = new THREE.Box3(); colliders.push(shortcutBlock);
  sign(['JALAN PINTAS', '← GANG BENGKEL'], 75.85, 2.9, 16.8, 2.6, .63, -WEST);

  sign(['KANTOR DISTRIBUSI', 'ALAMAT YANG HILANG'], 79.5, 2.82, 14.78, 4.0, .85);
  const briefing = named(box(WOOD, P.briefing.x, 1.4, P.briefing.z, 1.72, .85, .08), 'briefing');
  sign(['SURAT SHIFT PAGI', 'BACA ATURAN LOKET'], P.briefing.x, 1.45, P.briefing.z - .055, 1.65, .72);
  box(DARK, P.briefing.x, .48, P.briefing.z, .1, .92, .12);
  const envelopeTable = named(box(WOOD, 79.3, .72, 17.7, 1.9, .14, .65, true), 'envelope_table');
  for (const x of [78.55, 80.05]) box(DARK, x, .34, 17.7, .1, .68, .5, true);
  const envelope = named(box(PAPER, 79.3, .808, 17.7, .59, .035, .36), 'envelope');
  const seal = box(0x9d534b, 79.32, .83, 17.72, .15, .022, .14);
  sign(['AMPLOP • KAPAS', 'RUTE …7 / TUJUAN TERHAPUS'], 79.3, 1.62, 17.67, 2.45, .58);

  const board = group('destination_board', 84.3, 2.48, 19.7);
  box(DARK, 0, 0, 0, .15, 1.16, 2.65, false, board);
  const flap = group('destination_flap', 84.19, 2.48, 19.7);
  const boardSign = sign(['11', 'NOMOR TUJUAN'], 84.18, 2.48, 19.7, 2.5, 1.0, WEST);
  // The canvas sign rotates around the same pivot as the mechanical display.
  boardSign.mesh.parent?.remove(boardSign.mesh);
  flap.add(boardSign.mesh);
  boardSign.mesh.position.set(-.025, 0, 0);
  boardSign.mesh.rotation.y = WEST;
  box(BRASS, 84.3, 1.25, 19.7, .12, 2.5, .12, true);
  const cranks = ([1, 2, 3] as const).map((number, index) => {
    const point = P[('destination' + number) as 'destination1'];
    const lever = group('crank' + number, 80.7, 1.02, point.z);
    box(WOOD, .15, -.65, 0, .22, .5, .31, false, lever);
    box(DARK, .04, -.18, 0, .045, .62, .065, false, lever);
    const grip = box(BRASS, -.1, .11, 0, .38, .13, .15, false, lever);
    sign([MAIL_LOKETS[number].number], 80.67, .67, point.z, .36, .3, WEST);
    return { lever, grip, outline: outline(grip), number, index };
  });
  for (const [number, point] of Object.entries(MAIL_LOKETS)) {
    const index = Number(number) as 1 | 2 | 3;
    sign(['LOKET ' + point.number], point.x, 2.72, 28.6, 3.2, .75);
    box(DARK, point.x - 1.97, .6, 28.55, .1, 1.2, .45, true);
    box(DARK, point.x + 1.97, .6, 28.55, .1, 1.2, .45, true);
    const mailbox = named(box(0x355e59, point.x, 1.15, 31.5, 1.25, 1.6, .45, true), 'mailbox' + number);
    box(0x172a28, point.x, 1.35, 31.26, .82, .1, .035);
    sign(['KOTAK ' + point.number, index === 3 ? 'MELATI / RUTE 7' : 'KAPAS / RUTE ' + (index === 1 ? '4' : '7')], point.x, 2.32, 31.24, 2.1, .6);
    props['hotel_mail_box_outline' + number + '34'] = mailbox;
    for (let z = 23.6; z < 26.1; z += .6) box(BRASS, point.x, .012, z, .1, .025, .32);
  }
  const bookTable = named(box(WOOD, 94, .72, 27.02, 1.6, .14, .68, true), 'book_table');
  const book = named(box(PAPER, 94, .81, 27.02, .66, .055, .42), 'book');
  box(0x6b6050, 94, .845, 27.02, .035, .025, .42);
  sign(['BUKU DISTRIBUSI', 'ASAL + RUTE → KOTAK'], 94, 1.77, 27.28, 2.65, .64);
  for (const x of [93.24, 94.76]) box(DARK, x, .32, 27.02, .12, .64, .5, true);

  // The return tray and receipt share a visible desk in the quiet rear lobby.
  box(WOOD, 80, .76, 28.48, 1.5, .15, .65, true);
  const tray = named(box(DARK, 80, .86, 28.48, .73, .04, .47), 'tray');
  const returnedLetter = named(box(PAPER, 80, .9, 28.48, .56, .035, .32), 'returned_letter');
  const receipt = named(box(0xf8e4ad, 80, .9, 28.48, .34, .035, .52), 'receipt');
  sign(['BAKI BALASAN', 'SURAT / TANDA TERIMA'], 80, 1.7, 28.77, 2.3, .57);
  const exit = group('exit', 78.05, 0, 31);
  const exitLeaf = box(0x45675d, 1.45, 1.45, 0, 2.9, 2.9, .14, false, exit);
  box(BRASS, 2.5, 1.25, -.12, .13, .28, .08, false, exit);
  // The sliding leaf parks beside the opening, clear of the courtyard desk.
  box(BRASS, 77.95, 3.0, 31, 6.2, .1, .13);
  const exitBlock = new THREE.Box3(); colliders.push(exitBlock);
  sign(['PINTU KURIR PAGI', 'AMBIL TANDA TERIMA'], 79.5, 3.19, 30.83, 2.85, .55);
  box(WOOD, 79.5, .77, 33.75, 1.9, .16, .7, true);
  const reportBook = named(box(PAPER, 79.5, .88, 33.75, .64, .055, .44), 'report');
  sign(['LAPORAN SERAH TERIMA', 'KURIR PAGI · 06.30'], 79.5, 2.0, 34.2, 2.7, .62);

  for (const x of [76.8, 81.2]) {
    box(WOOD, x, .5, 34.0, .65, .13, 1.35, true);
    box(DARK, x, .28, 33.55, .44, .5, .12);
    box(DARK, x, .28, 34.45, .44, .5, .12);
  }
  sign(['PENGIRIMAN PAGI', '06.30'], 77.15, 2.15, 34.85, 1.9, .6);

  const receiver = group('receiver', 86, 0, 26);
  const boots = [-.15, .15].map(x => box(0x202d2b, x, .29, .04, .21, .58, .29, false, receiver));
  box(0x899185, 0, 1.15, 0, .65, 1.12, .36, false, receiver);
  box(0x4d5b55, 0, 1.72, -.03, .76, .16, .41, false, receiver);
  const head = group('head', 0, 0, 0);
  receiver.add(head); head.position.set(0, 1.86, .005);
  box(0xe1dbc3, 0, .12, .035, .4, .49, .32, false, head);
  // A blank oval is surrounded by a dark collar, with no facial features.
  box(0x283b37, 0, -.16, -.015, .47, .15, .36, false, head);
  const arms = [-.43, .43].map(x => box(0x8c9589, x, 1.13, 0, .16, .83, .19, false, receiver));
  for (const x of [-.43, .43]) box(0xd8d2b9, x, .67, .015, .14, .2, .14, false, receiver);
  const satchel = box(0x5d5140, -.31, .85, .25, .32, .4, .15, false, receiver);
  for (const [x, z] of [[78.5, 20], [89, 21], [99, 21], [94, 30], [79, 28]]) {
    box(0xe4cc8d, x, 3.42, z, .72, .12, .32);
    const lamp = new THREE.PointLight(0xffdfad, 18, 13, 1.8);
    lamp.position.set(x, 3.26, z); scene.add(lamp);
  }

  const items = new Map<MailAction, Interactable>();
  const itemProps: Partial<Record<MailAction, THREE.Mesh>> = {
    briefing, envelope, book, deliver1: props.hotel_mail_box_outline134 as THREE.Mesh,
    deliver2: props.hotel_mail_box_outline234 as THREE.Mesh, deliver3: props.hotel_mail_box_outline334 as THREE.Mesh,
    retrieve: returnedLetter, receipt, exit: exitLeaf, shortcut: shortcutLeaf, report: reportBook,
  };
  const definitions: [MailAction, string, string][] = [
    ['briefing', 'Baca Tugas Distribusi', 'Baca tugas'], ['demo', 'Amati Penerima Kosong', 'Amati'],
    ['destination1', 'Papan Tujuan · Loket 11', 'Loket 11'], ['destination2', 'Papan Tujuan · Loket 12', 'Loket 12'],
    ['destination3', 'Papan Tujuan · Loket 13', 'Loket 13'], ['envelope', 'Periksa Amplop Shift Pagi', 'Amplop'],
    ['book', 'Baca Buku Distribusi', 'Buku distribusi'], ['deliver1', 'Masukkan Surat ke Kotak 11', 'Kotak 11'],
    ['deliver2', 'Masukkan Surat ke Kotak 12', 'Kotak 12'], ['deliver3', 'Masukkan Surat ke Kotak 13', 'Kotak 13'],
    ['retrieve', 'Ambil Kembali Surat dari Baki', 'Ambil surat'], ['receipt', 'Ambil Tanda Terima', 'Tanda terima'],
    ['exit', 'Buka Pintu Kurir Pagi', 'Buka pintu'], ['shortcut', 'Buka Kait Jalan Pintas dari Dalam', 'Jalan pintas'],
    ['report', 'Catat Laporan 06.30', 'Laporan 06.30'],
  ];
  for (const [operation, title, shortLabel] of definitions) {
    const point = P[operation as keyof typeof P];
    const item: Interactable = {
      id: 'hotel_mail_' + operation, label: title, shortLabel, hint: 'Alamat yang Hilang · E / Interaksi',
      position: new THREE.Vector3(point.x, 1.2, point.z), radius: operation === 'book' ? .8 : operation === 'demo' ? 1.15 : 1.5,
      enabled: false, onInteract: () => action({ kind: 'mail', action: operation }),
    };
    const prop = itemProps[operation];
    if (prop) item.setTargetOutline = outline(prop);
    if (operation.startsWith('destination')) item.setTargetOutline = cranks[Number(operation.slice(-1)) - 1].outline;
    items.set(operation, item); interactables.push(item);
  }
  let current: HotelState | null = null, player: MailPoint = P.entry, live = false, boardKey = '';
  function sync(state: HotelState | null, position: MailPoint, active: boolean) {
    current = state; player = position; live = active;
    const value = state?.mail;
    const boardValue = value?.board;
    const remaining = boardValue?.remaining ?? 0;
    flap.rotation.z = Math.sin(remaining * Math.PI) * .9;
    cranks.forEach(control => control.lever.rotation.z = boardValue?.target === control.number ? -.4 : 0);
    const status = value?.briefed ? mailReceiverStatus(value) : null;
    const key = [boardValue?.settled, boardValue?.target, status?.phase].join('|');
    if (key !== boardKey) {
      boardKey = key;
      boardSign.draw([MAIL_LOKETS[boardValue?.settled ?? 1].number,
        status?.phase === 'board' ? 'BERALIH → ' + status.number : status?.phase === 'moving' ? 'SOSOK MENUJU ' + status.number : status?.phase === 'finished' ? 'PENGIRIMAN SELESAI' : status ? 'SOSOK MENUNGGU' : 'NOMOR TUJUAN']);
    }
    const pose = value?.ghost ?? { x: 86, z: 26, yaw: Math.PI };
    receiver.position.set(pose.x, 0, pose.z);
    receiver.rotation.y = pose.yaw;
    receiver.visible = !!value?.briefed;
    const moving = status?.phase === 'moving';
    const elapsed = state?.elapsed ?? 0;
    boots.forEach((boot, index) => boot.rotation.x = moving ? .27 * Math.sin(elapsed * 7 + index * Math.PI) : 0);
    arms.forEach((arm, index) => arm.rotation.x = moving ? -.13 * Math.sin(elapsed * 7 + index * Math.PI) : 0);
    const requested = MAIL_LOKETS[boardValue?.target ?? 1];
    head.rotation.y = remaining > 0 ? Math.atan2(requested.x - pose.x, requested.z - pose.z) - pose.yaw : 0;
    satchel.rotation.z = moving ? .05 * Math.sin(elapsed * 5) : 0;
    shortcut.rotation.y = value?.shortcutOpen ? Math.PI / 2 : 0;
    shortcut.updateMatrixWorld(true); shortcutBlock.setFromObject(shortcutLeaf);
    exit.position.x = value?.exitOpen ? 74.9 : 78.05;
    exit.updateMatrixWorld(true); exitBlock.setFromObject(exitLeaf);
    returnedLetter.visible = value?.letter === 'tray';
    receipt.visible = value?.letter === 'delivered' && !value?.receiptTaken;
    envelope.visible = seal.visible = !value?.envelopeRead;
    for (const [operation, item] of items) {
      let available = !!value && active && !!state?.active;
      if (value) {
        switch (operation) {
          case 'briefing': available &&= !value.briefed; break;
          case 'demo': available &&= value.briefed && value.demo === 'new'; break;
          case 'destination1': case 'destination2': case 'destination3': available &&= value.demo === 'done' && value.letter !== 'delivered'; break;
          case 'envelope': available &&= value.briefed; break;
          case 'book': available &&= value.demo === 'done'; break;
          case 'deliver1': case 'deliver2': case 'deliver3': available &&= value.address === 2 && value.letter === 'held'; break;
          case 'retrieve': available &&= value.letter === 'tray'; break;
          case 'receipt': available &&= value.letter === 'delivered' && !value.receiptTaken; break;
          case 'exit': available &&= value.receiptTaken && !value.exitOpen; break;
          case 'shortcut': available &&= !value.shortcutOpen && position.x > 76; break;
          case 'report': available &&= value.exitOpen; break;
        }
      }
      if (operation.startsWith('destination') && status) item.hint = status.text;
      item.enabled = available;
    }
  }
  function can(operation: MailAction): boolean {
    const item = items.get(operation);
    return !!(current?.active && live && item?.enabled && Math.hypot(player.x - item.position.x, player.z - item.position.z) <= item.radius + .18);
  }
  const ray = new THREE.Raycaster(), target = new THREE.Vector3(), direction = new THREE.Vector3();
  function ghostPhoto(): boolean {
    if (!live || !receiver.visible) return false;
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    head.getWorldPosition(target); target.y += .1;
    direction.copy(target).project(camera);
    if (Math.abs(direction.x) > .75 || Math.abs(direction.y) > .8 || direction.z < -1 || direction.z > 1 || target.distanceTo(camera.position) > 19) return false;
    ray.set(camera.position, direction.copy(target).sub(camera.position).normalize()); ray.far = target.distanceTo(camera.position) + .3;
    const hit = ray.intersectObjects(scene.children.filter(object => object.visible), true).find(intersection => {
      const mesh = intersection.object as THREE.Mesh;
      return mesh.isMesh && mesh.visible && !(mesh.material instanceof THREE.MeshStandardMaterial && mesh.material.transparent && mesh.material.opacity < .3);
    });
    let parent: THREE.Object3D | null = hit?.object ?? null;
    while (parent) { if (parent === receiver) return true; parent = parent.parent; }
    return false;
  }
  sync(null, P.entry, false);
  return {
    sync, can,
    tick: (state: HotelState, dt: number, position: MailPoint) => tickMail(state, dt, position, point => !colliders.some(collider => !collider.isEmpty()
      && collider.max.y > .05 && collider.min.y < 2.2
      && point.x + .34 > collider.min.x && point.x - .34 < collider.max.x
      && point.z + .34 > collider.min.z && point.z - .34 < collider.max.z)),
    ghostPhoto,
    isWatching: () => !!(live && current?.mail.demo === 'watch'),
    groundHeightAt: mailHeight,
  };
}
