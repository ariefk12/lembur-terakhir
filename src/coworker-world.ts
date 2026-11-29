import {getRoomAt,ROOM_DEFINITIONS,ROOM_DOORS,isWalkableFootprint} from './rooms';
import * as THREE from 'three';
import { CREW_MEMBERS } from './crew';
import type { CrewId, TeamState, TeamStationId } from './crew';
import { CrewRoutineNavigation, createCrewRoutinesState, normalizeCrewRoutinesState, captureCrewRoutines, tickCrewRoutines, getCrewDoorHolds, crewRoutineLabel, isCrewExcursion } from './crew-routines';
import type { CrewObstacle, CrewRoutineContext, CrewRoutineSnapshot, CrewRoutinesState,CrewRoutinePerson,CrewPoint,CrewNavigationResult } from './crew-routines';
import type {
  GraphicsQuality, Interactable, WorldCallbacks,
} from './types';

interface PersonRig {
  id: CrewId;
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  hands: THREE.Group[];
  handHeights: number[];
  label: THREE.Mesh;
  marker: THREE.MeshStandardMaterial;
  decoration: THREE.Group;
  phase: number;
  seated: boolean;
  body: THREE.Group; walkingBody: THREE.Group; walkHead: THREE.Group; walkTorso: THREE.Group; walkLimbs: THREE.Group[]; markerDot: THREE.Mesh; deskClutter: THREE.Group;
}

/** Coworkers keep local, collision-checked work routines; dialogue and pursuit freeze their movement. */
export function buildCoworkers(
  root: THREE.Group,
  camera: THREE.PerspectiveCamera,
  callbacks: WorldCallbacks,
  environment?: { colliders: THREE.Box3[] }
): {
  props: Record<string, THREE.Object3D>;
  interactables: Interactable[];
  colliders: THREE.Box3[];
  update(dt: number, elapsed: number): void;
  reset(): void;
  setState(team: TeamState): void;
  setQuality(q: GraphicsQuality): void;
  setRoutineContext(context: Partial<CrewRoutineContext>): void;
  getCrewPosition(id: CrewId): { x: number; z: number };
  getRoutineSnapshots(): CrewRoutineSnapshot[];
  getDoorHolds(): ReturnType<typeof getCrewDoorHolds>;
  captureState(): CrewRoutinesState;
  restoreState(raw: unknown): boolean;
} {
  const group = new THREE.Group();
  group.name = 'nightShiftCoworkers';
  root.add(group);
  const props: Record<string, THREE.Object3D> = {};
  const interactables: Interactable[] = [];
  const colliders: THREE.Box3[] = [];
  const people: PersonRig[] = [];
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitSphere = new THREE.SphereGeometry(1, 12, 8);
  const unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const mat = (color: THREE.ColorRepresentation, roughness = 0.8) =>
    new THREE.MeshStandardMaterial({ color, roughness });
  const black = mat(0x172124);
  const ivory = mat(0xd9dbcd);
  const pupilMaterial = mat(0x29231e);
  const metal = mat(0x788c88, 0.42);
  const paper = mat(0xdbd2b5);
  const stationMarkers = new Map<TeamStationId, THREE.MeshStandardMaterial>();
  const stationCrew: Record<TeamStationId, CrewId> = {
    printer: 'sari', coffee: 'raka', power: 'bayu',
  };
  let quality: GraphicsQuality = 'medium';
  let teamState: TeamState | null = null;
  let routines = createCrewRoutinesState();
  let context: CrewRoutineContext = { floor: 0, seed: '', paused: true, threatActive: false, player: { x: camera.position.x, z: camera.position.z }, helpRequested: false, doors: [] };
  const navigation = new CrewRoutineNavigation();
  const excursionNavigations: Record<CrewId, CrewRoutineNavigation> = {
    sari: new CrewRoutineNavigation(true),
    raka: new CrewRoutineNavigation(true),
    bayu: new CrewRoutineNavigation(true),
  };
  const bodyColliders = new Map<CrewId, THREE.Box3>();
  const ownColliders = new Set<THREE.Box3>();
  const moving = new Set<CrewId>();
  const crewIds: CrewId[] = ['sari', 'raka', 'bayu'];
  let routineObstacles: CrewObstacle[] = [];
  let routineObstaclesSignature = '';
  let excursionObstacleTimer = 0;
  let excursionObstacleSignature = '';
  const quantizedCrewObstacles: Record<CrewId, CrewObstacle> = {
    sari: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
    raka: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
    bayu: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
  };
  const excursionSynced: Record<CrewId, boolean> = { sari: false, raka: false, bayu: false };

  const mesh = (
    parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material,
    x: number, y: number, z: number, sx: number, sy: number, sz: number,
    shadow = false
  ) => {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.scale.set(sx, sy, sz);
    item.userData.crewShadowCaster = shadow;
    parent.add(item);
    return item;
  };
  const box = (
    parent: THREE.Object3D, material: THREE.Material,
    x: number, y: number, z: number, w: number, h: number, d: number, shadow = false
  ) => mesh(parent, unitBox, material, x, y, z, w, h, d, shadow);
  const ellipsoid = (
    parent: THREE.Object3D, material: THREE.Material,
    x: number, y: number, z: number, rx: number, ry: number, rz: number, shadow = false
  ) => mesh(parent, unitSphere, material, x, y, z, rx, ry, rz, shadow);
  const bone = (
    parent: THREE.Object3D, material: THREE.Material,
    start: THREE.Vector3, end: THREE.Vector3, radius: number, shadow = false
  ) => {
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const delta = end.clone().sub(start);
    const item = mesh(parent, unitCylinder, material,
      mid.x, mid.y, mid.z, radius * 2, delta.length(), radius * 2, shadow);
    item.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    return item;
  };
  const vector = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  const makeLabel = (title: string, subtitle: string, color: string | number) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 144;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(10, 25, 28, 0.94)';
      ctx.fillRect(0, 0, 512, 144);
      ctx.fillStyle = `#${new THREE.Color(color).getHexString()}`;
      ctx.fillRect(0, 0, 7, 144);
      ctx.fillStyle = '#eef0dc';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, 260, 62, 460);
      ctx.fillStyle = '#9cb9b3';
      ctx.font = '27px sans-serif';
      ctx.fillText(subtitle, 260, 108, 460);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({
      map: texture, transparent: true, opacity: 0.93, depthWrite: false,
      side: THREE.DoubleSide, toneMapped: false,
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.264), material);
    return label;
  };

  CREW_MEMBERS.forEach((member, index) => {
    const seated = member.id !== 'bayu';
    const home = routines.people[member.id];
    const person = new THREE.Group();
    person.name = `crew_${member.id}`;
    person.position.set(home.x, 0, home.z);
    person.rotation.y = seated ? Math.PI : -0.55;
    group.add(person);
    props[person.name] = person;

    const body = new THREE.Group(); person.add(body);
    const deskClutter = new THREE.Group(); deskClutter.position.copy(person.position); deskClutter.rotation.copy(person.rotation); group.add(deskClutter);
    const decoration = new THREE.Group();
    body.add(decoration);
    const skin = mat(member.id === 'sari' ? 0xc79772 : member.id === 'raka' ? 0xc68e64 : 0xaa7855);
    const shirt = mat(member.id === 'sari' ? 0xa47757 : member.id === 'raka' ? 0x425958 : 0x829ba1);
    const pants = mat(member.id === 'sari' ? 0x3f4e4b : member.id === 'raka' ? 0x283b47 : 0x263b49);
    const torso = new THREE.Group();
    const torsoY = seated ? 0.86 : 1.14;
    const headY = seated ? 1.31 : 1.65;
    torso.position.y = torsoY;
    body.add(torso);
    ellipsoid(torso, shirt, 0, 0, 0, 0.255, 0.29, 0.155, true);
    box(torso, shirt, 0, -0.1, 0, 0.43, 0.29, 0.25, true);
    ellipsoid(body, pants, 0, seated ? 0.56 : 0.84, 0, 0.235, 0.13, 0.17, true);

    const head = new THREE.Group();
    head.position.set(0, headY, 0.025);
    body.add(head);
    mesh(body, unitCylinder, skin, 0, headY - 0.25, 0.025, 0.14, 0.13, 0.14);
    ellipsoid(head, skin, 0, 0, 0, 0.177, 0.219, 0.175, true);
    for (const side of [-1, 1]) {
      ellipsoid(head, skin, side * 0.178, -0.015, 0.0, 0.035, 0.055, 0.035);
      ellipsoid(head, ivory, side * 0.066, 0.025, 0.159, 0.035, 0.021, 0.016);
      ellipsoid(head, pupilMaterial, side * 0.066, 0.025, 0.174, 0.014, 0.015, 0.008);
      box(head, black, side * 0.067, 0.07, 0.168, 0.058, 0.011, 0.012);
    }
    ellipsoid(head, skin, 0, -0.023, 0.178, 0.025, 0.038, 0.032);
    box(head, mat(0x805144), 0, -0.105, 0.159, 0.058, 0.009, 0.011);

    if (member.id === 'sari') {
      const scarf = mat(0x667766);
      ellipsoid(head, scarf, 0, 0.028, -0.06, 0.212, 0.25, 0.185, true);
      // The face projects beyond the hood; two scarf folds frame it instead of covering it.
      for (const side of [-1, 1]) {
        const fold = ellipsoid(head, scarf, side * 0.16, -0.08, 0.065, 0.057, 0.177, 0.09);
        fold.rotation.z = side * 0.16;
      }
      mesh(torso, new THREE.CylinderGeometry(0.12, 0.27, 0.27, 12), scarf,
        0, 0.17, 0.015, 1, 1, 1);
      box(torso, ivory, 0, -0.05, 0.14, 0.12, 0.36, 0.013);
      ellipsoid(body, pants, 0, 0.45, 0.18, 0.24, 0.19, 0.31, true);
    } else {
      const hair = mat(member.id === 'raka' ? 0x302821 : 0x282b29);
      ellipsoid(head, hair, 0, 0.127, -0.018, 0.182, 0.103, 0.171, true);
      if (member.id === 'raka') {
        for (const side of [-1, 1]) {
          const glasses = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.007, 5, 14), black);
          glasses.position.set(side * 0.066, 0.026, 0.18);
          head.add(glasses);
          ellipsoid(head, black, side * 0.214, 0.012, -0.018, 0.042, 0.093, 0.074);
          ellipsoid(head, metal, side * 0.245, 0.012, -0.018, 0.013, 0.06, 0.045);
        }
        box(head, black, 0, 0.03, 0.183, 0.045, 0.008, 0.009);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.022, 6, 16, Math.PI), black);
        band.position.set(0, 0.01, -0.025);
        head.add(band);
        for (const side of [-1, 1]) box(torso, black, side * 0.12, 0.02, 0.15, 0.015, 0.36, 0.015);
      } else {
        ellipsoid(head, pants, 0, 0.193, -0.015, 0.223, 0.076, 0.198, true);
        box(head, black, 0, 0.156, 0.15, 0.38, 0.028, 0.21);
        box(head, metal, 0, 0.204, 0.173, 0.065, 0.055, 0.012);
        box(torso, black, 0, 0.09, 0.16, 0.041, 0.25, 0.017);
        for (const side of [-1, 1]) {
          box(torso, pants, side * 0.13, 0.01, 0.15, 0.1, 0.085, 0.015);
          box(torso, pants, side * 0.205, 0.24, 0, 0.12, 0.025, 0.16);
        }
        box(body, black, 0, 0.86, 0, 0.46, 0.055, 0.3);
        box(body, metal, 0, 0.86, 0.159, 0.07, 0.045, 0.02);
      }
    }

    const hands: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const shoulder = vector(side * 0.235, torsoY + 0.18, 0.015);
      const elbow = vector(side * 0.3, seated ? 0.77 : 1.02, seated ? 0.22 : 0.02);
      const wrist = vector(side * 0.21, seated ? 0.827 : 0.91, seated ? 0.5 : 0.22);
      bone(body, shirt, shoulder, elbow, 0.087, true);
      bone(body, member.id === 'sari' ? shirt : skin, elbow, wrist, 0.062);
      const hand = new THREE.Group();
      hand.position.copy(wrist);
      body.add(hand);
      ellipsoid(hand, skin, 0, 0, 0.025, 0.067, 0.031, 0.082);
      const fingers = new THREE.Group();
      decoration.add(fingers);
      fingers.position.copy(wrist);
      for (let f = 0; f < 4; f++) {
        ellipsoid(fingers, skin, -0.037 + f * 0.024, -0.004, 0.087, 0.011, 0.014, 0.033);
      }
      hand.userData.fingers = fingers;
      hands.push(hand);
      const hip = vector(side * 0.135, seated ? 0.55 : 0.82, 0);
      const knee = vector(side * 0.135, seated ? 0.49 : 0.46, seated ? 0.32 : 0.015);
      const ankle = vector(side * 0.135, 0.13, seated ? 0.35 : 0.035);
      bone(body, pants, hip, knee, 0.1, true);
      bone(body, pants, knee, ankle, 0.083, true);
      ellipsoid(body, black, side * 0.135, 0.07, seated ? 0.43 : 0.12, 0.094, 0.064, 0.165, true);
    }

    // Lanyard and staff card are actual geometry, with no emissive body parts.
    for (const side of [-1, 1]) {
      const cord = box(torso, black, side * 0.045, 0.12, 0.163, 0.013, 0.24, 0.009);
      cord.rotation.z = side * 0.28;
    }
    box(torso, ivory, 0, -0.04, 0.179, 0.09, 0.125, 0.018);
    box(torso, mat(member.color), 0, -0.077, 0.19, 0.075, 0.018, 0.008);
    box(torso, black, -0.017, -0.018, 0.191, 0.025, 0.033, 0.006);

    if (member.id === 'bayu') {
      const radio = box(hands[0], black, 0, 0.079, 0.04, 0.1, 0.18, 0.064);
      box(hands[0], metal, 0, 0.102, 0.076, 0.061, 0.035, 0.009);
      box(hands[0], black, -0.027, 0.226, 0.039, 0.012, 0.14, 0.012);
      radio.rotation.x = -0.1;
      const torch = mesh(hands[1], unitCylinder, black, 0, 0.014, 0.077, 0.07, 0.24, 0.07);
      torch.rotation.x = Math.PI / 2;
      const lens = mesh(hands[1], unitCylinder, mat(0xc5ba8a, 0.3), 0, 0.014, 0.2, 0.057, 0.008, 0.057);
      lens.rotation.x = Math.PI / 2;
    } else {
      // Keyboard and personal work clutter sit at the existing desks, not on new furniture.
      box(deskClutter, black, 0, 0.812, 0.56, 0.39, 0.018, 0.16);
      if (member.id === 'sari') {
        for (let i = 0; i < 3; i++) {
          const sheet = box(deskClutter, paper, -0.37, 0.813 + i * 0.006, 0.64, 0.3, 0.004, 0.36);
          sheet.rotation.y = -0.12 + i * 0.05;
        }
        box(deskClutter, black, -0.37, 0.84, 0.55, 0.14, 0.035, 0.19);
      } else {
        box(deskClutter, mat(0x977a57), 0.37, 0.815, 0.65, 0.23, 0.014, 0.3);
        const pencil = box(deskClutter, ivory, 0.36, 0.83, 0.65, 0.015, 0.014, 0.29);
        pencil.rotation.y = 0.22;
      }
    }

    const label = makeLabel(member.name, member.role, member.color);
    label.position.set(0, seated ? 1.8 : 2.13, 0);
    person.add(label);
    const marker = new THREE.MeshStandardMaterial({
      color: 0x75c3c8, emissive: 0x75c3c8, emissiveIntensity: 0.16, roughness: 0.55,
    });
    const markerDot = ellipsoid(person, marker, 0, seated ? 1.6 : 1.93, 0, 0.035, 0.035, 0.035);
    const walkingBody = new THREE.Group(); walkingBody.visible = false; person.add(walkingBody);
    const walkTorso = new THREE.Group(); walkTorso.position.y = 1.13; walkingBody.add(walkTorso);
    ellipsoid(walkTorso, shirt, 0, 0, 0, .25, .29, .16, true);
    ellipsoid(walkingBody, pants, 0, .83, 0, .22, .13, .17, true);
    const walkHead = new THREE.Group(); walkHead.position.set(0, 1.65, .025); walkingBody.add(walkHead);
    ellipsoid(walkHead, skin, 0, 0, 0, .177, .219, .175, true);
    const walkingHair = mat(member.id === 'sari' ? 0x667766 : 0x302821);
    if (member.id === 'sari') {
      ellipsoid(walkHead, walkingHair, 0, .03, -.065, .21, .25, .18, true);
      for (const side of [-1, 1]) ellipsoid(walkHead, walkingHair, side * .16, -.09, .06, .055, .17, .085);
    } else ellipsoid(walkHead, walkingHair, 0, .13, -.02, .182, .105, .17, true);
    for (const side of [-1, 1]) {
      ellipsoid(walkHead, ivory, side * .066, .025, .16, .034, .021, .016);
      ellipsoid(walkHead, pupilMaterial, side * .066, .025, .175, .013, .014, .008);
      if (member.id === 'raka') ellipsoid(walkHead, black, side * .21, .01, -.02, .04, .085, .07);
    }
    box(walkHead, black, 0, -.1, .16, .055, .009, .01);
    if (member.id === 'bayu') { ellipsoid(walkHead, pants, 0, .19, -.02, .22, .075, .19); box(walkHead, black, 0, .15, .14, .36, .025, .18); }
    box(walkTorso, ivory, 0, -.05, .17, .09, .13, .017);
    box(walkTorso, mat(member.color), 0, -.09, .182, .075, .02, .008);
    const legs: THREE.Group[] = [], arms: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.set(side * .13, .82, 0); walkingBody.add(leg);
      mesh(leg, unitCylinder, pants, 0, -.34, 0, .16, .67, .16, true);
      ellipsoid(leg, black, 0, -.75, .07, .09, .06, .16, true); legs.push(leg);
      const arm = new THREE.Group(); arm.position.set(side * .25, 1.37, .015); walkingBody.add(arm);
      mesh(arm, unitCylinder, shirt, side * .018, -.2, 0, .13, .4, .13, true);
      mesh(arm, unitCylinder, member.id === 'sari' ? shirt : skin, side * .018, -.42, .025, .09, .2, .09);
      ellipsoid(arm, skin, side * .018, -.54, .04, .055, .035, .07); arms.push(arm);
    }
    if (member.id === 'bayu') box(arms[0], black, 0, -.48, .09, .09, .16, .05);
    const carried = new THREE.Group(); arms[1].add(carried); walkingBody.userData.carriedProp = carried;
    if (member.id === 'sari') { const folder = box(carried, paper, 0, -.44, .13, .25, .32, .035); folder.rotation.x = -.15; }
    else if (member.id === 'raka') { mesh(carried, unitCylinder, ivory, 0, -.48, .13, .12, .16, .12); mesh(carried, unitCylinder, mat(0x4d3321), 0, -.397, .13, .105, .004, .105); }
    const walkLimbs = [...legs, ...arms];
    people.push({
      id: member.id, root: person, torso, head, hands,
      handHeights: hands.map((hand) => hand.position.y), label, marker, decoration,
      phase: index * 2.1, seated, body, walkingBody, walkHead, walkTorso, walkLimbs, markerDot, deskClutter,
    });
    const bodyCollider = new THREE.Box3(
      vector(home.x - 0.29, 0, home.z - 0.29),
      vector(home.x + 0.29, 1.75, home.z + 0.29)
    );
    bodyColliders.set(member.id, bodyCollider); colliders.push(bodyCollider);
    interactables.push({
      id: `crew_${member.id}`,
      label: `Ngobrol dengan ${member.name}`,
      hint: `${member.role} · Sapa rekan satu shift`,
      position: vector(home.x, seated ? 1.07 : 1.28, home.z),
      radius: 1.9,
      onInteract: () => callbacks.onTalkCoworker?.(member.id),
    });
  });

  const addStation = (id: TeamStationId, label: string, position: THREE.Vector3, prop: THREE.Group) => {
    prop.name = `team_station_${id}`;
    group.add(prop);
    props[prop.name] = prop;
    const marker = new THREE.MeshStandardMaterial({
      color: 0x507d83, emissive: 0x507d83, emissiveIntensity: 0.12,
    });
    ellipsoid(prop, marker, 0, id === 'printer' ? 1.27 : id === 'coffee' ? 0.42 : 0.27, 0.04,
      0.028, 0.028, 0.028);
    stationMarkers.set(id, marker);
    interactables.push({
      id: `team_station_${id}`, label,
      hint: 'Bantu kebutuhan rekan satu shift',
      position, radius: id === 'coffee' ? 1.6 : 1.85,
      onInteract: () => callbacks.onUseTeamStation?.(id),
    });
  };

  // Reuse the existing printer; only add a small status indicator above its lid.
  const printer = new THREE.Group();
  printer.position.set(-8.4, 0, 3.8);
  addStation('printer', 'Printer · Cetak dokumen Sari', vector(-8.4, 1.05, 3.8), printer);

  const coffee = new THREE.Group();
  coffee.position.set(-4.8, 0.92, 8.48);
  box(coffee, metal, 0, 0.012, 0, 0.46, 0.025, 0.33, true);
  mesh(coffee, unitCylinder, black, 0.09, 0.15, 0, 0.15, 0.26, 0.15, true);
  mesh(coffee, unitCylinder, metal, 0.09, 0.286, 0, 0.17, 0.025, 0.17);
  box(coffee, black, 0.185, 0.16, 0, 0.04, 0.13, 0.11);
  mesh(coffee, unitCylinder, ivory, -0.105, 0.09, 0.025, 0.11, 0.13, 0.11);
  mesh(coffee, unitCylinder, mat(0x4d3321), -0.105, 0.158, 0.025, 0.093, 0.003, 0.093);
  addStation('coffee', 'Baki Kopi Tim · Siapkan kopi Raka', vector(-4.8, 1.1, 8.35), coffee);

  const power = new THREE.Group();
  power.position.set(9.37, 1.48, -4.5);
  power.rotation.y = -Math.PI / 2;
  box(power, metal, 0, 0, 0, 0.58, 0.78, 0.11, true);
  box(power, mat(0x384745), 0, 0.02, 0.062, 0.48, 0.53, 0.014);
  for (let i = 0; i < 3; i++) {
    box(power, black, -0.13 + i * 0.13, 0.02, 0.08, 0.09, 0.18, 0.045);
    box(power, ivory, -0.13 + i * 0.13, 0.045, 0.113, 0.054, 0.035, 0.03);
  }
  const warning = makeLabel('PANEL LISTRIK', 'LAYANAN GEDUNG', 0xc6b477);
  warning.scale.setScalar(0.43);
  warning.position.set(0, -0.29, 0.065);
  power.add(warning);
  addStation('power', 'Panel Listrik · Cek daya bersama Bayu', vector(9.1, 1.48, -4.5), power);

  // A small physical delivery prop follows the view without changing the player camera.
  // It is deliberately absent from props/interactables, so EMF and photos ignore its motion.
  const heldCoffee = new THREE.Group();
  heldCoffee.name = 'carriedTeamCoffee';
  heldCoffee.visible = false;
  group.add(heldCoffee);
  mesh(heldCoffee, new THREE.CylinderGeometry(0.068, 0.055, 0.18, 12), ivory,
    0, 0, 0, 1, 1, 1);
  mesh(heldCoffee, unitCylinder, mat(0x957959), 0, -0.008, 0, 0.129, 0.075, 0.129);
  mesh(heldCoffee, unitCylinder, black, 0, 0.101, 0, 0.151, 0.027, 0.151);
  ellipsoid(heldCoffee, mat(0xbf936e), 0.052, -0.054, 0.015, 0.042, 0.055, 0.061);
  const heldOffset = vector(0.25, -0.25, -0.6);

  const stateColor = (status: string) =>
    status === 'active' ? 0xd8af63 : status === 'ready' ? 0x82c88c
      : status === 'completed' ? 0x667e78 : 0x75c3c8;
  const setState = (team: TeamState) => {
    teamState = team;
    heldCoffee.visible = Boolean(team.carriedItem);
    people.forEach((person) => {
      const color = stateColor(team.requests[person.id]);
      person.marker.color.setHex(color);
      person.marker.emissive.setHex(color);
      const interactable = interactables.find((item) => item.id === `crew_${person.id}`);
      if (interactable) {
        const status = team.requests[person.id];
        interactable.hint = status === 'active' ? 'Permintaan sedang dikerjakan · Cek stasiun tim'
          : status === 'ready' ? 'Bantuan siap · Bicara untuk menerima apresiasi'
          : status === 'completed' ? 'Sudah dibantu pada lantai ini · Ngobrol lagi'
          : 'Ada rekan yang butuh bantuan · Ajak ngobrol';
      }
    });
    stationMarkers.forEach((material, id) => {
      const status = team.requests[stationCrew[id]];
      const color = stateColor(status);
      material.color.setHex(color);
      material.emissive.setHex(color);
    });
  };

  const resetExcursionSync = () => {
    excursionObstacleTimer = 0;
    excursionObstacleSignature = '';
    excursionSynced.sari = false;
    excursionSynced.raka = false;
    excursionSynced.bayu = false;
  };
  const refreshObstacles = (): boolean => {
    if (ownColliders.size !== bodyColliders.size) {
      ownColliders.clear();
      bodyColliders.forEach((box) => ownColliders.add(box));
    }
    const collidersList = environment?.colliders ?? [];
    let signature = '';
    for (let i = 0; i < collidersList.length; i++) {
      const box = collidersList[i];
      if (ownColliders.has(box) || box.isEmpty() || box.max.y <= .1 || box.min.y >= 2) continue;
      signature += `${Math.round(box.min.x * 100)},${Math.round(box.max.x * 100)},${Math.round(box.min.z * 100)},${Math.round(box.max.z * 100)};`;
    }
    if (signature === routineObstaclesSignature) return false;
    routineObstaclesSignature = signature;
    const nextRoutine: CrewObstacle[] = [];
    const nextMain: CrewObstacle[] = [];
    for (let i = 0; i < collidersList.length; i++) {
      const box = collidersList[i];
      if (ownColliders.has(box) || box.isEmpty() || box.max.y <= .1 || box.min.y >= 2) continue;
      const obs: CrewObstacle = { minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z };
      nextRoutine.push(obs);
      if (box.max.x > -9.5 && box.min.x < 9.5 && box.max.z > -9.5 && box.min.z < 9.5) nextMain.push(obs);
    }
    routineObstacles = nextRoutine;
    navigation.setObstacles(nextMain);
    excursionSynced.sari = false;
    excursionSynced.raka = false;
    excursionSynced.bayu = false;
    return true;
  };
  const syncQuantizedCrewObstacles = (force: boolean, dt: number): void => {
    excursionObstacleTimer -= Math.min(Math.max(dt, 0), 0.1);
    if (!force && excursionObstacleTimer > 0) return;
    excursionObstacleTimer = 0.25;
    let nextSignature = '';
    for (let i = 0; i < crewIds.length; i++) {
      const crewId = crewIds[i];
      const person = routines.people[crewId];
      const qx = Math.round(person.x / 0.35) * 0.35;
      const qz = Math.round(person.z / 0.35) * 0.35;
      const box = quantizedCrewObstacles[crewId];
      box.minX = qx - .39; box.maxX = qx + .39; box.minZ = qz - .39; box.maxZ = qz + .39;
      nextSignature += `${Math.round(qx * 100)},${Math.round(qz * 100)};`;
    }
    if (nextSignature !== excursionObstacleSignature) {
      excursionObstacleSignature = nextSignature;
      excursionSynced.sari = false;
      excursionSynced.raka = false;
      excursionSynced.bayu = false;
    }
  };
  const synchronizePositions = () => {
    people.forEach((person) => {
      const routine = routines.people[person.id];
      person.root.position.set(routine.x, 0, routine.z); person.root.rotation.y = routine.yaw;
      const body = bodyColliders.get(person.id)!;
      body.min.set(routine.x - .29, 0, routine.z - .29); body.max.set(routine.x + .29, 1.9, routine.z + .29);
      const interaction = interactables.find((item) => item.id === `crew_${person.id}`)!;
      interaction.position.set(routine.x, routine.phase === 'idle' && person.seated ? 1.07 : 1.28, routine.z);
    });
  };
  const setRoutineContext = (patch: Partial<CrewRoutineContext>) => {
    const previousHelp = context.helpRequested;
    context = { ...context, ...patch, player: patch.player ? { ...patch.player } : context.player, doors: patch.doors ?? context.doors };
    context.seed = String(context.seed).slice(0, 100);
    if (context.floor !== routines.floor || context.seed !== routines.seed) {
      routines = createCrewRoutinesState(context.floor, context.seed); navigation.reset();
      crewIds.forEach((crewId) => excursionNavigations[crewId].reset());
      resetExcursionSync();
      synchronizePositions();
    }
    if (context.helpRequested && !previousHelp && teamState?.requests.bayu === 'completed') {
      const bayu = routines.people.bayu; bayu.nextInSec = 0; bayu.activity = 'door'; bayu.phase = 'walking'; bayu.remainingSec = 0;
    } else if (!context.helpRequested && routines.people.bayu.activity === 'door' && routines.people.bayu.phase === 'walking') routines.people.bayu.phase = 'returning';
    if (context.paused || context.threatActive) moving.clear();
  };
  const getDoorHolds = () => getCrewDoorHolds(routines, context, teamState);
  const getRoutineSnapshots = (): CrewRoutineSnapshot[] => (['sari', 'raka', 'bayu'] as CrewId[]).map((id) => ({
    id, ...routines.people[id], moving: moving.has(id), label: routines.people[id].activity === 'door' && routines.people[id].phase === 'holding' && !getDoorHolds().length ? 'Menunggu pintu sayap timur dibuka' : crewRoutineLabel(routines.people[id]),
  }));
  const restoreState = (raw: unknown): boolean => {
    const restored = normalizeCrewRoutinesState(raw);
    if (!restored || (context.floor !== 0 && (restored.floor !== context.floor || restored.seed !== context.seed))) return false;
    refreshObstacles();
    crewIds.forEach((crewId) => excursionNavigations[crewId].setObstacles(routineObstacles));
    if (Object.entries(restored.people).some(([crewId, person]) => !(isCrewExcursion(person.activity) || person.x > 9.05 || person.z < -9.05 ? excursionNavigations[crewId as CrewId] : navigation).isClear(person))) return false;
    routines = restored; context.floor = restored.floor; context.seed = restored.seed; navigation.reset();
    crewIds.forEach((crewId) => excursionNavigations[crewId].reset());
    resetExcursionSync();
    refreshObstacles(); moving.clear(); synchronizePositions();
    return true;
  };

  const yieldForward=new THREE.Vector3();
  const yieldClear=(id:CrewId,point:CrewPoint):boolean=>isWalkableFootprint(point.x,point.z,.30)
    &&!routineObstacles.some(box=>point.x+.30>box.minX&&point.x-.30<box.maxX&&point.z+.30>box.minZ&&point.z-.30<box.maxZ)
    &&!crewIds.some(other=>other!==id&&Math.hypot(point.x-routines.people[other].x,point.z-routines.people[other].z)<.66);
  const yieldSegment=(id:CrewId,from:CrewPoint,to:CrewPoint):boolean=>{
    const d=Math.hypot(to.x-from.x,to.z-from.z),steps=Math.max(1,Math.ceil(d/.07));
    const initial=Math.hypot(from.x-context.player.x,from.z-context.player.z);
    for(let i=1;i<=steps;i++){const point={x:from.x+(to.x-from.x)*i/steps,z:from.z+(to.z-from.z)*i/steps},playerDistance=Math.hypot(point.x-context.player.x,point.z-context.player.z);
      if(!yieldClear(id,point)||playerDistance<Math.min(.72,initial)-.001)return false;
    }return true;
  };
  const giveWay=(id:CrewId,person:CrewRoutinePerson,dt:number):CrewNavigationResult|null=>{
    const playerDistance=Math.hypot(person.x-context.player.x,person.z-context.player.z);
    const room=ROOM_DEFINITIONS.find(r=>r.id===getRoomAt(person.x,person.z));
    camera.getWorldDirection(yieldForward);const size=Math.hypot(yieldForward.x,yieldForward.z)||1,fx=yieldForward.x/size,fz=yieldForward.z/size;
    const inFront=((person.x-context.player.x)*fx+(person.z-context.player.z)*fz)>-.25;
    const byDoor=ROOM_DOORS.some(door=>Math.hypot(person.x-door.position.x,person.z-door.position.z)<1.3);
    if(!person.yielding){
      if(playerDistance>2.25||!inFront||room?.kind!=='corridor'&&!byDoor)return null;
      const nav=excursionNavigations[id];
      if(!excursionSynced[id]){nav.setObstacles([...routineObstacles,...crewIds.filter(other=>other!==id).map(other=>quantizedCrewObstacles[other])]);excursionSynced[id]=true;}
      const candidates:Array<{point:CrewPoint;score:number}>=[];
      for(const radius of [.8,1.2,1.8,2.5,3.4,4.5,5.8])for(let n=0;n<24;n++){
        const point={x:person.x+Math.cos(n*Math.PI/12)*radius,z:person.z+Math.sin(n*Math.PI/12)*radius};
        const side=Math.abs((point.x-context.player.x)*fz-(point.z-context.player.z)*fx);
        if(side<.84||Math.hypot(point.x-context.player.x,point.z-context.player.z)<1.1||!yieldClear(id,point))continue;
        const doorPenalty=ROOM_DOORS.some(door=>Math.hypot(point.x-door.position.x,point.z-door.position.z)<1)?1.5:0;
        candidates.push({point,score:radius+doorPenalty+Math.max(0,1.2-side)*.3});
      }
      candidates.sort((a,b)=>a.score-b.score);
      for(const candidate of candidates){
        const path=nav.findPath(person,candidate.point);if(!path.length)continue;let from:CrewPoint=person,clear=true;
        for(const point of path){if(!yieldSegment(id,from,point)){clear=false;break;}from=point;}
        if(clear){person.yielding={target:candidate.point,holdSec:2.2};nav.reset();excursionSynced[id]=false;break;}
      }
      if(!person.yielding)return null;
    }
    const yielding=person.yielding,nav=excursionNavigations[id];
    if(Math.hypot(person.x-yielding.target.x,person.z-yielding.target.z)<.12){
      if(playerDistance>2.7)yielding.holdSec=Math.max(0,yielding.holdSec-dt);
      if(yielding.holdSec===0){delete person.yielding;nav.reset();excursionSynced[id]=false;return null;}
      return {position:{x:person.x,z:person.z},reached:true,blocked:false};
    }
    if(!excursionSynced[id]){nav.setObstacles([...routineObstacles,...crewIds.filter(other=>other!==id).map(other=>quantizedCrewObstacles[other])]);excursionSynced[id]=true;}
    const result=nav.move(id,person,yielding.target,dt*1.1);
    if(result.blocked||!yieldSegment(id,person,result.position)){delete person.yielding;nav.reset();excursionSynced[id]=false;return {position:{x:person.x,z:person.z},reached:false,blocked:true};}
    if(Math.hypot(result.position.x-person.x,result.position.z-person.z)>.00001)moving.add(id);
    return result;
  };

  const update = (dt: number, elapsed: number) => {
    moving.clear();
    if (environment?.colliders) {
      const staticChanged = refreshObstacles();
      syncQuantizedCrewObstacles(staticChanged, dt);
      tickCrewRoutines(routines, dt, teamState, context, (id, from, target, maxDistance) => {
        const wide = isCrewExcursion(routines.people[id].activity) || from.x > 9.05 || from.z < -9.05 || target.x > 9.05 || target.z < -9.05;
        if (wide && !excursionSynced[id]) {
          // A routine can start this very tick, after refreshObstacles selected the baseline grid.
          // Quantized & throttled colleague obstacles keep pathfinding stable without per-frame churn.
          excursionSynced[id] = true;
          excursionNavigations[id].setObstacles([
            ...routineObstacles,
            ...crewIds.filter(other => other !== id).map(other => quantizedCrewObstacles[other]),
          ]);
        }
        const result = (wide ? excursionNavigations[id] : navigation).move(id, from, target, maxDistance);
        const blockedByPerson = (['sari', 'raka', 'bayu'] as CrewId[]).some((otherId) => {
          if (id === otherId) return false;
          const other = routines.people[otherId];
          return Math.hypot(result.position.x - other.x, result.position.z - other.z) < .65
            && Math.hypot(result.position.x - other.x, result.position.z - other.z) < Math.hypot(from.x - other.x, from.z - other.z) - .0001;
        });
        if (blockedByPerson) return { position: { x: from.x, z: from.z }, reached: false, blocked: true };
        if (Math.hypot(result.position.x - from.x, result.position.z - from.z) > .00001) moving.add(id);
        return result;
      },giveWay);
      synchronizePositions();
    }

    if (heldCoffee.visible) {
      heldCoffee.position.copy(heldOffset).applyQuaternion(camera.quaternion).add(camera.position);
      heldCoffee.quaternion.copy(camera.quaternion);
    }
    const blend = 1 - Math.exp(-Math.min(Math.max(dt, 0), 0.1) * 4);
    people.forEach((person) => {
      if (!person.root.visible) return;
      const t = elapsed + person.phase;
      const routine = routines.people[person.id];
      const standing = routine.phase !== 'idle';
      person.body.visible = !standing; person.walkingBody.visible = standing;
      person.label.position.y = standing || !person.seated ? 2.13 : 1.8;
      person.markerDot.position.y = standing || !person.seated ? 1.93 : 1.6;
      const stride = moving.has(person.id) ? Math.sin(t * 6.5) : 0;
      person.walkingBody.position.y = moving.has(person.id) ? Math.abs(stride) * .014 : Math.sin(t * 1.7) * .003;
      person.walkLimbs.forEach((limb, index) => { limb.rotation.x = index < 2 ? stride * (index ? -.32 : .32) : stride * (index === 2 ? -.22 : .22); limb.rotation.z = 0; });
      const carrying = person.walkingBody.userData.carriedProp as THREE.Group; carrying.visible = person.id !== 'bayu' && (routine.phase === 'working' || routine.phase === 'returning');
      if (carrying.visible) person.walkLimbs[3].rotation.x = -.55;
      if (routine.phase === 'working') { person.walkLimbs[2].rotation.x = -.55 + Math.sin(t * 3) * .04; person.walkLimbs[3].rotation.x = -.6; }
      if (person.id === 'bayu' && getDoorHolds().length) { person.walkLimbs[3].rotation.x = -.9; person.walkLimbs[3].rotation.z = -.25; }
      const interaction = interactables.find((item) => item.id === `crew_${person.id}`)!;
      const stage = teamState?.requests[person.id];
      const taskHint = stage === 'ready' ? 'Bantuan siap · Bicara untuk menerima apresiasi' : stage === 'active' ? 'Permintaan sedang dikerjakan' : stage === 'completed' ? 'Sudah dibantu pada lantai ini' : 'Sapa rekan satu shift';
      interaction.hint = `${taskHint} · ${crewRoutineLabel(routine)}`;
      person.torso.scale.y = 1 + Math.sin(t * 1.6) * 0.008;
      const dx = camera.position.x - person.root.position.x;
      const dz = camera.position.z - person.root.position.z;
      const distance = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz) - person.root.rotation.y;
      const relativeYaw = Math.atan2(Math.sin(angle), Math.cos(angle));
      const canLookAtPlayer = distance < 3.2 && Math.abs(relativeYaw) < 1.8;
      const targetYaw = canLookAtPlayer ? THREE.MathUtils.clamp(relativeYaw, -0.8, 0.8)
        : Math.sin(t * 0.32) * (person.seated ? 0.09 : 0.25);
      person.head.rotation.y = THREE.MathUtils.lerp(person.head.rotation.y, targetYaw, blend);
      const targetPitch = canLookAtPlayer
        ? THREE.MathUtils.clamp(-Math.atan2(camera.position.y - person.head.position.y, distance), -0.22, 0.15)
        : person.seated ? 0.14 : 0.025;
      person.head.rotation.x = THREE.MathUtils.lerp(person.head.rotation.x, targetPitch, blend);
      person.head.rotation.z = Math.sin(t * 0.7) * 0.012;
      person.walkHead.rotation.copy(person.head.rotation);
      person.label.rotation.y = relativeYaw;
      person.hands.forEach((hand, i) => {
        const typing = person.seated && !canLookAtPlayer;
        const offset = typing ? Math.sin(t * 8.3 + i * 2.1) * 0.007 : Math.sin(t * 1.6) * 0.002;
        hand.position.y = person.handHeights[i] + offset;
        const fingers = hand.userData.fingers as THREE.Group;
        fingers.position.y = hand.position.y;
        fingers.rotation.x = typing ? Math.sin(t * 8.3 + i * 2.1) * 0.045 : 0;
      });
    });
  };

  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    people.forEach((person) => { person.decoration.visible = q !== 'low'; person.deskClutter.visible = q !== 'low'; });
    group.traverse((item) => {
      const part = item as THREE.Mesh;
      if (part.isMesh) {
        part.castShadow = q === 'high' && part.userData.crewShadowCaster === true;
        part.receiveShadow = q === 'high';
      }
    });
  };

  const reset = () => {
    routines = createCrewRoutinesState(); context = { ...context, floor: 0, seed: '', paused: true, helpRequested: false }; navigation.reset();
    crewIds.forEach((crewId) => excursionNavigations[crewId].reset());
    resetExcursionSync();
    moving.clear(); synchronizePositions();
    heldCoffee.visible = false;
    people.forEach((person) => {
      person.body.visible = true; person.walkingBody.visible = false; person.walkingBody.position.y = 0; person.walkLimbs.forEach((limb) => limb.rotation.set(0, 0, 0));
      person.torso.scale.set(1, 1, 1);
      person.head.rotation.set(0, 0, 0);
      person.label.rotation.set(0, 0, 0);
      person.hands.forEach((hand, i) => {
        hand.position.y = person.handHeights[i];
        const fingers = hand.userData.fingers as THREE.Group;
        fingers.position.y = hand.position.y;
        fingers.rotation.x = 0;
      });
    });
    setQuality(quality);
  };
  setQuality(quality);
  return { props, interactables, colliders, update, reset, setState, setQuality, setRoutineContext, getCrewPosition: (id: CrewId) => ({ x: routines.people[id].x, z: routines.people[id].z }), getRoutineSnapshots, getDoorHolds, captureState: () => captureCrewRoutines(routines), restoreState };
}
