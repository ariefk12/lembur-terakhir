import {perPotteryRoom,potteryDoors} from './pottery-layout';
import {perSignRoom,signDoors} from './sign-layout';
import {perLibraryRoom,libraryDoors} from './library-layout';
import {perIceRoom,iceDoors} from './ice-layout';
import {perFairRoom,fairDoors} from './fair-layout';
import {perKiteRoom,kiteDoors} from './kite-layout';
import {perAuctionRoom,auctionDoors} from './auction-layout';
import {perBatikRoom,batikDoors} from './batik-layout';
import {perPlanetRoom,planetDoors} from './planet-layout';
import {perFlatsRoom,flatsDoors} from './flats-layout';
import {perRallyRoom,rallyDoors} from './rally-layout';
import {perDayRoom,dayDoors} from './daycare-layout';
import {perExhibitRoom,exhibitDoors} from './exhibit-layout';
import {perTrainingRoom,trainingDoors} from './training-layout';
import type { RoomId } from './rooms';

export type HorrorEventKind = 'draft' | 'settle' | 'phone' | 'flicker' | 'whisper' | 'silhouette';
export interface HorrorEvent {
  id: string; kind: HorrorEventKind; room: RoomId;
  position: { x: number; y: number; z: number }; duration: number; strength: number;
  caption: string;
}
export interface HorrorContext {
  player: { x: number; z: number }; room: RoomId; playing: boolean;
  normalFloor: boolean; threatActive?: boolean; bossActive?: boolean; blackout?: boolean;
}
export interface HorrorDirectorSnapshot {
  version: 1; seed: string; floor: number; elapsed: number; nextBeatSec: number;
  index: number; lastKind: HorrorEventKind | null;
}
/** These are ordinary building fixtures, present on normal and anomalous floors alike. */
export const HORROR_ANCHORS: Record<RoomId, { x: number; y: number; z: number }> = {
  aula_lobby25:{x:-24,y:2.7,z:40},aula25:{x:-33,y:3,z:37.5},aula_stage25:{x:-45,y:3,z:37},aula_back25:{x:-46,y:3,z:45},aula_booth25:{x:-24,y:3.5,z:31.5},
  ...perPotteryRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perSignRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perLibraryRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perIceRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perFairRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perKiteRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perAuctionRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perBatikRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perPlanetRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perFlatsRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perRallyRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perDayRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perExhibitRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  ...perTrainingRoom(({bounds:b})=>({x:b.minX+2,y:2.8,z:b.minZ+2})),
  veranda71:{x:-13,y:2.9,z:3},cistern71:{x:-20,y:3,z:1},beds71:{x:-20,y:2.9,z:7},arbor71:{x:-27,y:3,z:5},herbarium71:{x:-34,y:2.9,z:5},
  foyer70:{x:-12,y:2.8,z:25},gallery70:{x:-20,y:2.8,z:25},foley70:{x:-26,y:2.8,z:25},projection70:{x:-34,y:2.8,z:25},
  wardrobe69:{x:-15,y:2.8,z:-17},press69:{x:-23.4,y:2.8,z:-13.6},claim69:{x:-27,y:2.5,z:-4.9},
  personnel68:{x:27.4,y:1.55,z:25.8},operator24:{x:27.6,y:1.5,z:17.6},cable_west24:{x:-25,y:1.5,z:11.7},cable_mid24:{x:10,y:1.5,z:11.7},cable_east24:{x:25,y:1.5,z:11.7},
  glass_bridge23:{x:-29,y:3,z:18.6},print_room23:{x:-44,y:3,z:23},darkroom23:{x:-57,y:3,z:20},print_service23:{x:-20,y:3,z:48.5},
 service_alley:{x:44,y:3,z:44},street_gate:{x:52,y:3,z:53},night_stop:{x:48,y:3,z:61},
  basement_hall:{x:49,y:3,z:16},basement_control:{x:43,y:3,z:25},basement_archive:{x:56,y:3,z:25},roof_cabin:{x:43,y:3,z:-11},rooftop:{x:57,y:3,z:-5},helipad:{x:43,y:3,z:1},
  office: { x: 3, y: 3.48, z: -7.8 }, east_hall: { x: 17.4, y: 3.48, z: -7.8 },
  server: { x: 16.2, y: 3.48, z: -3.7 }, archive: { x: 22.2, y: 3.48, z: -3.8 },
  vault: { x: 21, y: 3.48, z: 1.8 }, link: { x: 21, y: 3.48, z: -10.5 },
  north_hall: { x: 17, y: 3.48, z: -13.6 }, hrd: { x: 12.7, y: 3.48, z: -16.5 },
  director: { x: 18.1, y: 3.48, z: -17.5 }, creative: { x: 23.5, y: 3.48, z: -16.5 },
  meeting: { x: 29, y: 3.48, z: -16.6 }, pantry: { x: 25.8, y: 3.48, z: -10.5 },
  lounge: { x: 29.8, y: 3.48, z: -9.1 },
  nw_link: { x: -8.45, y: 3.48, z: -10.8 }, west_hall: { x: -1.5, y: 3.48, z: -13.6 },
  mushola: { x: -7.15, y: 3.48, z: -17.5 }, clinic: { x: -2.25, y: 3.48, z: -17.5 },
  studio: { x: 2.65, y: 3.48, z: -17.5 }, storage: { x: 7.55, y: 3.48, z: -17.5 },
  genset: { x: 18.6, y: 3.48, z: 5.0 },
  south_link: {x:3.3,y:3,z:11.6}, service_link:{x:18.6,y:3,z:11.6},
  atrium:{x:2,y:3,z:21.6}, reception:{x:18.6,y:3,z:17.6}, canteen:{x:-15.6,y:3,z:18.6},
  guard_post:{x:18.6,y:3,z:25.6}, parking:{x:-5,y:3,z:37.6}, loading:{x:25,y:3,z:35.5},
};
export const HORROR_PHONE_POSITION = { x: 10.6, y: 1.5, z: -15.05 };

const ADJACENT_WHISPER_ROOMS: Record<RoomId, RoomId[]> = {
  aula_lobby25:['parking','aula25','aula_booth25'],aula25:['aula_lobby25','aula_stage25'],aula_stage25:['aula25','aula_back25'],aula_back25:['aula_stage25','print_service23'],aula_booth25:['aula_lobby25'],
  ...perPotteryRoom(r=>potteryDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perSignRoom(r=>signDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perLibraryRoom(r=>libraryDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perIceRoom(r=>iceDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perFairRoom(r=>fairDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perKiteRoom(r=>kiteDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perAuctionRoom(r=>auctionDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perBatikRoom(r=>batikDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perPlanetRoom(r=>planetDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perFlatsRoom(r=>flatsDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perRallyRoom(r=>rallyDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perDayRoom(r=>dayDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perExhibitRoom(r=>exhibitDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  ...perTrainingRoom(r=>trainingDoors.filter(d=>d.from===r.id||d.to===r.id).map(d=>d.to===r.id?d.from:d.to)),
  veranda71:['office','cistern71','beds71'],cistern71:['veranda71','arbor71'],beds71:['veranda71','arbor71'],arbor71:['cistern71','beds71','herbarium71'],herbarium71:['arbor71'],
  foyer70:['atrium','gallery70'],gallery70:['foyer70','foley70','parking'],foley70:['gallery70','projection70'],projection70:['foley70'],
  wardrobe69:['west_hall','press69'],press69:['wardrobe69','claim69'],claim69:['press69'],
  personnel68:['operator24'],operator24:['reception','cable_east24','personnel68'],cable_west24:['print_room23','south_link'],cable_mid24:['south_link','service_link'],cable_east24:['operator24','service_link'],
  glass_bridge23:['canteen','print_room23'],print_room23:['glass_bridge23','darkroom23','cable_west24'],darkroom23:['print_room23','print_service23'],print_service23:['darkroom23','loading'],
 service_alley:['street_gate'],street_gate:['service_alley','night_stop'],night_stop:['street_gate'],
  basement_hall:['basement_control','basement_archive'],basement_control:['basement_hall'],basement_archive:['basement_hall'],roof_cabin:['rooftop'],rooftop:['roof_cabin','helipad'],helipad:['rooftop'],
  office: ['veranda71','east_hall', 'nw_link', 'office'],
  east_hall: ['server', 'archive', 'link'],
  server: ['east_hall', 'archive', 'genset'],
  archive: ['east_hall', 'vault', 'server'],
  vault: ['archive'],
  link: ['east_hall', 'north_hall'],
  north_hall: ['hrd', 'director', 'creative', 'meeting', 'pantry', 'lounge', 'west_hall'],
  hrd: ['north_hall', 'director'],
  director: ['north_hall', 'hrd', 'creative'],
  creative: ['north_hall', 'director', 'meeting'],
  meeting: ['north_hall', 'creative'],
  pantry: ['north_hall', 'lounge'],
  lounge: ['north_hall', 'pantry'],
  nw_link: ['office', 'west_hall'],
  west_hall: ['nw_link', 'wardrobe69', 'north_hall', 'mushola', 'clinic', 'studio', 'storage'],
  mushola: ['west_hall', 'clinic'],
  clinic: ['west_hall', 'mushola', 'studio'],
  studio: ['west_hall', 'clinic', 'storage'],
  storage: ['west_hall', 'studio', 'hrd'],
  genset: ['server','service_link'], south_link:['office','atrium','cable_west24','cable_mid24'], service_link:['genset','reception','cable_mid24','cable_east24'],
  atrium:['foyer70','south_link','reception','canteen','guard_post','parking'], reception:['atrium','service_link','operator24'],
  canteen:['atrium'], guard_post:['atrium','loading'], parking:['gallery70','atrium','loading'], loading:['parking','guard_post'],
};

const SILHOUETTE_PEEK_SPOTS: Record<RoomId, Array<{ x: number; z: number }>> = {
  aula_lobby25:[{x:-26,z:37.5}],aula25:[{x:-33,z:37.5}],aula_stage25:[{x:-48,z:37}],aula_back25:[{x:-46,z:45}],aula_booth25:[{x:-25,z:31.5}],
  ...perPotteryRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perSignRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perLibraryRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perIceRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perFairRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perKiteRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perAuctionRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perBatikRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perPlanetRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perFlatsRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perRallyRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perDayRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perExhibitRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  ...perTrainingRoom(({bounds:b})=>[{x:b.maxX-2,z:b.maxZ-2}]),
  veranda71:[{x:-13,z:7}],cistern71:[{x:-20,z:1}],beds71:[{x:-19,z:6}],arbor71:[{x:-27,z:7}],herbarium71:[{x:-34,z:2}],
  foyer70:[{x:-13,z:25}],gallery70:[{x:-19,z:25}],foley70:[{x:-26,z:25}],projection70:[{x:-34,z:27}],
  wardrobe69:[{x:-16,z:-17.5}],press69:[{x:-26,z:-17.5}],claim69:[{x:-27,z:-5}],
  personnel68:[{x:26.5,z:22.5}],operator24:[{x:24.2,z:17.6}],cable_west24:[{x:-48,z:12.8}],cable_mid24:[{x:10,z:11.7}],cable_east24:[{x:26,z:11.7}],
  glass_bridge23:[{x:-35,z:18.6}],print_room23:[{x:-50,z:18.6}],darkroom23:[{x:-59,z:27}],print_service23:[{x:-30,z:48.5}],
 service_alley:[{x:50,z:47}],street_gate:[{x:52,z:55}],night_stop:[{x:59,z:62}],
  basement_hall:[{x:43.8,z:17.7}],basement_control:[{x:43.8,z:20}],basement_archive:[{x:55.8,z:20}],roof_cabin:[{x:47,z:-10.5}],rooftop:[{x:50,z:0}],helipad:[{x:46,z:0}],
  office: [{ x: 8.95, z: -6.5 }, { x: 4.5, z: -4.6 }],
  east_hall: [{ x: 13.85, z: -6.5 }, { x: 21.0, z: -8.55 }],
  server: [{ x: 16.0, z: -4.85 }],
  archive: [{ x: 21.0, z: -4.85 }],
  vault: [{ x: 21.0, z: 0.25 }],
  link: [{ x: 21.0, z: -11.65 }],
  north_hall: [{ x: 18.1, z: -14.85 }, { x: 25.8, z: -12.35 }],
  hrd: [{ x: 12.7, z: -15.55 }],
  director: [{ x: 18.1, z: -15.55 }],
  creative: [{ x: 23.5, z: -15.55 }],
  meeting: [{ x: 29.0, z: -15.55 }],
  pantry: [{ x: 25.8, z: -11.65 }],
  lounge: [{ x: 29.8, z: -11.65 }],
  nw_link: [{ x: -8.45, z: -10.8 }],
  west_hall: [{ x: -4.5, z: -13.6 }, { x: 4.5, z: -13.6 }],
  mushola: [{ x: -7.15, z: -16.0 }],
  clinic: [{ x: -2.25, z: -16.2 }],
  studio: [{ x: 2.65, z: -16.2 }],
  storage: [{ x: 7.55, z: -16.2 }],
  genset: [{ x: 16.2, z: 4.9 }],
  south_link:[{x:3.3,z:12.8}], service_link:[{x:18.6,z:12.8}], atrium:[{x:12.8,z:17.6}],
  reception:[{x:14.5,z:17.6}], canteen:[{x:-10.4,z:18.6}], guard_post:[{x:14.5,z:25.6}],
  parking:[{x:1,z:31}], loading:[{x:15,z:37.6}],
};

const CAPTION_POOL: Record<HorrorEventKind, string[]> = {
  draft: [
    'Hembusan dingin AC berdesir pelan dari kisi ventilasi plafon...',
    'Debu malam berputar sebentar di bawah saluran udara kantor...',
    'Angin lorong bertiup lirih membawa aroma kertas arsip dan kopi dingin...',
  ],
  settle: [
    'Pipa dan rangka besi gedung berderak pelan di keheningan tengah malam...',
    'Terdengar ketukan samar dari balik plafon yang kosong...',
    'Struktur gedung berbunyi pelan seolah seseorang baru saja menutup laci jauh...',
  ],
  phone: [
    'Telepon dinding lorong bergetar sebentar lalu kembali senyap...',
    'Gagang telepon internal berdering singkat tanpa ada nomor pemanggil...',
  ],
  flicker: [
    'Lampu lorong berkedip mengikuti detak jam...',
    'Neon plafon berdesis pucat beberapa kali sebelum kembali stabil...',
    'Percikan cahaya lampu kantor meredup sejenak lalu menyala lagi...',
  ],
  whisper: [
    'Dari lorong arsip terdengar ketikan keyboard padahal tak ada orang...',
    'Sayup-sayup terdengar bisikan soal tenggat revisi dari ruangan sebelah...',
    'Terdengar gumaman lembur lirih memantul dari balik sekat kantor...',
  ],
  silhouette: [
    'Siluet berdasi melintas sekilas di ambang pintu lalu menghilang.',
    'Bayangan sosok berjas sempat mengintip dari tepi koridor sebelum pudar.',
    'Sosok tinggi bersetelan gelap terlihat berdiri sebentar di celah pintu lalu lenyap.',
  ],
};

const VALID_KINDS: ReadonlyArray<HorrorEventKind | null> = [
  null, 'draft', 'settle', 'phone', 'flicker', 'whisper', 'silhouette',
];

const randomAt = (seed: string, floor: number, index: number, salt: string): number => {
  let hash = 2166136261;
  for (const char of `${seed}|building-beats-v15|${floor}|${index}|${salt}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  hash ^= hash >>> 16; hash = Math.imul(hash, 0x7feb352d); hash ^= hash >>> 15;
  return (hash >>> 0) / 4294967296;
};

/** A separate deterministic stream; no anomaly RNG, resources or decision evidence. */
export class HorrorDirector {
  private state!: HorrorDirectorSnapshot;
  constructor(seed = '', floor = 0) { this.reset(seed, floor); }
  reset(seed: string, floor: number): void {
    const cleanSeed = seed.slice(0, 128), cleanFloor = Math.max(0, Math.floor(floor));
    this.state = { version: 1, seed: cleanSeed, floor: cleanFloor, elapsed: 0,
      nextBeatSec: 20 + randomAt(cleanSeed, cleanFloor, 0, 'opening') * 10, index: 0, lastKind: null };
  }
  update(dt: number, context: HorrorContext): HorrorEvent | null {
    if (!Number.isFinite(dt) || dt <= 0 || !context.playing || context.bossActive) return null;
    const step = Math.min(.25, dt), state = this.state;
    state.elapsed += step;
    if (context.threatActive || context.blackout) {
      state.nextBeatSec = Math.max(state.nextBeatSec, state.elapsed + 12); return null;
    }
    if (state.elapsed < state.nextBeatSec || !HORROR_ANCHORS[context.room]) return null;

    const roll = randomAt(state.seed, state.floor, state.index, 'kind');
    const nearPhone = context.room === 'north_hall'
      && Math.hypot(context.player.x - HORROR_PHONE_POSITION.x, context.player.z - HORROR_PHONE_POSITION.z) < 7;

    let kind: HorrorEventKind;
    if (nearPhone && roll > 0.78 && state.lastKind !== 'phone') {
      kind = 'phone';
    } else {
      const candidates: HorrorEventKind[] = ['draft', 'settle', 'flicker', 'whisper', 'silhouette'];
      const filtered = candidates.filter((entry) => entry !== state.lastKind);
      kind = filtered[Math.floor(roll * filtered.length) % filtered.length];
    }

    let position = { ...HORROR_ANCHORS[context.room] };
    if (kind === 'phone') {
      position = { ...HORROR_PHONE_POSITION };
    } else if (kind === 'whisper') {
      const neighbors = ADJACENT_WHISPER_ROOMS[context.room];
      const pickIdx = Math.floor(randomAt(state.seed, state.floor, state.index, 'whisper-room') * neighbors.length);
      const targetRoom = neighbors[pickIdx] ?? context.room;
      const anchor = targetRoom === 'office' && context.room === 'office'
        ? { x: 7.4, y: 1.55, z: -6.5 }
        : HORROR_ANCHORS[targetRoom];
      position = { x: anchor.x, y: 1.55, z: anchor.z };
    } else if (kind === 'silhouette') {
      const spots = SILHOUETTE_PEEK_SPOTS[context.room];
      const pickIdx = Math.floor(randomAt(state.seed, state.floor, state.index, 'peek') * spots.length);
      const spot = spots[pickIdx] ?? { x: HORROR_ANCHORS[context.room].x, z: HORROR_ANCHORS[context.room].z };
      position = { x: spot.x, y: 1.45, z: spot.z };
    }

    const captions = CAPTION_POOL[kind];
    const captionIdx = Math.floor(randomAt(state.seed, state.floor, state.index, 'caption') * captions.length);
    const duration =
      kind === 'phone' ? 3.8
      : kind === 'draft' ? 5.5
      : kind === 'settle' ? 3.2
      : kind === 'flicker' ? 2.2
      : kind === 'whisper' ? 3.0
      : 1.42;

    const event: HorrorEvent = {
      id: `${state.floor}:${state.index}`,
      kind,
      room: context.room,
      position,
      duration,
      strength: .65 + randomAt(state.seed, state.floor, state.index, 'strength') * .3,
      caption: captions[captionIdx] ?? captions[0],
    };

    state.lastKind = kind; state.index++;
    state.nextBeatSec = state.elapsed + 35 + randomAt(state.seed, state.floor, state.index, 'gap') * 25;
    return event;
  }
  captureState(): HorrorDirectorSnapshot { return { ...this.state }; }
  restoreState(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const value = raw as HorrorDirectorSnapshot;
    if (value.version !== 1 || typeof value.seed !== 'string' || value.seed.length > 128
      || value.seed !== this.state.seed || value.floor !== this.state.floor
      || !Number.isInteger(value.floor) || value.floor < 0 || value.floor > 1e6
      || !Number.isFinite(value.elapsed) || value.elapsed < 0 || value.elapsed > 1e9
      || !Number.isFinite(value.nextBeatSec) || value.nextBeatSec < 0 || value.nextBeatSec > 1e9
      || !Number.isInteger(value.index) || value.index < 0 || value.index > 1e7
      || !VALID_KINDS.includes(value.lastKind)) return false;
    this.state = { ...value }; return true;
  }
}
