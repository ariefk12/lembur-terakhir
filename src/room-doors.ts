import {displayText} from './language';
import * as THREE from 'three';
import { ROOM_DEFINITIONS, ROOM_DOORS, RoomDoorDefinition, RoomDoorId, RoomDoorStatus } from './rooms';
import type { GraphicsQuality, Interactable, WorldCallbacks } from './types';

type ToggleResult = 'opening' | 'closing' | 'blocked' | 'unknown';

interface DoorInstance {
  definition: RoomDoorDefinition;
  root: THREE.Group;
  left: THREE.Mesh;
  right: THREE.Mesh;
  frame: THREE.InstancedMesh;
  indicator: THREE.MeshBasicMaterial;
  collider: THREE.Box3;
  closedBounds: THREE.Box3;
  interactable: Interactable;
  targetOpen: boolean;
  amount: number;
  blocked: boolean;
  /** Static per door: which side of the threshold the destination room lies on. */
  destinationIsPositive: boolean;
  /** Prompt strings rebuilt only when open/blocked/side changes (was every frame for every door). */
  prompt: { key: string; label: string; hint: string; shortLabel: string };
}

function createDoorLabel(title: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#23352f';
    context.fillRect(0, 0, 384, 128);
    context.strokeStyle = '#8f9e83';
    context.lineWidth = 5;
    context.strokeRect(4, 4, 376, 120);
    context.textAlign = 'center';
    context.fillStyle = '#a6b8a1';
    context.font = 'bold 15px monospace';
    context.fillText(displayText('Akses ruangan').toUpperCase(), 192, 35);
    context.fillStyle = '#e2ddbf';
    context.font = `bold ${title.length > 23 ? 22 : 27}px sans-serif`;
    context.fillText(title, 192, 83, 356);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Ordinary doors are separate from the case-file vault's secure code gate. */
export function buildRoomDoors(
  root: THREE.Group,
  camera: THREE.PerspectiveCamera,
  callbacks: Pick<WorldCallbacks, 'onToggleRoomDoor'>
): {
  props: Record<string, THREE.Object3D>;
  interactables: Interactable[];
  colliders: THREE.Box3[];
  update(dt: number, elapsed: number): void;
  reset(): void;
  setQuality(q: GraphicsQuality): void;
  toggle(id: RoomDoorId): ToggleResult;
  getStates(): RoomDoorStatus[];
  restoreStates(states: RoomDoorStatus[]): void;
} {
  const props: Record<string, THREE.Object3D> = {};
  const interactables: Interactable[] = [];
  const colliders: THREE.Box3[] = [];
  const instances = new Map<RoomDoorId, DoorInstance>();
  const roomNames = new Map(ROOM_DEFINITIONS.map((room) => [room.id, room.name]));
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x505f55, roughness: 0.56, metalness: 0.48,
  });
  const leafMaterial = new THREE.MeshStandardMaterial({
    color: 0x6b7d70, roughness: 0.68, metalness: 0.27,
  });
  const labelGeometry = new THREE.PlaneGeometry(0.72, 0.24);
  const matrix = new THREE.Matrix4();
  const identity = new THREE.Quaternion();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const playerInDoorway = (door: DoorInstance): boolean => {
    const { axis, position: centre, width } = door.definition;
    const normal = axis === 'x' ? camera.position.x - centre.x : camera.position.z - centre.z;
    const lateral = axis === 'x' ? camera.position.z - centre.z : camera.position.x - centre.x;
    return Math.abs(normal) <= 0.85 && Math.abs(lateral) <= width / 2 + 0.4;
  };
  const destinationSide = (definition: RoomDoorDefinition): boolean => {
    const destinationRoom = ROOM_DEFINITIONS.find(room => room.id === definition.to)!;
    const center = definition.axis === 'x' ? (destinationRoom.bounds.minX+destinationRoom.bounds.maxX)/2 : (destinationRoom.bounds.minZ+destinationRoom.bounds.maxZ)/2;
    return center > definition.position[definition.axis];
  };
  const updatePrompt = (door: DoorInstance) => {
    const definition = door.definition;
    const positiveSide = definition.axis === 'x'
      ? camera.position.x > definition.position.x
      : camera.position.z > definition.position.z;
    const onDestinationSide = door.destinationIsPositive ? positiveSide : !positiveSide;
    const key = (door.targetOpen ? 'o' : 'c') + (door.blocked ? 'b' : '-') + (onDestinationSide ? 'd' : 's');
    const prompt = door.prompt;
    if (prompt.key !== key) {
      const destination = roomNames.get(onDestinationSide ? definition.from : definition.to)!;
      prompt.key = key;
      prompt.shortLabel = door.targetOpen ? 'TUTUP' : 'BUKA';
      prompt.label = `${door.targetOpen ? 'Tutup' : 'Buka'} Pintu — ${destination}`;
      prompt.hint = door.blocked
        ? 'Mundur dari ambang pintu sebelum menutupnya. Pintu tetap terbuka agar jalur aman.'
        : `${roomNames.get(definition.from)} ↔ ${roomNames.get(definition.to)} · Bisa digunakan dari kedua sisi.`;
    }
    // Assigning cached strings is free and keeps the interactable authoritative every frame.
    door.interactable.prioritizeOverSecondary = !door.targetOpen;
    door.interactable.shortLabel = prompt.shortLabel;
    door.interactable.label = prompt.label;
    door.interactable.hint = prompt.hint;
  };

  const synchronize = (door: DoorInstance) => {
    // Gameplay keeps the linear `amount`; the panels ease in and out like a heavy sliding door.
    const t = THREE.MathUtils.clamp(door.amount, 0, 1);
    const eased = t * t * t * (t * (t * 6 - 15) + 10);
    const slide = eased * (door.definition.width / 2 + 0.06);
    door.left.position.x = -door.definition.width / 4 - slide;
    door.right.position.x = door.definition.width / 4 + slide;
    door.indicator.color.setHex(door.blocked ? 0xde8869 : door.targetOpen ? 0x79b894 : 0xd0b77b);
    // Preserve the Box3 object already held by FirstPersonControls. A closing
    // request restores collision immediately; opening waits for physical clearance.
    if (door.targetOpen && door.amount >= 0.92) door.collider.makeEmpty();
    else door.collider.copy(door.closedBounds);
    updatePrompt(door);
  };

  for (const definition of ROOM_DOORS) {
    const group = new THREE.Group();
    group.name = `door_room_${definition.id}`;
    const floor=definition.floorY??0;
    group.position.set(definition.position.x, floor, definition.position.z);
    if (definition.axis === 'x') group.rotation.y = Math.PI / 2;
    root.add(group);
    props[group.name] = group;

    const frame = new THREE.InstancedMesh(boxGeometry, frameMaterial, 3);
    const parts = [
      [-definition.width / 2 - 0.07, 1.285, 0.14, 2.57],
      [definition.width / 2 + 0.07, 1.285, 0.14, 2.57],
      [0, 2.63, definition.width + 0.28, 0.16],
    ];
    parts.forEach(([x, y, width, height], index) => {
      position.set(x, y, 0); scale.set(width, height, 0.2);
      matrix.compose(position, identity, scale); frame.setMatrixAt(index, matrix);
    });
    frame.instanceMatrix.needsUpdate = true;
    frame.computeBoundingSphere();
    group.add(frame);

    const left = new THREE.Mesh(boxGeometry, leafMaterial);
    const right = new THREE.Mesh(boxGeometry, leafMaterial);
    left.name = 'doorLeafLeft'; right.name = 'doorLeafRight';
    left.scale.set(definition.width / 2 - 0.012, 2.5, 0.1);
    right.scale.copy(left.scale);
    left.position.y = right.position.y = 1.25;
    group.add(left, right);

    const labelMaterial = new THREE.MeshBasicMaterial({
      map: createDoorLabel(displayText(definition.name)), toneMapped: false,
    });
    // Fixed header signage stays legible while the two panels slide into pockets.
    for (const side of [-1, 1]) {
      const label = new THREE.Mesh(labelGeometry, labelMaterial);
      label.position.set(0, 2.61, side * 0.106);
      if (side < 0) label.rotation.y = Math.PI;
      group.add(label);
    }

    const indicator = new THREE.MeshBasicMaterial({ color: 0xd0b77b, toneMapped: false });
    for (const side of [-1, 1]) {
      const light = new THREE.Mesh(boxGeometry, indicator);
      light.scale.set(0.055, 0.16, 0.012);
      light.position.set(definition.width / 2 + 0.07, 1.45, side * 0.108);
      group.add(light);
    }

    const normalThickness = 0.12;
    const closedBounds = new THREE.Box3(
      new THREE.Vector3(
        definition.position.x - (definition.axis === 'x' ? normalThickness : definition.width / 2),
        0,
        definition.position.z - (definition.axis === 'z' ? normalThickness : definition.width / 2)
      ),
      new THREE.Vector3(
        definition.position.x + (definition.axis === 'x' ? normalThickness : definition.width / 2),
        3.6+floor,
        definition.position.z + (definition.axis === 'z' ? normalThickness : definition.width / 2)
      )
    );
    const collider = closedBounds.clone();
    const interactable: Interactable = {
      id: `room_door_${definition.id}`,
      label: '', hint: '',
      position: new THREE.Vector3(definition.position.x, 1.35+floor, definition.position.z),
      radius: 1.7,
      onInteract: () => {
        if (callbacks.onToggleRoomDoor) callbacks.onToggleRoomDoor(definition.id);
        else toggle(definition.id);
      },
    };
    const instance: DoorInstance = {
      definition, root: group, left, right, frame, indicator, collider,
      closedBounds, interactable, targetOpen: Boolean(definition.initiallyOpen), amount: definition.initiallyOpen ? 1 : 0, blocked: false,
      destinationIsPositive: destinationSide(definition), prompt: { key: '', label: '', hint: '', shortLabel: '' },
    };
    instances.set(definition.id, instance);
    interactables.push(interactable);
    colliders.push(collider);
    synchronize(instance);
  }

  function toggle(id: RoomDoorId): ToggleResult {
    const door = instances.get(id);
    if (!door) return 'unknown';
    if (door.targetOpen && playerInDoorway(door)) {
      door.blocked = true;
      synchronize(door);
      return 'blocked';
    }
    door.targetOpen = !door.targetOpen;
    door.blocked = false;
    synchronize(door);
    return door.targetOpen ? 'opening' : 'closing';
  }

  const update = (dt: number, _elapsed: number) => {
    const step = Number.isFinite(dt) ? Math.max(0, dt) * 2.5 : 0;
    for (const door of instances.values()) {
      const inDoorway = playerInDoorway(door);
      if (!door.targetOpen && door.amount > 0 && inDoorway) {
        door.targetOpen = true;
        door.blocked = true;
      } else if (!inDoorway) {
        door.blocked = false;
      }
      door.amount = door.targetOpen
        ? Math.min(1, door.amount + step)
        : Math.max(0, door.amount - step);
      synchronize(door);
    }
  };

  const reset = () => {
    for (const door of instances.values()) {
      door.targetOpen = Boolean(door.definition.initiallyOpen);
      door.amount = door.definition.initiallyOpen ? 1 : 0;
      door.blocked = false;
      synchronize(door);
    }
  };

  const setQuality = (q: GraphicsQuality) => {
    const shadows = q === 'high';
    for (const door of instances.values()) {
      door.left.castShadow = door.right.castShadow = door.frame.castShadow = shadows;
      door.left.receiveShadow = door.right.receiveShadow = door.frame.receiveShadow = shadows;
    }
  };

  return {
    props, interactables, colliders, update, reset, setQuality, toggle,
    restoreStates: (states: RoomDoorStatus[]) => {
      if (!Array.isArray(states)) return;
      for (const state of states) {
        const door = state && instances.get(state.id);
        if (!door || !Number.isFinite(state.amount) || typeof state.open !== 'boolean') continue;
        door.amount = THREE.MathUtils.clamp(state.amount, 0, 1);
        door.targetOpen = state.open;
        door.blocked = state.blocked === true;
        synchronize(door);
      }
    },
    getStates: () => [...instances.values()].map((door) => ({
      id: door.definition.id, open: door.targetOpen, amount: door.amount, blocked: door.blocked,
    })),
  };
}
