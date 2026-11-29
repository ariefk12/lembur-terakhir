import { language, text } from './language';
import { ROOM_DEFINITIONS, ROOM_DOORS, ROOM_FOOTPRINTS, type RoomDefinition, type RoomId } from './rooms';
import { SIDE_CHAPTERS, sideChapters } from './side-chapters';
import { episodeLevel } from './episode-wayfinding';

type Floor = ReturnType<typeof episodeLevel>;
const groups: { name: string; rooms: RoomId[] }[] = [
  { name: text('Kantor utama & servis', 'Main office & utilities'), rooms: ['office','east_hall','server','archive','vault','genset','south_link','service_link'] },
  { name: text('Sayap utara', 'North wing'), rooms: ['link','north_hall','hrd','director','creative','meeting','pantry','lounge'] },
  { name: text('Sayap barat', 'West wing'), rooms: ['nw_link','west_hall','mushola','clinic','studio','storage','personnel68'] },
  { name: text('Atrium & pelataran', 'Atrium & grounds'), rooms: ['atrium','reception','canteen','guard_post','parking','loading'] },
  { name: text('Percetakan lama', 'Old printworks'), rooms: ['glass_bridge23','print_room23','darkroom23','print_service23'] },
  { name: text('Sentral telepon', 'Telephone exchange'), rooms: ['operator24','cable_west24','cable_mid24','cable_east24'] },
  { name: text('Aula serbaguna', 'Assembly hall'), rooms: ['aula_lobby25','aula25','aula_stage25','aula_back25','aula_booth25'] },
  { name: text('Depo seragam', 'Uniform depot'), rooms: ['wardrobe69','press69','claim69'] },
  { name: text('Bioskop lama', 'Old cinema'), rooms: ['foyer70','gallery70','foley70','projection70'] },
  { name: text('Kebun kaca', 'Glasshouse gardens'), rooms: ['veranda71','cistern71','beds71','arbor71','herbarium71'] },
  ...sideChapters.slice().reverse().map(key => ({
    name: SIDE_CHAPTERS[key].mapName,
    rooms: ROOM_DEFINITIONS.filter(room => SIDE_CHAPTERS[key].contains(room.id)).map(room => room.id),
  })),
  { name: text('Basement B2', 'Basement B2'), rooms: ['basement_hall','basement_control','basement_archive'] },
  { name: text('Atap & helipad', 'Roof & helipad'), rooms: ['roof_cabin','rooftop','helipad'] },
  { name: text('Jalan pulang', 'Road home'), rooms: ['service_alley','street_gate','night_stop'] },
];

export const floorNames: Record<Floor,string> = {
  complex: text('Kompleks kantor','Office complex'), basement: text('Bawah tanah','Basement'),
  roof: text('Atap','Roof'), outside: text('Luar gedung','Outdoors'),
};
export const mapRooms = new Map(ROOM_DEFINITIONS.map(room => [room.id,room]));
// The early office rooms predate the bilingual chapter scripts.
const officeNames:Partial<Record<RoomId,string>> = {
  office:'Main Office',east_hall:'East Hall',server:'Server Room',archive:'Records Room',vault:'Midnight Vault',
  genset:'Generator Room & B2 Stairs',south_link:'South Atrium Passage',service_link:'Generator Service Passage',
  link:'North Passage',north_hall:'Department Hall',hrd:'HR Office',director:'Director’s Office',
  creative:'Creative Studio',meeting:'Conference Room',pantry:'Staff Kitchen',lounge:'Staff Lounge',
  nw_link:'West Security Passage',west_hall:'West Hall',mushola:'Prayer & Ablution Room',
  clinic:'Clinic & Nursing Room',studio:'Podcast Studio',storage:'Copy & Supply Room',personnel68:'Staff Photo Studio',
  atrium:'Atrium & Garden',reception:'Night Reception',canteen:'Night Shift Canteen',guard_post:'Guard Post',
  parking:'Staff Car Park',loading:'Loading Dock',glass_bridge23:'Printworks Glass Bridge',print_room23:'Old Print Room',
  darkroom23:'Laras’s Darkroom',print_service23:'Loading Dock Service Passage',operator24:'Operator’s Booth',
  cable_west24:'Printworks Cable Tunnel',cable_mid24:'Atrium Cable Tunnel',cable_east24:'Switchboard Cable Tunnel',
  aula_lobby25:'Seat G-13 Ticket Office',aula25:'Assembly Hall · Seat G-13',aula_stage25:'Revolving Stage',
  aula_back25:'Dressing Room & Backstage',aula_booth25:'Lighting Booth',wardrobe69:'Uniform Depot',
  press69:'Steam Press Room',claim69:'Lost Property Counter',foyer70:'Staff Cinema Foyer',
  gallery70:'Shadow Gallery',foley70:'Sound Effects Booth',projection70:'Projection Room',veranda71:'Glass Veranda',
  cistern71:'Rainwater Cistern',beds71:'Seedling Beds',arbor71:'Root Pergola',herbarium71:'Ningsih’s Herbarium',
  basement_hall:'B2 Service Hall',basement_control:'B2 Control Room',basement_archive:'B2 Sealed Archives',
  roof_cabin:'Rooftop Lift Cabin',rooftop:'Rooftop Radio & Antenna',helipad:'Evacuation Helipad',
  service_alley:'Service Alley',street_gate:'Street Gate',night_stop:'Midnight Bus Stop',
};
export const roomMapName=(room:RoomDefinition)=>language==='en'?(officeNames[room.id]??room.name):room.name;
const shortEnglish:Partial<Record<RoomId,string>>={
  office:'Office',server:'Server',archive:'Records',vault:'Vault',genset:'Generator',south_link:'Atrium',service_link:'Service',
  reception:'Reception',parking:'Car Park',atrium:'Atrium',canteen:'Canteen',guard_post:'Guard',north_hall:'North Hall',
  hrd:'HR',director:'Director',creative:'Studio',meeting:'Meeting',pantry:'Kitchen',lounge:'Lounge',nw_link:'West Link',
  mushola:'Prayer',clinic:'Clinic',studio:'Podcast',storage:'Supplies',cable_west24:'Printworks',cable_mid24:'Atrium Tunnel',cable_east24:'Switchboard',
};
export const shortMapName=(room:RoomDefinition,indonesian:string)=>language==='en'?(shortEnglish[room.id]??roomMapName(room)):indonesian;

export const mapSectors = groups.map(group => {
  const rooms = group.rooms.map(id => mapRooms.get(id)!);
  const ids = new Set(group.rooms);
  const footprints = rooms.flatMap(room => ROOM_FOOTPRINTS[room.id]);
  const doors = ROOM_DOORS.filter(door => ids.has(door.from) || ids.has(door.to));
  const neighbours = new Set(doors.flatMap(door => [door.from,door.to]).filter(id => !ids.has(id)));
  return { name:group.name, id:group.rooms[0], floor:episodeLevel(group.rooms[0]), rooms, ids, doors,
    neighbours:[...neighbours].map(id => mapRooms.get(id)!),
    minX:Math.min(...footprints.map(b=>b.minX)),maxX:Math.max(...footprints.map(b=>b.maxX)),
    minZ:Math.min(...footprints.map(b=>b.minZ)),maxZ:Math.max(...footprints.map(b=>b.maxZ)) };
});
const sectorsByRoom = new Map(mapSectors.flatMap(sector => sector.rooms.map(room => [room.id,sector] as const)));
export const sectorFor = (room:RoomId) => sectorsByRoom.get(room)!;

export function roomCenter(room:RoomDefinition) {
  // A bent corridor's bounding-box centre can be behind a wall.
  const largest = ROOM_FOOTPRINTS[room.id].reduce((a,b) =>
    (b.maxX-b.minX)*(b.maxZ-b.minZ) > (a.maxX-a.minX)*(a.maxZ-a.minZ) ? b : a);
  return { x:(largest.minX+largest.maxX)/2, z:(largest.minZ+largest.maxZ)/2 };
}
