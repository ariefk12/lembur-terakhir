import {line,type Copy} from './daycare-script';
const cells=[
 ['counter75','counter',-56,-48,-43,-27,0xb99c78],['locker75','locker',-48,-40,-43,-27,0x8faaa1],
 ['nap75','nap',-40,-32,-43,-35,0xb6a191],['play75','play',-40,-32,-35,-27,0xb49c70],
 ['tunnel75','tunnel',-32,-24,-43,-27,0xae9084],['booth75','booth',-24,-16,-43,-35,0x83a398],
 ['walk75','walk',-24,-16,-35,-27,0x657f84],['terrace75','terrace',-16,-9,-35,-27,0xa9a28a],
] as const;
export type DayRoom=typeof cells[number][0];
export const dayRooms=cells.map(([id,key,minX,maxX,minZ,maxZ,color])=>({id,name:line(key),color,kind:'room' as const,bounds:{minX,maxX,minZ,maxZ}}));
export const inDaycare=(id:string)=>dayRooms.some(r=>r.id===id);
export function perDayRoom<T>(fn:(r:typeof dayRooms[number])=>T){return Object.fromEntries(dayRooms.map(r=>[r.id,fn(r)])) as Record<DayRoom,T>;}
const links=[
 ['lock75','counter75','locker75','x',-48,-35],['sleep75','locker75','nap75','x',-40,-39],['toys75','locker75','play75','x',-40,-31],
 ['pillowN75','nap75','tunnel75','x',-32,-39],['pillowS75','play75','tunnel75','x',-32,-31],
 ['care75','tunnel75','booth75','x',-24,-39],['canopy75','booth75','walk75','z',-20,-35],['porch75','walk75','terrace75','x',-16,-31],
] as const;
export type DayDoor=typeof links[number][0];
export const dayDoors=links.map(([id,from,to,axis,x,z])=>({id,from,to,axis,position:{x,z},initiallyOpen:false,width:2.4,name:dayRooms.find(r=>r.id===to)!.name}));
function spot(room:DayRoom|'canteen',x:number,z:number,key:Copy,y=1.12){return {room,x,z,y,label:line(key)};}
export const sites={
 bell:spot('canteen',-12.8,14.12,'bell'),hatch:spot('canteen',-12.8,14.12,'hatch'),enter:spot('canteen',-15,14.12,'enter'),
 back:spot('counter75',-54.1,-28,'back'),papers:spot('counter75',-52,-41.9,'papers'),drawer:spot('counter75',-54.4,-39,'drawer'),quick:spot('counter75',-50.2,-28,'quick'),
 soles:spot('locker75',-45.4,-38.3,'soles'),mat:spot('locker75',-45,-35.6,'mat',.25),frame:spot('locker75',-42,-35.6,'frame',.28),
 rug:spot('nap75',-38.5,-39,'rug',.62),napEnd:spot('nap75',-33.3,-39,'napEnd',.30),
 duck:spot('play75',-38.5,-31,'duck',.64),playEnd:spot('play75',-33.3,-31,'playEnd',.30),
 curtain:spot('tunnel75',-29.1,-36.2,'curtain'),pass:spot('tunnel75',-26.4,-35.55,'pass',.30),
 switches:spot('booth75',-20.7,-40.8,'switches'),carbon:spot('booth75',-18.8,-40.8,'carbon'),book:spot('booth75',-20.7,-40.8,'book'),
 dark:spot('walk75',-20.2,-33.8,'dark',.32),shortcut:spot('walk75',-18.1,-28.1,'shortcut'),
 trays:spot('terrace75',-13.7,-28.2,'trays'),latch:spot('terrace75',-11.4,-28.2,'latch'),sill:spot('terrace75',-11.3,-29.4,'sill',.35),umbrella:spot('terrace75',-11.5,-32.6,'umbrella'),
};
export type Site=keyof typeof sites;
export const stationPoint=(id:Site)=>({...sites[id],detail:sites[id].label,stationId:'daycare75_'+id});
