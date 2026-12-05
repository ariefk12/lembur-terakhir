import {buildTransit} from './transit-world';
import {transitArea,inTransit} from './transit-case';
import {buildBottle} from './bottle-world';
import {bottleAreas,bottleHeight,bottleStations} from './bottle-case';
import {piasAreas,inPias,routeEnds} from './pias-case';
import {buildPias} from './pias-world';
import {dockAreas,dockHeight,boatZ,dockTick} from './dock-case';
import {buildDock} from './dock-world';
import {screenArea,screenInside,tickScreen} from './screen-case';
import {buildScreen} from './screen-world';
import {gaugeAreas,gaugeHeight} from './gauge-case';
import {buildGauge} from './gauge-world';
import {patrolAreas,patrolStations} from './patrol-case';
import {buildPatrol,lanternSpots} from './patrol-world';
import {keyAreas} from './keyroom-case';
import {buildKeyroom} from './keyroom-world';
import {workshopAreas} from './workshop-case';
import {buildWorkshop,readableSigns} from './workshop-world';
import {queueAreas} from './queue-case';
import {buildQueue} from './queue-world';
import {buildComplaint} from './complaint-world';
import {complaintAreas,complaintStation} from './complaint-case';
import {complaintPanels} from './complaint-ui';
import {buildPayroll} from './payroll-world';
import {actionStation,payrollAreas} from './payroll-case';
import {payPanels} from './payroll-ui';
import {localFloorMap} from './local-map';
import {buildRecording} from './recording-world';
import {RECORDING_AREA,RECORDING_ENTRY,isRecordingStep} from './recording-case';
import {buildRenovation} from './renovation-world';
import {RENOVATION_AREA,RENOVATION_ENTRY,planActions,type RenovationAction} from './renovation-case';
import {FILM_AREA,FILM_ENTRY} from './microfilm-case';
import {buildMicrofilm} from './microfilm-world';
import {buildBureau} from './bureau-world';
import {BUREAU_AREA,BUREAU_ENTRY,tickBureau} from './bureau-case';
import {buildPrintWing} from './hotel-print-world';
import {PRINT_AREAS,PRINT_POINTS} from './hotel-print-layout';
import {recordShredResult} from './hotel-shred-case';
import {SERVICE_AREAS, SERVICE_HEIGHT} from './hotel-service-layout';
import {PLATFORM_AREAS} from './hotel-platform-layout';
import {HotelRenderBudget,nearHotelAreas} from './hotel-render-budget';
import {buildShredWing} from './hotel-shred-world';
import {SHRED_AREAS,SHRED_POINTS} from './hotel-shred-layout';
import {buildLoftWing} from './hotel-loft-world';
import {loftLocation, LOFT_POINTS, LOFT_AREAS} from './hotel-loft-layout';
import {buildCollarWing} from './hotel-collar-world';
import {COLLAR_POINTS, COLLAR_AREAS} from './hotel-collar-layout';
import {buildMealWing} from './hotel-meal-world';
import {MEAL_POINTS, MEAL_AREAS} from './hotel-meal-layout';
import {buildWitnessWing} from './hotel-witness-world';
import {WITNESS_POINTS, WITNESS_AREAS} from './hotel-witness-layout';
import {buildTrailWing} from './hotel-trail-world';
import {TRAIL_POINTS, TRAIL_AREAS} from './hotel-trail-layout';
import {buildMagnetWing} from './hotel-magnet-world';
import {MAGNET_POINTS, MAGNET_AREAS} from './hotel-magnet-layout';
import {buildClockWing} from './hotel-clock-world';
import {CLOCK_POINTS, CLOCK_AREAS} from './hotel-clock-layout';
import {buildTurnWing} from './hotel-turn-world';
import {TURN_POINTS, TURN_AREAS} from './hotel-turn-layout';
import {BrakeObservation} from './hotel-brake-observation';
import {buildShadeWing} from './hotel-shade-world';
import {SHADE_POINTS, SHADE_AREAS} from './hotel-shade-layout';
import {buildBrakeWing} from './hotel-brake-world';
import {BRAKE_POINTS, BRAKE_AREAS} from './hotel-brake-layout';
import {buildRopeWing} from './hotel-rope-world';
import {ROPE_POINTS, ROPE_AREAS} from './hotel-rope-layout';
import {buildMailWing} from './hotel-mail-world';
import {MAIL_POINTS, MAIL_AREAS} from './hotel-mail-layout';
import {buildWaterWing} from './hotel-water-world';
import {WATER_POINTS, WATER_AREAS} from './hotel-water-layout';
import {HotelRouteBeacon} from './hotel-route-beacon';
import {buildShutterWing} from './hotel-shutter-world';
import {SHUTTER_AREAS} from './hotel-shutter-layout';
import {ShutterUI} from './hotel-shutter-ui';
import {buildEchoWing} from './hotel-echo-world';
import {ECHO_AREAS} from './hotel-echo-layout';
import {EchoUI} from './hotel-echo-ui';
import {buildPlatformWing} from './hotel-platform-world';
import {buildVentWing} from './hotel-vent-world';
import {ventHeight, ventInside, VENT_AREAS, VENT_DEPTH} from './hotel-vent-layout';
import {buildServiceWing} from './hotel-service-world';
import * as THREE from 'three';
import { flashlightRig, getFlashlightCookie } from './flashlight-rig';
import type { GraphicsQuality, Interactable } from './types';
import { HotelUI, type HotelPanel } from './hotel-ui';
import { checkAnomalyPhotoFraming } from './scanner-logic';
import { hotelAction, tickHotel, type HotelAction, type HotelState, type HotelEffect } from './hotel-case';
import {
  HOTEL_BOUNDS, HOTEL_FOOTPRINTS, HOTEL_UPPER_HEIGHT, HOTEL_SPAWN, HOTEL_POINTS, HOTEL_ROOMS,
  HOTEL_APPARITION, HOTEL_DEPARTURE_PATH, HOTEL_KEY_RETURN_DISTANCE,
  hotelPathPoint, hotelGroundHeightAt, hotelLocation, hotelIsSafe, isHotelWalkable,
  type HotelPoint, type HotelRoom,
} from './hotel-config';

export interface HotelWorldSenses {
  active: boolean;
  player: HotelPoint & { yaw?: number; y?:number };
  flashlight?: boolean;
  reduced?: boolean;
  hidden?: boolean;
  crouching?: boolean;
  manualLook?: number;
}
export interface HotelWorldCallbacks {
  pinned?():import('./shift-messages').ShiftMessage|null;
  onAction(action: HotelAction): void;
  onExit(at?: 'peron'): void;
  onWarning?(message: string): void;
  onCaught?(pose: { x: number; z: number; yaw: number }, penalty: number): void;
  onModalChange?(open: boolean): void;
  onAim?(target: HotelPoint): void;
  onLook?(target:HotelPoint):void;
  manualPatrolCamera?():boolean;
  onReadingChange?():void;
  onTransport?(point:{x:number;y:number;z:number}):HotelPoint&{yaw?:number;y?:number};
  onCarry?(delta: HotelPoint): HotelPoint & {yaw?:number};
  onMap?(): void;
  onEvidence?(id: string, title: string, note: string, inDocument?: boolean): void;
  onMachineCue?(cue:'typekey'|'margin'|'traySlide',position:{x:number;y:number;z:number}):void;
  onCue?(cue: 'bell' | 'knock' | 'step' | 'door' | 'appear' | 'key' | 'departure', position: { x: number; y: number; z: number }): void;
}

/** The guest and service ramps occupy separate footprints, so both levels remain walkable. */
export function buildHotelWorld(camera: THREE.PerspectiveCamera, callbacks: HotelWorldCallbacks) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101d27);
  scene.fog = new THREE.FogExp2(0x1a3032, .012);
  scene.add(new THREE.HemisphereLight(0xb2d7ce, 0x344139, 1.35));
  const moon = new THREE.DirectionalLight(0xaac9d0, 1.35);
  moon.position.set(10, 24, 10);
  scene.add(moon);
  const flashlight = new THREE.SpotLight(0xf2e2b9, 46, 25, .42, .65, 1.1);
  const flashlightTarget = new THREE.Object3D();
  const rigAim = new THREE.Vector3();
  flashlight.target = flashlightTarget;
  flashlight.shadow.mapSize.set(512, 512);
  scene.add(flashlight, flashlightTarget);

  const colliders: THREE.Box3[] = [];
  const interactables: Interactable[] = [];
  const props: Record<string, THREE.Object3D> = {};
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const materialCache = new Map<number, THREE.MeshStandardMaterial>();
  const material = (color: number) => {
    if (!materialCache.has(color)) materialCache.set(color, new THREE.MeshStandardMaterial({ color, roughness: .86 }));
    return materialCache.get(color)!;
  };
  const box = (color: number, x: number, y: number, z: number, width: number, height: number, depth: number, solid = false, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(cube, material(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (solid) colliders.push(new THREE.Box3(new THREE.Vector3(x - width / 2, y - height / 2, z - depth / 2), new THREE.Vector3(x + width / 2, y + height / 2, z + depth / 2)));
    return mesh;
  };
  const label = (lines: string[], x: number, y: number, z: number, width = 3, height = .9, yaw = 0, fit = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = fit ? Math.round(canvas.width * height / width) : 384;
    const context = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }));
    mesh.position.set(x, y, z); mesh.rotation.y = yaw;
    scene.add(mesh);
    const draw = (text: string[]) => {
      context.fillStyle = '#203e3a'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.strokeStyle = '#a7b394'; context.lineWidth = fit ? 4 : 8; context.strokeRect(8, 8, 1008, canvas.height-16);
      context.textAlign = 'center';
      context.textBaseline = fit ? 'middle' : 'alphabetic';
      const row = (canvas.height-24) / text.length;
      text.forEach((line, index) => {
        context.fillStyle = index === 0 ? '#f2dfae' : '#d2dfc8';
        context.font = `${index === 0 ? 'bold ' : ''}${fit ? Math.floor(row * .73) : 43}px monospace`;
        context.fillText(line, 512, fit ? 12 + row*(index+.5) : 90 + index*105, 970);
      });
      texture.needsUpdate = true;
    };
    draw(lines);
    return { mesh, draw };
  };
  const wall = (axis: 'x' | 'z', fixed: number, start: number, end: number, ground: number, gaps: Array<[number, number]> = []) => {
    let cursor = start;
    const segment = (from: number, to: number) => {
      if (to - from < .02) return;
      if (axis === 'x') box(0x5b7268, fixed, ground + 1.65, (from + to) / 2, .16, 3.3, to - from, true);
      else box(0x5b7268, (from + to) / 2, ground + 1.65, fixed, to - from, 3.3, .16, true);
    };
    for (const gap of gaps) { segment(cursor, gap[0]); cursor = gap[1]; }
    segment(cursor, end);
  };
  const floor = (minX: number, maxX: number, minZ: number, maxZ: number, ground: number, color = 0x53645b) => {
    box(color, (minX + maxX) / 2, ground - .09, (minZ + maxZ) / 2, maxX - minX, .18, maxZ - minZ);
  };
  const ramp = (minX: number, maxX: number, northZ: number, southZ: number) => {
    const vertices = new Float32Array([
      minX, HOTEL_UPPER_HEIGHT, northZ, maxX, HOTEL_UPPER_HEIGHT, northZ, maxX, 0, southZ,
      minX, HOTEL_UPPER_HEIGHT, northZ, maxX, 0, southZ, minX, 0, southZ,
    ]);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3)); geometry.computeVertexNormals();
    scene.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x74775f, roughness: .9, side: THREE.DoubleSide })));
    for (let z = northZ + .3; z < southZ; z += .7) {
      const y = HOTEL_UPPER_HEIGHT * (southZ - z) / (southZ - northZ);
      box(0xadb099, (minX + maxX) / 2, y + .012, z, maxX - minX, .022, .05);
    }
    for (const x of [minX, maxX]) {
      for (let z = northZ; z <= southZ; z += 2) {
        const y = HOTEL_UPPER_HEIGHT * (southZ - z) / (southZ - northZ);
        box(0x89988a, x, y + .6, z, .09, 1.2, .09);
      }
      const rail = box(0x9da895, x, HOTEL_UPPER_HEIGHT / 2 + 1.2, (northZ + southZ) / 2, .08, .08, Math.hypot(southZ - northZ, HOTEL_UPPER_HEIGHT));
      rail.rotation.x = Math.atan2(HOTEL_UPPER_HEIGHT, southZ - northZ);
    }
  };

  floor(-6, 22, 6, 14, 0);
  floor(20, 34, 10, 14, 0, 0x465e59);
  floor(-5, 26, -14, -10, HOTEL_UPPER_HEIGHT);
  floor(0, 5, -10, -5, HOTEL_UPPER_HEIGHT, 0x687461);
  floor(8, 11, -10, -7, HOTEL_UPPER_HEIGHT, 0x78866c);
  ramp(-5, -2, -10, 6);
  ramp(23, 26, -10, 10);
  wall('z', 14, -6, 22, 0, [[5,8],[17.4,20.6]]);
  wall('x', -6, 6, 14, 0);
  wall('z', 6, -6, 22, 0, [[-5.15, -1.85], [17, 21]]);
  wall('x', 22, 6, 10, 0);
  label(['PENGINAPAN TRANSIT', 'LOBI · TANGGA TAMU ←'], 8, 2.8, 6.1, 7, .95, Math.PI);
  label(['PERON TERMINAL →', 'GANG PENGINAPAN'], 20.8, 2.4, 10.5, 4.4, .8, Math.PI);
  label(['TANGGA TAMU', 'LANTAI 3 ↑'], -3.5, 2.3, 6.4, 3, .8);
  label(['← TANGGA TAMU', 'KAMAR JAGA · LANTAI 3'], .8, 2.15, 6.14, 3.8, .85);
  for (const x of [.8, -.4, -1.6]) {
    for (const side of [-1, 1]) {
      const stripe = box(0xd5c48f, x, .018, 8 + side * .15, .56, .024, .09);
      stripe.rotation.y = -side * Math.PI / 5;
    }
  }
  label(['TANGGA SERVIS', 'KAIT DIBUKA DARI ATAS'], 24.5, 2.2, 10.3, 3.4, .8);
  label(['← PENGINAPAN', 'E · KEMBALI KE PERON'], 32, 2.4, 13.8, 3.7, .9, Math.PI);
  box(0x737c63, 30, .08, 11.8, 4, .03, .15);
  box(0xd2d6b4, 30, .1, 11.8, .15, .03, 2.4);
  wall('x', -5, -14, -10, HOTEL_UPPER_HEIGHT);
  wall('x', 26, -14, -10, HOTEL_UPPER_HEIGHT);
  wall('z', -10, -5, 26, HOTEL_UPPER_HEIGHT, [[-5, -2], [0.35, 1.85], [2.2, 3.8], [8, 11], [23, 26]]);
  wall('z', -14, -5, 26, HOTEL_UPPER_HEIGHT, [[2, 4], [9, 11], [16, 18]]);
  wall('x', 0, -10, -5, HOTEL_UPPER_HEIGHT);
  wall('x', 5, -10, -5, HOTEL_UPPER_HEIGHT);
  wall('z', -5, 0, 5, HOTEL_UPPER_HEIGHT);
  wall('x', 8, -10, -7, HOTEL_UPPER_HEIGHT);
  wall('x', 11, -10, -7, HOTEL_UPPER_HEIGHT);
  wall('z', -7, 8, 11, HOTEL_UPPER_HEIGHT);
  label(['KAMAR JAGA · AMAN', 'MASUK ← | LUBANG INTIP'], 2.5, HOTEL_UPPER_HEIGHT + 2.5, -9.88, 4.3, .7);
  label(['CERUK AMAN', 'TUNGGU SAMPAI LEWAT'], 9.5, HOTEL_UPPER_HEIGHT + 2.3, -7.12, 2.7, .65, Math.PI);
  floor(.35, 1.85, -10.3, -9.7, HOTEL_UPPER_HEIGHT, 0xb0b596);
  floor(8, 11, -10.3, -9.7, HOTEL_UPPER_HEIGHT, 0xb0b596);

  // The viewing aperture has a solid sill while the separate entrance stays walkable.
  box(0x384a3f, 3, HOTEL_UPPER_HEIGHT + .7, -10, 1.6, 1.4, .14);
  box(0x384a3f, 3, HOTEL_UPPER_HEIGHT + 2.6, -10, 1.6, 1.4, .14);
  box(0x384a3f, 2.35, HOTEL_UPPER_HEIGHT + 1.65, -10, .3, .5, .14);
  box(0x384a3f, 3.65, HOTEL_UPPER_HEIGHT + 1.65, -10, .3, .5, .14);
  const peepholeCollider = new THREE.Box3(new THREE.Vector3(2.2, HOTEL_UPPER_HEIGHT, -10.09), new THREE.Vector3(3.8, HOTEL_UPPER_HEIGHT + 3.3, -9.91));
  colliders.push(peepholeCollider);
  label(['INTIP', 'E'], 3, HOTEL_UPPER_HEIGHT + 1.12, -9.9, .9, .45);
  box(0x827759, .9, HOTEL_UPPER_HEIGHT + .6, -6.4, 1.4, 1.2, .7, true);
  const postcardPaper = box(0xe1d6b2, 1, HOTEL_UPPER_HEIGHT + 1.24, -6.7, .55, .025, .35);
  props.hotel_postcard27 = postcardPaper;
  label(['KARTU POS LAMA', 'JAM DI BAWAH MENARA AIR'], 1.2, HOTEL_UPPER_HEIGHT + 2.1, -5.15, 2.7, .7, Math.PI);

  const doors = {} as Record<HotelRoom, { root: THREE.Group; collider: THREE.Box3; handle: THREE.Mesh }>;
  for (const room of ['301', '302', '303'] as const) {
    const definition = HOTEL_ROOMS[room];
    const center = definition.centerX;
    floor(center - 3, center + 3, -22, -14, HOTEL_UPPER_HEIGHT, 0x6b6b59);
    wall('x', center - 3, -22, -14, HOTEL_UPPER_HEIGHT);
    wall('x', center + 3, -22, -14, HOTEL_UPPER_HEIGHT);
    wall('z', -22, center - 3, center + 3, HOTEL_UPPER_HEIGHT, [[center - 1.3, center + 1.3]]);
    box(0x5b7268, center, HOTEL_UPPER_HEIGHT + .5, -22, 2.6, 1, .16, true);
    box(0x5b7268, center, HOTEL_UPPER_HEIGHT + 3.05, -22, 2.6, .5, .16);
    for (const side of [-1, 1]) box(0xabb59b, center + side * 1.35, HOTEL_UPPER_HEIGHT + 1.9, -21.95, .1, 1.8, .2);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), new THREE.MeshBasicMaterial({ color: 0xa3d0d2, transparent: true, opacity: .08, side: THREE.DoubleSide, depthWrite: false }));
    glass.position.set(center, HOTEL_UPPER_HEIGHT + 1.9, -22); scene.add(glass);
    const root = new THREE.Group(); root.position.set(center - 1, HOTEL_UPPER_HEIGHT, -14); scene.add(root);
    box(0x514d3e, 1, 1.5, 0, 1.96, 3, .12, false, root);
    const handle = box(0xd9c68d, 1.7, 1.3, .13, .35, .13, .16, false, root);
    const collider = new THREE.Box3(); colliders.push(collider);
    doors[room] = { root, collider, handle };
    props[`hotel_door_${room}27`] = root;
    label([room, 'KAMAR TAMU'], center, HOTEL_UPPER_HEIGHT + 2.6, -13.85, 1.6, .6);
    label(['JENDELA', room], center, HOTEL_UPPER_HEIGHT + 3.15, -21.8, 1.4, .5);
    box(0x68715b, center + 1.8, HOTEL_UPPER_HEIGHT + .4, -18.6, 1.4, .8, 2.8, true);
    box(0x9eaa91, center + 1.8, HOTEL_UPPER_HEIGHT + .85, -18.6, 1.45, .12, 2.85);
  }
  box(0x8b795c, 10, HOTEL_UPPER_HEIGHT + .6, -19.5, 1.5, 1.2, .7, true);
  const guestListPaper = box(0xded7b6, 10, HOTEL_UPPER_HEIGHT + 1.25, -19.3, .55, .03, .4);
  props.hotel_guest_list27 = guestListPaper;
  label(['DAFTAR JEMPUTAN', 'SHIFT PAGI · BUDI'], 11.8, HOTEL_UPPER_HEIGHT + 2.1, -19.5, 1.4, .6, -Math.PI / 2);

  const staffDoor = box(0x73775b, 22, HOTEL_UPPER_HEIGHT + 1.5, -12, .15, 3, 3.8);
  const staffCollider = new THREE.Box3(); colliders.push(staffCollider);
  props.hotel_staff_door27 = staffDoor;
  label(['KAIT TANGGA SERVIS', 'BUKA PUTARAN KE PERON'], 21.8, HOTEL_UPPER_HEIGHT + 2.6, -12, 3.3, .8, -Math.PI / 2);
  box(0xbcaa76, 21.85, HOTEL_UPPER_HEIGHT + 1.4, -12, .1, .15, .45);

  // The two landmarks share a horizontal bearing only from room 302's window.
  box(0x9ea68e, 10, 5, -40, .5, 10, .5);
  const clockCanvas = document.createElement('canvas'); clockCanvas.width = clockCanvas.height = 256;
  const clockContext = clockCanvas.getContext('2d')!;
  clockContext.fillStyle = '#cfd4b6'; clockContext.beginPath(); clockContext.arc(128, 128, 115, 0, Math.PI * 2); clockContext.fill();
  clockContext.strokeStyle = '#243e38'; clockContext.lineWidth = 12; clockContext.stroke();
  clockContext.lineWidth = 10; clockContext.beginPath(); clockContext.moveTo(128, 128); clockContext.lineTo(128, 48); clockContext.moveTo(128, 128); clockContext.lineTo(180, 128); clockContext.stroke();
  const clockTexture = new THREE.CanvasTexture(clockCanvas); clockTexture.colorSpace = THREE.SRGBColorSpace;
  const stationClock = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: clockTexture, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
  stationClock.position.set(10, 7.3, -39.9); scene.add(stationClock); props.hotel_clock27 = stationClock;
  box(0x82937f, 10, 11.7, -58, 6.8, 3.6, 3.5);
  box(0x304b46, 10, 13.6, -58, 7.2, .22, 4);
  for (const dx of [-3, 3]) for (const dz of [-1, 1]) box(0x809281, 10 + dx, 5.2, -58 + dz, .25, 10.4, .25);
  label(['MENARA AIR'], 10, 12, -55.9, 4.2, .75);
  props.hotel_water_tower27 = scene.children[scene.children.length - 1];
  for (const x of [-12, 0, 23, 36]) box(0x263e3d, x, 4, -50, 6, 8, 8);

  box(0x80765b, 2, .65, 11, 4.6, 1.3, .85, true);
  const ledgerSign = label(['BUKU TAMU', 'BUDI · KAMAR 307 · BELUM KELUAR'], 2, 2.25, 12.7, 4.2, .8, Math.PI);
  props.hotel_ledger27 = ledgerSign.mesh;
  box(0xddd5b0, 2, 1.32, 10.8, .75, .035, .5);
  box(0x8b8c6c, 5, .7, 11, 1.5, 1.4, .8, true);
  const microphone = box(0x263d37, 5, 1.65, 10.8, .12, .65, .12);
  microphone.rotation.z = -.2;
  label(['PANGGIL JEMPUTAN', 'E · PENGERAS SUARA'], 5.5, 2.5, 12.7, 3.4, .8, Math.PI);
  box(0x444f3e, 7.8, 1.7, 13.8, 2.7, 2.1, .25);
  label(['RAK KUNCI', '307'], 7.8, 2.6, 13.65, 2.2, .5, Math.PI);
  const returnedKey = new THREE.Group(); returnedKey.position.set(7.8, 1.7, 13.5); scene.add(returnedKey);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.1, .025, 8, 14), material(0xd4bb7e)); returnedKey.add(ring);
  box(0xd4bb7e, 0, -.19, 0, .055, .3, .035, false, returnedKey);
  box(0xd4bb7e, .06, -.31, 0, .12, .055, .035, false, returnedKey);
  props.hotel_returned_key27 = returnedKey;
  for (const [x, z, ground] of [[4, 9, 0], [-3.5, -10.5, 4.8], [4, -12, 4.8], [12, -12, 4.8], [21, -12, 4.8], [2, -7, 4.8], [25, 11, 0]]) {
    const lamp = new THREE.PointLight(0xffdf9a, 21, 15, 1.7);
    lamp.position.set(x, ground + 2.8, z); scene.add(lamp);
    box(0xe1d5ac, x, ground + 3.15, z, 1.4, .1, .3);
  }
  const warmWindow = new THREE.PointLight(0xe8c378, 25, 13, 1.5);
  warmWindow.position.set(10, HOTEL_UPPER_HEIGHT + 2, -20); scene.add(warmWindow);

  const person = (name: string, color: number) => {
    const root = new THREE.Group(); root.name = name; scene.add(root); props[name] = root;
    box(color, 0, 1.05, 0, .52, 1.05, .3, false, root);
    box(0xd2c7a7, 0, 1.74, 0, .34, .36, .32, false, root);
    box(0x283731, 0, 1.92, 0, .36, .1, .34, false, root);
    const legs = [-1, 1].map(side => box(0x293f37, side * .15, .37, 0, .19, .74, .25, false, root));
    const arms = [-1, 1].map(side => box(color, side * .35, 1.07, 0, .15, .82, .22, false, root));
    for (const side of [-1, 1]) box(0x182822, side * .075, 1.76, .17, .045, .035, .02, false, root);
    return { root, legs, arms };
  };
  const ghost = person('hotel_guest_apparition27', 0x9faaa0);
  const guest = person('hotel_budi_departure27', 0x8c9a84);
  const shoeShadow = box(0x14231e, 3, HOTEL_UPPER_HEIGHT + .012, -9.72, .65, .025, .25);
  props.hotel_shoe_shadow27 = shoeShadow;

  let state: HotelState | null = null;
  let senses: HotelWorldSenses = { active: false, player: { x: HOTEL_SPAWN.x, z: HOTEL_SPAWN.z } };
  let observationTime = 0;
  let clearViewRemaining = 0;
  let lastVisualKey = '';
  let lastStep = 0;
  const direction = new THREE.Vector3();
  let arrivalBellHeard = false;
  function forgetPierRoute(){if(state?.pias.route){state.pias.route='';callbacks.onReadingChange?.();}}
  const routeBeacon = new HotelRouteBeacon(camera, isFree,forgetPierRoute);
  function updatePierRoute(){
    if(!state||!senses.active||!state.pias.route)return;
    const route=state.pias.route, end=routeEnds[route], player=senses.player;
    if((route==='home'||state.pias.entered)&&Math.hypot(end.x-player.x,end.z-player.z)<1.1){
      routeBeacon.clear();forgetPierRoute();return;
    }
    const id=route==='home'?'h:pias/home':state.pias.entered?'h:pias/inside':'h:pias/entrance';
    if(routeBeacon.destinationId===id)return;
    const target=localFloorMap.hotelDestination(id,state,player);
    if(target)routeBeacon.request(state,player,'route',target);
  }
  const brakeObservation = new BrakeObservation(camera,point=>callbacks.onAim?.(point));
  const ui = new HotelUI({
    onReadingChange:callbacks.onReadingChange,
    pinned:callbacks.pinned,
    onBrakeWatch:()=>{if(state&&!brakeObservation.request(state.brake,senses.player,senses.manualLook??0,!!senses.reduced))callbacks.onWarning?.('Dekati pos kaca atau ceruk barat untuk bantuan melihat troli.');},
    onGuide: mode => { forgetPierRoute();if (state) routeBeacon.request(state, senses.player, mode); },
    hasMapRoute:()=>routeBeacon.hasDestination(),
    onMapRoute:id=>{
      if(!id){routeBeacon.clear();forgetPierRoute();return true;}
      if(!state)return false;
      const target=localFloorMap.hotelDestination(id,state,senses.player);
      if(!target)return false;
      const selected=id==='h:pias/home'?'home':id==='h:pias/entrance'?'pias':'';
      if(state.pias.route!==selected){state.pias.route=selected;callbacks.onReadingChange?.();}
      routeBeacon.request(state,senses.player,'route',target);return true;
    },
    onAction: action => callbacks.onAction(action),
    onExit: () => callbacks.onExit(),
    onMap: callbacks.onMap,
    onModalChange: open => callbacks.onModalChange?.(open),
  });
  const shutterUI=new ShutterUI({onAction:action=>callbacks.onAction(action),onModalChange:open=>callbacks.onModalChange?.(open)});
  const echoUI=new EchoUI({onAction:action=>callbacks.onAction(action),onModalChange:open=>{if(!open&&state)state.echo.deck.playing=false;callbacks.onModalChange?.(open);}});
  const target = (id: string, text: string, point: HotelPoint, action: () => void, radius = 1.9) => {
    const item: Interactable = {
      id: `hotel_${id}`, label: text, hint: 'Tamu Kamar 307 · E / Interaksi',
      position: new THREE.Vector3(point.x, hotelGroundHeightAt(point) + 1.35, point.z), radius, enabled: false, onInteract: action,
    };
    interactables.push(item);
    return item;
  };
  const ledgerTarget = target('ledger', 'Buku Tamu · Entri Kamar 307', HOTEL_POINTS.ledger, () => callbacks.onAction({ kind: 'ledger' }), 2.2);
  target('postcard', 'Ambil Kartu Pos Lama', HOTEL_POINTS.postcard, () => callbacks.onAction({ kind: 'take_postcard' }));
  target('peek', 'Lubang Intip · Amati Tamu', HOTEL_POINTS.peek, () => callbacks.onAction({ kind: 'peek' }), 1.5);
  target('staff_latch', 'Kait Tangga Servis · Jalan Pintas Peron', HOTEL_POINTS.staff, () => callbacks.onAction({ kind: 'staff_latch' }));
  target('list', 'Daftar Jemputan · Nama Tamu', HOTEL_POINTS.list, () => callbacks.onAction({ kind: 'take_list' }));
  const microphoneTarget = target('announce', 'Pengeras Suara · Panggil Jemputan', HOTEL_POINTS.announce, () => callbacks.onAction({ kind: 'announce' }));
  const returnToPlatform = target('return_peron', 'Gang · Kembali ke Peron Terminal', HOTEL_POINTS.peron, () => callbacks.onExit('peron'), 2.2);
  for (const room of ['301', '302', '303'] as const) {
    target(`door_${room}`, `Pintu ${room} · Buka`, HOTEL_ROOMS[room].door, () => callbacks.onAction({ kind: 'open_room', room }));
    target(`window_${room}`, `Jendela ${room} · Cocokkan Kartu Pos`, HOTEL_ROOMS[room].window, () => callbacks.onAction({ kind: 'inspect_window', room }), 2.2);
  }

  const service = buildServiceWing({scene,camera,colliders,interactables,props,box,label,action: a=>callbacks.onAction(a),panel:()=>openPanel('lift'),aim:target=>callbacks.onAim?.(target)});
  const vent=buildVentWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const platform=buildPlatformWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const echo=buildEchoWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const shutter=buildShutterWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const officeSign = (lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number) =>
    label(lines,x,y,z,w,h,yaw,true);
  const signs=readableSigns(officeSign,interactables,camera,colliders,lines=>{ui.signLines=lines;openPanel('workshopSign');});
  const transit=buildTransit({scene,colliders,interactables,box,plaque:officeSign,action:a=>callbacks.onAction(a)});
  const bottle=buildBottle({scene,colliders,interactables,box,plaque:officeSign,action:a=>callbacks.onAction(a)});
  const pias=buildPias({scene,colliders,interactables,box,plaque:officeSign,action:a=>callbacks.onAction(a)});
  const dock=buildDock({scene,colliders,interactables,box,label:signs.make,plaque:officeSign,action:a=>callbacks.onAction(a)});
  const screen=buildScreen({scene,colliders,interactables,box,label:signs.make,action:a=>callbacks.onAction(a)});
  const gauge=buildGauge({scene,colliders,interactables,box,label:signs.make,action:a=>callbacks.onAction(a)});
  let pendingWatch:{target:HotelPoint;origin:HotelPoint}|null=null;
  const watchButton=document.createElement('button');
  watchButton.type='button';watchButton.id='lt60-watch';watchButton.textContent='Lihat penunggu';watchButton.hidden=true;
  (document.getElementById('ui-root')??document.body).append(watchButton);
  watchButton.addEventListener('pointerdown',e=>e.stopPropagation());
  watchButton.onclick=()=>{
    if(pendingWatch&&senses.active&&!ui.isOpen())callbacks.onAim?.(pendingWatch.target);
    pendingWatch=null;watchButton.hidden=true;
  };
  const offerWatch=(target:HotelPoint)=>{
    if(callbacks.manualPatrolCamera?.())pendingWatch={target,origin:{...senses.player}};
    else {pendingWatch=null;callbacks.onAim?.(target);}
  };
  const patrol=buildPatrol({scene,colliders,interactables,box,label:signs.make,action:a=>callbacks.onAction(a)});
  const keyroom=buildKeyroom({scene,colliders,interactables,box,label:signs.make,action:a=>callbacks.onAction(a)});
  const workshop=buildWorkshop({scene,colliders,interactables,box,label:signs.make,action:a=>callbacks.onAction(a)});
  const queue=buildQueue({scene,colliders,interactables,box,label:signs.make,action:a=>callbacks.onAction(a)});
  const complaint=buildComplaint({cue:(sound,p)=>callbacks.onMachineCue?.(sound,p),scene,colliders,interactables,box,label:officeSign,action:a=>callbacks.onAction(a)});
  const payroll=buildPayroll({scene,colliders,interactables,box,label:officeSign,action:a=>callbacks.onAction(a)});
  const recording=buildRecording({scene,colliders,interactables,box,label,action:a=>callbacks.onAction(a)});
  const renovation=buildRenovation({scene,colliders,interactables,box,label,action:a=>callbacks.onAction(a)});
  const syncFilm=buildMicrofilm({scene,colliders,interactables,box,label,action:a=>callbacks.onAction(a)});
  const syncBureau=buildBureau({scene,colliders,interactables,box,label,action:a=>callbacks.onAction(a)});
  const printer=buildPrintWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const shred=buildShredWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const loft=buildLoftWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a),onTransport:target=>{
    const moved=callbacks.onTransport?.(target);
    if(!moved){const eye=camera.position.y-(senses.player.y??0);camera.position.set(target.x,target.y+eye,target.z);}
    senses.player={...senses.player,...target,...moved};
  }});
  const collar = buildCollarWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const meal = buildMealWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const witness = buildWitnessWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const trail = buildTrailWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const magnet = buildMagnetWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const clock = buildClockWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const turn = buildTurnWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a),onCarry:delta=>{
    const carried=callbacks.onCarry?.(delta);
    if(carried)senses.player={...senses.player,...carried};
    else{camera.position.x+=delta.x;camera.position.z+=delta.z;senses.player={...senses.player,x:senses.player.x+delta.x,z:senses.player.z+delta.z};}
    return senses.player;
  }});
  const shade = buildShadeWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const brake = buildBrakeWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const rope = buildRopeWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const mail = buildMailWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const water = buildWaterWing({scene,camera,colliders,interactables,props,box,label,action:a=>callbacks.onAction(a)});
  const groundHeightAt = (point: HotelPoint) => printer.groundHeightAt(point) ?? shred.groundHeightAt(point) ?? loft.groundHeightAt(point) ?? collar.groundHeightAt(point) ?? meal.groundHeightAt(point) ?? witness.groundHeightAt(point) ?? trail.groundHeightAt(point) ?? magnet.groundHeightAt(point) ?? clock.groundHeightAt(point) ?? turn.groundHeightAt(point) ?? shade.groundHeightAt(point) ?? brake.groundHeightAt(point) ?? rope.groundHeightAt(point) ?? mail.groundHeightAt(point) ?? water.groundHeightAt(point) ?? hotelGroundHeightAt(point, state?.service.lift.height ?? 0);
  const regions={transit:{hall:transitArea},bottle:bottleAreas,pias:piasAreas,dock:dockAreas,screen:{gallery:screenArea},gauge:gaugeAreas,patrol:patrolAreas,keyroom:keyAreas,workshop:workshopAreas,queue:queueAreas,complaint:complaintAreas,payroll:payrollAreas,recording:{hall:RECORDING_AREA},renovation:{hall:RENOVATION_AREA},film:{hall:FILM_AREA},bureau:{hall:BUREAU_AREA},print:PRINT_AREAS,loft:LOFT_AREAS, collar:COLLAR_AREAS, meal:MEAL_AREAS, witness:WITNESS_AREAS, trail:TRAIL_AREAS, magnet:MAGNET_AREAS, clock:CLOCK_AREAS, turn:TURN_AREAS, shade:SHADE_AREAS, brake:BRAKE_AREAS, rope:ROPE_AREAS, mail:MAIL_AREAS, water:WATER_AREAS,shred:SHRED_AREAS,shutter:SHUTTER_AREAS,echo:ECHO_AREAS,vent:VENT_AREAS,service:SERVICE_AREAS,platform:PLATFORM_AREAS};
  const nearRegion=(id:keyof typeof regions)=>nearHotelAreas(senses.player,regions[id]);
  const streetAreas = Object.entries(regions)
    .filter(([name]) => name !== 'loft' && name !== 'vent' && name !== 'service')
    .flatMap(([, areas]) => Object.values(areas));
  function getCurrentFloor() {
    const p = camera.position;
    if(inTransit(p.x,p.z))return 0;
    const well=bottleHeight(p);if(well!==null)return well< -1.2?0:1;
    const pier=dockHeight(p);if(pier!==null)return pier< -1.2?0:1;
    if(screenInside(p)||(gaugeHeight(p)??0)<-1.2)return 0;
    if (loftLocation(p)) return loft.getCurrentFloor() === 'upper' ? 2 : 1;
    if (streetAreas.some(area => p.x >= area.minX && p.x <= area.maxX && p.z >= area.minZ && p.z <= area.maxZ)) return 1;
    const ventY = ventHeight(p);
    if (ventY !== null) {
      if (ventInside(p, 'stair')) return ventY > (SERVICE_HEIGHT[2] + VENT_DEPTH) / 2 ? 2 : 0;
      return ventY > VENT_DEPTH / 2 ? 1 : 0;
    }
    return service.locationFloor(p);
  }

  function processEffect(effect: HotelEffect | null, inDocument=false): void {
    if (!effect) return;
    if (effect.evidence) callbacks.onEvidence?.(effect.evidence.id, effect.evidence.title, effect.evidence.note, inDocument);
    if (effect.cue) {
      const point = effect.cue === 'knock' || effect.cue === 'door' ? HOTEL_ROOMS['301'].door
        : effect.cue === 'key' ? { x: 7.8, z: 13.5 }
          : effect.cue === 'departure' ? state?.finished ? HOTEL_POINTS.peron : HOTEL_POINTS.announce
            : state?.ghost ?? senses.player;
      callbacks.onCue?.(effect.cue, effect.cuePosition ?? { x: point.x, y: hotelGroundHeightAt(point) + 1.4, z: point.z });
    }
    if (effect.caught && effect.recovery) {
      callbacks.onCaught?.(effect.recovery, effect.sanityPenalty ?? 0);
      senses.player={...senses.player,...effect.recovery,y:groundHeightAt(effect.recovery)};
    }
  }
  function openPanel(panel: HotelPanel, message = '', room?: HotelRoom): void {
    if (!state) return;
    echoUI.close();shutterUI.close();
    ui.open(panel, message, room);
  }
  function near(point: HotelPoint, radius = 2.4): boolean {
    return Math.hypot(point.x - senses.player.x, point.z - senses.player.z) <= radius
      && Math.abs(hotelGroundHeightAt(point) - hotelGroundHeightAt(senses.player)) < .6;
  }
  function interact(action: HotelAction): HotelEffect {
    const reject = (message: string) => ({ ok: false, message });
    if (!state || !state.active || !senses.active && !ui.isOpen() && !echoUI.isOpen() && !shutterUI.isOpen()) return reject('Lanjutkan perjalanan penginapan untuk memakai benda ini.');
    if(action.kind==='transit'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      const panel=op==='rail'?'transitRail':op==='desk'?'transitDesk':op==='slip'?'transitSlip':null;
      processEffect(effect,!!panel||op==='file');
      if(effect.ok&&op==='gate')routeBeacon.finishDestination('h:transit/gate');
      if(effect.ok&&panel)openPanel(panel);
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);sync();return effect;
    }
    if(action.kind==='bottle'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      const panel=op==='winch'?'bottleWinch':op==='desk'?'bottleDesk':null;
      processEffect(effect,!!panel||op==='file');
      if(effect.ok&&op==='gate')routeBeacon.finishDestination('h:bottle/gate');
      if(effect.ok&&panel)openPanel(panel);
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);sync();return effect;
    }
    if(action.kind==='pias'){
      const op=action.action,oldHaunt=state.pias.hauntCount,effect=hotelAction(state,action,false,senses.player);
      const panel=op==='float'?'piasFloat':op==='drum'?'piasDrum':op==='archive'?'piasArchive':null;
      processEffect(effect,!!panel||op==='fileMoving');
      if(effect.ok&&panel)openPanel(panel);
      if(effect.ok&&op!=='refit'&&state.pias.hauntCount!==oldHaunt)ui.close();
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);sync();return effect;
    }
    if(action.kind==='dock'){
      const op=action.action,v=state.dock,priorApparition=v.apparition;
      const effect=hotelAction(state,action,false,senses.player);
      const panel=op==='signalLamp'?'dockSignalLamp':op==='signalBook'?'dockSignalBook':op==='hull'?'dockHull':op==='post'?'dockPost':op==='photo'?'dockPhoto':op==='log'?'dockLog':op==='desk'?'dockDesk':null;
      processEffect(effect,!!panel||op==='certify');
      if(effect.ok){
        if(op==='gate')routeBeacon.finishDestination('h:dock/entrance');
        if(op==='signalGate')routeBeacon.finishDestination('h:dock/signalGate');
        if(op==='board'||op==='land'||op==='tie'){
          const target={x:v.x,y:0,z:op==='land'?612.04:boatZ};
          const moved=callbacks.onTransport?.(target);if(moved)senses.player={...senses.player,...moved};
          if(op==='board')callbacks.onLook?.({x:v.x===357?367:355,z:610.3});
          if(op==='tie'&&priorApparition<0&&v.apparition===0){callbacks.onCue?.('knock',{x:366,y:0,z:610});effect.message='Perahu diam. Ada gerak di bawah papan timur.';}
        }
        if(panel)openPanel(panel);
        if(op==='shutter')ui.close();
        if(op==='signalWest'||op==='signalEast')callbacks.onLook?.({x:359.2,z:599.94});
      }
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);sync();return effect;
    }
    if(action.kind==='screen'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      const panel=op==='lever'?'screenLever':op==='samples'?'screenSamples':op==='rim'?'screenRim':op==='seam'?'screenSeam':op==='drawer'?'screenCard':op==='desk'?'screenDesk':null;
      processEffect(effect,!!panel||op==='certify');
      if(effect.ok&&op==='door')routeBeacon.finishDestination('h:screen/entrance');
      if(effect.ok&&op==='flip')callbacks.onLook?.({x:354.05,z:638.52});
      if(effect.ok&&panel)openPanel(panel);
      if(effect.ok&&['fromRoom','fromDrain','stop'].includes(op))ui.close();
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);sync();return effect;
    }
    if(action.kind==='gauge'){
      if(action.action==='desk'&&state.screen.reference&&!state.gauge.reported&&near({x:357.9,z:648.3})){openPanel('screenReference');return {ok:true,message:''};}
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      const panel=op==='coat'?'gaugeCard':op==='ruler'?'gaugeRuler':op==='desk'?'gaugeDesk':null;
      processEffect(effect,!!panel||op==='certify');
      if(effect.ok&&['pump','reset','drain'].includes(op)&&document.body.classList.contains('is-focus-mode')&&matchMedia('(pointer:coarse)').matches){gauge.pulse(state.gauge.level,state.gauge.peak);effect.message='';}
      if(effect.ok&&op==='gate')routeBeacon.finishDestination('h:gauge/entrance');
      if(effect.ok&&panel)openPanel(panel);
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);sync();return effect;
    }
    if(action.kind==='patrol'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      const panel=op==='hook'?'patrolHook':op==='desk'?'patrolDesk':op==='pocket'?'patrolArchive':null;
      processEffect(effect,!!panel||op==='certify');
      if(effect.ok){
        if(op==='door')routeBeacon.finishDestination('h:patrol/entrance');
        if(panel)openPanel(panel);
        if((op==='pump'||op==='loading')&&state.patrol.clock==='hand'&&state.patrol.opposite)offerWatch(lanternSpots[state.patrol.opposite]);
        if(op==='return'){ui.close();offerWatch(patrolStations.pocket);}
      }
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);sync();return effect;
    }
    if(action.kind==='keyroom'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      processEffect(effect,op==='slip'||op==='tray'||op==='inventory'||op==='certify');
      if(op==='door'&&effect.ok)routeBeacon.finishDestination('h:keyroom/entrance');
      const panel=op==='slip'?'keyFirst':op==='tray'?'keySecond':op==='inventory'?'keyInventory':op==='board'?'keyBoard':op==='desk'?'keyDesk':null;
      if(effect.ok&&panel)openPanel(panel);
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);
      sync();return effect;
    }
    if(action.kind==='workshop'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      processEffect(effect);
      if(op==='door'&&effect.ok)routeBeacon.finishDestination('h:workshop/entrance');
      const panel=op==='machine'?'workshopMachine':op==='lamp'?'workshopLamp':op==='drawer'?'workshopCard':op==='desk'?'workshopDesk':null;
      if(effect.ok&&panel)openPanel(panel);
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);sync();return effect;
    }
    if(action.kind==='queue'){
      const hadTicket=state.queue.ticket,offered=state.queue.offered,punched=state.queue.service===2.5;
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      processEffect(effect);
      if(op==='door'&&effect.ok)routeBeacon.finishDestination('h:queue/entrance');
      if(effect.ok&&op==='clip'&&offered&&!punched)callbacks.onAim?.({x:378.67,z:state.queue.keeperZ});
      const panel=(op==='ticket'&&hadTicket||op==='clip'&&punched)?'queueTicket':op==='book'?'queueBook':op==='desk'?'queueDesk':op==='board'?'queueBoard':null;
      if(effect.ok&&panel)openPanel(panel);
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);sync();return effect;
    }
    if(action.kind==='complaint'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      processEffect(effect);
      const panel=op===complaintStation(op)?complaintPanels[complaintStation(op)]:undefined;
      if(effect.ok&&panel)openPanel(panel);
      ui.setMessage(effect.ok&&(panel||effect.evidence)?'':effect.message);
      sync();return effect;
    }
    if(action.kind==='payroll'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      processEffect(effect);
      if(effect.ok&&op==='offer')ui.close();
      else if(effect.ok&&op===actionStation(op))openPanel(payPanels[actionStation(op)]);
      ui.setMessage(effect.ok&&op===actionStation(op)?'':effect.message);
      sync();return effect;
    }
    if(action.kind==='recording'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      processEffect(effect);
      if(effect.ok){
        if(op==='manifest')openPanel('recordingManifest');
        if(op==='deck')openPanel('recordingClips');
        if(op==='desk'||op==='report')openPanel('recordingDesk');
      }
      ui.setMessage(effect.ok&&(op==='manifest'||op==='deck'||op==='desk'||op==='report'||op==='label'||isRecordingStep(op))?'':effect.message);
      sync();return effect;
    }
    if(action.kind==='renovation'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      const panels:Partial<Record<RenovationAction,HotelPanel>>={
        note:'renovationNote',plans:'renovationPlans',observe:'renovationObserve',
        bayA:'renovationBayA',bayB:'renovationBayB',bayC:'renovationBayC',
        copy:'renovationDesk',ledger:'renovationDesk',report:'renovationDesk',
      };
      processEffect(effect);
      if(effect.ok&&panels[op])openPanel(panels[op]!);
      if(effect.ok&&op==='openBay')ui.close();
      const quiet=(planActions as readonly string[]).includes(op)&&op!=='align';
      ui.setMessage(effect.ok&&(!!panels[op]||quiet)?'':effect.message);
      sync();return effect;
    }
    if(action.kind==='film'){
      const op=action.action,effect=hotelAction(state,action,false,senses.player);
      processEffect(effect);
      if(effect.ok){
        if(op==='index')openPanel('filmIndex');
        if(op==='reader'||op==='look')callbacks.onLook?.({x:319+6*state.film.frame,z:611.7});
        if(op==='reader')openPanel('filmReader');
        if(op==='book'||op==='report')openPanel('filmDesk');
        if(op==='rack1'||op==='rack2'||op==='rack3')openPanel('filmSleeve');
        if(op==='return')ui.close();
      }
      ui.setMessage(effect.ok?'':effect.message);sync();return effect;
    }
    if(action.kind==='bureau'){
      const effect=hotelAction(state,action,false,senses.player);processEffect(effect);
      if(effect.ok && ['register','slip','compare','report'].includes(action.action))openPanel('bureauDesk',effect.message);
      ui.setMessage(effect.message);sync();return effect;
    }
    if(action.kind==='print'){
      const op=action.action;
      if(op!=='mark'&&!printer.can(action,ui.isOpen()))return reject(printer.reachReason(action,true)||'Dekati mesin atau meja percetakan pada lantai yang sama.');
      const effect=hotelAction(state,action,false,senses.player);if(effect.ok&&op==='briefing')state.focus='print';processEffect(effect);
      const panels:Partial<Record<typeof op,HotelPanel>>={instructions:'printInstructions',inspect:'printInspect',specimen:'printSpecimen',relief:'printRelief',blockInspect:'printRelief',inspectCard:'printCard',takeRegister:'printRegister',report:'printReport'};
      if(effect.ok&&panels[op])openPanel(panels[op]!,effect.message);ui.setMessage(effect.ok?'':effect.message);sync();return effect;
    }
    if(action.kind==='shred'){
      const op=action.action;
      if(op!=='mark'&&!shred.can(action,ui.isOpen())){const effect=reject(shred.reachReason(action,true)||'Dekati alat atau meja penyambung pada lantai yang sama.');recordShredResult(state.shred,effect);ui.setMessage(effect.message);sync();return effect;}
      const effect=hotelAction(state,action,false,senses.player);if(effect.ok&&op==='briefing')state.focus='shred';processEffect(effect);
      const panels:Partial<Record<typeof op,HotelPanel>>={instructions:'shredInstructions',inspect:'shredInspect',fragments:'shredFragments',fragmentInspect:'shredFragments',takePaper:'shredPaper',report:'shredReport'};
      if(effect.ok&&panels[op])openPanel(panels[op]!,effect.message);ui.setMessage(effect.ok?'':effect.message);sync();return effect;
    }
    if(action.kind==='loft'){
      const op=action.action;
      if(!['markMaintenance','markStructure'].includes(op)&&!op.startsWith('sketch')&&!loft.can(action,ui.isOpen()))return reject(loft.reachReason(action,true)||'Dekati pegangan, tangga atau kompartemen pada lantai yang sama.');
      const effect=hotelAction(state,action,false,senses.player);
      if(effect.ok&&op==='briefing')state.focus='loft';
      processEffect(effect);
      const panels:Partial<Record<typeof op,HotelPanel>>={instructions:'loftInstructions',maintenance:'loftMaintenance',underside:'loftStructure',upper:'loftUpper',inspect:'loftInspect',archive:'loftArchive',report:'loftReport'};
      if(effect.ok&&panels[op])openPanel(panels[op]!,effect.message);
      if(effect.ok&&['climbUp','climbDown','reverse'].includes(op))ui.close();
      ui.setMessage(effect.ok?'':effect.message);sync();return effect;
    }
    if(action.kind==='collar'){
      const op:string=action.action;
      if(!['markWork','markRepair'].includes(op)&&!collar.can(action,ui.isOpen()))return reject('Dekati pakaian, bilik ganti atau antrean Rumah Seragam.');
      const effect=hotelAction(state,action,false,senses.player);
      if(effect.ok&&op==='briefing')state.focus='collar';
      processEffect(effect);
      if(effect.ok&&op==='demo'&&!senses.reduced)callbacks.onAim?.(COLLAR_POINTS.demoAim);
      if(effect.ok&&op==='instructions')openPanel('collarInstructions',effect.message);
      if(effect.ok&&op==='work')openPanel('collarWork',effect.message);
      if(effect.ok&&op==='repair')openPanel('collarRepair',effect.message);
      if(effect.ok&&['inspectA','inspectB','inspectC'].includes(op))openPanel(('collarUniform'+op.slice(-1)) as HotelPanel,effect.message);
      if(effect.ok&&op==='receipt')openPanel('collarReceipt',effect.message);
      if(effect.ok&&op==='inspect')openPanel('collarInspect',effect.message);
      if(effect.ok&&op==='report')openPanel('collarReport',effect.message);
      ui.setMessage(effect.ok?'':effect.message);sync();return effect;
    }
    if(action.kind==='meal'){
      const op:string=action.action;
      if(!meal.can(action,ui.isOpen()))return reject('Dekati alat, bahan atau pegangan di Kantin Pagi.');
      const effect=hotelAction(state,action,false,senses.player);
      if(effect.ok&&op==='briefing')state.focus='meal';
      processEffect(effect);
      if(effect.ok&&op==='demo'&&!senses.reduced)callbacks.onAim?.(MEAL_POINTS.demoAim);
      if(effect.ok&&op==='instructions')openPanel('mealInstructions',effect.message);
      if(effect.ok&&op==='coupon')openPanel('mealCoupon',effect.message);
      if(effect.ok&&op==='kitchen')openPanel('mealKitchen',effect.message);
      if(effect.ok&&op==='inspect')openPanel('mealInspect',effect.message);
      if(effect.ok&&op==='note')openPanel('mealNote',effect.message);
      if(effect.ok&&op==='diagram')openPanel('mealWrapDiagram',effect.message);
      if(effect.ok&&op==='report')openPanel('mealReport',effect.message);
      if(effect.ok&&op==='serveOpen')ui.close();
      ui.setMessage(effect.ok?'':effect.message);sync();return effect;
    }
    if(action.kind==='witness'){
      const op:string=action.action;
      if(!['mark','markFact'].includes(action.action)&&!witness.can(action,ui.isOpen()))return reject('Dekati loket, bukti atau papan di Balai Kesaksian.');
      const effect=hotelAction(state,action,false,senses.player);
      if(effect.ok&&op==='briefing')state.focus='witness';
      processEffect(effect);
      if(effect.ok&&op==='demo'&&!senses.reduced)callbacks.onAim?.(WITNESS_POINTS.demoAim);
      if(effect.ok&&op==='instructions')openPanel('witnessInstructions',effect.message);
      if(effect.ok&&op==='inspect')openPanel('witnessInspect',effect.message);
      if(effect.ok&&op==='transcript')openPanel('witnessTranscript',effect.message);
      if(effect.ok&&['access','handover','photo'].includes(op))openPanel('witnessProofs',effect.message);
      if(effect.ok&&['interview','time','place','order','next','repeat','interrupt','presentAccess','presentHandover','presentPhoto','withdrawAccess','withdrawHandover','withdrawPhoto','challenge'].includes(op)&&(op==='interview'||!ui.isOpen()))openPanel('witnessInterview',effect.message);
      if(effect.ok&&['board','cardA','cardB','cardC','slot1','slot2','slot3','checkBoard'].includes(op)&&(op==='board'||!ui.isOpen()))openPanel('witnessBoard',effect.message);
      if(effect.ok&&op==='sign')ui.close();
      if(effect.ok&&op==='takeCopy')openPanel('witnessStatement',effect.message);
      if(effect.ok&&op==='report')openPanel('witnessReport',effect.message);
      ui.setMessage(effect.ok?'':effect.message);sync();return effect;
    }
    if(action.kind==='trail'){
      const op:string=action.action;
      if(action.action!=='mark'&&!trail.can(action.action))return reject('Dekati alat atau bukti di Rumah Cuci Sepatu.');
      const effect=hotelAction(state,action,false,senses.player);
      if(effect.ok&&op==='briefing')state.focus='trail';
      processEffect(effect);
      if(effect.ok&&op==='demo'&&!senses.reduced)callbacks.onAim?.(TRAIL_POINTS.demoAim);
      if(effect.ok&&op==='instructions')openPanel('trailInstructions',effect.message);
      if(effect.ok&&op==='inspect')openPanel('trailInspect',effect.message);
      if(effect.ok&&op==='soles')openPanel('trailSoles',effect.message);
      if(effect.ok&&op==='repair')openPanel('trailRepair',effect.message);
      if(effect.ok&&['shoeA','shoeB','shoeC'].includes(op))openPanel(op==='shoeA'?'trailShoeA':op==='shoeB'?'trailShoeB':'trailShoeC',effect.message);
      if(effect.ok&&op==='report')openPanel('trailReport',effect.message);
      ui.setMessage(effect.message);sync();return effect;
    }
    if(action.kind==='magnet'){
      const op:string=action.action;
      if(!magnet.can(action.action))return reject('Dekati sakelar, pin atau alat di Halaman Dinamo.');
      const effect=hotelAction(state,action,false,senses.player);
      if(effect.ok&&op==='briefing')state.focus='magnet';
      processEffect(effect);
      if(effect.ok&&op==='demo'&&!senses.reduced)callbacks.onAim?.(MAGNET_POINTS.demoAim);
      if(effect.ok&&op==='instructions')openPanel('magnetInstructions',effect.message);
      if(effect.ok&&op==='inspect')openPanel('magnetInspect',effect.message);
      if(effect.ok&&op==='plates')openPanel('magnetPlates',effect.message);
      if(effect.ok&&op==='report')openPanel('magnetReport',effect.message);
      ui.setMessage(effect.message);sync();return effect;
    }
    if(action.kind==='clock'){
      const op:string=action.action;
      if(!clock.can(action.action))return reject('Dekati kendali atau alat di Rumah Jam Gerbang.');
      const effect=hotelAction(state,action,false,senses.player);
      if(effect.ok&&op==='briefing')state.focus='clock';
      processEffect(effect);
      if(effect.ok&&op==='demo'&&!senses.reduced)callbacks.onAim?.(CLOCK_POINTS.demoAim);
      if(effect.ok&&op==='instructions')openPanel('clockInstructions',effect.message);
      if(effect.ok&&op==='inspect')openPanel('clockInspect',effect.message);
      if(effect.ok&&op==='gears')openPanel('clockGears',effect.message);
      if(effect.ok&&op==='report')openPanel('clockReport',effect.message);
      ui.setMessage(effect.message);sync();return effect;
    }
    if(action.kind==='turn'){
      const op:string=action.action;
      if(!turn.can(action.action))return reject('Dekati kendali, baki atau alat di Paviliun Gerbang.');
      const effect=hotelAction(state,action,false,senses.player);
      if(effect.ok&&op==='briefing')state.focus='turn';
      processEffect(effect);
      if(effect.ok&&op==='demo'&&!senses.reduced)callbacks.onAim?.(TURN_POINTS.demoAim);
      if(effect.ok&&op==='instructions')openPanel('turnInstructions',effect.message);
      if(effect.ok&&op==='inspect')openPanel('turnInspect',effect.message);
      if(effect.ok&&op==='report')openPanel('turnReport',effect.message);
      ui.setMessage(effect.message);sync();return effect;
    }
    if (action.kind === 'shade') {
      const v=state.shade,op=action.action;
      const fromNotes=ui.isOpen()&&((op==='ticket'&&v.ticketRead)||(op==='book'&&v.bookRead)||(op.startsWith('choose')&&v.ticketRead&&v.bookRead)||(/^note(Holes|Seal)[123]$/.test(op)&&v.seen[Number(op.slice(-1))-1]&&((op.startsWith('noteHoles')&&v.ticketRead)||(op.startsWith('noteSeal')&&v.bookRead))));
      if(!fromNotes&&!shade.can(op))return reject('Dekati alat atau bukti di Halaman Penjemputan.');
      const effect=hotelAction(state,action,false,fromNotes?undefined:senses.player);
      if(effect.ok&&op==='briefing')state.focus='shade';
      processEffect(effect);
      if(effect.ok&&op==='demo')callbacks.onAim?.(SHADE_POINTS.demoAim);
      if(effect.ok&&op==='ticket')openPanel('shadeTicket',effect.message);
      if(effect.ok&&op==='book')openPanel('shadeBook',effect.message);
      if(effect.ok&&op==='inspectA')openPanel('shadeCanopyA',effect.message);
      else if(effect.ok&&op==='inspectB')openPanel('shadeCanopyB',effect.message);
      else if(effect.ok&&op.startsWith('inspect'))openPanel('shadeCompare',effect.message);
      if(effect.ok&&op==='report')openPanel('shadeReport',effect.message);
      ui.setMessage(effect.message);sync();return effect;
    }
    if (action.kind === 'brake') {
      const v=state.brake;
      const reread=action.action==='book'&&v.bookRead || action.action==='trace'&&v.traceRead || action.action==='print'&&v.printRead;
      const infer=action.action.startsWith('identify')&&v.bookRead&&v.traceRead&&v.printRead;
      const fromNotes=ui.isOpen()&&(reread||infer);
      if (!fromNotes&&!brake.can(action.action)) return reject('Dekati alat atau bukti di Rumah Troli.');
      const effect=hotelAction(state,action,false,fromNotes?undefined:senses.player);
      if(effect.ok&&action.action==='briefing')state.focus='brake';
      processEffect(effect);
      if(effect.ok&&action.action==='demo')callbacks.onAim?.(BRAKE_POINTS.demoAim);
      if(effect.ok&&action.action==='inspect')openPanel('brakeInspect',effect.message);
      if(effect.ok&&action.action==='book')openPanel('brakeBook',effect.message);
      if(effect.ok&&action.action==='trace')openPanel('brakeTrace',effect.message);
      if(effect.ok&&action.action==='print')openPanel('brakePrint',effect.message);
      if(effect.ok&&action.action==='report')openPanel('brakeReport',effect.message);
      ui.setMessage(effect.message);sync();return effect;
    }
    if (action.kind === 'rope') {
      const fromNotes = action.action === 'original' && state.rope.originalRead && ui.isOpen();
      if (!fromNotes && !rope.can(action.action,ui.isRopeHookOpen())) return reject('Dekati alat atau meja kerja di Balai Muat Pagi.');
      const effect = hotelAction(state, action, false, fromNotes ? undefined : senses.player);
      if (effect.ok && action.action === 'briefing') state.focus = 'rope';
      processEffect(effect);
      if (effect.ok && action.action === 'demo') callbacks.onAim?.(ROPE_POINTS.demoAim);
      if(effect.ok&&action.action==='inspectHook1')openPanel('ropeHook1',effect.message);
      if(effect.ok&&action.action==='inspectHook2')openPanel('ropeHook2',effect.message);
      if (effect.ok && action.action === 'original') openPanel('ropeOriginal',effect.message);
      if (effect.ok && action.action === 'report') openPanel('ropeReport',effect.message);
      ui.setMessage(effect.message);
      sync();
      return effect;
    }
    if (action.kind === 'mail') {
      const infer = action.action.startsWith('address');
      const notes = action.action === 'envelope' && state.mail.envelopeRead || action.action === 'book' && state.mail.bookRead;
      const fromNotes = ui.isOpen() && (notes || infer && state.mail.envelopeRead && state.mail.bookRead);
      if (!fromNotes && !mail.can(infer ? 'book' : action.action)) return reject('Dekati benda pemeriksaan di kantor distribusi.');
      const effect = hotelAction(state, action, false, fromNotes ? undefined : senses.player);
      if (effect.ok && action.action === 'briefing') state.focus = 'mail';
      processEffect(effect);
      if (effect.ok && action.action === 'demo') callbacks.onAim?.(MAIL_POINTS.demoAim);
      if (effect.ok && ['envelope','book'].includes(action.action)) openPanel(action.action === 'envelope' ? 'mailEnvelope' : 'mailBook', effect.message);
      if (effect.ok && action.action === 'report') openPanel('mailReport', effect.message);
      ui.setMessage(effect.message);
      sync();
      return effect;
    }
    if (action.kind === 'water') {
      if (!water.can(action.action)) return reject('Dekati titik pemeriksaan di halaman drainase.');
      const effect = hotelAction(state, action, false, senses.player);
      if (effect.ok && action.action === 'briefing') state.focus = 'water';
      processEffect(effect);
      if (effect.ok && action.action === 'demo') callbacks.onAim?.(WATER_POINTS.demoAim);
      if (effect.ok && action.action === 'report') openPanel('waterReport', effect.message);
      ui.setMessage(effect.message);
      sync();
      return effect;
    }
    if(action.kind==='shutter'){
      if(!shutter.can(action.action,shutterUI.isOpen()))return reject('Dekati perkakas atau pintu yang sesuai dahulu.');
      const effect=hotelAction(state,action,false,senses.player);
      processEffect(effect);
      if(effect.ok&&action.action==='demo')callbacks.onAim?.({x:58.6,z:4});
      if(effect.ok&&action.action==='report')openPanel('shutterReport',effect.message);
      if(effect.ok&&action.action==='bench'){ui.close();echoUI.close();shutterUI.open('bench');}
      ui.setMessage(effect.message);shutterUI.setMessage(effect.message);sync();return effect;
    }
    if(action.kind==='echo'){
      if(!echo.can(action.action,echoUI.isOpen()))return reject('Dekati benda arsip yang sesuai atau gunakan perekam yang sudah dibawa.');
      const effect=hotelAction(state,action,false,{...senses.player,yaw:senses.player.yaw??camera.rotation.y});
      processEffect(effect);
      if(effect.ok&&action.action==='demo')callbacks.onAim?.({x:38,z:-11});
      if(effect.ok&&action.action==='console'){ui.close();shutterUI.close();echoUI.open('deck');}
      if(effect.ok&&action.action==='report'){echoUI.close();openPanel('echoReport',effect.message);}
      ui.setMessage(effect.message);if(['record','stop','play'].includes(action.action))echoUI.setRecorderMessage(effect.message);else echoUI.setMessage(effect.message);sync();return effect;
    }
    if(action.kind==='platform'){
      if(!platform.can(action.action))return reject('Dekati benda pemeriksaan peron terlebih dahulu.');
      const effect=hotelAction(state,action);
      processEffect(effect);
      if(effect.ok&&action.action==='demo')callbacks.onAim?.({x:40.5,z:6.4});
      if(effect.ok&&action.action==='report')openPanel('notes',effect.message);
      ui.setMessage(effect.message);sync();return effect;
    }
    if(action.kind==='vent'){
      if(!vent.can(action.action,ui.isProbeOpen()))return reject('Dekati tanda pemeriksaan atau benda itu dulu.');
      const effect=hotelAction(state,action,action.action==='inspect'&&vent.framedLatch());
      processEffect(effect);
      if(effect.ok&&action.action==='scope')openPanel('probe');
      if(effect.ok&&action.action==='note')openPanel('ventNote');
      if(effect.ok&&action.action==='demo')callbacks.onAim?.({x:28,z:44.3});
      ui.setMessage(effect.message);sync();return effect;
    }
    if(action.kind==='service'){
      if(!service.can(action))return reject('Dekati benda atau masuk sepenuhnya ke kabin terlebih dahulu.');
      const effect=hotelAction(state,action,service.watches());
      processEffect(effect);
      if(effect.ok&&action.action==='demo')service.aimMirror();
      if(effect.ok&&action.action==='ride')ui.close();
      ui.setMessage(effect.message);sync();return effect;
    }
    if (action.kind === 'observe_peek') return reject('Hadapi sosok melalui lubang intip sampai kamu sempat melihatnya.');
    const physicalPoint = action.kind === 'ledger' ? HOTEL_POINTS.ledger
      : action.kind === 'peek' ? HOTEL_POINTS.peek
        : action.kind === 'take_postcard' ? HOTEL_POINTS.postcard
          : action.kind === 'staff_latch' ? HOTEL_POINTS.staff
            : action.kind === 'take_list' ? HOTEL_POINTS.list
              : action.kind === 'announce' ? HOTEL_POINTS.announce
                : 'room' in action ? action.kind === 'inspect_window' ? HOTEL_ROOMS[action.room].window : HOTEL_ROOMS[action.room].door : null;
    if (physicalPoint && !near(physicalPoint)) return reject('Dekati benda yang sesuai sebelum melakukan tindakan ini.');
    if (action.kind === 'announce' && !state.ledger) {
      callbacks.onAim?.(HOTEL_POINTS.ledger);
      return reject('Buku tamu ada di ujung meja sebelah mikrofon. Dekati buku yang terbuka.');
    }
    const effect = hotelAction(state, action);
    processEffect(effect);
    sync();
    if (effect.ok) {
      if (action.kind === 'ledger') openPanel('ledger', effect.message);
      if (action.kind === 'take_postcard') openPanel('postcard', effect.message);
      if (action.kind === 'inspect_window') {
        callbacks.onAim?.({ x: 10, z: -48 });
        openPanel('window', effect.message, action.room);
      }
      if (action.kind === 'take_list') openPanel('list', effect.message);
      if (action.kind === 'peek') {
        ui.close(); observationTime = 0;
        callbacks.onAim?.(HOTEL_APPARITION);
      }
    }
    ui.setMessage(effect.message);
    return effect;
  }
  function dockWalkable(x:number,z:number){
    if(inTransit(x,z)&&z>640&&!state?.transit.entered)return false;
    if(bottleHeight({x,z})!==null&&z>=620&&!state?.transit.entered&&!state?.bottle.entered)return false;
    const rackAccess=(state?.transit.shortcut||state?.bottle.reference)&&x>=piasAreas.house.minX&&x<=piasAreas.house.maxX&&z>=piasAreas.house.minZ&&z<=piasAreas.house.maxZ;
    if(!rackAccess&&!state?.pias.entered&&inPias(x,z)&&dockHeight({x,z})===null)return false;
    if(state?.dock.aboard)return Math.abs(x-state.dock.x)<.35&&Math.abs(z-boatZ)<.32;
    if(x>=368.18&&x<=369.94&&z<621.7&&z>=603.2)return !!state?.dock.signal.entered;
    return !(z<611&&z>=607&&x>=354&&x<=369);
  }
  function isFree(point: HotelPoint, crouching=false): boolean {
    if(!dockWalkable(point.x,point.z))return false;
    if(loft.isClimbing())return loft.isFreeClimb(point);
    if (!isHotelWalkable(point.x, point.z, .38)||!loft.walkable(point.x,point.z,.38)||!shred.walkable(point.x,point.z)||!printer.walkable(point.x,point.z)) return false;
    const ground = groundHeightAt(point);
    return !colliders.some(collider => !collider.isEmpty() && collider.max.y > ground + .05 && collider.min.y < ground + (crouching?1.08:1.83)
      && point.x + .38 > collider.min.x && point.x - .38 < collider.max.x
      && point.z + .38 > collider.min.z && point.z - .38 < collider.max.z);
  }
  function sync(frameDt=0): void {
    if(pendingWatch&&Math.hypot(senses.player.x-pendingWatch.origin.x,senses.player.z-pendingWatch.origin.z)>5)pendingWatch=null;
    watchButton.hidden=!(pendingWatch&&state?.active&&senses.active&&!ui.isOpen());

    if(state)brakeObservation.update(state.brake,senses.player,!!(state.active&&senses.active),!!senses.reduced,senses.manualLook??0);
    else brakeObservation.cancel();
    routeBeacon.update(Boolean(state?.active && senses.active),state??undefined,senses.player);
    if (!state) {
      transit.sync(null,false,0,false);bottle.sync(null,false,false);pias.sync(null,false,false);dock.sync(null,false,false);screen.sync(null,false,0);gauge.sync(null,false,0);
      interactables.forEach(item => item.enabled = false);
      ghost.root.visible = guest.root.visible = shoeShadow.visible = returnedKey.visible = false;
      vent.sync(null,senses.player,false);
      platform.sync(null,senses.player,false);
      echo.sync(null,senses.player,false);
      signs.sync(false);patrol.sync(null,false);keyroom.sync(null,false,0);workshop.sync(null,false);queue.sync(null,false);complaint.sync(null,false);payroll.sync(null,false);recording.sync(null,false);renovation.sync(null,false);syncFilm(null,false);syncBureau(null,false);
      printer.sync(null,senses.player,false);
      shred.sync(null,senses.player,false);
      loft.sync(null,senses.player,false);
      collar.sync(null, senses.player, false);
      meal.sync(null, senses.player, false);
      witness.sync(null, senses.player, false);
      trail.sync(null, senses.player, false);
      magnet.sync(null, senses.player, false);
      clock.sync(null, senses.player, false);
      turn.sync(null, senses.player, false);
      shade.sync(null, senses.player, false);
      brake.sync(null, senses.player, false);
      rope.sync(null, senses.player, false);
      mail.sync(null, senses.player, false);
      water.sync(null, senses.player, false);
      echoUI.reset();shutterUI.reset();shutter.sync(null,senses.player,false);
      service.sync(null,senses.player,false);
      ui.reset();
      return;
    }
    const current = state;
    const active = state.active && senses.active;
    returnToPlatform.label = state.returnTo === 'terminal' ? 'Gang · Kembali ke Peron Terminal' : 'Gang · Naik Bus Terakhir';
    for (const item of interactables) item.enabled = active;
    transit.sync(state,nearRegion('transit'),frameDt,!!senses.reduced);
    bottle.sync(state,nearRegion('bottle'),!!senses.reduced);
    pias.sync(state,nearRegion('pias'),!!senses.reduced);
    dock.sync(state,nearRegion('dock'),active&&!ui.isOpen());
    screen.sync(state,nearRegion('screen'),active?frameDt:0);
    gauge.sync(state,nearRegion('gauge'),active?frameDt:0);
    microphoneTarget.label = state.ledger ? 'Pengeras Suara · Panggil Jemputan' : 'Resepsionis · Cari buku tamu';
    microphoneTarget.enabled = active && (state.ledger || !near(HOTEL_POINTS.ledger, ledgerTarget.radius));
    for (const room of ['301', '302', '303'] as const) {
      const door = doors[room];
      const open = state.roomOpen[room] || room === '301' && state.knock.phase === 'crossing';
      door.root.rotation.y = open ? Math.PI / 2 : 0;
      const point = HOTEL_ROOMS[room].door;
      if (open) door.collider.set(new THREE.Vector3(point.x - 1.09, HOTEL_UPPER_HEIGHT, point.z - 2), new THREE.Vector3(point.x - .91, HOTEL_UPPER_HEIGHT + 3, point.z));
      else door.collider.set(new THREE.Vector3(point.x - 1, HOTEL_UPPER_HEIGHT, point.z - .09), new THREE.Vector3(point.x + 1, HOTEL_UPPER_HEIGHT + 3, point.z + .09));
      const lastKnock = [.6, 2, 3.4][Math.max(0, state.knock.count - 1)];
      const sinceKnock = state.knock.elapsed - lastKnock;
      const knockPulse = state.knock.count > 0 && sinceKnock >= 0 && sinceKnock < .4 ? Math.sin(sinceKnock / .4 * Math.PI) : 0;
      door.handle.rotation.z = room === '301' && state.knock.phase === 'knocking' ? -knockPulse * .75 : 0;
    }
    staffDoor.visible = !state.staffOpen;
    if (state.staffOpen) staffCollider.makeEmpty();
    else staffCollider.set(new THREE.Vector3(21.9, HOTEL_UPPER_HEIGHT, -14), new THREE.Vector3(22.1, HOTEL_UPPER_HEIGHT + 3, -10));
    postcardPaper.visible = !state.postcard;
    guestListPaper.visible = !state.list;
    returnedKey.visible = state.keyReturned;
    ghost.root.visible = state.peeked && !state.announced;
    const ghostMoveX = state.ghost.x - ghost.root.position.x;
    const ghostMoveZ = state.ghost.z - ghost.root.position.z;
    if (state.knock.phase === 'apparition' || state.knock.phase === 'knocking') ghost.root.rotation.y = 0;
    else if (state.knock.phase === 'crossing' && Math.hypot(ghostMoveX, ghostMoveZ) > .001) ghost.root.rotation.y = Math.atan2(ghostMoveX, ghostMoveZ);
    ghost.root.position.set(state.ghost.x, HOTEL_UPPER_HEIGHT, state.ghost.z);
    ghost.arms.forEach(arm => arm.rotation.x = current.knock.phase === 'apparition' ? -.1 : .2);
    shoeShadow.visible = state.knock.phase === 'apparition';
    const guestPoint = hotelPathPoint(HOTEL_DEPARTURE_PATH, state.departureDistance);
    guest.root.visible = state.announced;
    guest.root.position.set(guestPoint.x, hotelGroundHeightAt(guestPoint), guestPoint.z);
    const nextPoint = hotelPathPoint(HOTEL_DEPARTURE_PATH, state.departureDistance + .15);
    guest.root.rotation.y = Math.atan2(nextPoint.x - guestPoint.x, nextPoint.z - guestPoint.z);
    guest.legs.forEach((leg, index) => leg.rotation.x = current.finished ? 0 : Math.sin(current.departureDistance * 5 + index * Math.PI) * .23);
    guest.arms.forEach(arm => {
      const returningKey = !current.keyReturned && current.departureDistance > HOTEL_KEY_RETURN_DISTANCE - 1;
      arm.rotation.x = returningKey ? -1.4 : .08;
      arm.position.y = returningKey ? 1.5 : 1.07;
      arm.position.z = returningKey ? .35 : 0;
    });
    const visualKey = [state.keyReturned, state.finished].join('|');
    if (visualKey !== lastVisualKey) {
      ledgerSign.draw(['BUKU TAMU', state.keyReturned ? 'BUDI · 307 · KELUAR 05.10' : 'BUDI · 307 · BELUM KELUAR']);
      lastVisualKey = visualKey;
    }
    service.sync(state,senses.player,active&&nearRegion('service'));
    vent.sync(state,senses.player,active&&nearRegion('vent'));
    platform.sync(state,senses.player,active&&nearRegion('platform'));
    echo.sync(state,senses.player,active);
    patrol.sync(state,active&&nearRegion('patrol'),!!senses.reduced);
    keyroom.sync(state,active&&nearRegion('keyroom'),senses.player.z,!!senses.reduced);
    workshop.sync(state,active&&nearRegion('workshop'),!!senses.reduced,flashlight.visible?{origin:camera.position,direction}:undefined);
    queue.sync(state,active&&nearRegion('queue'));
    signs.sync(active&&(nearRegion('dock')||nearRegion('screen')||nearRegion('gauge')||nearRegion('queue')||nearRegion('workshop')||nearRegion('keyroom')||nearRegion('patrol')));
    complaint.sync(state,active&&nearRegion('complaint'));
    payroll.sync(state,active&&nearRegion('payroll'));
    recording.sync(state,active&&nearRegion('recording'));
    renovation.sync(state,active&&nearRegion('renovation'));
    syncFilm(state,nearRegion('film'));
    syncBureau(state,active&&nearRegion('bureau'),senses.player);
    printer.sync(state,senses.player,active&&nearRegion('print'));
    shred.sync(state,senses.player,active&&nearRegion('shred'));
    loft.sync(state,senses.player,active&&nearRegion('loft'));
    collar.sync(state,senses.player,active&&nearRegion('collar'));
    meal.sync(state,senses.player,active&&nearRegion('meal'));
    witness.sync(state,senses.player,active&&nearRegion('witness'));
    trail.sync(state,senses.player,active&&nearRegion('trail'));
    magnet.sync(state,senses.player,active&&nearRegion('magnet'));
    clock.sync(state,senses.player,active&&nearRegion('clock'));
    turn.sync(state,senses.player,active&&nearRegion('turn'));
    shade.sync(state,senses.player,active&&nearRegion('shade'));
    brake.sync(state,senses.player,active&&nearRegion('brake'));
    rope.sync(state,senses.player,active&&nearRegion('rope'));
    mail.sync(state,senses.player,active&&nearRegion('mail'));
    water.sync(state,senses.player,active&&nearRegion('water'));
    shutter.sync(state,senses.player,active&&nearRegion('shutter'));
    shutterUI.update({state,active,location:hotelLocation(senses.player)});
    echoUI.update({state,active,location:hotelLocation(senses.player),recorderVisible:!ui.isOpen()&&!shutterUI.isOpen()});
    ui.update({ state, active, player:senses.player, clearView: clearViewRemaining > 0, location: hotelLocation(senses.player), escortHint: vent.escortHint(), platformWatching: platform.isWatching(), echoWatching:echo.isWatching(), shutterWatching:shutter.isWatching() || water.isWatching() || mail.isWatching() || rope.isWatching() || brake.isWatching() || shade.isWatching() || turn.isWatching() || clock.isWatching() || magnet.isWatching() || trail.isWatching() || witness.isWatching() || meal.isWatching() || collar.isWatching() || loft.isWatching() || shred.isWatching() || printer.isWatching(), printCanReach:c=>printer.can(c,true),printReachReason:c=>printer.reachReason(c,true),shredCanReach:c=>shred.can(c,true),shredReachReason:c=>shred.reachReason(c,true),loftReachReason:c=>loft.reachReason(c,true), loftCanReach:c=>loft.can(c,true), magnetControlsReachable: active && magnet.can('inspect'), trailStatus:trail.statusText(), trailInspection:trail.inspectionText(), witnessCounterReachable:witness.can('interview',true), witnessBoardReachable:witness.can('board',true), collarBoothReachable:collar.can('wear',true), collarQueueReachable:collar.can('call',true), collarLabelReachable:collar.can('takeLabel',true), mealPrepReachable:meal.can('prep',true), mealWrapReachable:meal.can('wrap',true), mealServeReachable:meal.can('serveOpen',true), mealStockReachable:{rice:meal.can('supplyRice',true),tempe:meal.can('supplyTempe',true),egg:meal.can('supplyEgg',true)} });
  }
  // The walking collider fills the peephole. For photos, test the rendered opening
  // so that a visible face counts, and opaque walls, doors and signs still block it.
  function isGhostInPhotoFrame(): boolean {
    if (!state?.active || !senses.active || !ghost.root.visible) return false;
    scene.updateMatrixWorld(true);
    const objects = scene.children.filter(object => object.visible);
    const ray = new THREE.Raycaster();
    for (const height of [1.74, 1.1]) {
      const target = ghost.root.position.clone();
      target.y += height;
      const check = checkAnomalyPhotoFraming({ camera, target, colliders: [], hasAnomaly: true });
      if (!check.captured) continue;
      ray.set(camera.position, target.sub(camera.position).normalize());
      ray.far = check.distance + .2;
      const hit = ray.intersectObjects(objects, true)[0];
      if (hit?.object.parent === ghost.root) return true;
    }
    return false;
  }
  const archiveSubjects=[
    ['hotel_retour49',syncBureau.apparition,1.62],
    ['hotel_frame50',syncFilm.apparition,1.60],
    ['hotel_survey51',renovation.apparition,1.62],
    ['hotel_monitor52',recording.apparition,1.58],
    ['hotel_cash54',payroll.apparition,1.60],
    ['hotel_typist55',complaint.apparition,1.48],
    ['hotel_queue56',queue.apparition,1.55],
    ['hotel_operator57',workshop.apparition,.05],
    ['hotel_key58',keyroom.apparition,1.55],
    ['hotel_rain59',patrol.apparition,1.55],
    ['hotel_gauge60',gauge.apparition,0],
    ['hotel_net61',screen.apparition,.15],
    ['hotel_dock62',dock.apparition,1.55],
    ['hotel_light62',dock.signalApparition,1.5],
    ['hotel_pias63',pias.apparition,1.55],
    ['hotel_bottle64',bottle.apparition,0],
    ['hotel_transit65',transit.apparition,1.72],
  ] as const;
  function archiveApparition(){
    if(!state?.active||!senses.active)return null;
    for(const [id,actor,height] of archiveSubjects){
      if(!actor.visible||actor.parent&&!actor.parent.visible)continue;
      const target=actor.getWorldPosition(new THREE.Vector3());target.y+=height;
      if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,maxDistance:9,ndcMargin:.64}).captured)return id;
    }
    return null;
  }
  let gazeTime=0,lastWindow='';
  const sightVector=new THREE.Vector3();
  function facing(x:number,y:number,z:number,threshold:number){
    return sightVector.set(x,y,z).sub(camera.position).normalize().dot(direction)>threshold;
  }
  function updateSampleGaze(dt:number){
    if(!state)return;
    const p=camera.position,b=state.bottle,v=state.transit;
    const lookingLower=b.haunt==='waiting'&&p.z>=633.8&&p.z<636.1&&Math.hypot(p.x-bottleStations.lower.x,p.z-bottleStations.lower.z)<=2.2&&p.y<-.65&&facing(344.35,-2.06,633.1,.925);
    const lookingUpper=b.haunt==='rising'&&bottle.handAtUpperWindow()&&p.z>=627.8&&p.z<629.9&&Math.hypot(p.x-bottleStations.upper.x,p.z-bottleStations.upper.z)<=2.2&&p.y>.55&&facing(344.35,1.24,630.57,.925);
    const window=lookingLower?'lower':lookingUpper?'upper':'';
    gazeTime=window&&window===lastWindow?gazeTime+dt:0;lastWindow=window;
    if(window&&gazeTime>.45){gazeTime=0;callbacks.onAction({kind:'bottle',action:window});}
    if(v.ghost==='waiting'&&p.z>=642.9&&p.z<=646.1&&Math.abs(p.x-332.5)<.95&&facing(332.5,-1.65,646.37,.87)){
      v.ghost='visible';callbacks.onReadingChange?.();
    }else if(v.ghost==='visible'&&Math.abs(p.x-332.5)>1.30){
      v.ghost='after';callbacks.onReadingChange?.();
    }
  }
  function update(rawDt: number, _elapsed: number, next: HotelWorldSenses): void {
    senses = {...next,player:{...next.player,y:groundHeightAt(next.player)}};
    const inspecting = ui.isProbeOpen();
    const view = inspecting ? vent.probeCamera() : camera;
    flashlight.visible = inspecting || next.flashlight !== false;
    view.getWorldDirection(direction);
    if (inspecting) {
      flashlight.intensity = 8;
      flashlight.position.copy(view.position);
      flashlightTarget.position.copy(view.position).addScaledVector(direction, 12);
    } else {
      // Hand-held sway and flicker only affect the light; `direction` stays the true view for beam checks.
      flashlight.intensity = 46 * flashlightRig.intensityScale;
      flashlightRig.aim(view, flashlight.position, rigAim);
      flashlightTarget.position.copy(flashlight.position).addScaledVector(rigAim, 12);
    }
    if (!state) { sync(); return; }
    const dt = Math.max(0, Math.min(.1, rawDt));
    if (next.active) clearViewRemaining = Math.max(0, clearViewRemaining - dt);
    if((next.active||echoUI.isOpen())&&dt>0&&nearRegion('echo')){
      const recording=state.echo.trace.mode==='recording';
      const effect=echo.tick(state,dt,{...senses.player,yaw:senses.player.yaw??camera.rotation.y},{tapeOnly:!next.active});
      if(effect){if(effect.message)state.lastAction=effect.message;processEffect(effect);if(effect.message){if(recording)echoUI.setRecorderMessage(effect.message);else callbacks.onWarning?.(effect.message);}}
    }
    if(next.active&&!ui.isOpen()&&dt>0)updateSampleGaze(dt);else {gazeTime=0;lastWindow='';}
    if(next.active && dt>0) {
      updatePierRoute();
      if(state.dock.entered){
        const v=state.dock,x=v.x,t=v.apparition,motion=v.motion;
        dockTick(v,dt);
        if(v.aboard&&x!==v.x){const moved=callbacks.onCarry?.({x:v.x-x,z:0});if(moved)senses.player={...senses.player,...moved};}
        if(t>=0&&t<1&&v.apparition>=1)callbacks.onCue?.('knock',{x:367.35,y:0,z:610.79});
        if(motion!==v.motion||t<4&&v.apparition===4)callbacks.onReadingChange?.();
      }
      if(nearRegion('screen')&&tickScreen(state.screen,dt,senses.player))callbacks.onReadingChange?.();
      if(state.gauge.offered&&!state.gauge.coatSeen&&senses.player.z>=662.15){
        const dx=355.5-camera.position.x,dy=-.98-camera.position.y,dz=662.12-camera.position.z,length=Math.hypot(dx,dy,dz);
        if(length<4.85&&(dx*direction.x+dy*direction.y+dz*direction.z)>length*.72){state.gauge.coatSeen=true;callbacks.onReadingChange?.();}
      }
      if(nearRegion('patrol'))patrol.tick(state,dt);
      if(nearRegion('keyroom'))keyroom.tick(state,dt);
      if(nearRegion('workshop'))workshop.tick(state,dt);
      queue.tick(state,dt,senses.player);
      complaint.tick(state,dt,senses.player);
      const cash=payroll.tick(state,dt,senses.player);
      if(cash){processEffect(cash);callbacks.onWarning?.(cash.message);}
      const watch=recording.tick(state,dt,senses.player);
      if(watch){processEffect(watch);callbacks.onWarning?.(watch.message);}
      const survey=renovation.tick(state,dt,senses.player);
      if(survey){
        processEffect(survey);
        if(survey.message)callbacks.onWarning?.(survey.message);
      }
      const delivery=tickBureau(state.bureau,dt);
      if(delivery){state.lastAction=delivery.message;processEffect(delivery);callbacks.onWarning?.(delivery.message);}
      const printEffect=nearRegion('print')?printer.tick(state,dt,senses.player):null;
      if(printEffect){if(printEffect.message)state.lastAction=printEffect.message.slice(0,500);processEffect(printEffect);if(printEffect.message)callbacks.onWarning?.(printEffect.message);}
      const shredEffect=nearRegion('shred')?shred.tick(state,dt,senses.player):null;
      if(shredEffect){if(shredEffect.message)state.lastAction=shredEffect.message.slice(0,500);processEffect(shredEffect);if(shredEffect.message)callbacks.onWarning?.(shredEffect.message);}

      const loftEffect=nearRegion('loft')?loft.tick(state,dt,senses.player):null;
      if(loftEffect){if(loftEffect.message)state.lastAction=loftEffect.message.slice(0,500);processEffect(loftEffect);if(loftEffect.message)callbacks.onWarning?.(loftEffect.message);}

      if (!arrivalBellHeard && !state.water.briefed && (state.water.started || state.shutter.dawn)
          && Math.hypot(senses.player.x - WATER_POINTS.entry.x, senses.player.z - WATER_POINTS.entry.z) < 6) {
        arrivalBellHeard = true;
        callbacks.onCue?.('bell', {...WATER_POINTS.bell, y: 1.4});
      }
      const collarEffect=nearRegion('collar')?collar.tick(state,dt,senses.player):null;
      if(collarEffect){
        if(collarEffect.message)state.lastAction=collarEffect.message.slice(0,500);
        processEffect(collarEffect);
        if(collarEffect.message)callbacks.onWarning?.(collarEffect.message);
      }
      const mealEffect=nearRegion('meal')?meal.tick(state,dt,senses.player):null;
      if(mealEffect){
        if(mealEffect.message)state.lastAction=mealEffect.message.slice(0,500);
        processEffect(mealEffect);
        if(mealEffect.message)callbacks.onWarning?.(mealEffect.message);
      }
      const witnessEffect=nearRegion('witness')?witness.tick(state,dt,senses.player):null;
      if(witnessEffect){
        if(witnessEffect.message)state.lastAction=witnessEffect.message.slice(0,500);
        processEffect(witnessEffect);
        if(witnessEffect.message)callbacks.onWarning?.(witnessEffect.message);
      }
      const trailEffect=nearRegion('trail')?trail.tick(state,dt,senses.player):null;
      if(trailEffect){
        if(trailEffect.message)state.lastAction=trailEffect.message.slice(0,500);
        processEffect(trailEffect);
        if(trailEffect.message)callbacks.onWarning?.(trailEffect.message);
      }
      const magnetEffect=nearRegion('magnet')?magnet.tick(state,dt,senses.player):null;
      if(magnetEffect){
        if(magnetEffect.message)state.lastAction=magnetEffect.message.slice(0,500);
        processEffect(magnetEffect);
        if(magnetEffect.message)callbacks.onWarning?.(magnetEffect.message);
      }
      const clockEffect=nearRegion('clock')?clock.tick(state,dt,senses.player):null;
      if(clockEffect){
        if(clockEffect.message)state.lastAction=clockEffect.message;
        processEffect(clockEffect);
        if(clockEffect.message)callbacks.onWarning?.(clockEffect.message);
      }
      const turnEffect=nearRegion('turn')?turn.tick(state,dt,senses.player):null;
      if(turnEffect){
        if(turnEffect.message)state.lastAction=turnEffect.message;
        processEffect(turnEffect);
        if(turnEffect.message)callbacks.onWarning?.(turnEffect.message);
      }
      const shadeEffect=nearRegion('shade')?shade.tick(state,dt,senses.player):null;
      if(shadeEffect){
        if(shadeEffect.message)state.lastAction=shadeEffect.message;
        processEffect(shadeEffect);
        if(shadeEffect.message)callbacks.onWarning?.(shadeEffect.message);
      }
      const brakeEffect=nearRegion('brake')?brake.tick(state,dt,senses.player):null;
      if(brakeEffect){
        if(brakeEffect.message)state.lastAction=brakeEffect.message;
        processEffect(brakeEffect);
        if(brakeEffect.message)callbacks.onWarning?.(brakeEffect.message);
      }
      const ropeEffect = nearRegion('rope')?rope.tick(state, dt, senses.player):null;
      if (ropeEffect) {
        if (ropeEffect.message) state.lastAction = ropeEffect.message;
        processEffect(ropeEffect);
        if (ropeEffect.message) callbacks.onWarning?.(ropeEffect.message);
      }
      const mailEffect = nearRegion('mail')?mail.tick(state, dt, senses.player):null;
      if (mailEffect) {
        if (mailEffect.message) state.lastAction = mailEffect.message;
        processEffect(mailEffect);
        if (mailEffect.message) callbacks.onWarning?.(mailEffect.message);
      }
      const waterEffect = nearRegion('water')?water.tick(state, dt, senses.player):null;
      if (waterEffect) {
        if (waterEffect.message) state.lastAction = waterEffect.message;
        processEffect(waterEffect);
        if (waterEffect.message) callbacks.onWarning?.(waterEffect.message);
      }
      const shutterEffect=nearRegion('shutter')?shutter.tick(state,dt,{...senses.player,crouching:next.crouching}):null;
      if(shutterEffect){if(shutterEffect.message)state.lastAction=shutterEffect.message;processEffect(shutterEffect);if(shutterEffect.message)callbacks.onWarning?.(shutterEffect.message);}
      const platformEffect=nearRegion('platform')?platform.tick(state,dt,senses.player):null;
      if(platformEffect){state.lastAction=platformEffect.message;processEffect(platformEffect);callbacks.onWarning?.(platformEffect.message);}
      const ventEffect = nearRegion('vent')?vent.tick(state, dt, senses.player):null;
      if (ventEffect) {
        state.lastAction = ventEffect.message;
        processEffect(ventEffect);
        callbacks.onWarning?.(ventEffect.message);
      }
      const serviceEffect=nearRegion('service')?service.tick(state,dt,senses.player):null;
      if(serviceEffect){processEffect(serviceEffect);callbacks.onWarning?.(serviceEffect.message);}
    }
    const effect = tickHotel(state, dt, { active: next.active&&nearHotelAreas(senses.player,{guest:{minX:-6,maxX:34,minZ:-22,maxZ:14}}), player: senses.player, safe: hotelIsSafe(senses.player), groundHeight: hotelGroundHeightAt(senses.player) });
    processEffect(effect);
    if (effect?.message) callbacks.onWarning?.(effect.message);
    if (next.active && state.knock.phase === 'apparition') {
      const ghostHead = new THREE.Vector3(state.ghost.x, HOTEL_UPPER_HEIGHT + 1.7, state.ghost.z);
      const toGhost = ghostHead.clone().sub(camera.position);
      const apertureFraction = (-10 - camera.position.z) / (ghostHead.z - camera.position.z);
      const apertureX = camera.position.x + toGhost.x * apertureFraction;
      const apertureY = camera.position.y + toGhost.y * apertureFraction;
      const throughAperture = apertureFraction > 0 && apertureFraction < 1
        && apertureX > 2.53 && apertureX < 3.47
        && apertureY > HOTEL_UPPER_HEIGHT + 1.43 && apertureY < HOTEL_UPPER_HEIGHT + 1.87;
      const observed = near(HOTEL_POINTS.peek, 1.6) && senses.player.z > -10
        && throughAperture && direction.dot(toGhost.normalize()) > .9;
      if (observed) clearViewRemaining = .45;
      observationTime = observed ? observationTime + dt : 0;
      if (observationTime >= 2) {
        const seen = hotelAction(state, { kind: 'observe_peek' });
        processEffect(seen); callbacks.onWarning?.(seen.message); observationTime = 0;
      }
    }
    if (next.active && state.knock.phase === 'crossing' && state.elapsed - lastStep > .65) {
      callbacks.onCue?.('step', { x: state.ghost.x, y: HOTEL_UPPER_HEIGHT + .2, z: state.ghost.z }); lastStep = state.elapsed;
    }
    sync(dt);
  }
  const close = () => {ui.close();echoUI.close();shutterUI.close();};
  sync();
  const renderBudget=new HotelRenderBudget(scene);
  return {
    scene, colliders, interactables, props, bounds: HOTEL_BOUNDS, recordingSpawn:RECORDING_ENTRY,renovationSpawn:RENOVATION_ENTRY,filmSpawn:FILM_ENTRY,bureauSpawn:BUREAU_ENTRY, printSpawn:PRINT_POINTS.entry, shredSpawn:SHRED_POINTS.entry, loftSpawn:LOFT_POINTS.entry, collarSpawn: COLLAR_POINTS.entry, mealSpawn: MEAL_POINTS.entry, witnessSpawn: WITNESS_POINTS.entry, trailSpawn: TRAIL_POINTS.entry, magnetSpawn: MAGNET_POINTS.entry, clockSpawn: CLOCK_POINTS.entry, turnSpawn: TURN_POINTS.entry, shadeSpawn: SHADE_POINTS.entry, brakeSpawn: BRAKE_POINTS.entry, ropeSpawn: ROPE_POINTS.entry, mailSpawn: MAIL_POINTS.entry, waterSpawn: WATER_POINTS.entry,
    spawn: new THREE.Vector3(HOTEL_SPAWN.x, 1.65, HOTEL_SPAWN.z), spawnRotationY: HOTEL_SPAWN.yaw,
    walkable: (x:number,z:number,radius=0) => dockWalkable(x,z)&&isHotelWalkable(x,z,radius) && loft.walkable(x,z,radius) && shred.walkable(x,z) && printer.walkable(x,z)
      && Math.abs(groundHeightAt({x,z})-groundHeightAt(camera.position))<.48,
    prepareRender:(p:HotelPoint)=>renderBudget.update(p),setAreaMode:(enabled:boolean)=>{renderBudget.setEnabled(enabled);renderBudget.update(camera.position,performance.now(),true);},getRenderStats:()=>renderBudget.getStats(),
    groundHeightAt, isFree, isClimbing:loft.isClimbing,
    setState: (next: HotelState) => { pendingWatch=null;state = next; payroll.reset();recording.reset();renovation.reset();arrivalBellHeard = false; routeBeacon.clear(); brakeObservation.cancel(); observationTime = 0; clearViewRemaining = 0; lastVisualKey = ''; lastStep = 0; sync(); },
    update, interact, close,
    isOpen: () => ui.isOpen() || echoUI.isOpen() || shutterUI.isOpen(),
    getUI: () => ui,
    setSelectedInteractable:(id:string|null)=>trail.setSelectedTarget(id),
    openNotes: () => {echoUI.close();shutterUI.close();ui.open('notes');},
    getCurrentLocation: () => hotelLocation({...camera.position,y:groundHeightAt(camera.position)}),
    isGhostInPhotoFrame,
    getCurrentFloor,
    getRenderCamera:()=>ui.isProbeOpen()?vent.probeCamera():camera,
    setBatterySaver:(enabled:boolean)=>service.setBatterySaver(enabled),
    getPhotoSubject:()=>archiveApparition()??(printer.ghostPhoto()?'hotel_print47':shred.ghostPhoto()?'hotel_shred46':loft.ghostPhoto()?'hotel_loft45':collar.ghostPhoto()?'hotel_collar44':meal.ghostPhoto()?'hotel_meal43':witness.ghostPhoto()?'hotel_witness42':trail.ghostPhoto()?'hotel_trail41':magnet.ghostPhoto()?'hotel_magnet40':clock.ghostPhoto()?'hotel_clock39':turn.ghostPhoto()?'hotel_turn38':shade.ghostPhoto()?'hotel_shade37':brake.ghostPhoto()?'hotel_brake36':rope.ghostPhoto()?'hotel_rope35':mail.ghostPhoto()?'hotel_mail34':water.ghostPhoto()?'hotel_water33':shutter.ghostPhoto()?'hotel_shutter32':echo.ghostPhoto()?'hotel_echo31':platform.ghostPhoto()?'hotel_platform30':vent.ghostPhoto()?'hotel_vent29':service.watches(true)?'hotel_mirror28':isGhostInPhotoFrame()?'hotel_guest27':null),
    setQuality: (quality: GraphicsQuality) => { flashlight.castShadow = quality === 'high'; flashlight.map = quality === 'high' ? getFlashlightCookie() : null; },
    reset: () => { pendingWatch=null;close(); routeBeacon.clear(); brakeObservation.cancel(); state = null; senses.active = false; observationTime = 0; clearViewRemaining = 0; sync(); },
  };
}
