import * as THREE from 'three';
import { NIGHTWATCH_CREW, NIGHTWATCH_HIDE_SPOTS, NIGHTWATCH_INTERCOM, NIGHTWATCH_PATROL, getNightwatchCrew, getNightwatchPatrol, getSupervisorProfile } from './nightwatch';
import type { NightwatchCrewId, NightwatchState } from './nightwatch';
import { OFFICE_BOUNDS, ROOM_DOORS, getRoomAt, isWalkableFootprint } from './rooms';
import { normalizeShiftVariation } from './shift-variation';
import type { ShiftVariation } from './shift-variation';
import type { SpatialCue } from './spatial-audio';
import type { GraphicsQuality, Interactable } from './types';

type Point = { x: number; z: number };
export type NightwatchAction = { kind: 'intercom' | 'crew' | 'hide'; id?: string };
export interface NightwatchWorldSnapshot {
  version: 1;
  variantKey: string;
  crew: Record<NightwatchCrewId, { x: number; z: number; yaw: number }>;
  enemy: { x: number; z: number; yaw: number };
}
export interface NightwatchReaction { id: NightwatchCrewId; kind: 'blackout' | 'threat' | 'blocked'; text: string; position: Point }
export interface NightwatchWorldContext { blackout?: boolean; darkRooms?: string[] }
interface Actor {
  root: THREE.Group;
  head: THREE.Group;
  limbs: THREE.Group[];
  label?: THREE.Mesh;
  start: Point;
  position: Point;
  path: Point[];
  pathIndex: number;
  goal: Point | null;
  revision: number;
  replan: number;
  moving: boolean;
  waitingDoor: boolean;
}

/** Visual actors own their navigation; domain state changes only in the caller. */
export function buildNightwatchWorld(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  colliders: THREE.Box3[],
  onAction: (action: NightwatchAction) => void
): {
  props: Record<string, THREE.Object3D>;
  interactables: Interactable[];
  update(dt: number, elapsed: number, state: NightwatchState, context?: NightwatchWorldContext): {
    arrived: NightwatchCrewId[]; reactions: NightwatchReaction[]; sounds: SpatialCue[];
  };
  samplePerception(player: Point, state: NightwatchState): {
    canSeePlayer: boolean; distance: number; enemy: Point; enemyBlocked: boolean; searchPoints: Point[];
  };
  reset(): void;
  setQuality(q: GraphicsQuality): void;
  setVariant(variant?: ShiftVariation): void;
  captureState(): NightwatchWorldSnapshot;
  restoreState(snapshot: unknown, state: NightwatchState): boolean;
  getActorSnapshots(): {
    crew: Array<{ id: NightwatchCrewId; x: number; z: number; status: string; moving: boolean; waitingDoor: boolean; blocked: boolean }>;
    enemy: { x: number; z: number; visible: boolean; moving: boolean; waitingDoor: boolean; blocked: boolean };
    navigationRevision: number;
  };
} {
  // These moving roots must stay outside the office's anomaly-prop registry.
  const group = new THREE.Group();
  group.name = 'nightwatchActors';
  scene.add(group);
  const props: Record<string, THREE.Object3D> = { nightwatchActors: group };
  const interactables: Interactable[] = [];
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const sphere = new THREE.SphereGeometry(1, 10, 8);
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  const material = (color: THREE.ColorRepresentation) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const dark = material(0x233233), paper = material(0xd4d5bf), skin = material(0xbd8e69);
  const eyeWhite = material(0xc7c5ae), pupil = material(0x292c28);
  const decorations: THREE.Object3D[] = [];
  const part = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, mat: THREE.Material,
    x: number, y: number, z: number, sx: number, sy: number, sz: number, shadow = false) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.userData.nightwatchCaster = shadow;
    parent.add(mesh);
    return mesh;
  };
  const labelTexture = (name: string, role: string, color: number) => {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 144;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#152b2b'; context.fillRect(0, 0, 512, 144);
      context.fillStyle = `#${new THREE.Color(color).getHexString()}`; context.fillRect(0, 0, 7, 144);
      context.textAlign = 'center'; context.font = 'bold 42px sans-serif';
      context.fillText(name, 260, 61, 465);
      context.fillStyle = '#b4c2a8'; context.font = '25px sans-serif'; context.fillText(role, 260, 110, 465);
    }
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  const actorRecord = (root: THREE.Group, head: THREE.Group, limbs: THREE.Group[], position: Point,
    label?: THREE.Mesh): Actor => ({
    root, head, limbs, label, start: { ...position }, position: { ...position },
    path: [], pathIndex: 0, goal: null, revision: -1, replan: 0, moving: false, waitingDoor: false,
  });
  const people = new Map<NightwatchCrewId, Actor>();
  NIGHTWATCH_CREW.forEach((definition, index) => {
    const root = new THREE.Group(); root.name = `nightwatch_${definition.id}`;
    root.position.set(definition.position.x, 0, definition.position.z); group.add(root);
    props[root.name] = root;
    const shirt = material(index === 0 ? 0x84947b : index === 1 ? 0x4e7a80 : 0xa18a63);
    const pants = material(index === 1 ? 0x374a59 : 0x48534b);
    part(root, sphere, shirt, 0, 1.14, 0, 0.245, 0.29, 0.155, true);
    part(root, sphere, pants, 0, 0.84, 0, 0.22, 0.12, 0.15, true);
    part(root, cylinder, skin, 0, 1.44, 0, 0.13, 0.11, 0.13);
    const head = new THREE.Group(); head.position.set(0, 1.66, 0.015); root.add(head);
    part(head, sphere, skin, 0, 0, 0, 0.17, 0.21, 0.16, true);
    const hair = material(index === 0 ? 0x52665c : 0x34312b);
    part(head, sphere, hair, 0, index === 0 ? 0.02 : 0.115, -0.045,
      index === 0 ? 0.205 : 0.175, index === 0 ? 0.24 : 0.115, 0.168, true);
    if (index === 0) part(root, sphere, hair, 0, 1.4, -0.02, 0.22, 0.135, 0.16);
    if (index === 2) {
      for (const side of [-1, 1]) part(head, sphere, hair, side * 0.15, -0.04, -0.04,
        0.065, 0.2, 0.12);
    }
    for (const side of [-1, 1]) {
      part(head, sphere, eyeWhite, side * 0.061, 0.023, 0.148, 0.03, 0.018, 0.013);
      part(head, sphere, pupil, side * 0.061, 0.023, 0.16, 0.012, 0.013, 0.007);
      if (index === 1) {
        const glasses = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.006, 5, 12), dark);
        glasses.position.set(side * 0.061, 0.023, 0.166); head.add(glasses); decorations.push(glasses);
      }
    }
    part(head, sphere, skin, 0, -0.025, 0.163, 0.022, 0.032, 0.025);
    part(head, cube, dark, 0, -0.103, 0.148, 0.047, 0.006, 0.009);
    const limbs: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.set(side * 0.135, 0.82, 0); root.add(leg);
      part(leg, cylinder, pants, 0, -0.34, 0, 0.15, 0.68, 0.15, true);
      part(leg, sphere, dark, 0, -0.75, 0.065, 0.09, 0.065, 0.16, true); limbs.push(leg);
      const arm = new THREE.Group(); arm.position.set(side * 0.255, 1.34, 0); root.add(arm);
      part(arm, cylinder, shirt, side * 0.018, -0.2, 0, 0.115, 0.4, 0.115, true);
      part(arm, sphere, skin, side * 0.018, -0.44, 0.01, 0.052, 0.07, 0.048); limbs.push(arm);
    }
    part(root, cube, dark, 0, 1.24, 0.155, 0.015, 0.24, 0.01);
    part(root, cube, paper, 0, 1.11, 0.169, 0.075, 0.11, 0.014);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.281), new THREE.MeshBasicMaterial({
      map: labelTexture(definition.name, definition.role, definition.color), side: THREE.DoubleSide,
      transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false,
    }));
    label.position.y = 2.07; root.add(label);
    people.set(definition.id, actorRecord(root, head, limbs, definition.position, label));
    interactables.push({
      id: `nightwatch_crew_${definition.id}`, label: `Ajak ${definition.name} Pulang`,
      hint: 'Operasi evakuasi · Dampingi rekan ke titik aman kantor utama',
      position: new THREE.Vector3(definition.position.x, 1.27, definition.position.z),
      radius: 1.85, onInteract: () => onAction({ kind: 'crew', id: definition.id }),
    });
  });

  const enemyRoot = new THREE.Group(); enemyRoot.name = 'nightwatch_shadow'; group.add(enemyRoot);
  props[enemyRoot.name] = enemyRoot;
  const shadowMaterial = new THREE.MeshStandardMaterial({
    color: 0x101b20, roughness: 1, transparent: true, opacity: 0.78, depthWrite: false,
  });
  const shadowHead = new THREE.Group(); shadowHead.position.y = 1.83; enemyRoot.add(shadowHead);
  const shadowEyes = new THREE.MeshBasicMaterial({ color: 0x82704b });
  part(enemyRoot, sphere, shadowMaterial, 0, 1.04, 0, 0.3, 0.72, 0.22);
  part(shadowHead, sphere, shadowMaterial, 0, 0, 0, 0.2, 0.27, 0.19);
  const enemyArms: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    enemyArms.push(part(enemyRoot, cylinder, shadowMaterial, side * 0.28, 0.95, 0, 0.08, 0.91, 0.09));
    part(shadowHead, sphere, shadowEyes,
      side * 0.065, 0.025, 0.178, 0.014, 0.012, 0.008);
  }
  const profileMarks = {
    watcher: part(enemyRoot, cube, material(0x706c52), .03, 1.01, .245, .24, .3, .035),
    listener: part(shadowHead, sphere, material(0x52766c), .205, .02, -.015, .045, .08, .05),
    tracker: part(enemyRoot, cube, material(0x6d5347), -.18, 1.34, .12, .1, .07, .05),
  };
  const enemy = actorRecord(enemyRoot, shadowHead, [], NIGHTWATCH_PATROL[0]);
  enemyRoot.visible = false;

  const intercom = new THREE.Group(); intercom.name = 'nightwatch_intercom';
  intercom.position.set(NIGHTWATCH_INTERCOM.position.x, 0, NIGHTWATCH_INTERCOM.position.z); group.add(intercom);
  props[intercom.name] = intercom;
  part(intercom, cube, dark, 0, 0.035, 0, 0.34, 0.07, 0.28);
  part(intercom, cylinder, dark, 0, 0.7, 0, 0.055, 1.35, 0.055);
  part(intercom, cube, material(0x73857b), 0, 1.46, 0, 0.35, 0.43, 0.12);
  const intercomFace = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.28), new THREE.MeshStandardMaterial({
    map: labelTexture('INTERKOM', 'EVAKUASI TIM', 0xb6bf95), roughness: 0.85,
  })); intercomFace.position.set(0, 1.5, 0.066); intercom.add(intercomFace);
  interactables.push({
    id: 'nightwatch_intercom', label: NIGHTWATCH_INTERCOM.name,
    hint: 'Dengarkan pengarahan dan mulai operasi evakuasi opsional',
    position: new THREE.Vector3(NIGHTWATCH_INTERCOM.position.x, 1.45, NIGHTWATCH_INTERCOM.position.z),
    radius: 1.8, onInteract: () => onAction({ kind: 'intercom' }),
  });
  const hidingInteractions: Interactable[] = [];
  NIGHTWATCH_HIDE_SPOTS.forEach((spot, index) => {
    const cover = new THREE.Group(); cover.name = `nightwatch_hide_${spot.id}`;
    cover.position.set(spot.position.x, 0, spot.position.z); group.add(cover); props[cover.name] = cover;
    const screenMaterial = material(index === 2 ? 0x697c74 : 0x6c8276);
    part(cover, cube, screenMaterial, 0, 0.78, -0.43, 0.92, 1.5, 0.045);
    for (const side of [-1, 1]) part(cover, cube, dark, side * 0.46, 0.78, -0.43, 0.028, 1.56, 0.035);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.18), new THREE.MeshStandardMaterial({
      map: labelTexture('TITIK BERLINDUNG', spot.name, 0x9bbbae), roughness: 0.9,
    })); card.position.set(0, 1.36, -0.4); cover.add(card);
    const interaction: Interactable = {
      id: `nightwatch_hide_${spot.id}`, label: spot.name, hint: 'Berlindung / keluar dari perlindungan',
      position: new THREE.Vector3(spot.position.x, 1.1, spot.position.z), radius: 1.5,
      enabled: false, onInteract: () => onAction({ kind: 'hide', id: spot.id }),
    };
    hidingInteractions.push(interaction); interactables.push(interaction);
  });

  // A compact grid is rasterized only when live collision bounds change (ordinary/code doors).
  const RADIUS = 0.3, CELL = 0.35;
  const minX = OFFICE_BOUNDS.minX + RADIUS, minZ = OFFICE_BOUNDS.minZ + RADIUS;
  const nx = Math.floor((OFFICE_BOUNDS.maxX - RADIUS - minX) / CELL) + 1;
  const nz = Math.floor((OFFICE_BOUNDS.maxZ - RADIUS - minZ) / CELL) + 1;
  const blocked = new Uint8Array(nx * nz);
  let collisionSignature = '', navRevision = 0, collisionCheckIn = 0;
  const node = (x: number, z: number) => z * nx + x;
  const point = (index: number): Point => ({ x: minX + (index % nx) * CELL, z: minZ + Math.floor(index / nx) * CELL });
  const footprintMask = Uint8Array.from(blocked, (_value, index) => {
    const p = point(index); return isWalkableFootprint(p.x, p.z, RADIUS) ? 0 : 1;
  });
  const signature = () => colliders.map((box) => box.isEmpty() ? 'e' :
    [box.min.x, box.max.x, box.min.z, box.max.z].map((value) => value.toFixed(3)).join(',')).join(';');
  const rebuildGrid = () => {
    blocked.set(footprintMask);
    for (const box of colliders) {
      if (box.isEmpty()) continue;
      const left = Math.max(0, Math.ceil((box.min.x - RADIUS - minX + 0.0001) / CELL));
      const right = Math.min(nx - 1, Math.floor((box.max.x + RADIUS - minX - 0.0001) / CELL));
      const top = Math.max(0, Math.ceil((box.min.z - RADIUS - minZ + 0.0001) / CELL));
      const bottom = Math.min(nz - 1, Math.floor((box.max.z + RADIUS - minZ - 0.0001) / CELL));
      if (left > right || top > bottom) continue;
      for (let z = top; z <= bottom; z++) blocked.fill(1, node(left, z), node(right, z) + 1);
    }
    navRevision++;
  };
  const segmentClear = (from: Point, to: Point) => {
    const dx = to.x - from.x, dz = to.z - from.z;
    const steps = Math.ceil(Math.hypot(dx,dz)/CELL);
    for (let i=0;i<=steps;i++) {
      const t = steps ? i/steps : 0;
      if (!isWalkableFootprint(from.x+dx*t,from.z+dz*t,RADIUS)) return false;
    }
    for (const box of colliders) {
      if (box.isEmpty()) continue;
      let near = 0, far = 1;
      for (const [origin, direction, low, high] of [
        [from.x, dx, box.min.x - RADIUS + 0.0001, box.max.x + RADIUS - 0.0001],
        [from.z, dz, box.min.z - RADIUS + 0.0001, box.max.z + RADIUS - 0.0001],
      ]) {
        if (Math.abs(direction) < 1e-9) { if (origin <= low || origin >= high) { near = 2; break; } }
        else {
          const a = (low - origin) / direction, b = (high - origin) / direction;
          near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
        }
      }
      if (near <= far && far > 0.00001 && near < 0.99999) return false;
    }
    return true;
  };
  const nearestNode = (position: Point) => {
    const gx = Math.round((position.x - minX) / CELL), gz = Math.round((position.z - minZ) / CELL);
    let best = -1, distance = Infinity;
    for (let ring = 0; ring <= 3; ring++) {
      for (let z = gz - ring; z <= gz + ring; z++) for (let x = gx - ring; x <= gx + ring; x++) {
        if (x < 0 || x >= nx || z < 0 || z >= nz) continue;
        const index = node(x, z); if (blocked[index]) continue;
        const candidate = point(index), d = Math.hypot(candidate.x - position.x, candidate.z - position.z);
        if (d < distance && segmentClear(position, candidate)) { best = index; distance = d; }
      }
      if (best >= 0) return best;
    }
    return -1;
  };
  const findPath = (from: Point, to: Point): Point[] => {
    const start = nearestNode(from), end = nearestNode(to); if (start < 0 || end < 0) return [];
    const score = new Float32Array(nx * nz); score.fill(Infinity);
    const parent = new Int32Array(nx * nz); parent.fill(-1);
    const closed = new Uint8Array(nx * nz);
    const heap: Array<{ index: number; rank: number }> = [];
    const push = (index: number, rank: number) => {
      const entry = { index, rank }; let i = heap.length; heap.push(entry);
      while (i > 0) { const p = (i - 1) >> 1; if (heap[p].rank <= rank) break; heap[i] = heap[p]; i = p; } heap[i] = entry;
    };
    const pop = () => {
      const first = heap[0], last = heap.pop()!; if (heap.length) {
        let i = 0; while (true) { let c = i * 2 + 1; if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1].rank < heap[c].rank) c++;
          if (heap[c].rank >= last.rank) break; heap[i] = heap[c]; i = c;
        } heap[i] = last;
      } return first.index;
    };
    const heuristic = (index: number) => Math.abs(index % nx - end % nx) + Math.abs(Math.floor(index / nx) - Math.floor(end / nx));
    score[start] = 0; push(start, heuristic(start));
    while (heap.length) {
      const current = pop(); if (closed[current]) continue; closed[current] = 1;
      if (current === end) {
        const path: Point[] = []; let cursor = end;
        while (cursor !== start) { path.push(point(cursor)); cursor = parent[cursor]; }
        path.push(point(start)); path.reverse();
        if (segmentClear(path[path.length - 1], to)) path.push({ ...to });
        return path;
      }
      const x = current % nx, z = Math.floor(current / nx);
      for (const next of [x > 0 ? current - 1 : -1, x + 1 < nx ? current + 1 : -1,
        z > 0 ? current - nx : -1, z + 1 < nz ? current + nx : -1]) {
        if (next < 0 || blocked[next] || closed[next] || score[current] + 1 >= score[next]) continue;
        score[next] = score[current] + 1; parent[next] = current; push(next, score[next] + heuristic(next));
      }
    }
    return [];
  };
  const steer = (actor: Actor, goal: Point, speed: number, dt: number) => {
    actor.replan -= dt;
    const changedGoal = !actor.goal || Math.hypot(goal.x - actor.goal.x, goal.z - actor.goal.z) > 0.8;
    if (actor.revision !== navRevision || (actor.replan <= 0 && (changedGoal || actor.pathIndex >= actor.path.length))) {
      actor.path = findPath(actor.position, goal); actor.pathIndex = 0; actor.goal = { ...goal };
      actor.revision = navRevision; actor.replan = 0.65;
    } else if (changedGoal && actor.replan <= 0) {
      actor.path = findPath(actor.position, goal); actor.pathIndex = 0; actor.goal = { ...goal }; actor.replan = 0.45;
    }
    actor.moving = false; actor.waitingDoor = actor.path.length === 0 && Math.hypot(goal.x - actor.position.x, goal.z - actor.position.z) > 0.4;
    let remaining = speed * dt;
    while (remaining > 0.00001 && actor.pathIndex < actor.path.length) {
      const target = actor.path[actor.pathIndex], dx = target.x - actor.position.x, dz = target.z - actor.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.0001) { actor.pathIndex++; continue; }
      const step = Math.min(remaining, distance), next = {
        x: actor.position.x + dx / distance * step, z: actor.position.z + dz / distance * step,
      };
      if (!segmentClear(actor.position, next)) { actor.path = []; actor.pathIndex = 0; actor.replan = 0; actor.waitingDoor = true; break; }
      actor.position = next; actor.moving = true; remaining -= step;
      const desiredYaw = Math.atan2(dx, dz), delta = Math.atan2(Math.sin(desiredYaw - actor.root.rotation.y), Math.cos(desiredYaw - actor.root.rotation.y));
      actor.root.rotation.y += delta * Math.min(1, dt * 9);
      if (step >= distance - 0.00001) actor.pathIndex++;
    }
    actor.root.position.set(actor.position.x, 0, actor.position.z);
  };

  const arrivedOnce = new Set<NightwatchCrewId>();
  let searchCheckIn = 0, searchKey = '', searchCandidates: Point[] = [];
  // One flood-fill per changed door grid / search anchor, capped to once a second.
  // Candidate points belong to the enemy's real connected floor component.
  const nearbySearchPoints = (anchor: Point): Point[] => {
    const reached = new Uint8Array(blocked.length), queue = new Int32Array(blocked.length);
    const start = nearestNode(enemy.position); if (start < 0) return [];
    let read = 0, write = 1; queue[0] = start; reached[start] = 1;
    while (read < write) {
      const current = queue[read++], x = current % nx, z = Math.floor(current / nx);
      for (const next of [x > 0 ? current - 1 : -1, x + 1 < nx ? current + 1 : -1,
        z > 0 ? current - nx : -1, z + 1 < nz ? current + nx : -1]) {
        if (next >= 0 && !blocked[next] && !reached[next]) { reached[next] = 1; queue[write++] = next; }
      }
    }
    const candidates: Point[] = [];
    for (const [dx, dz] of [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4], [1.8, 1.3], [-1.8, -1.3]]) {
      const desired = { x: anchor.x + dx, z: anchor.z + dz }, index = nearestNode(desired);
      if (index < 0 || !reached[index]) continue;
      const candidate = dx === 0 && dz === 0 ? { ...anchor } : point(index);
      if (candidates.every((p) => Math.hypot(p.x - candidate.x, p.z - candidate.z) > .8)) candidates.push(candidate);
      if (candidates.length === 4) break;
    }
    return candidates;
  };
  const crewStatuses = new Map<NightwatchCrewId, string>();
  let restoreCrewAfterReset = true;
  let previousMode = 'dormant';
  let currentVariant: ShiftVariation | undefined;
  let reactionClock = 0, nextReaction = 0;
  const reactionTimes = new Map<string, number>(), stepTimes = new Map<string, number>(), knockTimes = new Map<string, number>();
  const configureVariant = (variant?: ShiftVariation) => {
    currentVariant = normalizeShiftVariation(variant);
    getNightwatchCrew({ variant: currentVariant }).forEach((definition) => { people.get(definition.id)!.start = { ...definition.position }; });
    enemy.start = { ...getNightwatchPatrol({ variant: currentVariant })[0] };
  };
  const update = (rawDt: number, elapsed: number, state: NightwatchState, context: NightwatchWorldContext = {}) => {
    const dt = Math.min(0.1, Math.max(0, rawDt)); collisionCheckIn -= dt;
    searchCheckIn -= dt;
    reactionClock += dt;
    if (restoreCrewAfterReset) {
      configureVariant(state.variant);
      for (const actor of [...people.values(), enemy]) {
        actor.position = { ...actor.start }; actor.root.position.set(actor.start.x, 0, actor.start.z);
      }
    }
    if (dt > 0 && collisionCheckIn <= 0) {
    collisionCheckIn = 0.25; const next = signature();
      if (next !== collisionSignature) { collisionSignature = next; rebuildGrid(); }
    }
    const arrived: NightwatchCrewId[] = [];
    const reactions: NightwatchReaction[] = [], sounds: SpatialCue[] = [];
    getNightwatchCrew(state).forEach((definition, index) => {
      const actor = people.get(definition.id)!, status = state.crew[definition.id];
      crewStatuses.set(definition.id, status);
      // Floor restoration may load an already-rescued colleague. This runs once
      // after reset, never while an active escort is physically on the route.
      if (restoreCrewAfterReset && status === 'safe') {
        actor.position = { ...definition.safePosition };
        actor.root.position.set(actor.position.x, 0, actor.position.z);
        arrivedOnce.add(definition.id);
      }
      actor.moving = false;
      if (dt > 0 && state.status === 'active' && status === 'evacuating') {
        steer(actor, definition.safePosition, state.variant?.crewSpeed ?? 1.9, dt);
        if (Math.hypot(actor.position.x - definition.safePosition.x, actor.position.z - definition.safePosition.z) <= 0.28
          && !arrivedOnce.has(definition.id)) { arrivedOnce.add(definition.id); arrived.push(definition.id); }
      } else if (status === 'holding') {
        // Hold exactly where the person is. Discard the old route so a resume
        // replans from this position against the latest physical doors.
        actor.path = []; actor.pathIndex = 0; actor.goal = null;
        actor.revision = -1; actor.replan = 0; actor.waitingDoor = false;
      } else if (status === 'waiting') { arrivedOnce.delete(definition.id); actor.waitingDoor = false; }
      actor.head.position.y = 1.66 + Math.sin(elapsed * 1.7 + index) * 0.006;
      actor.limbs.forEach((limb, i) => { limb.rotation.x = actor.moving ? Math.sin(elapsed * 7.5 + (i < 2 ? 0 : Math.PI)) * (i % 2 ? -0.25 : 0.25) : 0; });
      const inDarkness = Boolean(context.blackout || context.darkRooms?.includes(getRoomAt(actor.position.x, actor.position.z)));
      const danger = state.threat.mode === 'chase' && Math.hypot(actor.position.x - enemy.position.x, actor.position.z - enemy.position.z) < 8;
      const reactionKind = danger ? 'threat' : actor.waitingDoor ? 'blocked' : inDarkness ? 'blackout' : null;
      if (reactionKind && status !== 'safe') {
        actor.limbs[1].rotation.x -= reactionKind === 'blocked' ? 0.8 : 0.38;
        actor.limbs[3].rotation.x -= reactionKind === 'threat' ? 0.55 : 0.18;
        actor.head.rotation.x = reactionKind === 'blackout' ? 0.12 : -0.06;
        const key = `${definition.id}:${reactionKind}`;
        if (dt > 0 && state.status === 'active' && reactionClock >= nextReaction
          && reactionClock >= (reactionTimes.get(key) ?? 0)
          && Math.hypot(camera.position.x - actor.position.x, camera.position.z - actor.position.z) < 7) {
          const text = reactionKind === 'threat' ? 'Ada yang mendekat. Jangan pisah.'
            : reactionKind === 'blocked' ? 'Pintunya masih tertutup. Bisa bukakan dulu?'
            : definition.id === 'mira' ? 'Lampunya padam. Tetap dekat, ya.'
            : definition.id === 'anton' ? 'Kerjaannya sudah kusimpan. Cari jalur terang.' : 'Pelan dulu. Pastikan semua masih ikut.';
          reactions.push({ id: definition.id, kind: reactionKind, text: `${definition.name}: ${text}`, position: { ...actor.position } });
          nextReaction = reactionClock + 8; reactionTimes.set(key, reactionClock + 28);
        }
      } else actor.head.rotation.x = 0;
      if (dt > 0 && actor.moving && reactionClock >= (stepTimes.get(definition.id) ?? 0)) {
        sounds.push({ type: 'footstep', position: { ...actor.position, y: 0.15 }, intensity: 0.24, source: definition.id });
        stepTimes.set(definition.id, reactionClock + 0.56);
      }
      if (actor.label) actor.label.rotation.y = Math.atan2(camera.position.x - actor.position.x,
        camera.position.z - actor.position.z) - actor.root.rotation.y;
      const interaction = interactables.find((item) => item.id === `nightwatch_crew_${definition.id}`)!;
      interaction.position.set(actor.position.x, 1.27, actor.position.z);
      interaction.label = status === 'holding' ? `${definition.name} · Menunggu Aba-aba Radio`
        : `Ajak ${definition.name} Pulang`;
      interaction.hint = status === 'safe' ? 'Sudah tiba di titik aman kantor utama'
        : status === 'holding' ? 'Menunggu aba-aba radio · Lanjutkan lewat pos kendali'
        : status === 'evacuating' ? actor.waitingDoor ? 'Menunggu akses · Bukakan pintu menuju kantor utama' : 'Sedang berjalan menuju titik aman'
        : 'Operasi evakuasi · Ajak rekan pulang';
    });
    restoreCrewAfterReset = false;
    const mode = state.threat.mode;
    const supervisor = getSupervisorProfile(state);
    Object.entries(profileMarks).forEach(([id, mark]) => { mark.visible = id === supervisor.id; });
    enemyRoot.userData.supervisorProfile = supervisor.id;
    enemyArms.forEach((arm, i) => { arm.rotation.z = supervisor.id === 'watcher' ? (i ? -.12 : .12) : supervisor.id === 'listener' && mode === 'investigate' && i === 0 ? -.42 : Math.sin(elapsed * 1.6 + i) * .03; });
    shadowHead.rotation.z = supervisor.id === 'listener' && mode === 'investigate' ? .09 : 0;
    enemyRoot.visible = state.status === 'active' && (mode === 'patrol' || mode === 'investigate' || mode === 'chase');
    shadowEyes.color.setRGB(.26 + state.threat.alert * .48, .22 + state.threat.alert * .19, .13);
    shadowMaterial.opacity = .68 + state.threat.alert * .16;
    shadowHead.rotation.y = (state.threat.searchRemainingSec ?? 0) > 0 ? Math.sin(elapsed * 1.65) * .4 : supervisor.id === 'tracker' ? Math.sin(elapsed * .7) * .12 : 0;
    if (dt > 0 && (mode === 'cooldown' || mode === 'grace' || mode === 'dormant') && mode !== previousMode) {
      enemy.position = { ...enemy.start }; enemyRoot.position.set(enemy.position.x, 0, enemy.position.z);
      enemy.path = []; enemy.pathIndex = 0; enemy.revision = -1;
    }
    enemy.moving = false;
    if (dt > 0 && enemyRoot.visible) {
      const patrol = getNightwatchPatrol(state);
      const goal = mode === 'patrol' ? patrol[state.threat.patrolIndex % patrol.length]
        : state.threat.target ?? state.threat.lastSeen ?? state.threat.noiseTarget
          ?? patrol[state.threat.patrolIndex % patrol.length];
      steer(enemy, goal, mode === 'chase' ? supervisor.chaseSpeed : mode === 'investigate' ? supervisor.investigateSpeed : supervisor.patrolSpeed, dt);
      shadowHead.position.y = 1.83 + Math.sin(elapsed * 1.3) * 0.025;
      if (enemy.moving && reactionClock >= (stepTimes.get('enemy') ?? 0)) {
        sounds.push({ type: 'footstep', position: { ...enemy.position, y: 0.13 }, intensity: mode === 'chase' ? 0.6 : 0.43, source: 'enemy' });
        stepTimes.set('enemy', reactionClock + (mode === 'chase' ? 0.38 : 0.58));
      }
    }
    if (dt > 0) for (const [id, actor] of [...people.entries(), ['enemy', enemy] as [string, Actor]]) {
      if (id === 'enemy' && !enemyRoot.visible) continue;
      if (!actor.waitingDoor || reactionClock < (knockTimes.get(id) ?? 0)) continue;
      if (!ROOM_DOORS.some((door) => Math.hypot(door.position.x - actor.position.x, door.position.z - actor.position.z) < 1.6)) continue;
      sounds.push({ type: 'knock', position: { ...actor.position, y: 1.1 }, intensity: id === 'enemy' ? 0.55 : 0.26, source: id });
      knockTimes.set(id, reactionClock + 9);
    }
    if (dt > 0) previousMode = mode;
    hidingInteractions.forEach((interaction) => { interaction.enabled = state.status === 'active'; });
    return { arrived, reactions, sounds };
  };
  const ray = new THREE.Ray(), rayOrigin = new THREE.Vector3(), rayDirection = new THREE.Vector3(), hit = new THREE.Vector3();
  const samplePerception = (player: Point, state: NightwatchState) => {
    const dx = player.x - enemy.position.x, dz = player.z - enemy.position.z, distance = Math.hypot(dx, dz);
    let canSeePlayer = state.status === 'active' && !state.hiddenAt
      && ['patrol', 'investigate', 'chase'].includes(state.threat.mode) && distance <= getSupervisorProfile(state).visionDistance;
    if (canSeePlayer && distance > 0.001) {
      rayOrigin.set(enemy.position.x, 1.55, enemy.position.z); rayDirection.set(dx / distance, 0, dz / distance); ray.set(rayOrigin, rayDirection);
      for (const box of colliders) {
        if (box.isEmpty() || box.max.y < 1.55) continue;
        if (ray.intersectBox(box, hit) && rayOrigin.distanceTo(hit) < distance - 0.04) { canSeePlayer = false; break; }
      }
    }
    const anchor = state.threat.lastSeen;
    if (!canSeePlayer && anchor && ['chase', 'investigate'].includes(state.threat.mode)) {
      const key = `${anchor.x.toFixed(1)},${anchor.z.toFixed(1)}:${navRevision}`;
      if (searchCheckIn <= 0 && key !== searchKey) {
        searchCandidates = nearbySearchPoints(anchor); searchKey = key; searchCheckIn = 1;
      }
    } else { searchCandidates = []; searchKey = ''; }
    return { canSeePlayer, distance, enemy: { ...enemy.position }, enemyBlocked: enemy.waitingDoor,
      searchPoints: searchCandidates.map((p) => ({ ...p })) };
  };
  const reset = () => {
    for (const actor of [...people.values(), enemy]) {
      actor.position = { ...actor.start }; actor.root.position.set(actor.start.x, 0, actor.start.z);
      actor.root.rotation.set(0, 0, 0); actor.path = []; actor.pathIndex = 0; actor.goal = null;
      actor.revision = -1; actor.replan = 0; actor.moving = false; actor.waitingDoor = false;
      actor.limbs.forEach((limb) => { limb.rotation.set(0, 0, 0); });
    }
    enemyRoot.visible = false; previousMode = 'dormant'; arrivedOnce.clear();
    restoreCrewAfterReset = true;
    collisionCheckIn = 0; collisionSignature = '';
    reactionClock = 0; nextReaction = 2; reactionTimes.clear(); stepTimes.clear(); knockTimes.clear();
    searchCheckIn = 0; searchKey = ''; searchCandidates = [];
    hidingInteractions.forEach((interaction) => { interaction.enabled = false; });
  };
  const setQuality = (quality: GraphicsQuality) => {
    decorations.forEach((item) => { item.visible = quality !== 'low'; });
    group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) { mesh.castShadow = quality === 'high' && mesh.userData.nightwatchCaster === true; mesh.receiveShadow = quality === 'high'; }
    });
  };
  reset(); setQuality('medium');
  const setVariant = (variant?: ShiftVariation) => { configureVariant(variant); reset(); };
  const captureState = (): NightwatchWorldSnapshot => ({
    version: 1, variantKey: currentVariant?.key ?? 'default',
    crew: Object.fromEntries([...people].map(([id, actor]) => [id, { ...actor.position, yaw: actor.root.rotation.y }])) as NightwatchWorldSnapshot['crew'],
    enemy: { ...enemy.position, yaw: enemy.root.rotation.y },
  });
  const restoreState = (raw: unknown, state: NightwatchState): boolean => {
    if (!raw || typeof raw !== 'object') return false;
    const snapshot = raw as NightwatchWorldSnapshot;
    const variant = normalizeShiftVariation(state.variant);
    if (snapshot.version !== 1 || snapshot.variantKey !== (variant?.key ?? 'default') || !snapshot.crew || !snapshot.enemy) return false;
    const valid = (point: { x: number; z: number; yaw: number } | undefined) => point
      && Number.isFinite(point.x) && Number.isFinite(point.z) && Number.isFinite(point.yaw)
      && point.x >= minX && point.z >= minZ && point.x <= OFFICE_BOUNDS.maxX - RADIUS && point.z <= OFFICE_BOUNDS.maxZ - RADIUS
      && !colliders.some((box) => !box.isEmpty() && point.x + RADIUS - 0.0001 > box.min.x && point.x - RADIUS + 0.0001 < box.max.x
        && point.z + RADIUS - 0.0001 > box.min.z && point.z - RADIUS + 0.0001 < box.max.z);
    if (!valid(snapshot.enemy) || NIGHTWATCH_CREW.some((person) => !valid(snapshot.crew[person.id])
      || (state.crew[person.id] === 'safe' && Math.hypot(snapshot.crew[person.id].x - person.safePosition.x, snapshot.crew[person.id].z - person.safePosition.z) > 1))) return false;
    configureVariant(variant);
    for (const [id, actor] of [...people.entries(), ['enemy', enemy] as [string, Actor]]) {
      const saved = id === 'enemy' ? snapshot.enemy : snapshot.crew[id as NightwatchCrewId];
      actor.position = { x: saved.x, z: saved.z }; actor.root.position.set(saved.x, 0, saved.z); actor.root.rotation.y = saved.yaw;
      actor.path = []; actor.pathIndex = 0; actor.goal = null; actor.replan = 0; actor.revision = -1; actor.moving = false; actor.waitingDoor = false;
    }
    arrivedOnce.clear(); NIGHTWATCH_CREW.forEach((person) => { if (state.crew[person.id] === 'safe') arrivedOnce.add(person.id); });
    restoreCrewAfterReset = false; previousMode = state.threat.mode; collisionSignature = ''; collisionCheckIn = 0;
    nextReaction = reactionClock + 8; update(0, 0, state); return true;
  };
  return {
    props, interactables, update, samplePerception, reset, setQuality, setVariant, captureState, restoreState,
    getActorSnapshots: () => ({
      crew: [...people.entries()].map(([id, actor]) => ({ id, ...actor.position,
        status: crewStatuses.get(id) ?? 'waiting', moving: actor.moving,
        waitingDoor: actor.waitingDoor, blocked: actor.waitingDoor })),
      enemy: { ...enemy.position, visible: enemyRoot.visible, moving: enemy.moving,
        waitingDoor: enemy.waitingDoor, blocked: enemy.waitingDoor },
      navigationRevision: navRevision,
    }),
  };
}
