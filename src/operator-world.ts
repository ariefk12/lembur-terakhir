import * as THREE from 'three';
import { ROOM_DOORS, ROOM_FOOTPRINTS } from './rooms';
import { LETTER_STATION } from './operator-config';
import type { Interactable } from './types';

export function buildOperatorWorld(root: THREE.Object3D, onOpenLetter: () => void) {
  const group = new THREE.Group();
  group.name = 'operator24';
  root.add(group);
  const colliders: THREE.Box3[] = [];
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  const material = (color: number) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .82 }));
    return materials.get(color)!;
  };
  const box = (color: number, x: number, y: number, z: number, width: number, height: number, depth: number, solid = false) => {
    const mesh = new THREE.Mesh(geometry, material(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.receiveShadow = true;
    group.add(mesh);
    if (solid) colliders.push(new THREE.Box3(
      new THREE.Vector3(x - width / 2, 0, z - depth / 2),
      new THREE.Vector3(x + width / 2, height, z + depth / 2),
    ));
    return mesh;
  };
  const sign = (lines: string[], x: number, y: number, z: number, width = 3, height = .8, yaw = 0) => {
    const canvas = document.createElement('canvas');
    canvas.width = 900; canvas.height = 300;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#153333'; context.fillRect(0, 0, 900, 300);
    context.strokeStyle = '#c1ad75'; context.lineWidth = 8; context.strokeRect(8, 8, 884, 284);
    context.textAlign = 'center';
    lines.forEach((line, i) => {
      context.fillStyle = i ? '#cad9bb' : '#f0dca9';
      context.font = `${i ? '' : 'bold '}42px monospace`;
      context.fillText(line, 450, 76 + i * 92, 860);
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }));
    mesh.position.set(x, y, z); mesh.rotation.y = yaw; group.add(mesh);
    return mesh;
  };
  const wall = (axis: 'x' | 'z', fixed: number, min: number, max: number) => {
    const cross = axis === 'x' ? 'z' : 'x';
    const openings = ROOM_DOORS.filter(door => door.axis === axis && Math.abs(door.position[axis] - fixed) < .01
      && door.position[cross] > min && door.position[cross] < max).sort((a, b) => a.position[cross] - b.position[cross]);
    const segment = (start: number, end: number) => {
      if (end - start < .01) return;
      if (axis === 'x') box(0x718477, fixed, 1.75, (start + end) / 2, .18, 3.5, end - start, true);
      else box(0x718477, (start + end) / 2, 1.75, fixed, end - start, 3.5, .18, true);
    };
    let cursor = min;
    for (const door of openings) {
      const center = door.position[cross];
      segment(cursor, center - door.width / 2);
      cursor = center + door.width / 2;
      if (axis === 'x') box(0x718477, fixed, 3.18, center, .18, .64, door.width);
      else box(0x718477, center, 3.18, fixed, door.width, .64, .18);
    }
    segment(cursor, max);
  };
  for (const id of ['operator24', 'cable_west24', 'cable_mid24', 'cable_east24'] as const) {
    for (const b of ROOM_FOOTPRINTS[id]) {
      const x = (b.minX + b.maxX) / 2, z = (b.minZ + b.maxZ) / 2;
      box(id === 'operator24' ? 0x576f66 : 0x3d5553, x, -.07, z, b.maxX - b.minX, .14, b.maxZ - b.minZ);
      box(0x253c3d, x, 3.6, z, b.maxX - b.minX, .16, b.maxZ - b.minZ);
    }
  }
  // Old south/genset corridors cross the cable hall. Their registered open side
  // doors and these north-wall gaps preserve both north–south routes.
  for (const [min, max] of [[-52, 2.2], [4.4, 17.4], [19.8, 31.8]]) wall('z', 10.2, min, max);
  wall('x', -52, 10.2, 13.6);
  wall('x', 31.8, 10.2, 21.6);
  wall('z', 13.6, -36, -21.6);
  wall('z', 13.6, 23.4, 31.8);
  wall('z', 21.6, 23.4, 31.8);
  // The reception east wall is built by the campus and is cut using the same door metadata.
  box(0x826b4a, 28.5, .6, 15.2, 3.4, 1.2, .9, true);
  box(0xc2b994, 28.5, 1.25, 15.2, 3.6, .1, 1);
  box(0x795f43, 30, .5, 20.2, 1.5, 1, .7, true);
  box(0x294844, 25, 1.3, 20.9, 2.3, 2.6, .5, true);
  for (let i = 0; i < 5; i++) box(0xa7a281, 24.2 + i * .4, 2.2, 20.61, .26, .5, .08);
  // Ceiling cable trays remain visible from either end of the inspection hall.
  for (const [min, max] of [[-52, 2.2], [4.4, 17.4], [19.8, 31.8]]) {
    box(0x9b9d79, (min + max) / 2, 3.2, 11, max - min, .1, .6);
    for (let x = min + 1; x < max; x += 4) {
      box(0xc39e5c, x, 3.05, 11.2, 2.7, .06, .08);
      box(0x8cb99e, x, 3.05, 11.4, 2.7, .06, .08);
    }
  }
  sign(['BILIK OPERATOR', 'PAPAN SAMBUNGAN →'], 23.6, 2.8, 17.6, 2.7, .8, -Math.PI / 2);
  sign(['← RESEPSIONIS', 'LORONG KABEL DI UTARA'], 24.1, 2.5, 17.6, 2.8, .8, Math.PI / 2);
  sign(['← PERCETAKAN', 'LORONG INSPEKSI KABEL'], 27.6, 2.75, 13.78, 4, .75);
  for (const x of [-40, -14, 11, 25]) sign(['PERCETAKAN ←', '→ OPERATOR / RESEPSIONIS'], x, 2.5, 10.32, 4.3, .8);
  sign(['PERCETAKAN LAMA', 'MEJA SORTIR SURAT →'], -48, 2.72, 13.46, 3.2, .8, Math.PI);
  const lampPositions = [[27, 17], [-46, 11.7], [-25, 11.7], [-5, 11.7], [11, 11.7], [25, 11.7]];
  for (const [x, z] of lampPositions) {
    box(0xb9cdb0, x, 3.28, z, 1.4, .08, .25);
    const light = new THREE.PointLight(0xc9dec7, 20, 18, 1.4);
    light.position.set(x, 2.9, z); group.add(light);
  }
  // The puzzle has a physical sorting table in the room at the other end of the cable hall.
  box(0x806344, -50, .51, 26.8, 2.6, 1.02, 1, true);
  box(0xbba67d, -50, 1.07, 26.8, 2.8, .1, 1.1);
  for (let i = 0; i < 5; i++) {
    const paper = box(0xd4c7a0, -50.8 + i * .38, 1.14, 26.8 + (i % 2 ? .15 : -.1), .32, .025, .5);
    paper.rotation.y = (i - 2) * .19;
  }
  sign(['SURAT LARAS YANG TERCABIK', 'E / INTERAKSI · SUSUN LIMA POTONGAN'], -50, 2.2, 28.8, 3.6, .8, Math.PI);
  const interactables: Interactable[] = [{
    id: 'letter_table24', label: 'Meja Sortir · Susun Surat Laras', hint: 'E / Interaksi · Lima potongan surat',
    position: new THREE.Vector3(LETTER_STATION.x, LETTER_STATION.y, LETTER_STATION.z),
    radius: LETTER_STATION.radius, enabled: false, onInteract: onOpenLetter,
  }];
  return {
    group, colliders, interactables, props: { operator24: group },
    setEnabled(enabled: boolean) { interactables[0].enabled = enabled; },
  };
}
