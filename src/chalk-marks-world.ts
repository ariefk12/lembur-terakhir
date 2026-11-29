import * as THREE from 'three';
import { ROOM_DOORS, type RoomDoorId } from './rooms';
import type { Interactable } from './types';
import { CHALK_SYMBOLS, createChalkMarks, type ChalkState } from './chalk-marks';

/** Each jamb has two front faces so symbols read the same way from either room. */
export function buildChalkWorld(parent: THREE.Object3D, onDoor?: (doorId: RoomDoorId) => void) {
  const interactables: Interactable[] = [];
  const group = new THREE.Group(); group.name = 'chalk_door_marks24'; parent.add(group);
  const geometry = new THREE.PlaneGeometry(.38, .48);
  const textures = new Map<string, THREE.CanvasTexture>();
  const materials = new Map<string, THREE.MeshBasicMaterial>();
  for (const symbol of CHALK_SYMBOLS) {
    const canvas = document.createElement('canvas'); canvas.width = 160; canvas.height = 200;
    const context = canvas.getContext('2d')!;
    context.clearRect(0, 0, 160, 200);
    context.strokeStyle = '#254037'; context.lineWidth = 5;
    context.fillStyle = '#fff9db'; context.textAlign = 'center'; context.textBaseline = 'middle';
    context.font = 'bold 116px monospace'; context.strokeText(symbol.glyph, 80, 80); context.fillText(symbol.glyph, 80, 80);
    context.font = 'bold 18px monospace';
    const words = symbol.label.toUpperCase().split(' ');
    words.forEach((word, index) => context.fillText(word, 80, 144 + index * 23, 135));
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    textures.set(symbol.id, texture);
    materials.set(symbol.id, new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }));
  }
  const markers = ROOM_DOORS.map(door => {
    const marker = new THREE.Group(); marker.name = 'chalk24_' + door.id; marker.visible = false;
    marker.userData.doorId = door.id; group.add(marker);
    const yaw = door.axis === 'x' ? Math.PI / 2 : 0;
    const along = Math.max(.25, door.width / 2 - .16);
    const center = new THREE.Vector3(door.position.x + (door.axis === 'z' ? along : 0), 1.65,
      door.position.z + (door.axis === 'x' ? along : 0));
    for (const side of [-1, 1]) {
      const mesh = new THREE.Mesh(geometry, materials.get('home'));
      mesh.position.copy(center).add(new THREE.Vector3(door.axis === 'x' ? side * .18 : 0, 0, door.axis === 'z' ? side * .18 : 0));
      mesh.rotation.y = yaw + (side < 0 ? Math.PI : 0);
      marker.add(mesh);
      const position = center.clone().add(new THREE.Vector3(door.axis === 'x' ? side * .35 : 0, 0, door.axis === 'z' ? side * .35 : 0));
      interactables.push({ id: `chalk24_${door.id}_${side}`, secondaryTo: `room_door_${door.id}`, label: `Tandai kusen · ${door.name}`, hint: 'E / Interaksi · kapur dan catatan', position, radius: 1.1, enabled: false, onInteract: () => onDoor?.(door.id) });
    }
    return marker;
  });
  let state = createChalkMarks();
  const sync = () => {
    for (const marker of markers) {
      const mark = state.marks.find(value => value.doorId === marker.userData.doorId);
      marker.visible = !!mark;
      marker.userData.symbol = mark?.symbol; marker.userData.note = mark?.note;
      if (mark) for (const child of marker.children) (child as THREE.Mesh).material = materials.get(mark.symbol)!;
    }
  };
  return {
    group, interactables, props: { chalkDoorMarks24: group },
    setState(value: ChalkState) { state = value; sync(); },
    update(enabled = true) { group.visible = enabled; interactables.forEach(target => { target.enabled = enabled; }); sync(); },
    dispose() { group.removeFromParent(); geometry.dispose(); textures.forEach(texture => texture.dispose()); materials.forEach(material => material.dispose()); },
  };
}
