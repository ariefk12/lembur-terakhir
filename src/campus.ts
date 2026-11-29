import type { RoomId } from './rooms';

export const CAMPUS_STATIONS = [
  { id: 'reception', room: 'reception' as RoomId, name: 'Buku Tamu Resepsionis', x: 20.8, z: 17.2, note: 'Nama terakhir di buku tamu adalah namamu. Jam kedatangan: besok pagi.' },
  { id: 'canteen', room: 'canteen' as RoomId, name: 'Termos Kantin Malam', x: -18.8, z: 16.1, note: 'Bu kantin menitipkan teh hangat. Di bon tertulis: makan dulu, revisi belakangan.' },
  { id: 'guard_post', room: 'guard_post' as RoomId, name: 'Radio Pos Satpam', x: 20.8, z: 25, note: 'Pak Slamet: jalur genset–resepsionis bisa dipakai untuk kembali ke kantor. Gerbang parkir bukan jalan keluar shift.' },
  { id: 'loading', room: 'loading' as RoomId, name: 'Manifest Ekspedisi', x: 28.6, z: 33, note: 'Kiriman terakhir: 13 kardus revisi. Penerima diminta tetap berada di kantor sampai paket berikutnya tiba.' },
] as const;

export type CampusStationId = typeof CAMPUS_STATIONS[number]['id'];
export const normalizeCampusPatrol = (value: unknown): CampusStationId[] => Array.isArray(value)
  ? CAMPUS_STATIONS.filter(station => value.includes(station.id)).map(station => station.id) : [];

/** Rewards derive from completed stations, so old saves need no extra reward flag. */
export function inspectCampusStation(completed: CampusStationId[], id: CampusStationId) {
  const station = CAMPUS_STATIONS.find(station => station.id === id)!;
  if (completed.includes(id)) return { completed, fresh: false, rewardRp: 0, sanity: 0, caffeine: 0, station };
  const next = [...completed, id];
  return { completed: next, fresh: true, rewardRp: next.length === CAMPUS_STATIONS.length ? 20000 : 0,
    sanity: next.length === CAMPUS_STATIONS.length ? 8 : 0, caffeine: id === 'canteen' ? 15 : 0, station };
}
