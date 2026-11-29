import {routeSignNames} from './rooms';
import * as THREE from 'three';
import { WALKABLE_FOOTPRINTS } from './rooms';
import { ROOM_ACTIVITIES } from './room-activities';
import type { GraphicsQuality, Interactable, WorldCallbacks } from './types';

/** Six furnished north-sector rooms and global guards around the real floor union. */
export function buildOfficeRooms(
  root: THREE.Group,
  _camera: THREE.PerspectiveCamera,
  callbacks: WorldCallbacks,
  lights: Record<string, THREE.Light>
): {
  props: Record<string, THREE.Object3D>;
  interactables: Interactable[];
  colliders: THREE.Box3[];
  update(dt: number, elapsed: number): void;
  reset(): void;
  setQuality(q: GraphicsQuality): void;
} {
  const architecture = new THREE.Group();
  architecture.name = 'office_rooms_architecture';
  root.add(architecture);
  const props: Record<string, THREE.Object3D> = { [architecture.name]: architecture };
  const interactables: Interactable[] = [];
  const colliders: THREE.Box3[] = [];
  const decoration = new THREE.Group();
  architecture.add(decoration);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const material = (color: THREE.ColorRepresentation, roughness = 0.88, metalness = 0.03) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wallMaterial = material(0x8b9383);
  const trimMaterial = material(0x304541, 0.75, 0.25);
  const woodMaterial = material(0x8e795b, 0.75);
  const darkWoodMaterial = material(0x625342, 0.67);
  const darkMaterial = material(0x1d3032);
  const metalMaterial = material(0x8b9990, 0.48, 0.5);
  const paperMaterial = material(0xc9c4ac, 0.98, 0);
  const tealMaterial = material(0x537b76);
  const fabricMaterial = material(0x536663, 0.99, 0);
  const amberMaterial = material(0xa39464);
  const blueMaterial = material(0x5d8490);
  // Room identity comes from fixed surfaces and real desk objects, including Low.
  // Standard materials follow existing light/blackout masks; no extra point lights.
  const hrdCold = material(0x829da0), directorWarm = material(0x756047, .78);
  const creativeMuted = material(0x765c79), meetingBlue = material(0x526f86);
  const batches = new Map<string, {
    material: THREE.Material; shadow: boolean; decorative: boolean; transforms: THREE.Matrix4[];
  }>();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const axis = new THREE.Vector3(0, 1, 0);
  const box = (mat: THREE.Material, x: number, y: number, z: number,
    w: number, h: number, d: number, shadow = false, decorative = false, yaw = 0) => {
    const key = `${mat.uuid}:${shadow}:${decorative}`;
    let batch = batches.get(key);
    if (!batch) {
      batch = { material: mat, shadow, decorative, transforms: [] };
      batches.set(key, batch);
    }
    position.set(x, y, z);
    scale.set(w, h, d);
    quaternion.setFromAxisAngle(axis, yaw);
    batch.transforms.push(new THREE.Matrix4().compose(position, quaternion, scale));
  };
  const collider = (minX: number, maxX: number, minZ: number, maxZ: number, height = 3.6) => {
    colliders.push(new THREE.Box3(new THREE.Vector3(minX, 0, minZ),
      new THREE.Vector3(maxX, height, maxZ)));
  };
  const wall = (x: number, z: number, w: number, d: number) => {
    box(wallMaterial, x, 1.8, z, w, 3.6, d, true);
    box(trimMaterial, x, 0.075, z, w + 0.02, 0.15, d + 0.02);
    collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  };

  const floorMeshes: THREE.Mesh[] = [];
  const ceilingMaterial = material(0x929b88, 0.98, 0);
  const floorTile = document.createElement('canvas');
  floorTile.width = floorTile.height = 128;
  const floorContext = floorTile.getContext('2d');
  if (floorContext) {
    floorContext.fillStyle = '#919b8f';
    floorContext.fillRect(0, 0, 128, 128);
    floorContext.strokeStyle = 'rgba(27, 46, 39, .18)';
    floorContext.lineWidth = 2;
    floorContext.strokeRect(1, 1, 126, 126);
    for (let i = 0; i < 25; i++) {
      floorContext.fillStyle = i % 2 ? 'rgba(11, 32, 25, .025)' : 'rgba(246, 244, 213, .035)';
      floorContext.fillRect(i * 37 % 124, i * 53 % 124, 4, 2);
    }
  }
  const baseTexture = new THREE.CanvasTexture(floorTile);
  baseTexture.colorSpace = THREE.SRGBColorSpace;
  baseTexture.wrapS = baseTexture.wrapT = THREE.RepeatWrapping;
  const slab = (minX: number, maxX: number, minZ: number, maxZ: number, tint: number) => {
    const w = maxX - minX, d = maxZ - minZ;
    const texture = baseTexture.clone();
    texture.repeat.set(w / 0.85, d / 0.85);
    texture.needsUpdate = true;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map: texture, color: tint, roughness: 0.92 }));
    floor.position.set((minX + maxX) / 2, 0.001, (minZ + maxZ) / 2);
    floor.rotation.x = -Math.PI / 2;
    architecture.add(floor);
    floorMeshes.push(floor);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilingMaterial);
    ceiling.position.set(floor.position.x, 3.6, floor.position.z);
    ceiling.rotation.x = Math.PI / 2;
    architecture.add(ceiling);
  };
  slab(20, 22, -12, -9, 0x829a8b);
  slab(10, 31.8, -15.2, -12, 0x7e9285);
  slab(10, 15.4, -23.6, -15.2, 0xa3b8b8);
  slab(15.4, 20.8, -23.6, -15.2, 0x9b805d);
  slab(20.8, 26.2, -23.6, -15.2, 0xaaa0b2);
  slab(26.2, 31.8, -23.6, -15.2, 0x829eaf);
  slab(23.8, 27.8, -12, -4.4, 0xb2b39a);
  slab(27.8, 31.8, -12, -4.4, 0x9a9d87);

  wall(20.9, -23.6, 21.8, 0.18);
  wall(10, -19.4, 0.18, 8.4);
  wall(10, -14.95, 0.18, 0.5);
  wall(10, -12.25, 0.18, 0.5);
  box(wallMaterial, 10, 3.125, -13.6, 0.18, 0.95, 2.2, true);
  wall(31.8, -14, 0.18, 19.2);
  for (const x of [15.4, 20.8, 26.2]) wall(x, -19.4, 0.18, 8.4);
  for (const [minX, maxX] of [[10, 11.8], [13.6, 17.2], [19, 22.6], [24.4, 28.1], [29.9, 31.8]]) {
    wall((minX + maxX) / 2, -15.2, maxX - minX, 0.18);
  }
  for (const x of [12.7, 18.1, 23.5, 29]) box(wallMaterial, x, 3.125, -15.2, 1.8, 0.95, 0.18);
  for (const [minX, maxX] of [[10, 20], [22, 24.9], [26.7, 28.9], [30.7, 31.8]]) {
    wall((minX + maxX) / 2, -12, maxX - minX, 0.18);
  }
  for (const x of [25.8, 29.8]) box(wallMaterial, x, 3.125, -12, 1.8, 0.95, 0.18);
  wall(20, -10.5, 0.18, 3);
  wall(22, -10.5, 0.18, 3);
  wall(23.8, -8.2, 0.18, 7.6);
  wall(27.8, -8.2, 0.18, 7.6);
  wall(27.8, -4.4, 8, 0.18);

  // Generate guards from the complete floor union rather than hard-coded exterior slabs.
  // Row merging limits collider count while preserving every opening in the footprint.
  const xs = [...new Set([-10.5, 32.5, ...WALKABLE_FOOTPRINTS.flatMap((b) => [b.minX, b.maxX])])].sort((a, b) => a - b);
  const zs = [...new Set([-24.5, 10.5, ...WALKABLE_FOOTPRINTS.flatMap((b) => [b.minZ, b.maxZ])])].sort((a, b) => a - b);
  const onFloor = (x: number, z: number) => WALKABLE_FOOTPRINTS.some((b) =>
    x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
  for (let iz = 0; iz < zs.length - 1; iz++) {
    let runStart: number | null = null;
    for (let ix = 0; ix < xs.length - 1; ix++) {
      const exterior = !onFloor((xs[ix] + xs[ix + 1]) / 2, (zs[iz] + zs[iz + 1]) / 2);
      if (exterior && runStart === null) runStart = xs[ix];
      if (runStart !== null && (!exterior || ix === xs.length - 2)) {
        collider(runStart, exterior ? xs[ix + 1] : xs[ix], zs[iz], zs[iz + 1]);
        runStart = null;
      }
    }
  }

  // Furnishing is batched below; doors remain independently interactive mechanisms.
  const desk = (x: number, z: number, w: number, d: number, dark = false) => {
    box(dark ? darkWoodMaterial : woodMaterial, x, 0.78, z, w, 0.075, d, true);
    for (const side of [-1, 1]) box(trimMaterial, x + side * (w / 2 - 0.1), 0.38, z,
      0.09, 0.76, d - 0.08, true);
    collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0.9);
  };
  const chair = (x: number, z: number, yaw = 0) => {
    box(fabricMaterial, x, 0.46, z, 0.5, 0.08, 0.5, true, false, yaw);
    box(fabricMaterial, x - Math.sin(yaw) * 0.22, 0.78, z - Math.cos(yaw) * 0.22,
      0.48, 0.55, 0.055, true, false, yaw);
    box(trimMaterial, x, 0.24, z, 0.07, 0.44, 0.07);
    box(trimMaterial, x, 0.055, z, 0.43, 0.05, 0.43);
  };
  const monitor = (x: number, z: number, w = 0.65) => {
    box(darkMaterial, x, 0.94, z, 0.065, 0.22, 0.07);
    box(darkMaterial, x, 1.18, z, w, 0.4, 0.055);
    box(tealMaterial, x, 1.18, z + 0.031, w - 0.07, 0.32, 0.009);
    box(darkMaterial, x, 0.832, z + 0.29, 0.4, 0.02, 0.13, false, true);
  };
  const sofa = (x: number, z: number, w: number, yaw = 0) => {
    box(fabricMaterial, x, 0.29, z, w, 0.48, 0.83, true, false, yaw);
    box(fabricMaterial, x - Math.sin(yaw) * 0.37, 0.66, z - Math.cos(yaw) * 0.37,
      w, 0.57, 0.14, true, false, yaw);
    for (const side of [-1, 1]) box(fabricMaterial,
      x + Math.cos(yaw) * side * (w / 2 - 0.08), 0.55,
      z - Math.sin(yaw) * side * (w / 2 - 0.08), 0.16, 0.38, 0.83, true, false, yaw);
    const halfX = yaw ? 0.46 : w / 2, halfZ = yaw ? w / 2 : 0.46;
    collider(x - halfX, x + halfX, z - halfZ, z + halfZ, 1.05);
  };
  const inspect = (id: string, label: string, message: string, x: number, z: number, y = 1.1) => {
    interactables.push({
      id: `inspect_room_${id}`, label: ROOM_ACTIVITIES.find((activity) => activity.id === id)?.title ?? label,
      hint: ROOM_ACTIVITIES.some((activity) => activity.id === id) ? 'Buka aktivitas divisi · opsional' : 'Periksa catatan ruangan',
      position: new THREE.Vector3(x, y, z), radius: 2.05,
      onInteract: () => callbacks.onInspectProp?.(`room_${id}`, message),
    });
  };

  // HRD: employee work cubicles, a small interview desk and filing cabinets.
  desk(11.6, -21.65, 1.8, 1.05); monitor(11.6, -21.8); chair(11.6, -20.7);
  desk(14.0, -21.65, 1.65, 1.05); monitor(14, -21.8); chair(14, -20.7);
  desk(12.7, -18.4, 1.9, 0.9); chair(12.7, -19.25); chair(12.7, -17.55, Math.PI);
  box(tealMaterial, 12.7, 0.65, -22.25, 4.55, 1.3, 0.07);
  for (let i = 0; i < 4; i++) box(paperMaterial, 12.25, 0.83 + i * 0.008, -18.4,
    0.32, 0.005, 0.38, false, true, i * 0.025);
  box(metalMaterial, 10.45, 1.0, -18.3, 0.55, 2, 1.2, true);
  collider(10.15, 10.75, -18.95, -17.65, 2.05);
  inspect('hrd', 'Periksa Berkas HRD', 'HRD: formulir wawancara menanyakan batas kerja sehat. Di bawahnya tertulis: “Boleh menolak revisi setelah jam pulang.”', 12.7, -17.45);

  // Direction: a broad walnut desk, guest chairs, sofa and a low book cabinet.
  desk(18.1, -21.5, 2.65, 1.15, true); monitor(18.1, -21.8, 0.8);
  chair(18.1, -22.4); chair(17.5, -20.45, Math.PI); chair(18.8, -20.45, Math.PI);
  sofa(16.05, -17.8, 2.05, Math.PI / 2);
  box(darkWoodMaterial, 19.98, 0.55, -18.0, 0.75, 1.1, 2.0, true);
  collider(19.58, 20.38, -19.05, -16.95, 1.4);
  for (let i = 0; i < 8; i++) box(i % 3 ? paperMaterial : blueMaterial,
    20, 1.25, -18.75 + i * 0.2, 0.44, 0.29, 0.12, false, true);
  inspect('director', 'Periksa Agenda Direksi', 'Agenda Direksi: “Evaluasi budaya lembur.” Catatan kecil di tepi map meminta rapat berikutnya selesai sebelum makan malam.', 18.1, -19.6);

  // Creative: paired drafting desks, sketch stacks and an oversized colour wall.
  desk(22.1, -20.25, 1.7, 1.25); desk(24.85, -20.25, 1.7, 1.25);
  chair(22.1, -19.2, Math.PI); chair(24.85, -19.2, Math.PI);
  box(paperMaterial, 22.1, 0.827, -20.25, 1.3, 0.018, 0.9);
  box(paperMaterial, 24.85, 0.827, -20.25, 1.3, 0.018, 0.9);
  const swatches = [tealMaterial, amberMaterial, blueMaterial, material(0x987c86), material(0x7b8b62)];
  for (let i = 0; i < 10; i++) box(swatches[i % swatches.length],
    21.28 + (i % 5) * 1.05, 1.45 + Math.floor(i / 5) * 0.65, -23.445,
    0.82, 0.48, 0.018);
  for (let i = 0; i < 8; i++) box(swatches[i % swatches.length],
    21.65 + i * 0.11, 0.85, -20.2, 0.04, 0.018, 0.3, false, true, 0.25);
  inspect('creative', 'Periksa Papan Brief Kreatif', 'Brief Kreatif: “Versi ini sudah cukup baik.” Ada enam studi warna, tiga sketsa, dan satu pengingat untuk menyimpan file sebelum pulang.', 23.5, -21.6, 1.4);

  // Meeting: a long shared table, six chairs, ceiling projector and projection wall.
  desk(29, -19.8, 1.65, 4.15, true);
  for (const z of [-18.25, -19.7, -21.15]) {
    chair(27.65, z, -Math.PI / 2); chair(30.35, z, Math.PI / 2);
    box(paperMaterial, 28.6, 0.827, z, 0.32, 0.008, 0.38, false, true);
  }
  box(paperMaterial, 29, 1.9, -23.445, 3.55, 1.65, 0.035);
  box(darkMaterial, 29, 3.22, -19.4, 0.5, 0.2, 0.36);
  box(metalMaterial, 29, 3.45, -19.4, 0.035, 0.3, 0.035);
  box(blueMaterial, 29, 3.22, -19.605, 0.11, 0.08, 0.015);
  inspect('meeting', 'Periksa Notulen Ruang Rapat', 'Notulen Rapat: keputusan rapat harus menghasilkan pekerjaan yang selesai, bukan rapat tambahan. Jadwal berikutnya: besok, setelah semua orang cukup tidur.', 29, -17.0);

  // V15 fixed visual identities. Wall details stay flush; desktop clutter sits on
  // existing furniture, preserving every collider, actor start, camera and doorway.
  box(hrdCold, 10.105, 1.65, -20.1, .025, 2.7, 6.1);
  box(hrdCold, 12.7, 2.65, -23.485, 5.1, .32, .025);
  for (let i = 0; i < 8; i++) {
    const x = 10.75 + i % 4 * .51, y = 1.6 + Math.floor(i / 4) * .55;
    box(paperMaterial, x, y, -23.46, .39, .43, .012, false, true);
    box(hrdCold, x, y + .12, -23.45, .28, .025, .008, false, true);
  }
  for (let i = 0; i < 6; i++) {
    box(i % 2 ? hrdCold : paperMaterial, 10.89 + i * .1, .86, -21.6, .065, .14, .28, false, true);
    box(hrdCold, 10.748, .43 + i * .24, -18.3, .012, .018, .62, false, true);
  }
  // Tall walnut slats and symmetrical brass desk fittings make Direksi warmer.
  for (let i = 0; i < 15; i++) box(directorWarm, 15.67 + i * .348, 1.73, -23.48, .24, 2.95, .025);
  box(amberMaterial, 18.1, 2.1, -23.45, 1.55, .82, .035);
  box(darkWoodMaterial, 18.1, 2.1, -23.425, 1.4, .67, .025);
  for (const x of [17.1, 19.15]) {
    box(amberMaterial, x, .85, -21.48, .2, .035, .18, false, true);
    box(metalMaterial, x, .98, -21.48, .023, .23, .023, false, true);
    box(directorWarm, x, 1.1, -21.48, .32, .16, .21, false, true);
  }
  // Acoustic felt, two muted magenta work screens and sample rolls identify Creative.
  box(creativeMuted, 20.905, 1.72, -19.42, .025, 2.8, 7.6);
  for (const x of [22.1, 24.85]) {
    box(darkMaterial, x, 1.1, -20.65, .61, .37, .045);
    box(creativeMuted, x, 1.1, -20.619, .55, .31, .012);
    box(paperMaterial, x - .15, .86, -20.1, .08, .05, .68, false, true, -.08);
    box(blueMaterial, x + .11, .86, -20.1, .06, .05, .55, false, true, .1);
  }
  // The abandoned meeting room uses cold acoustic strips and an unlit blue screen.
  box(meetingBlue, 31.695, 1.65, -19.38, .025, 2.7, 7.8);
  for (let i = 0; i < 8; i++) box(meetingBlue, 26.68 + i * .67, 3.04, -23.47, .34, .45, .025);
  box(meetingBlue, 29, 1.9, -23.418, 3.3, 1.42, .012);
  for (let i = 0; i < 3; i++) {
    box(metalMaterial, 29.24, .86, -18.7 - i * .63, .07, .08, .07, false, true);
    box(darkMaterial, 29, .85, -20.1 - i * .4, .22, .025, .13, false, true);
  }

  // Pantry: a proper cabinet run, coffee equipment, sink and communal dining counter.
  box(woodMaterial, 25.8, 0.46, -5.02, 3.55, 0.92, 0.7, true);
  box(paperMaterial, 25.8, 0.95, -5.02, 3.65, 0.06, 0.76);
  collider(23.95, 27.65, -5.42, -4.62, 1.0);
  for (let i = 0; i < 4; i++) {
    box(woodMaterial, 24.5 + i * 0.86, 2.25, -4.75, 0.8, 0.75, 0.45, true);
    box(metalMaterial, 24.5 + i * 0.86, 2.1, -5.0, 0.2, 0.025, 0.035);
  }
  box(metalMaterial, 26.65, 0.992, -5.02, 0.64, 0.025, 0.42);
  box(darkMaterial, 24.65, 1.16, -5.02, 0.36, 0.36, 0.34);
  box(amberMaterial, 24.65, 1.17, -5.2, 0.21, 0.2, 0.018);
  desk(25.8, -8.3, 2.05, 0.72); chair(25.1, -9.05, Math.PI); chair(26.5, -9.05, Math.PI);
  inspect('pantry', 'Periksa Papan Pantry Bersama', 'Pantry Bersama: kopi untuk semua shift. Rak mug diberi nama; siapa pun yang terakhir pulang diminta mematikan mesin, bukan mengerjakan tugas orang lain.', 25.8, -6.35);

  // Lounge: two sofas, a low table, personal lockers and a warm floor rug.
  sofa(29.8, -5.25, 2.75); sofa(28.45, -8.0, 2.1, Math.PI / 2);
  box(darkWoodMaterial, 29.9, 0.32, -8.0, 1.13, 0.64, 0.7, true);
  collider(29.3, 30.5, -8.4, -7.6, 0.7);
  box(amberMaterial, 29.9, 0.006, -7.0, 2.55, 0.012, 2.8);
  for (let i = 0; i < 3; i++) {
    box(metalMaterial, 31.25, 1.0, -10.7 + i * 0.57, 0.65, 2, 0.52, true);
    box(darkMaterial, 30.905, 1.1, -10.7 + i * 0.57, 0.025, 0.14, 0.04);
  }
  collider(30.88, 31.6, -11.0, -9.25, 2.05);
  inspect('lounge', 'Periksa Catatan Ruang Istirahat', 'Ruang Istirahat: “Rehat bukan hadiah setelah tumbang.” Ada bantal cadangan, loker pribadi, dan daftar siapa yang sudah dijemput pulang.', 29.8, -8.95);

  const sign = (title: string, subtitle: string, x: number, y: number, z: number,
    width: number, yaw = 0, accent = '#b6c4a2') => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#1c302e';
      context.fillRect(0, 0, 512, 160);
      context.fillStyle = accent;
      context.fillRect(0, 0, 7, 160);
      context.textAlign = 'center';
      context.font = 'bold 43px sans-serif';
      context.fillText(title, 260, 72, 470);
      context.fillStyle = '#c1c9ad';
      context.font = '24px monospace';
      context.fillText(subtitle, 260, 119, 470);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.3125),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.94 }));
    sign.position.set(x, y, z);
    sign.rotation.y = yaw;
    architecture.add(sign);
    return sign;
  };
  // Two front-facing plates share each lintel. Read the destination before crossing.
  const waypost=(x:number,z:number,yaw:number,forward:string,back:string,forwardHint:string,backHint:string)=>{
    for(const [angle,name,hint] of [[yaw,forward,forwardHint],[yaw+Math.PI,back,backHint]] as const){
      sign(name,hint,x+Math.sin(angle)*.13,2.5,z+Math.cos(angle)*.13,2.4,angle,'#e6cd84');
    }
  };
  const {storage,guard_post,reception}=routeSignNames;
  waypost(13.8,17.6,-Math.PI/2,reception,'Atrium','Buku absen Laras','[P] kiri / [G] kanan via kantor');
  waypost(13.8,25.6,-Math.PI/2,guard_post,'Atrium','Interkom tim Tia','[R] kanan / [G] via Kantor Utama');
  waypost(3.3,13.6,0,storage,'Atrium','Lewat Kantor Utama ke sayap barat','[R] dan [P] di sisi timur');
  waypost(3.3,9.6,0,storage,'Atrium','Pintu barat laut kantor','[R] Resepsionis / [P] Pos Satpam');
  waypost(-8.45,-9.6,0,storage,'Kantor Utama','Lewati Lorong Pengaman Barat','Ke atrium melalui pintu selatan');
  waypost(-8.45,-12,0,storage,'Kantor Utama','Belok kanan di Koridor Barat','[R] dan [P] lewat atrium');
  waypost(7.55,-15.2,0,storage,'Koridor Barat','Loker sekring · Ruang Fotokopi & ATK','Kanan ke Kantor Utama dan Atrium');
  sign('HRD', 'KARYAWAN / WAWANCARA', 12.7, 3.05, -15.095, 1.6);
  sign('DIREKSI', 'AGENDA / TAMU', 18.1, 3.05, -15.095, 1.6, 0, '#c8b68b');
  sign('KREATIF', 'SKETSA / STUDI WARNA', 23.5, 3.05, -15.095, 1.6, 0, '#93c0bb');
  sign('RUANG RAPAT', 'DISKUSI / PROYEKTOR', 29, 3.05, -15.095, 1.6);
  sign('PANTRY BERSAMA', 'KOPI / MAKAN', 25.8, 3.05, -12.105, 1.75, Math.PI, '#c8b68b');
  sign('RUANG ISTIRAHAT', 'REHAT / LOKER', 29.8, 3.05, -12.105, 1.75, Math.PI, '#c8b68b');
  sign('SEKTOR KARYAWAN', 'HRD / DIREKSI / KREATIF / RAPAT', 21, 2.85, -11.885, 1.75);
  sign('RAPAT BESOK PAGI', '09.00 / CUKUP ISTIRAHAT DULU', 29, 1.9, -23.418, 3.2);

  // Distinct, always-visible workstations remain readable in low quality and during a revisit.
  props.room_activity_hrd = sign('AUDIT JADWAL', 'PILIH KEBIJAKAN SHIFT', 12.7, 1.12, -18.25, 1.05);
  props.room_activity_director = sign('AGENDA DIREKSI', 'VERIFIKASI A / B / C', 18.1, 1.16, -20.89, 1.1, 0, '#c8b68b');
  props.room_activity_creative = sign('ALUR KREATIF', 'BRIEF / DRAFT / REVIEW / FINAL', 23.5, .9, -23.42, 1.7, 0, '#93c0bb');
  props.room_activity_meeting = sign('TUTUP RAPAT', 'PILIH PRIORITAS / PULANG', 29, 1.08, -17.76, 1.1);

  const fixturePairs: Array<{ light: THREE.PointLight; material: THREE.MeshBasicMaterial; baseline: number }> = [];
  const addLight = (key: string, color: number, intensity: number, distance: number, x: number, z: number) => {
    const light = new THREE.PointLight(color, intensity, distance, 1.5);
    light.position.set(x, 3.14, z);
    (root.parent ?? root).add(light);
    lights[key] = light;
    const mat = new THREE.MeshBasicMaterial({ color });
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.24), mat);
    fixture.position.set(x, 3.55, z);
    architecture.add(fixture);
    fixturePairs.push({ light, material: mat, baseline: intensity });
    return mat;
  };
  addLight('roomsNorthHall', 0xc3d7bc, 1.65, 18, 20.8, -13.6);
  const northDiffuser = addLight('roomsNorthOffices', 0xc5d0b8, 1.95, 18, 20.8, -19.4);
  addLight('roomsSouthServices', 0xddc895, 1.65, 13, 27.75, -8.1);
  // Per-room tinted diffusers share the actual circuit material. The render-only
  // power mask caches that material at its original light anchor, so these also
  // go dark exactly, without four additional dynamic lights or independent glow.
  const roomDiffusers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, .035, .23), northDiffuser, 4);
  roomDiffusers.name = 'roomIdentityDiffusers';
  for (const [i, x, tint] of [[0, 12.7, 0xa8d2d9], [1, 18.1, 0xe2b874], [2, 23.5, 0xc5a2c1], [3, 29, 0x9ab8d9]]) {
    position.set(x, 3.55, -19.4); scale.set(1, 1, 1); quaternion.identity();
    roomDiffusers.setMatrixAt(i, new THREE.Matrix4().compose(position, quaternion, scale));
    roomDiffusers.setColorAt(i, new THREE.Color(tint));
  }
  roomDiffusers.instanceMatrix.needsUpdate = true;
  roomDiffusers.computeBoundingSphere(); architecture.add(roomDiffusers);

  batches.forEach((batch) => {
    const instances = new THREE.InstancedMesh(unitBox, batch.material, batch.transforms.length);
    batch.transforms.forEach((matrix, index) => instances.setMatrixAt(index, matrix));
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
    instances.userData.roomShadowCaster = batch.shadow;
    (batch.decorative ? decoration : architecture).add(instances);
  });
  let quality: GraphicsQuality = 'medium';
  const update = (_dt: number, _elapsed: number) => {
    fixturePairs.forEach(({ light, material, baseline }) => {
      material.color.copy(light.color).multiplyScalar(light.visible
        ? Math.min(1, Math.max(0, light.intensity / baseline)) * 0.85 : 0);
    });
  };
  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    decoration.visible = q !== 'low';
    architecture.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = q === 'high' && mesh.userData.roomShadowCaster === true;
        mesh.receiveShadow = q === 'high';
      }
    });
    floorMeshes.forEach((floor) => { floor.receiveShadow = q === 'high'; });
  };
  const reset = () => { setQuality(quality); update(0, 0); };
  setQuality(quality);
  return { props, interactables, colliders, update, reset, setQuality };
}
