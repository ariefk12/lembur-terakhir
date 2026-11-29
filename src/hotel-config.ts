import {transitArea,inTransit} from './transit-case';
import {bottleHeight,bottleAreas} from './bottle-case';
import {piasAreas,inPias} from './pias-case';
import {dockHeight,dockAreas} from './dock-case';
import {screenArea,screenInside,screenFloor} from './screen-case';
import {gaugeAreas,gaugeHeight} from './gauge-case';
import {patrolAreas} from './patrol-case';
import {keyAreas} from './keyroom-case';
import {workshopAreas} from './workshop-case';
import {queueAreas} from './queue-case';
import {complaintAreas} from './complaint-case';
import {payrollAreas} from './payroll-case';
import {RECORDING_AREA} from './recording-case';
import {RENOVATION_AREA} from './renovation-case';
import {FILM_AREA} from './microfilm-case';
import {BUREAU_AREA} from './bureau-case';
import {PRINT_AREAS,printHeight,printLocation} from './hotel-print-layout';
import {SHRED_AREAS,shredHeight,shredLocation} from './hotel-shred-layout';
import {LOFT_AREAS, loftHeight, loftLocation} from './hotel-loft-layout';
import {COLLAR_AREAS, collarHeight, collarLocation} from './hotel-collar-layout';
import {MEAL_AREAS, mealHeight, mealLocation} from './hotel-meal-layout';
import {WITNESS_AREAS, witnessHeight, witnessLocation} from './hotel-witness-layout';
import {TRAIL_AREAS, trailHeight, trailLocation} from './hotel-trail-layout';
import {MAGNET_AREAS, magnetHeight, magnetLocation} from './hotel-magnet-layout';
import {CLOCK_AREAS, clockHeight, clockLocation} from './hotel-clock-layout';
import {TURN_AREAS, turnHeight, turnLocation} from './hotel-turn-layout';
import {SHADE_AREAS, shadeHeight, shadeLocation} from './hotel-shade-layout';
import {BRAKE_AREAS, brakeHeight, brakeLocation} from './hotel-brake-layout';
import {ROPE_AREAS, ropeHeight, ropeLocation} from './hotel-rope-layout';
import {MAIL_AREAS, mailHeight, mailLocation} from './hotel-mail-layout';
import {WATER_AREAS, waterLocation} from './hotel-water-layout';
import {SHUTTER_AREAS, shutterHeight, shutterLocation} from './hotel-shutter-layout';
import {ECHO_AREAS, echoHeight, echoLocation} from './hotel-echo-layout';
import {PLATFORM_AREAS, platformLocation} from './hotel-platform-layout';
import {VENT_AREAS, ventHeight, ventLocation} from './hotel-vent-layout';
import { SERVICE_AREAS, serviceHeight, serviceLocation } from './hotel-service-layout';

export interface HotelPoint { x: number; z: number }
export type HotelRoom = '301' | '302' | '303';

export const HOTEL_BOUNDS = { minX: -6, maxX: 393, minZ: -22, maxZ: 669 };
export const HOTEL_UPPER_HEIGHT = 4.8;
export const HOTEL_SPAWN = { x: 30, z: 11, yaw: Math.PI / 2 };
export const HOTEL_RECOVERY = { x: 2.6, z: -7.5, yaw: 0 };
export const HOTEL_POINTS = {
  ledger: { x: 2, z: 10 },
  announce: { x: 5, z: 10 },
  postcard: { x: 1, z: -7 },
  peek: { x: 3, z: -9.65 },
  staff: { x: 21, z: -12 },
  list: { x: 10, z: -18.7 },
  peron: { x: 32, z: 11 },
};
export const HOTEL_ROOMS: Record<HotelRoom, { centerX: number; door: HotelPoint; window: HotelPoint }> = {
  '301': { centerX: 3, door: { x: 3, z: -14 }, window: { x: 3, z: -20.4 } },
  '302': { centerX: 10, door: { x: 10, z: -14 }, window: { x: 10, z: -20.4 } },
  '303': { centerX: 17, door: { x: 17, z: -14 }, window: { x: 17, z: -20.4 } },
};
export const HOTEL_APPARITION = { x: 3, z: -11.7 };
export const HOTEL_GHOST_PATH: HotelPoint[] = [
  { x: 3, z: -15.3 }, { x: 3, z: -12 }, { x: 18, z: -12 },
  { x: 3, z: -12 }, { x: 3, z: -15.3 },
];
export const HOTEL_DEPARTURE_PATH: HotelPoint[] = [
  { x: 10, z: -18 }, { x: 10, z: -12 }, { x: -3.5, z: -12 },
  { x: -3.5, z: 8 }, { x: 7.8, z: 8 }, { x: 7.8, z: 12.7 }, { x: 16, z: 11 },
  { x: 27, z: 11 }, { x: 32, z: 11 },
];
export const HOTEL_KEY_DISTANCE = hotelPathLength(HOTEL_DEPARTURE_PATH.slice(0, 6));
export const HOTEL_KEY_RETURN_DISTANCE = HOTEL_KEY_DISTANCE;

export const HOTEL_FOOTPRINTS = [
  { minX: -6, maxX: 22, minZ: 6, maxZ: 14 },
  { minX: 20, maxX: 34, minZ: 10, maxZ: 14 },
  { minX: -5, maxX: -2, minZ: -10.5, maxZ: 7 },
  { minX: -5, maxX: 26, minZ: -14, maxZ: -10 },
  { minX: 0, maxX: 6, minZ: -22, maxZ: -13.5 },
  { minX: 7, maxX: 13, minZ: -22, maxZ: -13.5 },
  { minX: 14, maxX: 20, minZ: -22, maxZ: -13.5 },
  { minX: 0, maxX: 5, minZ: -10.5, maxZ: -5 },
  { minX: 8, maxX: 11, minZ: -10.5, maxZ: -7 },
  { minX: 23, maxX: 26, minZ: -10.5, maxZ: 11 },
];

const FOOTPRINTS = [...HOTEL_FOOTPRINTS, ...Object.values(SERVICE_AREAS), ...Object.values(VENT_AREAS), ...Object.values(PLATFORM_AREAS), ...Object.values(ECHO_AREAS), ...Object.values(SHUTTER_AREAS), ...Object.values(WATER_AREAS), ...Object.values(MAIL_AREAS), ...Object.values(ROPE_AREAS), ...Object.values(BRAKE_AREAS), ...Object.values(SHADE_AREAS), ...Object.values(TURN_AREAS), ...Object.values(CLOCK_AREAS), ...Object.values(MAGNET_AREAS), ...Object.values(TRAIL_AREAS), ...Object.values(WITNESS_AREAS), ...Object.values(MEAL_AREAS), ...Object.values(COLLAR_AREAS), ...Object.values(LOFT_AREAS), ...Object.values(SHRED_AREAS), ...Object.values(PRINT_AREAS),BUREAU_AREA,FILM_AREA,RENOVATION_AREA,RECORDING_AREA,...Object.values(payrollAreas),...Object.values(complaintAreas),...Object.values(queueAreas),...Object.values(workshopAreas),...Object.values(keyAreas),...Object.values(patrolAreas),...Object.values(gaugeAreas),screenArea,...Object.values(dockAreas),...Object.values(piasAreas),...Object.values(bottleAreas),transitArea];

export function isHotelWalkable(x: number, z: number, radius = 0): boolean {
  const inside = (px: number, pz: number) => FOOTPRINTS.some(area => px >= area.minX && px <= area.maxX && pz >= area.minZ && pz <= area.maxZ);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  return inside(x, z) && inside(x - radius, z - radius) && inside(x - radius, z + radius)
    && inside(x + radius, z - radius) && inside(x + radius, z + radius);
}

export function hotelGroundHeightAt(point: HotelPoint, liftHeight = 0): number {
  if(inTransit(point.x,point.z))return -3;
  const well=bottleHeight(point);if(well!==null)return well;
  const dock=dockHeight(point);if(dock!==null)return dock;
  if(inPias(point.x,point.z))return 0;
  if(screenInside(point))return screenFloor;
  const gauge=gaugeHeight(point);if(gauge!==null)return gauge;
  const press=printHeight(point);if(press!==null)return press;
  const shred=shredHeight(point);if(shred!==null)return shred;
  const loft=loftHeight(point);if(loft!==null)return loft;
  const collar=collarHeight(point);if(collar!==null)return collar;
  const meal=mealHeight(point);if(meal!==null)return meal;
  const witness=witnessHeight(point);if(witness!==null)return witness;
  const trail=trailHeight(point);if(trail!==null)return trail;
  const magnet=magnetHeight(point);if(magnet!==null)return magnet;
  const clock=clockHeight(point);if(clock!==null)return clock;
  const turn=turnHeight(point);if(turn!==null)return turn;
  const shade=shadeHeight(point);if(shade!==null)return shade;
  const brake=brakeHeight(point);if(brake!==null)return brake;
  const rope=ropeHeight(point);if(rope!==null)return rope;
  const mail=mailHeight(point);if(mail!==null)return mail;
  const shutter=shutterHeight(point);if(shutter!==null)return shutter;
  const echo=echoHeight(point);if(echo!==null)return echo;
  const basement = ventHeight(point);if(basement!==null)return basement;
  const height = serviceHeight(point,liftHeight);
  if(height !== null)return height;
  if (point.x >= -5.1 && point.x <= -1.9 && point.z >= -10 && point.z <= 6) {
    return HOTEL_UPPER_HEIGHT * (6 - point.z) / 16;
  }
  if (point.x >= 22.8 && point.x <= 26.1 && point.z >= -10 && point.z <= 10) {
    return HOTEL_UPPER_HEIGHT * (10 - point.z) / 20;
  }
  return point.z <= -5 ? HOTEL_UPPER_HEIGHT : 0;
}

export function hotelLocation(point: HotelPoint&{y?:number}): string {
  if(inTransit(point.x,point.z))return point.z<643.5&&point.x<342.4&&point.x>338.4?'Bilik Pemeriksa':point.z<645?'Loket Transit':'Rel Rak Transit';
  const well=bottleHeight(point);if(well!==null)return point.z>=636.5?'Meja Segel':point.x<341.5?'Tangga Balik Rak':point.x>345.6&&point.z>628?'Tangga Sumur':well<0?'Kaca Bawah':'Kepala Sumur';
  if(inPias(point.x,point.z)&&point.x<349)return point.x>346.8?'Titian Rumah Pias':point.z<607.5?'Bilik Pelampung':point.z<613.6?'Meja Drum':'Rak Pengering';
  if(dockHeight(point)!==null&&(point.z<606||point.x>=368.35&&point.z<=621.7))return 'Pos Sinyal';
  if(dockHeight(point)!==null)return point.z>=624?'Tangga Dermaga':point.x>=363.7&&point.z>=616?'Rumah Jaga':'Dermaga Retensi';
  if(screenInside(point))return point.z>640.55&&point.x>359?'Bilik Pengangkat':point.z<633?'Dudukan S-02':'Galeri Saringan';
  if(point.x<370&&gaugeHeight(point)!==null)return point.x>362?(point.z>655?'Tangga Pipa':'Tangga Balik Pos'):point.z<650?'Pintu Bawah':point.x>358?'Titian Inspeksi':'Ruang Ukur';
  if(point.z>645&&point.z<=666&&point.x>=370&&point.x<=391)return point.z<653?'Pos Jaga Ronda':point.z>656&&point.z<663&&point.x<375.7?'Gardu Pompa':point.z>656&&point.z<663&&point.x>385?'Gardu Muat':'Halaman Ronda';
  if(point.z>629&&point.z<=645&&point.x>=370&&point.x<=391)return point.x<382?'Ruang Gantungan':point.z<636?'Lorong Penitipan':'Loket Kunci Malam';
  if(point.z>605&&point.x>=370&&point.x<=391&&point.z<=629)return point.z<613?(point.x<380?'Jembatan Servis':'Lorong Grendel'):point.x<382?'Bengkel Pita Panggil':'Gudang Gulungan';
  if(point.x>=370&&point.x<=391&&point.z>585&&point.z<=605)return point.x<377?'Bilik Mesin Panggil':'Galeri Antrean Malam';
  if(point.x>=370&&point.x<=391&&point.z>566&&point.z<=585){
    if(point.x>=383)return 'Selasar Biro Pengaduan';
    return point.z<572.3&&point.x>=374&&point.x<=381?'Bilik Pengetikan':'Ruang Tunggu Pengaduan';
  }
  for(const [id,b] of Object.entries(payrollAreas)){
    if(point.x>b.minX&&point.x<=b.maxX&&point.z>=b.minZ&&point.z<=b.maxZ)
      return id==='warehouse'?'Gudang Berita Acara':id==='porch'?'Serambi Kantor Kas':point.z<553?'Sisi Pegawai Kantor Kas':'Aula Kas Malam';
  }
  if(point.x>=304&&point.x<=340&&point.z>=548&&point.z<572)
    return point.x>322?'Meja Pengalihan':point.z>563.25?'Bilik Monitor':'Lorong Kabel';
  if(point.x>=304&&point.x<=340&&point.z>=572&&point.z<602)
    return point.x<309?'Ruang Simpan S-4':point.z>=594?'Ruang Gambar':'Koridor Renovasi';
  if(point.x>314&&point.x<=338&&point.z>=602&&point.z<=628)return point.z<616.7?'Rak Pengembalian Mikrofilm':point.x<321?'Indeks Mikrofilm':'Bilik Pembaca Mikrofilm';
  if(point.z>=602&&point.z<=628&&point.x>=288&&point.x<=314)return point.z>=622?'Ruang Retur':point.z<=611?'Loket Biro Arsip Pusat':point.x>308.5?'Pintas Biro':'Galeri Pipa';
  const press=printLocation(point);if(press)return press;
  const shred=shredLocation(point);if(shred)return shred;
  const loft=loftLocation(point);if(loft)return loft;
  const collar=collarLocation(point);if(collar)return collar;
  const meal=mealLocation(point);if(meal)return meal;
  const witness=witnessLocation(point);if(witness)return witness;
  const trail=trailLocation(point);if(trail)return trail;
  const magnet=magnetLocation(point);if(magnet)return magnet;
  const clock=clockLocation(point);if(clock)return clock;
  const turn=turnLocation(point);if(turn)return turn;
  const shade=shadeLocation(point);if(shade)return shade;
  const brake=brakeLocation(point);
  if(brake)return brake;
  const rope=ropeLocation(point);
  if(rope)return rope;
  const mail = mailLocation(point);
  if(mail) return mail;
  const water = waterLocation(point);
  if (water) return water;
  const shutter=shutterLocation(point);if(shutter)return shutter;
  const echo=echoLocation(point);if(echo)return echo;
  const platform=platformLocation(point);if(platform)return platform;
  const basement=ventLocation(point);if(basement)return basement;
  const service=serviceLocation(point);
  if(service)return service;
  if (point.x > 27) return 'Peron · Gang Penginapan';
  if (point.x >= 22.8 && point.z < 10) return 'Tangga Servis · Jalan Peron';
  if (point.x < -1.9 && point.z < 6 && point.z > -10) return 'Tangga Tamu';
  if (point.z >= 6) return point.x > 20 ? 'Gang Transit' : 'Lobi Penginapan';
  if (point.z > -10 && point.x < 5.1 && point.x >= 0) return 'Kamar Jaga · Aman';
  if (point.z > -10 && point.x >= 8 && point.x <= 11) return 'Ceruk Aman';
  if (point.z < -14) return `Kamar ${point.x < 6.5 ? '301' : point.x < 13.5 ? '302' : '303'}`;
  return 'Koridor Lantai Tiga';
}

export function hotelIsSafe(point: HotelPoint): boolean {
  return point.z > -10 || point.z < -14 || point.x < -1;
}

export function hotelPathLength(path: readonly HotelPoint[]): number {
  let length = 0;
  for (let index = 1; index < path.length; index++) {
    length += Math.hypot(path[index].x - path[index - 1].x, path[index].z - path[index - 1].z);
  }
  return length;
}

export function hotelPathPoint(path: readonly HotelPoint[], distance: number): HotelPoint {
  let remaining = Math.max(0, distance);
  for (let index = 1; index < path.length; index++) {
    const from = path[index - 1], to = path[index];
    const segment = Math.hypot(to.x - from.x, to.z - from.z);
    if (remaining <= segment && segment > 0) {
      return { x: from.x + (to.x - from.x) * remaining / segment, z: from.z + (to.z - from.z) * remaining / segment };
    }
    remaining -= segment;
  }
  return { ...path[path.length - 1] };
}
