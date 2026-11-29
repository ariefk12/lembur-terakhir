import {line, type Copy} from './ice-script';

const cells = [
  ['intake84','intake',-32,-20,-250,-238,0x6e939a], ['mold84','mold',-20,-8,-250,-238,0x838e96],
  ['valve84','valve',-8,4,-250,-238,0x6c8290], ['rail84','rail',4,16,-250,-238,0x568495],
  ['steam84','steam',-8,4,-238,-226,0x8a9ea2], ['stock84','stock',4,16,-238,-226,0x67929e],
  ['record84','record',16,28,-238,-226,0x7c8992], ['yard84','yard',16,28,-226,-214,0x9e9d91]
] as const;
export type IceRoom = typeof cells[number][0];
export const iceRooms = cells.map(([id,key,minX,maxX,minZ,maxZ,color]) => ({id,name:line(key),kind:'room' as const,color,bounds:{minX,maxX,minZ,maxZ}}));
export const inIce = (room: string) => iceRooms.some(r => r.id === room);
export function perIceRoom<T>(fn: (r: typeof iceRooms[number]) => T) {
  return Object.fromEntries(iceRooms.map(r => [r.id, fn(r)])) as Record<IceRoom,T>;
}

const links = [
  ['moldDoor84','intake84','mold84','x',-20,-244], ['valveDoor84','mold84','valve84','x',-8,-244],
  ['railDoor84','valve84','rail84','x',4,-244], ['steamDoor84','valve84','steam84','z',-2,-238],
  ['railStock84','rail84','stock84','z',13,-238], ['steamStock84','steam84','stock84','x',4,-232],
  ['recordDoor84','stock84','record84','x',16,-232], ['yardDoor84','record84','yard84','z',22,-226],
] as const;
export type IceDoor = typeof links[number][0];
export const iceDoors = links.map(([id,from,to,axis,x,z]) => ({
  id,from,to,axis,position:{x,z},width:3,initiallyOpen:false,name:iceRooms.find(r=>r.id===to)!.name,
}));
function spot(room: IceRoom|'loading', x: number, z: number, key: Copy, y = 1.1) {
  return {room,x,z,y,label:line(key)};
}
export const sites = {
  entry:spot('loading',15.6,42.0,'entry',1.0),
  dockTray:spot('loading',15.6,42.0,'dockTray',1.0),
  back:spot('intake84',-30.0,-240.1,'back'),
  intakeDesk:spot('intake84',-25.5,-245.5,'intakeDesk'),
  yardLink:spot('intake84',-29.7,-247.1,'yardLink'),
  moldDesk:spot('mold84',-15.2,-246.2,'moldDesk'),
  returns:spot('mold84',-10.5,-247.4,'returns'),
  branch:spot('valve84',-1.2,-245.5,'branch'),
  trolley:spot('rail84',6.5,-245.2,'trolley'),
  alcoveA:spot('rail84',6.8,-241.2,'alcoveA',.83),
  alcoveB:spot('rail84',11.75,-247.4,'alcoveB',.83),
  railProof:spot('rail84',13.5,-245.8,'railProof'),
  louvers:spot('steam84',-4.5,-230.1,'louvers'),
  steamProof:spot('steam84',1.7,-229.5,'steamProof'),
  inspection:spot('stock84',8.3,-235.0,'inspection'),
  block:spot('stock84',12.3,-230.9,'block'),
  glass:spot('record84',21.9,-232.5,'glass'),
  yardValve:spot('yard84',18.4,-221.2,'yardValve'),
  yardGrate:spot('yard84',21.2,-221.9,'yardGrate'),
  shortcut:spot('yard84',18.6,-216.1,'shortcut'),
  latch:spot('yard84',24.6,-218.6,'latch'),
  report:spot('yard84',25.4,-223.2,'report'),
  handoff:spot('yard84',26.1,-216.0,'handoff'),
};
export type Site = keyof typeof sites;
export const point = (id: Site) => ({...sites[id],stationId:'ice84_'+id,detail:sites[id].label});
export const officeSpawn = {x:15.6,z:40.25};
export const intakeSpawn = {x:-29.0,z:-241.5};
export const yardSpawn = {x:19.7,z:-217.2};
export const railTrack = {start:14.6, gap:9.1, end:5.4, z:-244};
export const steamTrack = {start:-1.25, end:3.35, z:-232};
export const studyTrack = {start:2.5, gap:.50, end:-3.6, z:-247.4};
export const yardTrack = {start:25.8, gap:21.0, end:17.7, z:-221.9};
