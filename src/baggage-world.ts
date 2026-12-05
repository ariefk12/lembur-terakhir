import * as THREE from 'three';
import { flashlightRig, getFlashlightCookie } from './flashlight-rig';
import { GroundNavigator } from './ground-navigation';
import type { GraphicsQuality, Interactable } from './types';
import { BaggageUI, type BaggagePanel } from './baggage-ui';
import {
  createBaggageCase, bagAction, tickBaggage, baggageCatch, bagPosition,
  carriedBaggage, baggageLabel, baggageReceipt, BAGGAGE_MANIFEST_TEXT,
  type BaggageAction, type BaggageState, type BagId,
} from './baggage-case';
import { BAGGAGE_BOUNDS, BAGGAGE_BAGS, BAGGAGE_PATHS, BAGGAGE_RINI_PATH, baggagePathPoint, isBaggageWalkable } from './baggage-config';

export interface BaggageWorldSenses {
  active: boolean;
  player: { x: number; z: number; yaw?: number };
  flashlight?: boolean;
  reduced?: boolean;
  hidden?: boolean;
}
export interface BaggageWorldCallbacks {
  onAction(action: BaggageAction): void;
  onExit(returnAt?: 'waiting' | 'peron'): void;
  onWarning?(message: string): void;
  onCue?(cue: 'step' | 'bell' | 'door' | 'appear' | 'handoff', position: { x: number; y: number; z: number }): void;
  onCaught?(pose: { x: number; z: number; yaw: number }, penalty: number): void;
  onModalChange?(open: boolean): void;
  onAim?(target: { x: number; z: number }): void;
  onEvidence?(id: string, title: string, note: string): void;
}
const BAG_IDS: BagId[] = ['circle', 'triangle', 'blank'];
const POINTS = {
  scale: { x: 13, z: 5 }, manifest: { x: 11, z: 7 }, belt: { x: 20, z: 5 },
  console: { x: 18.7, z: 3.5 }, gate: { x: 18.3, z: -4.2 }, staff: { x: 13, z: -11 },
  rini: { x: 5, z: 5 }, clerk: { x: 12, z: 3 }, receipt: { x: 11, z: 3 },
};
export function baggageWorldLocation(p: { x: number; z: number }): string {
  if (p.x >= 17) return p.z < -5 ? 'Gudang Bagasi' : 'Ruang Sortir';
  if (p.x >= 9.2) return p.z < -9 ? 'Lorong Staf' : 'Loket Klaim';
  return p.z < 2 ? 'Peron Penjemputan' : 'Ruang Tunggu';
}

/** A continuous chapter scene. The parent terminal enters through a physical doorway. */
export function buildBaggageWorld(camera: THREE.PerspectiveCamera, callbacks: BaggageWorldCallbacks) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0d1b21); scene.fog = new THREE.FogExp2(0x1b3031, .019);
  scene.add(new THREE.HemisphereLight(0xc6dfd0, 0x243a30, 1.2));
  const sky = new THREE.DirectionalLight(0xb6c7d0, 1.1); sky.position.set(3, 9, 6); scene.add(sky);
  const flashlight = new THREE.SpotLight(0xf2e7be, 48, 26, .43, .6, 1.2), flashlightTarget = new THREE.Object3D();
  flashlight.name = 'baggage_flashlight26'; flashlight.shadow.mapSize.set(512, 512); flashlight.target = flashlightTarget; scene.add(flashlight, flashlightTarget);
  const direction = new THREE.Vector3(), rigAim = new THREE.Vector3();
  const colliders: THREE.Box3[] = [], interactables: Interactable[] = [], props: Record<string, THREE.Object3D> = {};
  const beltColliders=new Set<THREE.Box3>();
  const cube = new THREE.BoxGeometry(1, 1, 1), materials = new Map<number, THREE.MeshStandardMaterial>();
  const mat = (color: number) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .83 }));
    return materials.get(color)!;
  };
  const box = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, solid = false, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(cube, mat(color)); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); mesh.receiveShadow = true; parent.add(mesh);
    if (solid) colliders.push(new THREE.Box3(new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2), new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2)));
    return mesh;
  };
  const sign = (lines: string[], x: number, y: number, z: number, width = 3, height = .9, yaw = 0) => {
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 384;
    const ctx = canvas.getContext('2d')!, texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }));
    mesh.position.set(x, y, z); mesh.rotation.y = yaw; scene.add(mesh);
    const draw = (text: string[]) => {
      ctx.fillStyle = '#173c36'; ctx.fillRect(0, 0, 1024, 384); ctx.strokeStyle = '#c5b58a'; ctx.lineWidth = 7; ctx.strokeRect(7, 7, 1010, 370);
      ctx.textAlign = 'center'; text.forEach((line, index) => { ctx.fillStyle = index ? '#d8e2c5' : '#f2db9d'; ctx.font = `${index ? '' : 'bold '}42px monospace`; ctx.fillText(line, 512, 90 + index * 108, 980); }); texture.needsUpdate = true;
    };
    draw(lines); return { mesh, draw };
  };
  const wall = (axis: 'x' | 'z', fixed: number, min: number, max: number, gaps: Array<[number, number]> = []) => {
    let start = min;
    const segment = (a: number, b: number) => {
      if (b - a < .01) return;
      if (axis === 'x') box(0x61776b, fixed, 2.1, (a + b) / 2, .18, 4.2, b - a, true);
      else box(0x61776b, (a + b) / 2, 2.1, fixed, b - a, 4.2, .18, true);
    };
    for (const gap of gaps) { segment(start, gap[0]); start = gap[1]; }
    segment(start, max);
  };
  for (const b of [
    { minX: -9.2, maxX: 9.2, minZ: -15, maxZ: 9.2 },
    { minX: 9.2, maxX: 17, minZ: 2, maxZ: 9.2 },
    { minX: 17, maxX: 31, minZ: -15, maxZ: 9.2 },
    { minX: 9.2, maxX: 17, minZ: -15, maxZ: -9.2 },
  ]) {
    box(0x435d52, (b.minX + b.maxX) / 2, -.09, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, .18, b.maxZ - b.minZ);
    box(0x263d37, (b.minX + b.maxX) / 2, 4.35, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, .14, b.maxZ - b.minZ);
  }
  wall('x', -9.2, -15, 9.2); wall('x', 31, -15, 9.2); wall('z', -15, -9.2, 31); wall('z', 9.2, -9.2, 31);
  wall('z', 2, -9.2, 9.2, [[-1.4, 1.4]]);
  wall('x', 9.2, -15, 9.2, [[-13.4, -10.6], [4.1, 6.9]]);
  wall('x', 17, -15, 9.2, [[-13.4, -10.6], [4.1, 6.9]]);
  wall('z', 2, 9.2, 17); wall('z', -9.2, 9.2, 17);
  wall('z', -5, 17, 31, [[17.5, 26], [27.65, 28.35], [29.65,30.35]]);
  const gate = new THREE.Group(); gate.name = 'baggage_sorting_gate26'; scene.add(gate); props.baggage_sorting_gate26 = gate;
  for (let x = 22.1; x < 26; x += .25) box(0xa8b1a1, x, 1.5, -5, .055, 3, .08, false, gate);
  box(0xa8b1a1, 24, .2, -5, 4, .1, .1, false, gate); box(0xa8b1a1, 24, 2.8, -5, 4, .1, .1, false, gate);
  const gateCollider = new THREE.Box3(); colliders.push(gateCollider);
  const sideGate = new THREE.Group();sideGate.name='baggage_side_gate26';scene.add(sideGate);props.baggage_side_gate26=sideGate;
  for(let x=17.55;x<19.1;x+=.25)box(0xa8b1a1,x,1.5,-5,.055,3,.08,false,sideGate);
  const sideGateCollider=new THREE.Box3();colliders.push(sideGateCollider);
  // A waist-low sill keeps the viewing window safe while the belt passes above it.
  box(0x61776b,20.55,.35,-5,2.9,.7,.18,true);
  const window=new THREE.Mesh(new THREE.PlaneGeometry(2.9,2.1),new THREE.MeshStandardMaterial({color:0x9bb5a8,transparent:true,opacity:.08,side:THREE.DoubleSide,depthWrite:false}));window.position.set(20.55,1.8,-5);scene.add(window);
  sign(['CONTOH AMAN','AMATI KOPER MELALUI KACA'],18.4,2.65,-4.82,3.2,.8);

  const staffGate = box(0x8b8f69, 9.2, 1.45, -12, .18, 2.9, 2.8), staffCollider = new THREE.Box3(); colliders.push(staffCollider); props.baggage_staff_gate26 = staffGate;
  sign(['RUANG TUNGGU', 'LOKET PENITIPAN →'], 0, 2.8, 8.99, 6, .9, Math.PI);
  sign(['LOKET KLAIM', 'MANIFEST & TIMBANGAN →'], 9.4, 2.75, 5.5, 3.3, .9, Math.PI / 2);
  sign(['RUANG SORTIR', 'AMATI DARI BALIK TERALIS'], 17.2, 2.75, 5.5, 3.5, .9, Math.PI / 2);
  sign(['GUDANG BAGASI', 'TERALIS DIBUKA SETELAH CONTOH'], 24, 2.9, -4.82, 4.8, .85);
  sign(['PINTU STAF', 'KAIT DI SISI GUDANG'], 13, 2.6, -9.4, 3.6, .85, Math.PI);
  sign(['PERON PENJEMPUTAN', '← RUANG TUNGGU'], 3.2, 2.8, -14.75, 5, 1, Math.PI);
  for (const [x, z] of [[0, 5.8], [13, 6], [24, 4], [24, -10], [13, -12], [0, -9]]) {
    const lamp = new THREE.PointLight(0xe1dbb2, 25, 16, 1.5); lamp.position.set(x, 3.1, z); scene.add(lamp); box(0xd4d6b7, x, 3.4, z, 1.4, .08, .3);
  }
  // Aisles around the benches remain wide enough to carry a suitcase.
  for (const x of [-6, 7.1]) { box(0x7e8061, x, .45, 7.8, 3.2, .9, .6, true); box(0x697562, x, .95, 8.05, 3.2, .75, .12); }
  box(0x88775a, 11, .6, 7.8, 2.3, 1.2, .8, true);
  sign(['MANIFEST PENITIPAN', 'E · BACA BERAT DAN CAP'], 11, 1.9, 7.9, 3, .9, Math.PI);
  box(0x4a5e55, 13, .55, 5, 1.7, 1.1, 1.2, true);
  const scalePan = box(0xb1b89c, 13, 1.15, 5, 1.8, .1, 1.3); props.baggage_scale_pan26 = scalePan;
  const scaleNeedle = box(0xd0b06a, 13, 1.8, 5.5, .035, .5, .035); props.baggage_scale_needle26 = scaleNeedle;
  const scaleDisplay = sign(['TIMBANGAN', '0 KG'], 13, 2.3, 5.65, 2.3, .7, Math.PI);
  box(0x6e7e62, 17.65, .6, 3.5, .65, 1.2, 1.8, true);
  const consoleLights = [0, 1].map(index => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 8), new THREE.MeshBasicMaterial({ color: 0x4d5d40 })); lamp.position.set(18.04, 1.5, 3.1 + index * .8); scene.add(lamp); return lamp;
  });
  sign(['KONSOL BAN', 'A ○ 01  |  B △ 02'], 18.02, 2.2, 3.5, 3, .8, Math.PI/2);
  const rollers: THREE.Mesh[] = [];
  const beltSegment = (a: { x: number; z: number }, b: { x: number; z: number }) => {
    const length = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z), center = new THREE.Vector3((a.x + b.x) / 2, .55, (a.z + b.z) / 2);
    const root = new THREE.Group(); root.position.copy(center); root.rotation.y = yaw; scene.add(root);
    box(0x314d49, 0, 0, 0, 1.08, .25, length, false, root);
    for (const side of [-1, 1]) box(0x9ca48e, side * .56, .2, 0, .07, .3, length, false, root);
    for (let t = .2; t < length; t += .45) {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .9, 8), mat(0x667d6d)); roller.rotation.z = Math.PI / 2; roller.position.z = t - length / 2; root.add(roller); rollers.push(roller);
    }
    for (let distance = 0; distance <= length; distance += .3) {
      const fraction = Math.min(1, distance / length), x = a.x + (b.x - a.x) * fraction, z = a.z + (b.z - a.z) * fraction;
      const collider=new THREE.Box3(new THREE.Vector3(x - .48, 0, z - .48), new THREE.Vector3(x + .48, .8, z + .48));
      colliders.push(collider);beltColliders.add(collider);
    }
  };
  const renderedSegments = new Set<string>();
  for (const points of Object.values(BAGGAGE_PATHS)) for (let index = 1; index < points.length; index++) {
    const a = points[index - 1], b = points[index], key = [a.x,a.z,b.x,b.z].join('|');
    if (renderedSegments.has(key)) continue;
    renderedSegments.add(key); beltSegment(a, b);
  }
  // The return line is shown by arrows and a protected wide aisle at the south wall.
  sign(['MULAI BAN', 'LETAKKAN KOPER DI SINI'], 19.2, 2, 5.1, 2.8, .8, Math.PI / 2);
  sign(['LINTASAN BALIK ↩', 'SALAH KIRIM BISA DIULANG'], 25.5, 2.7, 8.9, 4.5, .9, Math.PI);
  const rackA = sign(['RAK A · ○ 01', 'CAP LINGKARAN'], 20, 2.7, -9, 3.2, .8);
  const rackB = sign(['RAK B · △ 02 / □ 03', 'SEGITIGA & KOTAK'], 28, 2.7, -9, 3.4, .8);
  for (const x of [20, 28]) { box(0x7c8061, x, .375, -8, 2, .75, 1.2, true); for (const dx of [-1, 1]) box(0x94967b, x + dx, 1.3, -8.5, .1, 2.6, .1); }
  sign(['KAIT PINTU STAF', 'E · BUKA PUTARAN KE PERON'], 13, 2, -10.8, 3.5, .8, Math.PI);
  box(0xb9a573, 13, 1.2, -10.7, .35, .14, .1);
  const person = (name: string, color: number, point: { x: number; z: number }) => {
    const root = new THREE.Group(); root.name = name; root.position.set(point.x, 0, point.z); scene.add(root); props[name] = root;
    box(color, 0, 1.12, 0, .5, .85, .3, false, root); box(0xd4c49f, 0, 1.75, 0, .3, .36, .3, false, root);
    const legs = [-1, 1].map(side => box(0x223e36, side * .14, .43, 0, .18, .86, .22, false, root));
    const arms = [-1,1].map(side => box(color, side * .34, 1.1, 0, .15, .8, .2, false, root));
    return { root, legs, arms };
  };
  const rini = person('baggage_rini26', 0x8a6c7c, POINTS.rini), clerk = person('baggage_clerk26', 0x778571, POINTS.clerk);
  sign(['IBU RINI', 'LOKET SERAH TERIMA'], 5, 2.5, 5, 2.7, .8);
  box(0x7f7156, 14.9, .6, 3, 1.5, 1.2, 1, true);
  sign(['PENITIPAN PETUGAS', 'TANDA TERIMA DI LOKET'], 15, 2.4, 2.2, 2.6, .8);
  box(0x7f7156,11,.55,2.6,1.2,1.1,.65,true);
  const receiptPaper = box(0xe0d3a7, 11, 1.2, 3, .55, .035, .4); props.baggage_receipt26 = receiptPaper;
  const spirit = person('baggage_penunggu26', 0x39483f, { x: 24, z: -9 });
  props[spirit.root.name]=spirit.root;
  const cloth = box(0xcec8ac, 0, 1.78, .16, .34, .42, .045, false, spirit.root); (cloth.material as THREE.MeshStandardMaterial).emissive.setHex(0x171e15);
  for (const side of [-1, 1]) box(0x141f1a, side * .07, 1.79, .19, .04, .04, .015, false, spirit.root);
  sign(['PENUNGGU BARANG TITIPAN', 'IA MENGIKUTI KOPER TANPA NAMA'], 24, 2.7, -14.8, 5.5, .95);
  const bagModels = {} as Record<BagId, { root: THREE.Group; target: Interactable; label: ReturnType<typeof sign>; collider: THREE.Box3 }>;
  for (const [index, id] of BAG_IDS.entries()) {
    const root = new THREE.Group(); root.name = `baggage_${id}26`; scene.add(root); props[root.name] = root;
    box([0x8c714f, 0x567777, 0x685f68][index], 0, .38, 0, .68, .7, .4, false, root);
    for (const x of [-.27, .27]) box(0x263c32, x, .38, .215, .055, .7, .025, false, root);
    box(0xb4af8b, 0, .81, 0, .28, .045, .07, false, root); for (const side of [-1, 1]) box(0xb4af8b, side * .14, .75, 0, .04, .14, .07, false, root);
    const label = sign([id === 'blank' ? '□ 03 · NAMA KOSONG' : id === 'circle' ? '○ 01 · 5 KG' : '△ 02 · 8 KG'], 0, 0, 0, 1.6, .42);
    label.mesh.removeFromParent(); root.add(label.mesh); label.mesh.position.set(0, .66, .23);
    const collider = new THREE.Box3(); colliders.push(collider);
    const target: Interactable = { id: `baggage_bag_${id}`, label: `Koper ${id === 'circle' ? '○ 01' : id === 'triangle' ? '△ 02' : '□ 03 · Tanpa Nama'}`, hint: 'E / Interaksi · Periksa, ambil, atau putar koper', position: new THREE.Vector3(), radius: 1.8, enabled: false, onInteract: () => callbacks.onAction({ kind: 'inspect', bag: id }) };
    interactables.push(target); bagModels[id] = { root, target, label, collider };
  }
  const nav = new GroundNavigator(colliders, .4, { bounds: BAGGAGE_BOUNDS, isWalkable: isBaggageWalkable });
  const ghostNav=new GroundNavigator(colliders.filter(collider=>!beltColliders.has(collider)),.25,{bounds:BAGGAGE_BOUNDS,isWalkable:isBaggageWalkable});
  let ghostHeight=0;
  let state: BaggageState | null = null;
  let senses: BaggageWorldSenses = { active: false, player: { x: 2, z: 7 } };
  let visualKey = '', ghostPath: Array<{ x: number; z: number }> = [], planAt = -100, stepAt = -100, labelKeys = new Map<BagId, string>();
  let lastPanel: BaggagePanel | null = null;
  const close = () => { ui.close(); lastPanel = null; };
  const ui = new BaggageUI({
    onAction: action => callbacks.onAction(action),
    onExit: () => callbacks.onExit(),
    onInspect: bag => callbacks.onAction({ kind: 'inspect', bag }),
    onDrop: () => {
      const point = safeDrop();
      if (point) callbacks.onAction({ kind: 'drop', point });
      else callbacks.onWarning?.('Belum ada ruang kosong di dekatmu. Mundur sedikit dari rak atau ban sebelum meletakkan koper.');
    },
    onModalChange: open => {
      callbacks.onModalChange?.(open);
      if (!open && lastPanel === 'demo' && state?.demo) callbacks.onAim?.(state.ghost);
    },
  });
  const openPanel = (panel: BaggagePanel, message = '', bag?: BagId) => {
    if (!state || !senses.active && !ui.isOpen()) return;
    lastPanel = panel; ui.open(panel, message, bag);
  };
  const target = (id: string, label: string, point: { x: number; z: number }, onInteract: () => void, radius = 1.9) => {
    const item: Interactable = { id: 'baggage_' + id, label, hint: 'Bagasi Tanpa Pemilik · E / Interaksi', position: new THREE.Vector3(point.x, 1.35, point.z), radius, enabled: false, onInteract };
    interactables.push(item); return item;
  };
  target('manifest', 'Manifest · Baca Cap dan Berat', POINTS.manifest, () => callbacks.onAction({ kind: 'manifest' }));
  target('scale', 'Timbangan · Letakkan Koper', POINTS.scale, () => openPanel('scale'));
  target('console', 'Konsol Ban · Wesel A / B', {x:18.04,z:3.5}, () => openPanel('conveyor'));
  target('demo', 'Teralis · Contoh Penunggu Koper', { x: 18.3, z: -3 }, () => openPanel('demo'), 2.1);
  target('gate', 'Kait Teralis Ruang Sortir', { x: 18.3, z: -4.7 }, () => callbacks.onAction({ kind: 'gate' }), 1.7);
  target('staff', 'Kait Pintu Staf · Buka Jalur Peron', POINTS.staff, () => callbacks.onAction({ kind: 'staff_latch' }));
  target('rini', 'Rini · Serah Terima Koper', POINTS.rini, () => openPanel('delivery'));
  target('clerk', 'Petugas · Titipkan Koper', POINTS.clerk, () => openPanel('delivery'));
  target('receipt', 'Loket · Baca Tanda Terima', POINTS.receipt, () => callbacks.onAction({ kind: 'receipt' }), 1.7);
  const exit = (returnAt: 'waiting' | 'peron') => {
    if (!state || !senses.active) return;
    if (carriedBaggage(state)) {
      const point = safeDrop();
      if (!point) { callbacks.onWarning?.('Dekati tempat kosong di sisi pintu untuk menitipkan koper sebelum kembali ke terminal.'); return; }
      const effect = bagAction(state, { kind: 'drop', point }, { player: senses.player });
      if (!effect.ok) { callbacks.onWarning?.(effect.message); return; }
      callbacks.onWarning?.('Koper diletakkan di sisi pintu penitipan. Kamu dapat mengambilnya ketika kembali.');
    }
    callbacks.onExit(returnAt);
  };
  const waitingExit = target('return_waiting', 'Pintu Ruang Tunggu · Kembali / Simpan', { x: -5, z: 7 }, () => exit('waiting'));
  const platformExit = target('return_peron', 'Pintu Peron · Kembali ke Terminal', { x: 4, z: -11 }, () => exit('peron'));
  sign(['PINTU TERMINAL', 'E · KEMBALI / SIMPAN'], -5, 2.3, 8.95, 3, .9, Math.PI);
  sign(['PINTU PERON', 'E · KEMBALI KE TERMINAL'], 4, 2.3, -14.75, 3.2, .9, Math.PI);
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  function clearSight(from: { x: number; y?: number; z: number }, to: { x: number; y?: number; z: number }, throughGate = false): boolean {
    const start = new THREE.Vector3(from.x, from.y ?? 1.5, from.z), end = new THREE.Vector3(to.x, to.y ?? 1.5, to.z), distance = start.distanceTo(end);
    if (distance < .05) return true;
    ray.set(start, end.sub(start).normalize());
    return !colliders.some(box => !box.isEmpty() && box.max.y >= 2.6 && !(throughGate && (box === gateCollider || box === sideGateCollider))
      && ray.intersectBox(box, hit) && hit.distanceTo(start) > .08 && hit.distanceTo(start) < distance - .15);
  }
  function near(point: { x: number; z: number }, radius = 2.3): boolean {
    return Math.hypot(senses.player.x - point.x, senses.player.z - point.z) <= radius && clearSight({ ...senses.player, y: camera.position.y }, point, true);
  }
  function safeDrop(): { x: number; z: number } | null {
    if (!state) return null;
    const p = senses.player, yaw = p.yaw ?? camera.rotation.y;
    for (const distance of [1.2, 1.5, 1]) for (const offset of [0, .6, -.6, 1.1, -1.1, Math.PI]) {
      const point = { x: p.x - Math.sin(yaw + offset) * distance, z: p.z - Math.cos(yaw + offset) * distance };
      if (!nav.free(point.x, point.z, .43) || !nav.clear(p, point)) continue;
      if (BAG_IDS.some(id => state!.bags[id].location !== 'carried' && Math.hypot(bagPosition(state!, id).x - point.x, bagPosition(state!, id).z - point.z) < .9)) continue;
      return point;
    }
    return null;
  }
  const effectEvidence = (effect: ReturnType<typeof bagAction>) => {
    if (effect.evidence) callbacks.onEvidence?.(effect.evidence.id, effect.evidence.title, effect.evidence.note);
    if (effect.cue) callbacks.onCue?.(effect.cue === 'bell' ? 'bell' : effect.cue === 'receipt' ? 'handoff' : effect.cue === 'calm' ? 'appear' : 'door', { x: senses.player.x, y: 1.4, z: senses.player.z });
  };
  function interact(action: BaggageAction): ReturnType<typeof bagAction> {
    const no = (message: string) => ({ ok: false, message });
    if (!state || !state.active || !senses.active && !ui.isOpen()) return no('Lanjutkan perjalanan bagasi untuk memakai benda ini.');
    if (action.kind === 'observe_demo') return no('Hadapi sosok pada contoh di balik teralis untuk mencatat aturannya.');
    if ('bag' in action) {
      const bag = state.bags[action.bag];
      if (!bag) return no('Koper belum dikenali.');
      if (['inspect', 'rotate', 'pickup', 'open_bottom', 'return_belt'].includes(action.kind) && bag.location !== 'carried' && !near(bagPosition(state, action.bag), 2.05)) return no('Dekati koper dari jalur yang terbuka.');
    }
    if (action.kind === 'drop') {
      if (!near(action.point, 2) || Math.hypot(action.point.x - senses.player.x, action.point.z - senses.player.z) < .85 || !nav.free(action.point.x, action.point.z, .43) || !nav.clear(senses.player, action.point)) return no('Cari ruang kosong di depan atau sampingmu untuk meletakkan koper.');
    }
    const physicalPoint = action.kind === 'manifest' || action.kind === 'restore_label' ? POINTS.manifest
      : action.kind === 'place_scale' ? POINTS.scale
        : action.kind === 'place_belt' ? POINTS.belt
          : action.kind === 'switch' || action.kind === 'toggle_belt' ? POINTS.console
            : action.kind === 'demo' || action.kind === 'gate' ? POINTS.gate
              : action.kind === 'staff_latch' ? POINTS.staff
                : action.kind === 'deliver_rini' ? POINTS.rini
                  : action.kind === 'deliver_clerk' ? POINTS.clerk
                    : action.kind === 'receipt' ? POINTS.receipt : null;
    if (physicalPoint && !near(physicalPoint, action.kind === 'demo' || action.kind === 'gate' ? 2.5 : 2.4)) return no('Dekati benda atau penerima yang sesuai sebelum melakukan tindakan ini.');
    const effect = bagAction(state, action, { player: senses.player });
    effectEvidence(effect);
    if (effect.ok) {
      if (action.kind === 'manifest') openPanel('manifest', effect.message);
      else if (action.kind === 'inspect') openPanel('inspect', effect.message, action.bag);
      else if (action.kind === 'receipt') openPanel('receipt', effect.message);
      else if (action.kind === 'pickup') close();
      else ui.setMessage(effect.message);
    } else ui.setMessage(effect.message);
    sync(); return effect;
  }
  function sync(): void {
    if (!state) { interactables.forEach(item => item.enabled = false); ui.reset(); return; }
    const active = senses.active && state.active;
    const carried = carriedBaggage(state);
    gate.position.y = state.gateOpen ? 3.2 : 0;sideGate.position.y=gate.position.y;
    if(state.gateOpen)sideGateCollider.makeEmpty();else sideGateCollider.set(new THREE.Vector3(17.5,0,-5.1),new THREE.Vector3(19.1,3,-4.9));
    if (state.gateOpen) gateCollider.makeEmpty(); else gateCollider.set(new THREE.Vector3(22, 0, -5.1), new THREE.Vector3(26, 3, -4.9));
    staffGate.position.y = state.staffOpen ? 4.6 : 1.45;
    if (state.staffOpen) staffCollider.makeEmpty(); else staffCollider.set(new THREE.Vector3(9.1, 0, -13.4), new THREE.Vector3(9.3, 3, -10.6));
    const weight = state.scaleBag ? BAGGAGE_BAGS[state.scaleBag].weight : 0;
    scalePan.position.y = 1.15 - weight * .007; scaleNeedle.rotation.z = -weight / 12 * .9;
    consoleLights.forEach((lamp, index) => (lamp.material as THREE.MeshBasicMaterial).color.setHex(state!.route === (index ? 'B' : 'A') ? 0xffd28c : 0x4d5d40));
    const key = [weight, state.restored, state.finished, state.ending].join('|');
    if (key !== visualKey) {
      visualKey = key; scaleDisplay.draw(['TIMBANGAN', `${weight} KG`]);
      rackA.draw(['RAK A · ○ 01', 'CAP LINGKARAN']); rackB.draw(['RAK B · △ 02 / □ 03', state.restored ? '□ 03 · RINI' : 'SEGITIGA & KOTAK']);
    }
    for (const id of BAG_IDS) {
      const item = state.bags[id], model = bagModels[id], point = bagPosition(state, id);
      if (item.location === 'carried') {
        const held = new THREE.Vector3(.35, -.68, -.92).applyQuaternion(camera.quaternion).add(camera.position);
        model.root.position.copy(held); model.root.rotation.set(0, camera.rotation.y + item.yaw, 0); model.root.scale.setScalar(.7); model.collider.makeEmpty();
      } else {
        const y = item.location === 'belt' ? .76 : item.location === 'rack' && item.rack !== 'intake' ? .76 : item.location === 'rack' ? .76 : item.location === 'scale' ? scalePan.position.y + .08 : item.location === 'delivered' ? state.ending === 'clerk' ? 1.25 : .75 : 0;
        model.root.position.set(point.x-(item.location==='delivered'&&state.ending==='rini'?.5:0), y, point.z); model.root.rotation.set(0, item.yaw, 0); model.root.scale.setScalar(1);
        if (item.location === 'floor') model.collider.set(new THREE.Vector3(point.x - .34, 0, point.z - .2), new THREE.Vector3(point.x + .34, .75, point.z + .2)); else model.collider.makeEmpty();
      }
      model.label.mesh.scale.setScalar(item.location === 'carried' ? .65 : 1);
      model.target.position.set(point.x, model.root.position.y + .5, point.z); model.target.enabled = active && item.location !== 'carried';
      const label = baggageLabel(state, id);
      if (labelKeys.get(id) !== label) { labelKeys.set(id, label); model.label.draw([label]); }
    }
    const riniPoint = state.finished && state.ending === 'rini' ? baggagePathPoint(BAGGAGE_RINI_PATH, state.recipientDistance) : POINTS.rini;
    rini.root.position.set(riniPoint.x, 0, riniPoint.z);
    if (state.finished && state.ending === 'rini') {
      rini.root.rotation.y = 0;
      rini.legs.forEach((leg, index) => leg.rotation.x = state!.recipientDistance < 3 ? Math.sin(state!.elapsed * 5 + index * Math.PI) * .2 : 0);
    }
    waitingExit.label = state.returnTo === 'terminal' ? 'Pintu ruang tunggu · Kembali ke terminal' : 'Pintu terminal · Naik Bus Terakhir';
    platformExit.label = state.returnTo === 'terminal' ? 'Pintu peron · Kembali ke terminal' : 'Pintu terminal · Naik Bus Terakhir';
    receiptPaper.visible = state.finished;
    spirit.root.visible = state.demo;
    spirit.root.position.set(state.ghost.x, ghostHeight+(senses.reduced ? 0 : Math.sin(state.elapsed * 2) * .012), state.ghost.z);
    spirit.arms.forEach((arm,index)=>{arm.rotation.x=state!.ghost.mode==='warning'?-1.1:state!.restored?.15:.2;arm.rotation.z=state!.ghost.mode==='warning'?(index?-.25:.25):0;});
    spirit.root.userData.phaseHint = state.restored ? 'Label dikenali · menunggu' : state.ghost.mode === 'warning' ? 'Tangan terangkat · jauhi koper' : 'Mengikuti koper berlabel kosong';
    for (const item of interactables) if (!item.id.startsWith('baggage_bag_')) item.enabled = active;
    ui.update({ state, active, location: baggageWorldLocation(senses.player), carried });
  }
  const ghostSupportHeight=(point:{x:number;z:number})=>[...beltColliders].some(box=>point.x>=box.min.x-.08&&point.x<=box.max.x+.08&&point.z>=box.min.z-.08&&point.z<=box.max.z+.08)?.83:0;
  const followGhost = (dt: number) => {
    if (!state || !state.demo || state.restored || state.ghost.recovery > 0) return;
    const g = state.ghost, bag = bagPosition(state, 'blank');
    ghostHeight=THREE.MathUtils.damp(ghostHeight,ghostSupportHeight(g),8,dt);
    const distanceBag = Math.hypot(g.x - bag.x, g.z - bag.z), distancePlayer = Math.hypot(g.x - senses.player.x, g.z - senses.player.z);
    if (distanceBag > 1.1) {
      if (state.elapsed - planAt > .65 || !ghostPath.length) { ghostPath = ghostNav.path(g, bag); planAt = state.elapsed; }
      let budget = dt * (state.difficulty === 'hard' ? 1.6 : 1.2);
      while (budget > 0 && ghostPath.length) {
        const goal = ghostPath[0], dx = goal.x - g.x, dz = goal.z - g.z, distance = Math.hypot(dx, dz);
        if (distance < .08) { ghostPath.shift(); continue; }
        const step = Math.min(distance, budget), x = g.x + dx / distance * step, z = g.z + dz / distance * step;
        if (!ghostNav.free(x, z, .25) || state.difficulty === 'explore' && Math.hypot(x - senses.player.x, z - senses.player.z) < 1.4) { ghostPath = []; break; }
        g.x = x; g.z = z; budget -= step; spirit.root.rotation.y = Math.atan2(dx, dz);
      }
      if (g.mode !== 'warning') g.mode = 'follow';
      if (state.elapsed - stepAt > .85) { stepAt = state.elapsed; callbacks.onCue?.('step', { x: g.x, y: .2, z: g.z }); }
    } else if (g.mode !== 'warning') g.mode = 'idle';
    if (!state.taught && state.demoDistance >= 2) {
      camera.getWorldDirection(direction);
      const toGhost = new THREE.Vector3(g.x, 1.65, g.z).sub(camera.position), visible = toGhost.length() < 17 && direction.dot(toGhost.normalize()) > .72 && clearSight({ x: camera.position.x, y: camera.position.y, z: camera.position.z }, { x: g.x, y: 1.65, z: g.z }, true);
      if (visible) { const effect = bagAction(state, { kind: 'observe_demo' }); effectEvidence(effect); callbacks.onWarning?.(effect.message); }
    }
    const dangerous = state.taught && state.gateOpen && !senses.hidden && distancePlayer < 1.3 && Math.hypot(senses.player.x - bag.x, senses.player.z - bag.z) < 1.9 && clearSight(g, senses.player);
    if (dangerous && g.mode !== 'warning' && state.difficulty !== 'explore') {
      g.mode = 'warning'; g.warningLeft = 3; g.age = 0;
      callbacks.onWarning?.('Penunggu mengangkat tangan ke arah koper. Letakkan barang kosong lalu menjauh, atau pulihkan nama melalui bukti klaim.');
      callbacks.onCue?.('bell', { x: g.x, y: 1.6, z: g.z });
    }
    if (!dangerous && g.mode === 'warning') { g.mode = 'follow'; g.warningLeft = 0; }
    if (dangerous && g.mode === 'warning' && g.warningLeft <= 0) {
      const effect = baggageCatch(state);
      if (effect.caught && effect.recovery) { ghostPath = []; callbacks.onWarning?.(effect.message); callbacks.onCaught?.(effect.recovery, effect.sanityPenalty ?? 0); }
    }
  };
  const setState = (next: BaggageState) => { state = next; visualKey = ''; ghostPath = [];planAt=stepAt=-100;ghostHeight=ghostSupportHeight(next.ghost);labelKeys.clear(); sync(); };
  const update = (rawDt: number, _elapsed: number, next: BaggageWorldSenses) => {
    senses = next;
    flashlight.visible = next.flashlight !== false; camera.getWorldDirection(direction); flashlightRig.aim(camera, flashlight.position, rigAim); flashlightTarget.position.copy(flashlight.position).addScaledVector(rigAim, 12); flashlight.intensity = 48 * flashlightRig.intensityScale;
    if (!state) { sync(); return {}; }
    tickBaggage(state, rawDt, { active: next.active, player: next.player });
    if (state.active && next.active && rawDt > 0) { followGhost(Math.min(.1, rawDt)); if (state.beltRunning) rollers.forEach(roller => roller.rotation.x = state!.elapsed * 5); }
    sync(); return {};
  };
  sync();
  return {
    scene, props, colliders, interactables, bounds: BAGGAGE_BOUNDS,
    spawn: new THREE.Vector3(2, 1.65, 7), spawnRotationY: -Math.PI / 2,
    terminalEntrance: { x: 10.8, z: 5.5, yaw: -Math.PI / 2 },
    walkable: isBaggageWalkable, navigator: nav,
    isFree: (point: { x: number; z: number }) => nav.free(point.x, point.z, .38),
    setState, update, interact, close, isOpen: () => ui.isOpen(),
    getCurrentLocation: () => baggageWorldLocation(camera.position),
    setQuality: (quality: GraphicsQuality) => { flashlight.castShadow = quality === 'high'; flashlight.map = quality === 'high' ? getFlashlightCookie() : null; },
    reset: () => { close(); state = null; senses={...senses,active:false};ghostPath = [];ghostHeight=0;planAt=stepAt=-100;sync(); },
  };
}
