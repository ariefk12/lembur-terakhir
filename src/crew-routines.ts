import { CREW_MEMBERS, type CrewId, type TeamState } from './crew';
import { WALKABLE_FOOTPRINTS, OFFICE_BOUNDS, type RoomDoorId, type RoomDoorStatus } from './rooms';

export interface CrewPoint { x: number; z: number }
export interface CrewObstacle { minX: number; maxX: number; minZ: number; maxZ: number }
export type CrewActivity = 'desk' | 'printer' | 'coffee' | 'panel' | 'door' | 'archive' | 'pantry' | 'server' | 'west_hall' | 'storage' | 'genset';
export type CrewRoutinePhase = 'idle' | 'walking' | 'working' | 'returning' | 'holding';
export interface CrewRoutinePerson extends CrewPoint {
  yaw: number; activity: CrewActivity; phase: CrewRoutinePhase;
  remainingSec: number; nextInSec: number; cycle: number; blocked: boolean;
  yielding?: { target: CrewPoint; holdSec: number };
}
export interface CrewRoutinesState {
  version: 1; floor: number; seed: string; people: Record<CrewId, CrewRoutinePerson>;
}
export interface CrewRoutineContext {
  floor: number; seed: string; paused: boolean; threatActive: boolean;
  player: CrewPoint; helpRequested: boolean; doors: RoomDoorStatus[];
}
export interface CrewRoutineSnapshot extends CrewRoutinePerson { id: CrewId; moving: boolean; label: string }
export interface CrewNavigationResult { position: CrewPoint; reached: boolean; blocked: boolean }
export const CREW_ROUTINE_TARGETS: Record<Exclude<CrewActivity, 'desk'>, CrewPoint> = {
  printer: { x: -7.45, z: 3.8 }, coffee: { x: -4.5, z: 7.25 },
  panel: { x: 8.48, z: -4.5 }, door: { x: 8.85, z: -7.05 },
  archive: { x: 21.1, z: -2.1 }, pantry: { x: 24.65, z: -6.2 }, server: { x: 16.05, z: -2.35 },
  west_hall: { x: -4.5, z: -13.6 }, storage: { x: 9.0, z: -16.8 }, genset: { x: 16.2, z: 5.2 },
};
export const CREW_EXCURSIONS: Record<CrewId, { activity: 'archive' | 'pantry' | 'server'; doors: RoomDoorId[] }> = {
  sari: { activity: 'archive', doors: ['office_annex', 'annex_archive'] },
  raka: { activity: 'pantry', doors: ['office_annex', 'north_access', 'pantry'] },
  bayu: { activity: 'server', doors: ['office_annex', 'annex_server'] },
};
export const CREW_WEST_EXCURSIONS: Record<CrewId, { activity: 'west_hall' | 'storage' | 'genset'; doors: RoomDoorId[] }> = {
  sari: { activity: 'storage', doors: ['office_west', 'west_access', 'storage'] },
  raka: { activity: 'west_hall', doors: ['office_west', 'west_access'] },
  bayu: { activity: 'genset', doors: ['office_annex', 'annex_server', 'server_genset'] },
};
export const isCrewExcursion = (activity: CrewActivity): boolean =>
  activity === 'archive' || activity === 'pantry' || activity === 'server'
  || activity === 'west_hall' || activity === 'storage' || activity === 'genset';
const inFootprint = (x: number, z: number) => WALKABLE_FOOTPRINTS.some(box => x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ);
export function isCrewWalkablePoint(point: CrewPoint): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.z) && point.x >= OFFICE_BOUNDS.minX && point.x <= OFFICE_BOUNDS.maxX
    && point.z >= OFFICE_BOUNDS.minZ && point.z <= OFFICE_BOUNDS.maxZ && inFootprint(point.x, point.z);
}
const hasDoorsOpen = (doors: RoomDoorId[], context: Pick<CrewRoutineContext, 'doors'>) => doors.every((doorId) => {
  const door = context.doors.find((item) => item.id === doorId); return Boolean(door?.open && door.amount >= .95 && !door.blocked);
});
export function canCrewExcursion(id: CrewId, context: Pick<CrewRoutineContext, 'doors' | 'helpRequested'>): boolean {
  return !(id === 'bayu' && context.helpRequested)
    && (hasDoorsOpen(CREW_EXCURSIONS[id].doors, context) || hasDoorsOpen(CREW_WEST_EXCURSIONS[id].doors, context));
}
function pickCrewActivity(id: CrewId, cycle: number, context: Pick<CrewRoutineContext, 'doors' | 'helpRequested'>): CrewActivity {
  if (id === 'bayu' && context.helpRequested) return ACTIVITY[id];
  const primaryOpen = hasDoorsOpen(CREW_EXCURSIONS[id].doors, context);
  const altOpen = hasDoorsOpen(CREW_WEST_EXCURSIONS[id].doors, context);
  if (cycle % 2 === 1 && altOpen) return CREW_WEST_EXCURSIONS[id].activity;
  if (primaryOpen) return CREW_EXCURSIONS[id].activity;
  if (altOpen) return CREW_WEST_EXCURSIONS[id].activity;
  return ACTIVITY[id];
}
const IDS: CrewId[] = ['sari', 'raka', 'bayu'];
const HOME = Object.fromEntries(CREW_MEMBERS.map((member) => [member.id, { x: member.position.x, z: member.position.z + (member.id === 'bayu' ? 0 : .3) }])) as Record<CrewId, CrewPoint>;
const HOME_YAW: Record<CrewId, number> = { sari: Math.PI, raka: Math.PI, bayu: -.55 };
const ACTIVITY: Record<CrewId, CrewActivity> = { sari: 'printer', raka: 'coffee', bayu: 'panel' };
const LABELS: Record<CrewActivity, string> = { desk: 'Di tempat kerja', printer: 'Memeriksa printer', coffee: 'Mengambil kopi', panel: 'Memeriksa panel K3', door: 'Menjaga akses sayap timur', archive: 'Mengantar dokumen ke Ruang Arsip', pantry: 'Mengambil kopi di Pantry Karyawan', server: 'Memeriksa rak Ruang Server', west_hall: 'Memeriksa koridor Sayap Barat', storage: 'Mengecek stok di Gudang ATK', genset: 'Memantau panel Ruang Genset' };
const distance = (a: CrewPoint, b: CrewPoint) => Math.hypot(a.x - b.x, a.z - b.z);
const hash = (text: string) => { let result = 2166136261; for (let i = 0; i < text.length; i++) result = Math.imul(result ^ text.charCodeAt(i), 16777619); return result >>> 0; };
const waitFor = (state: CrewRoutinesState, id: CrewId, cycle: number) => 16 + hash(`${state.seed}|routine-v16|${state.floor}|${id}|${cycle}`) % 23;
export function createCrewRoutinesState(floor = 0, seed = ''): CrewRoutinesState {
  const state: CrewRoutinesState = { version: 1, floor: Number.isFinite(floor) ? Math.max(0, Math.floor(floor)) : 0, seed: String(seed).slice(0, 100), people: {} as CrewRoutinesState['people'] };
  IDS.forEach((id) => { state.people[id] = { ...HOME[id], yaw: HOME_YAW[id], activity: 'desk', phase: 'idle', remainingSec: 0, nextInSec: waitFor(state, id, 0), cycle: 0, blocked: false }; });
  return state;
}
export function normalizeCrewRoutinesState(raw: unknown): CrewRoutinesState | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as CrewRoutinesState;
  if (value.version !== 1 || !Number.isInteger(value.floor) || value.floor < 0 || value.floor > 1e6 || typeof value.seed !== 'string' || value.seed.length > 100 || !value.people) return null;
  const state = createCrewRoutinesState(value.floor, value.seed);
  for (const id of IDS) {
    const person = value.people[id];
    if (!person || ![person.x, person.z, person.yaw, person.remainingSec, person.nextInSec, person.cycle].every(Number.isFinite)
      || !isCrewWalkablePoint(person)
      || !['idle', 'walking', 'working', 'returning', 'holding'].includes(person.phase)
      || !['desk', ACTIVITY[id], CREW_EXCURSIONS[id].activity, CREW_WEST_EXCURSIONS[id].activity, ...(id === 'bayu' ? ['door'] : [])].includes(person.activity)
      || person.remainingSec < 0 || person.remainingSec > 30 || person.nextInSec < 0 || person.nextInSec > 180
      || !Number.isInteger(person.cycle) || person.cycle < 0 || person.cycle > 1e6
      || (person.phase === 'idle' && (person.activity !== 'desk' || distance(person, HOME[id]) > .2))
      || (person.phase === 'holding' && (id !== 'bayu' || person.activity !== 'door' || distance(person, CREW_ROUTINE_TARGETS.door) > .45))) return null;
    if(person.yielding&&(!['walking','returning'].includes(person.phase)||!isCrewWalkablePoint(person.yielding.target)||!Number.isFinite(person.yielding.holdSec)||person.yielding.holdSec<0||person.yielding.holdSec>3))return null;
    state.people[id] = { x: person.x, z: person.z, yaw: Math.atan2(Math.sin(person.yaw), Math.cos(person.yaw)), activity: person.activity, phase: person.phase, remainingSec: person.remainingSec, nextInSec: person.nextInSec, cycle: person.cycle, blocked: Boolean(person.blocked),...(person.yielding?{yielding:{target:{...person.yielding.target},holdSec:person.yielding.holdSec}}:{}) };
  }
  return state;
}
export function captureCrewRoutines(state: CrewRoutinesState): CrewRoutinesState { return JSON.parse(JSON.stringify(state)); }
export function crewRoutineLabel(person: CrewRoutinePerson): string { return person.yielding?'Memberi jalan · silakan lewat':person.blocked ? 'Menunggu jalur kosong' : person.phase === 'returning' ? 'Kembali ke tempat kerja' : LABELS[person.activity]; }
export function getCrewDoorHolds(state: CrewRoutinesState, context: CrewRoutineContext, team: TeamState | null = null): Array<{ crewId: CrewId; doorId: RoomDoorId }> {
  if (context.paused || context.threatActive || !context.helpRequested || team?.requests.bayu !== 'completed') return [];
  const person = state.people.bayu, door = context.doors.find((item) => item.id === 'office_annex');
  return person.phase === 'holding' && person.remainingSec > 0 && distance(person, CREW_ROUTINE_TARGETS.door) < .45 && door?.open && door.amount >= .95
    ? [{ crewId: 'bayu', doorId: 'office_annex' }] : [];
}

/** Pure routine clock; navigation supplies collision-checked steps and never snaps to a destination. */
export function tickCrewRoutines(
  state: CrewRoutinesState, rawDt: number, team: TeamState | null, context: CrewRoutineContext,
  move: (id: CrewId, from: CrewPoint, target: CrewPoint, maxDistance: number) => CrewNavigationResult,
  yieldToPlayer?: (id: CrewId, person: CrewRoutinePerson, dt: number) => CrewNavigationResult | null,
): void {
  if (context.paused || context.threatActive || !Number.isFinite(rawDt) || rawDt <= 0) return;
  const dt = Math.min(.1, rawDt);
  for (const id of IDS) {
    const person = state.people[id]; person.blocked = false;
    // Travel can give way without abandoning its destination. Dialogue/pauses return above.
    if(yieldToPlayer&&(person.phase==='walking'||person.phase==='returning')){
      const result=yieldToPlayer(id,person,dt);
      if(result){const dx=result.position.x-person.x,dz=result.position.z-person.z;
        if(Math.hypot(dx,dz)>.00001){const yaw=Math.atan2(dx,dz);person.yaw+=Math.atan2(Math.sin(yaw-person.yaw),Math.cos(yaw-person.yaw))*Math.min(1,dt*8);person.x=result.position.x;person.z=result.position.z;}
        person.blocked=result.blocked;continue;
      }
    }
    if (distance(person, context.player) < 2.15 && (person.phase === 'idle' || person.phase === 'walking' || person.phase === 'returning')) continue;
    const stage = team?.requests[id] ?? 'available';
    const help = id === 'bayu' && stage === 'completed' && context.helpRequested;
    if ((stage === 'active' || stage === 'ready') && person.phase !== 'idle') person.phase = 'returning';
    if (person.phase === 'idle') {
      const delta = Math.atan2(Math.sin(HOME_YAW[id] - person.yaw), Math.cos(HOME_YAW[id] - person.yaw)); person.yaw += delta * Math.min(1, dt * 4);
      person.nextInSec = Math.max(0, person.nextInSec - dt);
      if (stage === 'active' || stage === 'ready' || person.nextInSec > 0) continue;
      person.activity = help ? 'door' : pickCrewActivity(id, person.cycle, context); person.phase = 'walking'; person.remainingSec = 0;
    }
    if (person.phase === 'working' || person.phase === 'holding') {
      if (person.activity === 'door' && !help) { person.phase = 'returning'; }
      else { person.remainingSec = Math.max(0, person.remainingSec - dt); if (person.remainingSec > 0) continue; person.phase = 'returning'; }
    }
    if (person.phase !== 'walking' && person.phase !== 'returning') continue;
    if (distance(person, context.player) < 2.15) continue;
    const target = person.phase === 'returning' ? HOME[id] : CREW_ROUTINE_TARGETS[person.activity as Exclude<CrewActivity, 'desk'>];
    if (!target) { person.phase = 'returning'; continue; }
    const result = move(id, person, target, dt * (id === 'bayu' ? .95 : .8));
    const moved = distance(person, result.position);
    if (moved > 0.00001) { const desired = Math.atan2(result.position.x - person.x, result.position.z - person.z); person.yaw += Math.atan2(Math.sin(desired - person.yaw), Math.cos(desired - person.yaw)) * Math.min(1, dt * 8); person.x = result.position.x; person.z = result.position.z; }
    person.blocked = result.blocked;
    if (person.phase === 'walking') {
      const blockLimit = isCrewExcursion(person.activity) ? 4.5 : 2.5;
      person.remainingSec = result.blocked ? Math.min(blockLimit + 0.5, person.remainingSec + dt) : 0;
      if (person.remainingSec >= blockLimit) {
        person.phase = 'returning';
        person.remainingSec = 0;
      }
    }
    if (!result.reached) continue;
    if (person.phase === 'returning') { person.phase = 'idle'; person.activity = 'desk'; person.cycle++; person.nextInSec = waitFor(state, id, person.cycle); }
    else { person.phase = person.activity === 'door' ? 'holding' : 'working'; person.remainingSec = person.activity === 'door' ? 14 : isCrewExcursion(person.activity) ? 8 : id === 'sari' ? 5 : 4; }
  }
}

/** Main-office navigation is unchanged by default. Excursions use a separate full-building grid. */
export class CrewRoutineNavigation {
  private obstacles: CrewObstacle[] = [];
  private signature = '';
  private revision = 0;
  private grid: Uint8Array;
  private footprintGrid: Uint8Array;
  private bfsParent: Int32Array;
  private bfsQueue: Int32Array;
  private paths = new Map<CrewId, { revision: number; target: CrewPoint; points: CrewPoint[]; index: number }>();
  private readonly radius = .27;
  private readonly step = .35;
  constructor(private readonly building = false) {
    this.grid = new Uint8Array(this.width * this.height); this.footprintGrid = new Uint8Array(this.grid.length);
    this.bfsParent = new Int32Array(this.grid.length);
    this.bfsQueue = new Int32Array(this.grid.length);
    if (building) {
      for (let index = 0; index < this.grid.length; index++) if (!this.inside(this.point(index))) this.footprintGrid[index] = 1;
      this.grid.set(this.footprintGrid);
    }
  }
  private get minX(): number { return -9.05; }
  private get minZ(): number { return this.building ? -23.05 : -9.05; }
  private get width(): number { return this.building ? 117 : 52; }
  private get height(): number { return this.building ? 93 : 52; }
  setObstacles(obstacles: CrewObstacle[]): void {
    this.obstacles = obstacles;
    let signature = '';
    for (let i = 0; i < obstacles.length; i++) {
      const box = obstacles[i];
      signature += `${Math.round(box.minX * 100)},${Math.round(box.maxX * 100)},${Math.round(box.minZ * 100)},${Math.round(box.maxZ * 100)};`;
    }
    if (signature === this.signature) return;
    this.signature = signature; this.revision++; this.grid.set(this.footprintGrid);
    for (const box of obstacles) {
      const left = Math.max(0, Math.ceil((box.minX - this.radius - this.minX + .0001) / this.step));
      const right = Math.min(this.width - 1, Math.floor((box.maxX + this.radius - this.minX - .0001) / this.step));
      const top = Math.max(0, Math.ceil((box.minZ - this.radius - this.minZ + .0001) / this.step));
      const bottom = Math.min(this.height - 1, Math.floor((box.maxZ + this.radius - this.minZ - .0001) / this.step));
      for (let z = top; z <= bottom; z++) if (left <= right) this.grid.fill(1, z * this.width + left, z * this.width + right + 1);
    }
  }
  reset(): void { this.paths.clear(); this.signature = ''; }
  private inside(point: CrewPoint): boolean {
    if (!this.building) return point.x >= -9.05 && point.x <= 9.05 && point.z >= -9.05 && point.z <= 9.05;
    return isCrewWalkablePoint(point) && [-1, 0, 1].every(dx => [-1, 0, 1].every(dz => inFootprint(point.x + dx * this.radius, point.z + dz * this.radius)));
  }
  isClear(point: CrewPoint): boolean {
    return Number.isFinite(point.x) && Number.isFinite(point.z) && this.inside(point)
      && !this.obstacles.some((box) => point.x + this.radius > box.minX && point.x - this.radius < box.maxX && point.z + this.radius > box.minZ && point.z - this.radius < box.maxZ);
  }
  segmentClear(from: CrewPoint, to: CrewPoint): boolean {
    const length = distance(from, to), steps = Math.max(1, Math.ceil(length / .08));
    for (let n = 0; n <= steps; n++) if (!this.isClear({ x: from.x + (to.x - from.x) * n / steps, z: from.z + (to.z - from.z) * n / steps })) return false;
    return true;
  }
  private point(index: number): CrewPoint { return { x: this.minX + index % this.width * this.step, z: this.minZ + Math.floor(index / this.width) * this.step }; }
  private nearest(position: CrewPoint): number {
    let best = -1, bestDistance = .8;
    const cx = Math.round((position.x - this.minX) / this.step), cz = Math.round((position.z - this.minZ) / this.step);
    for (let z = cz - 3; z <= cz + 3; z++) for (let x = cx - 3; x <= cx + 3; x++) {
      if (x < 0 || z < 0 || x >= this.width || z >= this.height || this.grid[z * this.width + x]) continue;
      const candidate = this.point(z * this.width + x), d = distance(position, candidate);
      if (d < bestDistance && this.segmentClear(position, candidate)) { bestDistance = d; best = z * this.width + x; }
    }
    return best;
  }
  findPath(from: CrewPoint, to: CrewPoint): CrewPoint[] {
    if (this.segmentClear(from, to)) return [{ ...to }];
    const start = this.nearest(from), end = this.nearest(to); if (start < 0 || end < 0) return [];
    const parent = this.bfsParent; parent.fill(-1);
    const queue = this.bfsQueue; let read = 0, write = 1; queue[0] = start; parent[start] = start;
    while (read < write) {
      const index = queue[read++]; if (index === end) break;
      const x = index % this.width, z = Math.floor(index / this.width);
      for (const next of [x > 0 ? index - 1 : -1, x + 1 < this.width ? index + 1 : -1, z > 0 ? index - this.width : -1, z + 1 < this.height ? index + this.width : -1]) {
        if (next < 0 || this.grid[next] || parent[next] !== -1) continue;
        parent[next] = index; queue[write++] = next;
      }
    }
    if (parent[end] < 0) return [];
    const result: CrewPoint[] = [{ ...to }]; let index = end;
    while (index !== start) { result.push(this.point(index)); index = parent[index]; }
    result.push(this.point(start)); return result.reverse();
  }
  move(id: CrewId, from: CrewPoint, target: CrewPoint, maxDistance: number): CrewNavigationResult {
    if (distance(from, target) < .08) return { position: { ...from }, reached: true, blocked: false };
    let path = this.paths.get(id);
    if (!path || path.revision !== this.revision || distance(path.target, target) > .05 || path.index >= path.points.length) {
      path = { revision: this.revision, target: { ...target }, points: this.findPath(from, target), index: 0 }; this.paths.set(id, path);
      // Moving colleagues can invalidate an excursion route every frame. Skip a
      // reachable grid prefix so replanning never walks back to the previous cell.
      if (this.building) while (path.points.length > 1 && this.segmentClear(from, path.points[1])) path.points.shift();
    }
    if (!path.points.length) return { position: { ...from }, reached: false, blocked: true };
    let position = { ...from }, remaining = Math.max(0, maxDistance);
    while (remaining > .00001 && path.index < path.points.length) {
      const next = path.points[path.index], d = distance(position, next);
      if (d < .00001) { path.index++; continue; }
      const step = Math.min(d, remaining), candidate = { x: position.x + (next.x - position.x) / d * step, z: position.z + (next.z - position.z) / d * step };
      if (!this.segmentClear(position, candidate)) { this.paths.delete(id); return { position, reached: false, blocked: true }; }
      position = candidate; remaining -= step; if (step >= d - .00001) path.index++;
    }
    return { position, reached: distance(position, target) < .08, blocked: false };
  }
}
