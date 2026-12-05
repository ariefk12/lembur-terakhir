export { TerminalChapterUI } from './terminal-chapter-ui';
import * as THREE from 'three';
import { flashlightRig, getFlashlightCookie } from './flashlight-rig';
import { GroundNavigator } from './ground-navigation';
import type { GraphicsQuality, Interactable } from './types';
import {
  TERMINAL_BOUNDS, TERMINAL_SPAWN, TERMINAL_CLOCK_SAFE, TERMINAL_STATIONS,
  terminalOpeningAction, terminalLocation, tickTerminal,
  type TerminalAction, type TerminalPoint, type TerminalSenses, type TerminalState,
} from './terminal-chapter';

export function buildTerminalWorld(camera: THREE.PerspectiveCamera, callbacks: {
  onAction(id: TerminalAction): void;
  onSpiritCue?(cue: string, position: { x: number; y: number; z: number }): void;
  onBaggage?(returnAt: 'waiting' | 'peron'): void;
  onHotel?(): void;
}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x09121b);
  scene.fog = new THREE.FogExp2(0x14242c, .032);
  const ambient = new THREE.HemisphereLight(0xb9d1db, 0x263633, 1.2);
  scene.add(ambient);
  const sky = new THREE.DirectionalLight(0xa6c4de, 1.1); sky.position.set(7, 9, -6); scene.add(sky);
  const flashlight = new THREE.SpotLight(0xf4edcd, 45, 22, .45, .5, 1.1);
  const flashlightTarget = new THREE.Object3D(), direction = new THREE.Vector3(), rigAim = new THREE.Vector3();
  flashlight.name = 'terminal_flashlight'; flashlight.shadow.mapSize.set(512, 512);
  flashlight.target = flashlightTarget; scene.add(flashlight, flashlightTarget);
  const colliders: THREE.Box3[] = [], interactables: Interactable[] = [];
  const props: Record<string, THREE.Object3D> = {};
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  const mat = (color: number) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .83 }));
    return materials.get(color)!;
  };
  const box = (color: number, x: number, y: number, z: number, width: number, height: number, depth: number, solid = false, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(geometry, mat(color));
    mesh.position.set(x, y, z); mesh.scale.set(width, height, depth); mesh.receiveShadow = true; parent.add(mesh);
    if (solid) colliders.push(new THREE.Box3(new THREE.Vector3(x - width / 2, 0, z - depth / 2), new THREE.Vector3(x + width / 2, height, z + depth / 2)));
    return mesh;
  };
  const sign = (lines: string[], x: number, y: number, z: number, width = 3, height = .9, yaw = 0) => {
    const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 300;
    const ctx = canvas.getContext('2d')!, texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }));
    mesh.position.set(x, y, z); mesh.rotation.y = yaw; scene.add(mesh);
    const draw = (text: string[]) => {
      ctx.fillStyle = '#163331'; ctx.fillRect(0, 0, 900, 300);
      ctx.strokeStyle = '#b7af82'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 884, 284);
      ctx.textAlign = 'center';
      text.forEach((line, i) => {
        ctx.fillStyle = i === 0 ? '#f3dfaa' : '#d1dec8';
        ctx.font = `${i === 0 ? 'bold ' : ''}${text.length > 3 ? 31 : 39}px monospace`;
        ctx.fillText(line, 450, 58 + i * (205 / Math.max(2, text.length)), 850);
      });
      texture.needsUpdate = true;
    };
    draw(lines); return { mesh, draw };
  };
  box(0x48574e, 0, -.12, 0, 18.4, .24, 18.4);
  for (const x of [-9.2, 9.2]) box(0x607169, x, 1.7, 0, .18, 3.4, 18.4, true);
  for (const z of [-9.2, 9.2]) box(0x607169, 0, 1.7, z, 18.4, 3.4, .18, true);
  // The south waiting hall leads through one wide entrance into the west ticket office.
  box(0x638175, -5.25, 1.7, 2, 7.9, 3.4, .18, true);
  box(0x638175, 5.25, 1.7, 2, 7.9, 3.4, .18, true);
  box(0x354d43, 0, 3.3, 2, 2.6, .2, .3);
  for (const [z, depth] of [[-6.35, 5.7], [.35, 3.3]]) box(0x4e706b, 1.3, 1.7, z, .18, 3.4, depth, true);
  const gate = new THREE.Group(); gate.name = 'terminal_time_gate'; scene.add(gate); props.terminal_time_gate = gate;
  gate.position.set(1.3, 0, -2.4);
  for (let z = -.95; z <= 1; z += .25) box(0x9ea694, 0, 1.45, z, .1, 2.9, .045, false, gate);
  box(0x8b947f, 0, .1, 0, .12, .12, 2.2, false, gate);
  box(0x8b947f, 0, 2.85, 0, .12, .12, 2.2, false, gate);
  const gateCollider = new THREE.Box3(); colliders.push(gateCollider);
  const latch = box(0xc6ad66, 1.16, 1.25, -2.4, .2, .18, .43); props.terminal_latch = latch;
  const gateSign = sign(['PERON FAJAR', 'TERALIS TERKUNCI'], 1.12, 2.9, -2.4, 2.2, .7, -Math.PI / 2);
  sign(['TERMINAL SEBELUM SUBUH', 'RUANG TUNGGU → LOKET → PERON'], 0, 2.7, 8.99, 7.3, 1.05, Math.PI);
  sign(['LOKET DUA WAKTU', 'MASUK LEWAT BUKAAN TENGAH'], 0, 2.8, 2.12, 3.1, .7);
  // Weathered benches and a real physical book table in the waiting hall.
  for (const x of [-6.4, 6.4]) {
    box(0x53695b, x, .45, 5.9, 3, .9, .55, true);
    box(0x768770, x, .98, 6.15, 3, .8, .12);
  }
  box(0x826d4b, 0, .53, 4.1, 1.3, 1.06, .7, true);
  box(0xcebfa0, 0, 1.08, 4.1, .62, .05, .4);
  sign(['BUKU KEDATANGAN', 'SATU NAMA DICORET: 23.55'], 0, 1.75, 4.1, 2.5, .65);
  box(0x6c765e, -2.15, .5, 4.65, 1.7, 1, .7, true);
  const announcement = sign(['DAFTAR KEDATANGAN', 'R I N I   —   DICORET'], -2.15, 1.65, 4.7, 2.65, .8);
  box(0x88765b, 5.1, 1.02, 6, .65, .55, .45); props.terminal_parcel = scene.children[scene.children.length - 1];
  const parcelLabel = sign(['TITIPAN RINI', 'LOKET · 23.55'], 5.1, 1.65, 6.05, 1.55, .55);
  const branchSign = sign(['SELAMAT DATANG', 'Periksa awal perjalananmu'], 0, 2.65, 6.7, 4, .8);
  // Clock remains in the shared office entrance in both times.
  const clock = new THREE.Group(); clock.name = 'terminal_clock'; clock.position.set(-3.4, 2.25, -.45); scene.add(clock); props.terminal_clock = clock;
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .11, 32), mat(0xd8d0ae));
  clockFace.rotation.x = Math.PI / 2; clock.add(clockFace);
  const hourHand = box(0x25382b, 0, .10, .08, .045, .24, .025, false, clock);
  const minuteHand = box(0x25382b, 0, .17, .10, .025, .36, .025, false, clock);
  const timeSign = sign(['04.55 · SEKARANG', 'E: PUTAR JAM'], -3.4, 1.45, -.4, 2.3, .65);
  sign(['CATATAN PENJAGA', '23.55: PETUGAS MASIH ADA', 'LEPAS KAIT DAHULU, BUKA JALAN SEKARANG'], -6.3, 1.6, -.35, 3.4, .9);
  box(0x665f49, -6.1, .65, -6.2, 3, 1.3, .85, true);
  box(0xc2b18b, -6.1, 1.34, -6.2, 3.1, .08, .95);
  sign(['LOKET PENUTUPAN', 'TANYAKAN NAMA RINI'], -6.1, 2.4, -8.95, 4, .9);
  // Era props change both appearance and collision. The player can always return to the clock.
  const pastObjects = new THREE.Group(), presentObjects = new THREE.Group(); scene.add(pastObjects, presentObjects);
  box(0x958861, -3.7, .6, -3.1, 1.25, 1.2, 1.25, false, pastObjects);
  for (const y of [.35, .75, 1.1]) box(0xd0c3a2, -3.7, y, -3.1, 1.33, .09, 1.33, false, pastObjects);
  box(0x5a6964, -6.8, .42, -3.1, 1.25, .85, 1.25, false, presentObjects);
  for (let i = 0; i < 6; i++) box(0x4b5753, -8.3 + i * .42, .025, -7.9 + i * .1, .5, .03, .38, false, presentObjects);
  const eraCollider = new THREE.Box3(); colliders.push(eraCollider);
  const person = (name: string, coat: number, x: number, z: number) => {
    const root = new THREE.Group(); root.name = name; root.position.set(x, 0, z); scene.add(root); props[name] = root;
    box(coat, 0, 1.1, 0, .5, .8, .28, false, root);
    box(0xc6b798, 0, 1.7, 0, .3, .36, .27, false, root);
    for (const side of [-1, 1]) { box(0x273b38, side * .13, .45, 0, .17, .9, .21, false, root); box(0x1b2825, side * .065, 1.75, .145, .035, .04, .03, false, root); }
    return root;
  };
  const rini = person('terminal_rini', 0x9d7b81, -5, 6);
  const inspector = person('terminal_inspector', 0x60736e, .0, 6);
  const clerk = person('terminal_old_clerk', 0x526668, -6.1, -7.0);
  const clerkEyes = new THREE.PointLight(0xd4e3cc, .8, 2); clerkEyes.position.set(0, 1.7, .4); clerk.add(clerkEyes);
  // Peron is physically entered through the time gate, and ends at a dawn door.
  box(0x9b9b7d, 5.2, .02, -1.3, 7.5, .04, .3);
  for (let z = -7.8; z < 1.5; z += 1) box(0x9eaa96, 8.5, .02, z, .3, .04, .45);
  box(0x766b52, 6, .52, -7.1, 2.8, 1.04, .72, true);
  box(0xe0cf9e, 6, 1.08, -7.1, .6, .05, .4);
  const ledgerSign = sign(['CATATAN ASLI', 'RINI · MENUNGGU PENJEMPUTAN'], 6, 1.8, -7.1, 3, .7);
  const dawnDoor = box(0x294a4b, 6, 1.45, -9.05, 2.4, 2.9, .1);
  const dawnSign = sign(['FAJAR', 'PULIHKAN DAFTAR KEDATANGAN'], 6, 2.5, -8.95, 3.4, .7);
  const lamps: THREE.PointLight[] = [];
  for (const [x, z] of [[0, 5], [-4.4, -3], [5, -4]]) {
    const light = new THREE.PointLight(0xcee0c6, 19, 14, 1.3); light.position.set(x, 2.85, z); scene.add(light); lamps.push(light);
    box(0xcecfb1, x, 3.05, z, 1.3, .08, .2);
  }
  for (const station of TERMINAL_STATIONS) interactables.push({ id: 'terminal_' + station.id, label: station.label, hint: 'Terminal · E / Interaksi',
    position: new THREE.Vector3(station.x, 1.3, station.z), radius: station.radius, onInteract: () => callbacks.onAction(station.id) });
  // The wing has its own continuous scene and returns through these same doors.
  const baggageDoors: Array<{ target: Interactable; peron: boolean }> = [];
  for (const [returnAt, z] of [['waiting', 7.7], ['peron', -5.1]] as const) {
    const door = box(0x607c65, 9.06, 1.4, z, .08, 2.8, 1.9);
    props['terminal_baggage_door_' + returnAt] = door;
    sign(['PENITIPAN BAGASI', returnAt === 'waiting' ? 'E · MASUK DARI RUANG TUNGGU' : 'E · AKSES STAF PERON', 'BUKA PADA 04.55'], 8.97, 2.65, z, 2.7, .9, -Math.PI / 2);
    const target: Interactable = {
      id: 'terminal_baggage26_' + returnAt,
      label: 'Pintu Penitipan · Bagasi Tanpa Pemilik',
      hint: 'E / Interaksi · Buka pintu sayap penitipan',
      position: new THREE.Vector3(8.95, 1.35, z), radius: 1.8, enabled: false,
      onInteract: () => callbacks.onBaggage?.(returnAt),
    };
    interactables.push(target); baggageDoors.push({ target, peron: returnAt === 'peron' });
  }
  const hotelDoor = box(0x52685c, 3, 1.4, -9.04, 1.9, 2.8, .1);
  props.terminal_hotel_door27 = hotelDoor;
  sign(['PENGINAPAN TRANSIT', 'SEBERANG GANG · KAMAR 307'], 3, 2.65, -8.93, 2.7, .8);
  box(0x3d4b48, 3, 5.1, -12, 5, 3, 1);
  box(0xe6c389, 3.6, 5, -11.44, .8, 1, .05);
  const hotelTarget: Interactable = {
    id: 'terminal_hotel27', label: 'Penginapan Transit · Seberangi gang',
    hint: 'E / Interaksi · Tamu Kamar 307',
    position: new THREE.Vector3(3, 1.35, -8.7), radius: 1.8, enabled: false,
    onInteract: () => callbacks.onHotel?.(),
  };
  interactables.push(hotelTarget);
  const nav = new GroundNavigator(colliders, .3);
  let state: TerminalState | null = null, visualKey = '';
  const sync = () => {
    if (!state) return;
    const past = state.era === 'past', open = state.latch && !past;
    gate.position.y = open ? 3.1 : 0;
    if (open) gateCollider.makeEmpty();
    else gateCollider.set(new THREE.Vector3(1.18, 0, -3.5), new THREE.Vector3(1.42, 3, -1.3));
    latch.visible = !state.latch;
    const eraX = past ? -3.7 : -6.8;
    eraCollider.set(new THREE.Vector3(eraX - .625, 0, -3.725), new THREE.Vector3(eraX + .625, 1.2, -2.475));
    pastObjects.visible = past; presentObjects.visible = !past;
    clerk.visible = past;
    rini.visible = state.sourceEnding === 'pagi_pertama'; inspector.visible = state.sourceEnding === 'laporan_depo';
    props.terminal_parcel.visible = state.sourceEnding === 'kursi_kosong'; parcelLabel.mesh.visible = props.terminal_parcel.visible;
    rini.position.set(state.companion.x, 0, state.companion.z);
    if (state.opening && !state.companion.arrived) rini.rotation.y = Math.atan2(-2.8 - state.companion.x, 3.1 - state.companion.z);
    const current = state;
    for (const target of interactables) {
      if (target.id.startsWith('terminal_baggage26_') || target.id === 'terminal_hotel27') continue;
      const id = target.id.slice('terminal_'.length) as TerminalAction;
      const branch = ['rini', 'parcel', 'inspector'].includes(id);
      target.enabled = state.finished ? id === 'depart' : !(branch && id !== terminalOpeningAction(current) || id === 'clerk' && !past);
      if (id === 'depart') target.label = state.finished ? 'Naik antar-jemput ke kantor' : TERMINAL_STATIONS.find(station => station.id === id)!.label;
      if (id === 'rini') target.position.set(state.companion.x, 1.3, state.companion.z);
    }
    for (const door of baggageDoors) door.target.enabled = !!callbacks.onBaggage && !past && (!door.peron || state.latch);
    hotelTarget.enabled = !!callbacks.onHotel && !past && state.latch;
    const key = [past, state.sourceEnding, state.opening, state.latch, state.verified, state.finished].join('|');
    if (visualKey === key) return;
    visualKey = key;
    ambient.intensity = past ? 1.55 : 1.0; sky.intensity = state.verified ? 1.6 : .9;
    scene.background = new THREE.Color(past ? 0x24312a : state.verified ? 0x536b74 : 0x09121b);
    lamps.forEach((light, index) => { light.color.setHex(past ? 0xffd798 : 0xc4decd); light.intensity = past ? 28 : index === 2 && !current.latch ? 5 : 18; });
    timeSign.draw([past ? '23.55 · SEBELUM TUTUP' : '04.55 · SEKARANG', 'E: PUTAR JAM KEMBALI']);
    hourHand.rotation.z = past ? -Math.PI * 11 / 6 : -Math.PI * 4 / 6;
    minuteHand.rotation.z = -Math.PI * 11 / 6;
    gateSign.draw(['PERON FAJAR', open ? 'KAIT TELAH TERLEPAS' : past && state.latch ? 'BUKAANNYA BERTAHAN SAMPAI FAJAR' : 'TERALIS TERKUNCI']);
    branchSign.draw(state.sourceEnding === 'pagi_pertama' ? ['IBU RINI', state.opening ? 'SUSUL KE BUKU KEDATANGAN' : 'E: BICARA DI BANGKU KIRI']
      : state.sourceEnding === 'kursi_kosong' ? ['BARANG UNTUK KURSI KOSONG', state.opening ? 'LABEL MENGARAH KE BUKU KEDATANGAN' : 'E: PERIKSA TAS DI BANGKU KANAN']
        : ['SAKSI DARI DEPO', state.opening ? 'LAPORAN COCOK · PERIKSA BUKU' : 'E: COCOKKAN LAPORAN DENGAN PETUGAS']);
    announcement.draw(['DAFTAR KEDATANGAN', state.verified ? 'RINI — MENUNGGU PENJEMPUTAN' : 'R I N I — DICORET 23.55']);
    dawnSign.draw(['FAJAR', state.finished ? 'ANTAR-JEMPUT KANTOR' : state.verified ? 'E: BUKA PINTU PULANG' : 'PULIHKAN DAFTAR KEDATANGAN']);
    dawnDoor.material = mat(state.verified ? 0xb5be94 : 0x294a4b);
    ledgerSign.mesh.visible = !past;
  };
  const setState = (s: TerminalState) => { state = s; sync(); };
  const isFree = (p: TerminalPoint) => p.x >= -8.8 && p.x <= 8.8 && p.z >= -8.8 && p.z <= 8.8 && nav.free(p.x, p.z, .38);
  return {
    scene, props, colliders, interactables, bounds: TERMINAL_BOUNDS,
    spawn: new THREE.Vector3(TERMINAL_SPAWN.x, 1.65, TERMINAL_SPAWN.z), spawnRotationY: TERMINAL_SPAWN.yaw,
    setState, sync, isFree,
    safePose: (p: TerminalPoint) => isFree(p) ? null : TERMINAL_CLOCK_SAFE,
    getCurrentLocation: () => terminalLocation(camera.position),
    setQuality: (quality: GraphicsQuality) => { flashlight.castShadow = quality === 'high'; flashlight.map = quality === 'high' ? getFlashlightCookie() : null; },
    update: (dt: number, elapsed: number, senses: TerminalSenses) => {
      flashlight.visible = senses.flashlight !== false;
      camera.getWorldDirection(direction); flashlightRig.aim(camera, flashlight.position, rigAim);
      flashlightTarget.position.copy(flashlight.position).addScaledVector(rigAim, 12); flashlight.intensity = 45 * flashlightRig.intensityScale;
      if (state) { tickTerminal(state, dt, senses); sync(); }
      return {};
    },
    reset: () => { state = null; visualKey = ''; },
  };
}
