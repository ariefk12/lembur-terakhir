import {potteryRooms,potteryDoors,type PotteryRoom,type PotteryDoor} from './pottery-layout';
import {signRooms,signDoors,type SignRoom,type SignDoor} from './sign-layout';
import {libraryRooms,libraryDoors,type LibraryRoom,type LibraryDoor} from './library-layout';
import {iceRooms,iceDoors,type IceRoom,type IceDoor} from './ice-layout';
import {fairRooms,fairDoors,type FairRoom,type FairDoor} from './fair-layout';
import {kiteRooms,kiteDoors,type KiteRoom,type KiteDoor} from './kite-layout';
import {auctionRooms,auctionDoors,type AuctionRoom,type AuctionDoor} from './auction-layout';
import {batikRooms,batikDoors,type BatikRoom,type BatikDoor} from './batik-layout';
import {planetRooms,planetDoors,type PlanetRoom,type PlanetDoor} from './planet-layout';
import {flatsRooms,flatsDoors,type FlatsRoom,type FlatsDoor} from './flats-layout';
import {rallyRooms,rallyDoors,type RallyDoor,type RallyRoom} from './rally-layout';
import {dayRooms,dayDoors,type DayDoor,type DayRoom} from './daycare-layout';
import {exhibitRooms,exhibitDoors,type ExhibitRoom,type ExhibitDoor} from './exhibit-layout';
import {trainingRooms,trainingDoors,type TrainingRoom,type TrainingDoor} from './training-layout';
export const routeSignNames = {reception:'[R] Resepsionis Malam',guard_post:'[P] Pos Satpam',storage:'[G] Gudang ATK'} as const;
export type RoomId = PotteryRoom | SignRoom | LibraryRoom | IceRoom | FairRoom | KiteRoom | AuctionRoom | BatikRoom | PlanetRoom | FlatsRoom | RallyRoom | DayRoom | ExhibitRoom | TrainingRoom
  | 'office' | 'east_hall' | 'server' | 'archive' | 'vault' | 'link' | 'north_hall'
  | 'hrd' | 'director' | 'creative' | 'meeting' | 'pantry' | 'lounge'
  | 'nw_link' | 'west_hall' | 'mushola' | 'clinic' | 'studio' | 'storage' | 'genset'
  | 'south_link' | 'service_link' | 'atrium' | 'reception' | 'canteen' | 'guard_post' | 'parking' | 'loading'
  | 'basement_hall' | 'basement_control' | 'basement_archive' | 'roof_cabin' | 'rooftop' | 'helipad' | 'service_alley' | 'street_gate' | 'night_stop'
  | 'glass_bridge23' | 'print_room23' | 'darkroom23' | 'print_service23'
  | 'veranda71' | 'cistern71' | 'beds71' | 'arbor71' | 'herbarium71'
  | 'foyer70' | 'gallery70' | 'foley70' | 'projection70'
  | 'wardrobe69' | 'press69' | 'claim69'
  | 'personnel68' | 'operator24' | 'cable_west24' | 'cable_mid24' | 'cable_east24'
  | 'aula_lobby25' | 'aula25' | 'aula_stage25' | 'aula_back25' | 'aula_booth25';

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomDefinition {
  id: RoomId;
  name: string;
  kind: 'room' | 'corridor';
  bounds: RoomBounds;
  color: number;
}

export const ROOM_DEFINITIONS: RoomDefinition[] = [
  ...potteryRooms,
  ...signRooms,
  ...libraryRooms,
  ...iceRooms,
  ...fairRooms,
  ...kiteRooms,
  ...auctionRooms,
  ...batikRooms,
  ...planetRooms,
  ...flatsRooms,
  ...rallyRooms,
  ...dayRooms,
  ...exhibitRooms,
  ...trainingRooms,
  {id:'aula_booth25',name:'Aula · Bilik Lampu',kind:'room',bounds:{minX:-27,maxX:-21.6,minZ:29.6,maxZ:34},color:0xb5a786},
  {id:'aula_lobby25',name:'Aula · Loket Kursi G-13',kind:'room',bounds:{minX:-27,maxX:-21.6,minZ:34,maxZ:43},color:0xaa9274},
  {id:'aula25',name:'Aula Serbaguna · Kursi G-13',kind:'room',bounds:{minX:-40,maxX:-27,minZ:29.6,maxZ:43},color:0x948390},
  {id:'aula_stage25',name:'Aula · Panggung Putar',kind:'room',bounds:{minX:-50,maxX:-40,minZ:29.6,maxZ:43},color:0x9c8273},
  {id:'aula_back25',name:'Aula · Ruang Rias dan Belakang Panggung',kind:'room',bounds:{minX:-50,maxX:-27,minZ:43,maxZ:47},color:0xa8a486},
  {id:'veranda71',name:'Beranda Kaca',kind:'room',bounds:{minX:-16.6,maxX:-9.6,minZ:-4,maxZ:9.6},color:0xa4b69c},
  {id:'cistern71',name:'Rumah Tadah Hujan',kind:'room',bounds:{minX:-23.6,maxX:-16.6,minZ:-0.8,maxZ:4.2},color:0x86afb5},
  {id:'beds71',name:'Petak Persemaian',kind:'room',bounds:{minX:-23.6,maxX:-16.6,minZ:4.2,maxZ:9.6},color:0xad9575},
  {id:'arbor71',name:'Pergola Akar',kind:'room',bounds:{minX:-30.6,maxX:-23.6,minZ:-0.8,maxZ:9.6},color:0x809b73},
  {id:'herbarium71',name:'Herbarium Ningsih',kind:'room',bounds:{minX:-37.6,maxX:-30.6,minZ:-0.8,maxZ:9.6},color:0xa7a57b},
  {id:'foyer70',name:'Foyer Bioskop Pegawai',kind:'room',bounds:{minX:-16.4,maxX:-9.6,minZ:23.6,maxZ:29.6},color:0xb89972},
  {id:'gallery70',name:'Galeri Bayangan',kind:'room',bounds:{minX:-23,maxX:-16.4,minZ:23.6,maxZ:29.6},color:0xb48c9c},
  {id:'foley70',name:'Bilik Efek Suara',kind:'room',bounds:{minX:-29.4,maxX:-23,minZ:23.6,maxZ:29.6},color:0x839aa5},
  {id:'projection70',name:'Ruang Proyeksi',kind:'room',bounds:{minX:-36,maxX:-29.4,minZ:23.6,maxZ:29.6},color:0xa69682},
  {id:'wardrobe69',name:'Depo Seragam',kind:'room',bounds:{minX:-18.6,maxX:-9.6,minZ:-18.6,maxZ:-9},color:0xa1aaa0},
  {id:'press69',name:'Ruang Setrika Uap',kind:'room',bounds:{minX:-28,maxX:-18.6,minZ:-18.6,maxZ:-9},color:0xb88d70},
  {id:'claim69',name:'Loket Barang Temuan',kind:'room',bounds:{minX:-28,maxX:-18.6,minZ:-9,maxZ:-1},color:0x849eac},
  {id:'personnel68',name:'Studio Foto Personalia',kind:'room',bounds:{minX:23.4,maxX:31.8,minZ:21.6,maxZ:29.6},color:0xa79271},
  {id:'operator24',name:'Bilik Operator · Sambungan Terakhir',kind:'room',bounds:{minX:23.4,maxX:31.8,minZ:13.6,maxZ:21.6},color:0x809e9b},
  {id:'cable_west24',name:'Lorong Kabel · Percetakan',kind:'corridor',bounds:{minX:-52,maxX:2.2,minZ:10.2,maxZ:13.6},color:0x91a593},
  {id:'cable_mid24',name:'Lorong Kabel · Atrium',kind:'corridor',bounds:{minX:4.4,maxX:17.4,minZ:10.2,maxZ:13.6},color:0x91a593},
  {id:'cable_east24',name:'Lorong Kabel · Operator',kind:'corridor',bounds:{minX:19.8,maxX:31.8,minZ:10.2,maxZ:13.6},color:0x91a593},
  {id:'glass_bridge23',name:'Jembatan Kaca · Percetakan',kind:'corridor',bounds:{minX:-36,maxX:-21.6,minZ:17.1,maxZ:20.1},color:0x8db6bd},
  {id:'print_room23',name:'Percetakan Lama · Ruang Cetak',kind:'room',bounds:{minX:-52,maxX:-36,minZ:13.6,maxZ:29.6},color:0x9eaa95},
  {id:'darkroom23',name:'Kamar Gelap Laras',kind:'room',bounds:{minX:-62,maxX:-52,minZ:13.6,maxZ:29.6},color:0xb28b80},
  {id:'print_service23',name:'Selasar Balik · Loading Dock',kind:'corridor',bounds:{minX:-62,maxX:31.8,minZ:29.6,maxZ:50},color:0x8b9c8f},
  {id:'service_alley',name:'Gang Servis · Jalan Pulang',kind:'room',bounds:{minX:38,maxX:66,minZ:40,maxZ:51},color:0x86a49e},
  {id:'street_gate',name:'Gerbang Jalan Pulang',kind:'corridor',bounds:{minX:38,maxX:66,minZ:51,maxZ:56},color:0xb7a17e},
  {id:'night_stop',name:'Halte Jam Nol',kind:'room',bounds:{minX:38,maxX:66,minZ:56,maxZ:67},color:0x8da6c1},
  { id: 'office', name: 'Kantor Utama', kind: 'room', bounds: { minX: -9.6, maxX: 9.6, minZ: -9.6, maxZ: 9.6 }, color: 0x839e8d },
  { id: 'server', name: 'Ruang Server', kind: 'room', bounds: { minX: 13.8, maxX: 18.6, minZ: -5.2, maxZ: 3.8 }, color: 0x77abb6 },
  { id: 'archive', name: 'Ruang Arsip', kind: 'room', bounds: { minX: 18.6, maxX: 23.4, minZ: -5.2, maxZ: -0.3 }, color: 0xb6a781 },
  { id: 'vault', name: 'Brankas Jam Nol', kind: 'room', bounds: { minX: 18.6, maxX: 23.4, minZ: -0.3, maxZ: 3.8 }, color: 0xb39cc4 },
  { id: 'hrd', name: 'Ruang HRD', kind: 'room', bounds: { minX: 10, maxX: 15.4, minZ: -23.6, maxZ: -15.2 }, color: 0xa7b789 },
  { id: 'director', name: 'Ruang Direktur', kind: 'room', bounds: { minX: 15.4, maxX: 20.8, minZ: -23.6, maxZ: -15.2 }, color: 0xbda477 },
  { id: 'creative', name: 'Studio Creative', kind: 'room', bounds: { minX: 20.8, maxX: 26.2, minZ: -23.6, maxZ: -15.2 }, color: 0xb493ae },
  { id: 'meeting', name: 'Ruang Meeting Besar', kind: 'room', bounds: { minX: 26.2, maxX: 31.8, minZ: -23.6, maxZ: -15.2 }, color: 0x8ea7bd },
  { id: 'pantry', name: 'Pantry Karyawan', kind: 'room', bounds: { minX: 23.8, maxX: 27.8, minZ: -12, maxZ: -4.4 }, color: 0xc2aa7b },
  { id: 'lounge', name: 'Ruang Istirahat', kind: 'room', bounds: { minX: 27.8, maxX: 31.8, minZ: -12, maxZ: -4.4 }, color: 0x87aea4 },
  { id: 'east_hall', name: 'Koridor Sayap Timur', kind: 'corridor', bounds: { minX: 9.6, maxX: 23.4, minZ: -9, maxZ: -5.2 }, color: 0x8a9d9e },
  { id: 'link', name: 'Lorong Penghubung Utara', kind: 'corridor', bounds: { minX: 20, maxX: 22, minZ: -12, maxZ: -9 }, color: 0x8e9d95 },
  { id: 'north_hall', name: 'Koridor Divisi', kind: 'corridor', bounds: { minX: 10, maxX: 31.8, minZ: -15.2, maxZ: -12 }, color: 0x9da48d },
  { id: 'nw_link', name: 'Lorong Pengaman Barat', kind: 'corridor', bounds: { minX: -9.6, maxX: -7.3, minZ: -12.0, maxZ: -9.6 }, color: 0x7c9794 },
  { id: 'west_hall', name: 'Koridor Sayap Barat', kind: 'corridor', bounds: { minX: -9.6, maxX: 10.0, minZ: -15.2, maxZ: -12.0 }, color: 0x8c9b93 },
  { id: 'mushola', name: 'Mushola & Ruang Wudhu', kind: 'room', bounds: { minX: -9.6, maxX: -4.7, minZ: -23.6, maxZ: -15.2 }, color: 0x7aa58f },
  { id: 'clinic', name: 'Klinik & Ruang Laktasi', kind: 'room', bounds: { minX: -4.7, maxX: 0.2, minZ: -23.6, maxZ: -15.2 }, color: 0x8db2ae },
  { id: 'studio', name: 'Studio Podcast & Live', kind: 'room', bounds: { minX: 0.2, maxX: 5.1, minZ: -23.6, maxZ: -15.2 }, color: 0x9c8eb5 },
  { id: 'storage', name: 'Ruang Fotokopi & ATK', kind: 'room', bounds: { minX: 5.1, maxX: 10.0, minZ: -23.6, maxZ: -15.2 }, color: 0xb5a67b },
  { id: 'genset', name: 'Ruang Genset & Tangga B2', kind: 'room', bounds: { minX: 13.8, maxX: 23.4, minZ: 3.8, maxZ: 9.6 }, color: 0xc09b6c },
  { id:'basement_hall',name:'B2 · Lorong Servis',kind:'corridor',bounds:{minX:38,maxX:61.8,minZ:13.6,maxZ:18.6},color:0x93a99b },
  { id:'basement_control',name:'B2 · Ruang Kontrol',kind:'room',bounds:{minX:38,maxX:49.8,minZ:18.6,maxZ:33.6},color:0x9baf97 },
  { id:'basement_archive',name:'B2 · Arsip Tersegel',kind:'room',bounds:{minX:49.8,maxX:61.8,minZ:18.6,maxZ:33.6},color:0xb8a18a },
  { id:'roof_cabin',name:'Rooftop · Kabin Lift',kind:'room',bounds:{minX:38,maxX:48,minZ:-15,maxZ:-6},color:0x9cabad },
  { id:'rooftop',name:'Rooftop · Antena & Radio',kind:'room',bounds:{minX:48,maxX:66,minZ:-15,maxZ:7},color:0x9eacbb },
  { id:'helipad',name:'Rooftop · Helipad Evakuasi',kind:'room',bounds:{minX:38,maxX:48,minZ:-6,maxZ:7},color:0xaabf94 },
  { id: 'south_link', name: 'Akses Atrium Selatan', kind: 'corridor', bounds: { minX: 2.2, maxX: 4.4, minZ: 9.6, maxZ: 13.6 }, color: 0x82b5b0 },
  { id: 'service_link', name: 'Lorong Servis Genset', kind: 'corridor', bounds: { minX: 17.4, maxX: 19.8, minZ: 9.6, maxZ: 13.6 }, color: 0xb6a276 },
  { id: 'atrium', name: 'Atrium & Taman Terbuka', kind: 'room', bounds: { minX: -9.6, maxX: 13.8, minZ: 13.6, maxZ: 29.6 }, color: 0x80b49b },
  { id: 'reception', name: 'Resepsionis Malam', kind: 'room', bounds: { minX: 13.8, maxX: 23.4, minZ: 13.6, maxZ: 21.6 }, color: 0xc6b080 },
  { id: 'canteen', name: 'Kantin Shift Malam', kind: 'room', bounds: { minX: -21.6, maxX: -9.6, minZ: 13.6, maxZ: 23.6 }, color: 0xc69874 },
  { id: 'guard_post', name: 'Pos Satpam', kind: 'room', bounds: { minX: 13.8, maxX: 23.4, minZ: 21.6, maxZ: 29.6 }, color: 0x8dabbf },
  { id: 'parking', name: 'Parkir Karyawan', kind: 'room', bounds: { minX: -21.6, maxX: 13.8, minZ: 29.6, maxZ: 45.6 }, color: 0x8297aa },
  { id: 'loading', name: 'Loading Dock & Ekspedisi', kind: 'room', bounds: { minX: 13.8, maxX: 31.8, minZ: 29.6, maxZ: 45.6 }, color: 0xbda16f },
];

// East Hall bends through a narrower connection to the original office.
// Its enclosing metadata rectangle is for the map, never for classifying void.
export const ROOM_FOOTPRINTS: Record<RoomId, RoomBounds[]> = Object.fromEntries(
  ROOM_DEFINITIONS.map((room) => [room.id, [{ ...room.bounds }]])
) as Record<RoomId, RoomBounds[]>;
ROOM_FOOTPRINTS.east_hall = [
  { minX: 9.6, maxX: 13.8, minZ: -7.55, maxZ: -5.45 },
  { minX: 13.8, maxX: 23.4, minZ: -9, maxZ: -5.2 },
];
ROOM_FOOTPRINTS.print_service23 = [
  {minX:-62,maxX:-58,minZ:29.6,maxZ:50},
  {minX:-62,maxX:31.8,minZ:47,maxZ:50},
  {minX:28,maxX:31.8,minZ:45.6,maxZ:50},
];

export const WALKABLE_FOOTPRINTS: RoomBounds[] = [
  ...potteryRooms.map(room=>room.bounds),
  ...signRooms.map(room=>room.bounds),
  ...libraryRooms.map(room=>room.bounds),
  ...iceRooms.map(room=>room.bounds),
  ...fairRooms.map(room=>room.bounds),
  ...kiteRooms.map(room=>room.bounds),
  ...auctionRooms.map(room=>room.bounds),
  ...batikRooms.map(room=>room.bounds),
  ...planetRooms.map(room=>room.bounds),
  ...flatsRooms.map(room=>room.bounds),
  ...rallyRooms.map(room=>room.bounds),
  ...dayRooms.map(room=>room.bounds),
  ...exhibitRooms.map(room=>room.bounds),
  ...trainingRooms.map(room=>room.bounds),
  { minX: -9.6, maxX: 9.6, minZ: -9.6, maxZ: 9.6 },
  { minX: 9.6, maxX: 13.8, minZ: -7.55, maxZ: -5.45 },
  { minX: 13.8, maxX: 23.4, minZ: -9, maxZ: 3.8 },
  { minX: 20, maxX: 22, minZ: -12, maxZ: -9 },
  { minX: 10, maxX: 31.8, minZ: -15.2, maxZ: -12 },
  { minX: 10, maxX: 31.8, minZ: -23.6, maxZ: -15.2 },
  { minX: 23.8, maxX: 31.8, minZ: -12, maxZ: -4.4 },
  { minX: -9.6, maxX: -7.3, minZ: -12.0, maxZ: -9.6 },
  { minX: -9.6, maxX: 10.0, minZ: -15.2, maxZ: -12.0 },
  { minX: -9.6, maxX: 10.0, minZ: -23.6, maxZ: -15.2 },
  { minX: 13.8, maxX: 23.4, minZ: 3.8, maxZ: 9.6 },
  ...ROOM_DEFINITIONS.filter((room) => ['south_link', 'service_link', 'atrium', 'reception', 'canteen', 'guard_post', 'parking', 'loading', 'basement_hall', 'basement_control', 'basement_archive', 'roof_cabin', 'rooftop', 'helipad', 'service_alley', 'street_gate', 'night_stop'].includes(room.id)).map((room) => room.bounds),
  ...(['veranda71','cistern71','beds71','arbor71','herbarium71','foyer70','gallery70','foley70','projection70','wardrobe69','press69','claim69','glass_bridge23','print_room23','darkroom23','print_service23','personnel68','operator24','cable_west24','cable_mid24','cable_east24','aula_lobby25','aula25','aula_stage25','aula_back25','aula_booth25'] as RoomId[]).flatMap(id=>ROOM_FOOTPRINTS[id]),
];

/** Shared by map projections, save validation and navigation. */
export const WORLD_MAP_BOUNDS: RoomBounds = ROOM_DEFINITIONS.reduce((bounds, room) => ({
  minX: Math.min(bounds.minX, room.bounds.minX), maxX: Math.max(bounds.maxX, room.bounds.maxX),
  minZ: Math.min(bounds.minZ, room.bounds.minZ), maxZ: Math.max(bounds.maxZ, room.bounds.maxZ),
}), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });

export const OFFICE_BOUNDS: RoomBounds = {
  minX: WORLD_MAP_BOUNDS.minX + .4, maxX: WORLD_MAP_BOUNDS.maxX - .4,
  minZ: WORLD_MAP_BOUNDS.minZ + .4, maxZ: WORLD_MAP_BOUNDS.maxZ - .4,
};

export function isWalkableFootprint(x: number, z: number, radius = 0): boolean {
  return [-radius, radius].every(dx => [-radius, radius].every(dz =>
    WALKABLE_FOOTPRINTS.some(b => x+dx >= b.minX && x+dx <= b.maxX && z+dz >= b.minZ && z+dz <= b.maxZ)));
}

function contains(bounds: RoomBounds, x: number, z: number): boolean {
  return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
}

function distanceSquared(bounds: RoomBounds, x: number, z: number): number {
  const dx = Math.max(bounds.minX - x, 0, x - bounds.maxX);
  const dz = Math.max(bounds.minZ - z, 0, z - bounds.maxZ);
  return dx * dx + dz * dz;
}

export function getRoomAt(x: number, z: number): RoomId {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 'office';
  for (const kind of ['room', 'corridor'] as const) {
    for (const room of ROOM_DEFINITIONS) {
      if (room.kind === kind && ROOM_FOOTPRINTS[room.id].some((bounds) => contains(bounds, x, z))) {
        return room.id;
      }
    }
  }

  // Numerical wall-edge positions and out-of-bounds debug positions still get
  // a useful area label, without pretending the empty envelope is a room.
  let nearest: RoomId = 'office';
  let nearestDistance = Infinity;
  for (const room of ROOM_DEFINITIONS) {
    if (room.kind !== 'corridor' && room.id !== 'office') continue;
    for (const bounds of ROOM_FOOTPRINTS[room.id]) {
      const distance = distanceSquared(bounds, x, z);
      if (distance < nearestDistance) {
        nearest = room.id;
        nearestDistance = distance;
      }
    }
  }
  return nearest;
}

export type RoomDoorId = PotteryDoor | SignDoor | LibraryDoor | IceDoor | FairDoor | KiteDoor | AuctionDoor | BatikDoor | PlanetDoor | FlatsDoor | RallyDoor | DayDoor | ExhibitDoor | TrainingDoor
  | 'office_annex' | 'annex_server' | 'annex_archive' | 'north_access'
  | 'hrd' | 'director' | 'creative' | 'meeting' | 'pantry' | 'lounge'
  | 'office_west' | 'west_access' | 'west_corridor_gate'
  | 'mushola' | 'clinic' | 'studio' | 'storage' | 'server_genset'
  | 'office_south' | 'atrium_entry' | 'atrium_reception' | 'atrium_canteen' | 'atrium_guard'
  | 'atrium_parking' | 'parking_loading' | 'guard_loading' | 'genset_service' | 'service_reception'
  | 'basement_control' | 'basement_archive' | 'roof_cabin' | 'roof_gate' | 'alley_gate' | 'stop_gate'
  | 'canteen_bridge23' | 'bridge_print23' | 'print_dark23' | 'dark_service23' | 'service_loading23'
  | 'office_garden71' | 'veranda_cistern71' | 'veranda_beds71' | 'cistern_arbor71' | 'beds_arbor71' | 'arbor_herbarium71'
  | 'atrium_cinema70' | 'cinema_gallery70' | 'cinema_foley70' | 'cinema_projection70' | 'cinema_parking70'
  | 'west_wardrobe69' | 'wardrobe_press69' | 'press_claim69'
  | 'operator_studio68' | 'reception_operator24' | 'operator_cable24' | 'cable_print24'
  | 'cable_south_west24' | 'cable_south_east24' | 'cable_service_west24' | 'cable_service_east24'
  | 'parking_aula25' | 'aula_entry25' | 'aula_stage25' | 'aula_back25' | 'aula_exit25' | 'aula_booth25';

export interface RoomDoorDefinition {
  id: RoomDoorId;
  name: string;
  from: RoomId;
  to: RoomId;
  position: { x: number; z: number };
  axis: 'x' | 'z';
  width: number;
  floorY?: number;
  initiallyOpen?: boolean;
}

export const ROOM_DOORS: RoomDoorDefinition[] = [
  ...potteryDoors,
  ...signDoors,
  ...libraryDoors,
  ...iceDoors,
  ...fairDoors,
  ...kiteDoors,
  ...auctionDoors,
  ...batikDoors,
  ...planetDoors,
  ...flatsDoors,
  ...rallyDoors,
  ...dayDoors,
  ...exhibitDoors,
  ...trainingDoors,
  {id:'parking_aula25',name:'Aula Serbaguna / Loket G-13',from:'parking',to:'aula_lobby25',position:{x:-21.6,z:40.5},axis:'x',width:2.6,initiallyOpen:true},
  {id:'aula_entry25',name:'Aula / Deretan Kursi',from:'aula_lobby25',to:'aula25',position:{x:-27,z:40.5},axis:'x',width:2.6,initiallyOpen:true},
  {id:'aula_stage25',name:'Aula / Panggung Pertunjukan',from:'aula25',to:'aula_stage25',position:{x:-40,z:36.5},axis:'x',width:11.4,initiallyOpen:true},
  {id:'aula_back25',name:'Panggung / Ruang Rias',from:'aula_stage25',to:'aula_back25',position:{x:-46,z:43},axis:'z',width:2.6,initiallyOpen:true},
  {id:'aula_exit25',name:'Pintu Bongkar / Selasar Loading Dock',from:'aula_back25',to:'print_service23',position:{x:-30,z:47},axis:'z',width:2.6},
  {id:'aula_booth25',name:'Bilik Lampu / Ramp Loket',from:'aula_lobby25',to:'aula_booth25',position:{x:-24.5,z:34},axis:'z',width:2.3,initiallyOpen:true},
  {id:'office_garden71',name:'Beranda Kaca',from:'office',to:'veranda71',position:{x:-9.6,z:-1.7},axis:'x',width:2.2},
  {id:'veranda_cistern71',name:'Rumah Tadah Hujan',from:'veranda71',to:'cistern71',position:{x:-16.6,z:1.7},axis:'x',width:2.2},
  {id:'veranda_beds71',name:'Petak Persemaian',from:'veranda71',to:'beds71',position:{x:-16.6,z:6.7},axis:'x',width:2.2},
  {id:'cistern_arbor71',name:'Pergola Akar',from:'cistern71',to:'arbor71',position:{x:-23.6,z:1.7},axis:'x',width:2.2},
  {id:'beds_arbor71',name:'Pergola Akar',from:'beds71',to:'arbor71',position:{x:-23.6,z:6.7},axis:'x',width:2.2},
  {id:'arbor_herbarium71',name:'Herbarium Ningsih',from:'arbor71',to:'herbarium71',position:{x:-30.6,z:7.4},axis:'x',width:2.2},
  {id:'atrium_cinema70',name:'Foyer Bioskop Pegawai',from:'atrium',to:'foyer70',position:{x:-9.6,z:26.6},axis:'x',width:2.4},
  {id:'cinema_gallery70',name:'Galeri Bayangan',from:'foyer70',to:'gallery70',position:{x:-16.4,z:26.6},axis:'x',width:2.4},
  {id:'cinema_foley70',name:'Bilik Efek Suara',from:'gallery70',to:'foley70',position:{x:-23,z:26.6},axis:'x',width:2.4},
  {id:'cinema_projection70',name:'Ruang Proyeksi',from:'foley70',to:'projection70',position:{x:-29.4,z:26.6},axis:'x',width:2.4},
  {id:'cinema_parking70',name:'Pintu samping bioskop / Parkir Karyawan',from:'gallery70',to:'parking',position:{x:-19.6,z:29.6},axis:'z',width:2.4},
  {id:'west_wardrobe69',name:'Depo Seragam',from:'west_hall',to:'wardrobe69',position:{x:-9.6,z:-13.6},axis:'x',width:2.2},
  {id:'wardrobe_press69',name:'Ruang Setrika Uap',from:'wardrobe69',to:'press69',position:{x:-18.6,z:-13.6},axis:'x',width:2.4},
  {id:'press_claim69',name:'Loket Barang Temuan',from:'press69',to:'claim69',position:{x:-25.5,z:-9},axis:'z',width:2.4},
  {id:'operator_studio68',name:'Studio Foto Personalia',from:'operator24',to:'personnel68',position:{x:26.5,z:21.6},axis:'z',width:2.2},
  {id:'reception_operator24',name:'Bilik Operator Telepon',from:'reception',to:'operator24',position:{x:23.4,z:17.6},axis:'x',width:2.4,initiallyOpen:true},
  {id:'operator_cable24',name:'Operator / Lorong Kabel',from:'operator24',to:'cable_east24',position:{x:27.6,z:13.6},axis:'z',width:2.4,initiallyOpen:true},
  {id:'cable_print24',name:'Lorong Kabel / Ruang Cetak',from:'cable_west24',to:'print_room23',position:{x:-48,z:13.6},axis:'z',width:2.4,initiallyOpen:true},
  {id:'cable_south_west24',name:'Lorong Kabel Barat / Akses Atrium',from:'cable_west24',to:'south_link',position:{x:2.2,z:11.7},axis:'x',width:2.2,initiallyOpen:true},
  {id:'cable_south_east24',name:'Akses Atrium / Lorong Kabel Tengah',from:'south_link',to:'cable_mid24',position:{x:4.4,z:11.7},axis:'x',width:2.2,initiallyOpen:true},
  {id:'cable_service_west24',name:'Lorong Kabel Tengah / Akses Genset',from:'cable_mid24',to:'service_link',position:{x:17.4,z:11.7},axis:'x',width:2.2,initiallyOpen:true},
  {id:'cable_service_east24',name:'Akses Genset / Lorong Kabel Operator',from:'service_link',to:'cable_east24',position:{x:19.8,z:11.7},axis:'x',width:2.2,initiallyOpen:true},
  {id:'canteen_bridge23',name:'Jembatan Kaca ke Percetakan',from:'canteen',to:'glass_bridge23',position:{x:-21.6,z:18.6},axis:'x',width:2.4,initiallyOpen:true},
  {id:'bridge_print23',name:'Percetakan Lama',from:'glass_bridge23',to:'print_room23',position:{x:-36,z:18.6},axis:'x',width:2.4,initiallyOpen:true},
  {id:'print_dark23',name:'Kamar Gelap Laras',from:'print_room23',to:'darkroom23',position:{x:-52,z:18.6},axis:'x',width:2.4},
  {id:'dark_service23',name:'Kait Selasar · Buka dari Kamar Gelap',from:'darkroom23',to:'print_service23',position:{x:-60,z:29.6},axis:'z',width:2.4},
  {id:'service_loading23',name:'Selasar Percetakan / Loading Dock',from:'print_service23',to:'loading',position:{x:29.8,z:45.6},axis:'z',width:2.4},
  {id:'alley_gate',name:'Pintu Koridor Gerbang',from:'service_alley',to:'street_gate',position:{x:52,z:51},axis:'z',width:2.4,initiallyOpen:true},
  {id:'stop_gate',name:'Gerbang Halte Malam',from:'street_gate',to:'night_stop',position:{x:52,z:56},axis:'z',width:2.4},
  {id:'basement_control',name:'B2 · Kontrol Tekanan',from:'basement_hall',to:'basement_control',position:{x:43.8,z:18.6},axis:'z',width:2.2},
  {id:'basement_archive',name:'B2 · Arsip Tersegel',from:'basement_hall',to:'basement_archive',position:{x:55.8,z:18.6},axis:'z',width:2.2},
  {id:'roof_cabin',name:'Rooftop · Akses Antena',from:'roof_cabin',to:'rooftop',position:{x:48,z:-10.5},axis:'x',width:2.2,initiallyOpen:true},
  {id:'roof_gate',name:'Gerbang Helipad',from:'rooftop',to:'helipad',position:{x:48,z:0},axis:'x',width:2.6},
  { id: 'office_annex', name: 'Akses Sayap Timur', from: 'office', to: 'east_hall', position: { x: 9.6, z: -6.5 }, axis: 'x', width: 2.04 },
  { id: 'annex_server', name: 'Pintu Ruang Server', from: 'east_hall', to: 'server', position: { x: 16, z: -5.2 }, axis: 'z', width: 1.8 },
  { id: 'annex_archive', name: 'Pintu Ruang Arsip', from: 'east_hall', to: 'archive', position: { x: 21, z: -5.2 }, axis: 'z', width: 1.8 },
  { id: 'north_access', name: 'Akses Divisi Utara', from: 'east_hall', to: 'link', position: { x: 21, z: -9 }, axis: 'z', width: 2 },
  { id: 'hrd', name: 'Pintu HRD', from: 'north_hall', to: 'hrd', position: { x: 12.7, z: -15.2 }, axis: 'z', width: 1.8 },
  { id: 'director', name: 'Pintu Direktur', from: 'north_hall', to: 'director', position: { x: 18.1, z: -15.2 }, axis: 'z', width: 1.8 },
  { id: 'creative', name: 'Pintu Studio Creative', from: 'north_hall', to: 'creative', position: { x: 23.5, z: -15.2 }, axis: 'z', width: 1.8 },
  { id: 'meeting', name: 'Pintu Meeting Besar', from: 'north_hall', to: 'meeting', position: { x: 29, z: -15.2 }, axis: 'z', width: 1.8 },
  { id: 'pantry', name: 'Pintu Pantry Karyawan', from: 'north_hall', to: 'pantry', position: { x: 25.8, z: -12 }, axis: 'z', width: 1.8 },
  { id: 'lounge', name: 'Pintu Ruang Istirahat', from: 'north_hall', to: 'lounge', position: { x: 29.8, z: -12 }, axis: 'z', width: 1.8 },
  { id: 'office_west', name: 'Akses Sayap Barat', from: 'office', to: 'nw_link', position: { x: -8.45, z: -9.6 }, axis: 'z', width: 1.6 },
  { id: 'west_access', name: 'Pintu Koridor Barat', from: 'nw_link', to: 'west_hall', position: { x: -8.45, z: -12.0 }, axis: 'z', width: 1.8 },
  { id: 'west_corridor_gate', name: 'Penghubung Barat-Utara', from: 'west_hall', to: 'north_hall', position: { x: 10.0, z: -13.6 }, axis: 'x', width: 2.2 },
  { id: 'mushola', name: 'Pintu Mushola', from: 'west_hall', to: 'mushola', position: { x: -7.15, z: -15.2 }, axis: 'z', width: 1.8 },
  { id: 'clinic', name: 'Pintu Klinik HRD', from: 'west_hall', to: 'clinic', position: { x: -2.25, z: -15.2 }, axis: 'z', width: 1.8 },
  { id: 'studio', name: 'Pintu Studio Live', from: 'west_hall', to: 'studio', position: { x: 2.65, z: -15.2 }, axis: 'z', width: 1.8 },
  { id: 'storage', name: 'Pintu Gudang ATK', from: 'west_hall', to: 'storage', position: { x: 7.55, z: -15.2 }, axis: 'z', width: 1.8 },
  { id: 'server_genset', name: 'Pintu Ruang Genset', from: 'server', to: 'genset', position: { x: 16.2, z: 3.8 }, axis: 'z', width: 1.8 },
  { id: 'office_south', name: 'Atrium / Kompleks Selatan', from: 'office', to: 'south_link', position: { x: 3.3, z: 9.6 }, axis: 'z', width: 2.2, initiallyOpen: true },
  { id: 'atrium_entry', name: 'Taman Atrium', from: 'south_link', to: 'atrium', position: { x: 3.3, z: 13.6 }, axis: 'z', width: 2.2, initiallyOpen: true },
  { id: 'atrium_reception', name: 'Resepsionis Malam', from: 'atrium', to: 'reception', position: { x: 13.8, z: 17.6 }, axis: 'x', width: 2.2 },
  { id: 'atrium_canteen', name: 'Kantin Shift Malam', from: 'atrium', to: 'canteen', position: { x: -9.6, z: 18.6 }, axis: 'x', width: 2.2 },
  { id: 'atrium_guard', name: 'Pos Satpam', from: 'atrium', to: 'guard_post', position: { x: 13.8, z: 25.6 }, axis: 'x', width: 2.2 },
  { id: 'atrium_parking', name: 'Parkir Karyawan', from: 'atrium', to: 'parking', position: { x: 1, z: 29.6 }, axis: 'z', width: 3 },
  { id: 'parking_loading', name: 'Akses Ekspedisi', from: 'parking', to: 'loading', position: { x: 13.8, z: 37.6 }, axis: 'x', width: 3 },
  { id: 'guard_loading', name: 'Loading Dock', from: 'guard_post', to: 'loading', position: { x: 18.6, z: 29.6 }, axis: 'z', width: 2.2 },
  { id: 'genset_service', name: 'Akses Servis Selatan', from: 'genset', to: 'service_link', position: { x: 18.6, z: 9.6 }, axis: 'z', width: 2.4 },
  { id: 'service_reception', name: 'Resepsionis / Atrium', from: 'service_link', to: 'reception', position: { x: 18.6, z: 13.6 }, axis: 'z', width: 2.4 },
];

export interface RoomDoorStatus {
  id: RoomDoorId;
  /** Requested open state. `amount` is the actual sliding progress. */
  open: boolean;
  amount: number;
  blocked: boolean;
}
