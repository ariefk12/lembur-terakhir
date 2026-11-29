import {line,type Copy} from './kite-script';
const cells=[
 ['yard81','yard',-32,-20,-166,-154,0xc6b58e],['shop81','shop',-20,-8,-166,-154,0xb19b73],['tank81','tank',-8,4,-166,-154,0x859c99],['roof81','roof',4,16,-166,-154,0x8796a1],
 ['hut81','hut',-32,-20,-154,-142,0xb69c77],['board81','sign',-20,-8,-154,-142,0xa7a7a0],['slats81','slats',-8,4,-154,-142,0x99a28f],['kitchen81','kitchen',4,16,-154,-142,0xc5a58e],
] as const;
export type KiteRoom=typeof cells[number][0];
export const kiteRooms=cells.map(([id,k,minX,maxX,minZ,maxZ,color])=>({id,name:line(k),kind:'room' as const,color,bounds:{minX,maxX,minZ,maxZ}}));
export const inKite=(room:string)=>room.endsWith('81')&&kiteRooms.some(r=>r.id===room);
export function perKiteRoom<T>(fn:(r:typeof kiteRooms[number])=>T){return Object.fromEntries(kiteRooms.map(r=>[r.id,fn(r)])) as Record<KiteRoom,T>;}
const links=[
 ['work81','yard81','shop81','x',-20,-160],['loft81','shop81','tank81','x',-8,-160],['ridge81','tank81','roof81','x',4,-160],
 ['descent81','tank81','slats81','z',-2,-154],['roofKitchen81','roof81','kitchen81','z',13,-154],['slatKitchen81','slats81','kitchen81','x',4,-148],
 ['balcony81','slats81','board81','x',-8,-148],['watch81','board81','hut81','x',-20,-148],['side81','hut81','yard81','z',-26,-154]
] as const;
export type KiteDoor=typeof links[number][0];
export const kiteDoors=links.map(([id,from,to,axis,x,z])=>({id,from,to,axis,position:{x,z},width:2.8,initiallyOpen:false,name:kiteRooms.find(r=>r.id===to)!.name}));
function site(room:KiteRoom|'guard_post',x:number,z:number,k:Copy,y=1.13){return {room,x,y,z,label:line(k)};}
export const sites={
 spool:site('guard_post',16.35,28.75,'spool'),entry:site('guard_post',16.35,28.75,'entry'),relic:site('guard_post',15.0,28.65,'relic'),
 back:site('yard81',-29.8,-157.1,'back'),lesson:site('yard81',-26,-162.6,'lesson'),fan:site('shop81',-14,-162.5,'fan'),vane:site('tank81',-2,-162.45,'vane'),
 roofGhost:site('roof81',6.1,-159.85,'roofGhost'),lowGhost:site('slats81',-2,-152.18,'lowGhost'),roofTail:site('roof81',5.65,-161.8,'recover'),lowTail:site('slats81',-4.15,-152,'recover'),
 nook1:site('roof81',7.25,-162.05,'nook1'),nook2:site('roof81',11.0,-161.75,'nook2'),nook3:site('roof81',13.05,-157.1,'nook3'),
 vent1:site('slats81',-4.75,-149.55,'vent1'),vent2:site('slats81',1.45,-146.45,'vent2'),
 porchLamp:site('kitchen81',7.30,-144.7,'replyView'),hutLamp:site('hut81',-23.39,-145.23,'replyView'),
 demo:site('kitchen81',10.1,-144.85,'demo'),fold:site('kitchen81',10.1,-144.85,'fold'),
 chair:site('hut81',-26.1,-145.32,'chair'),decision:site('hut81',-26.1,-145.32,'decision'),teach:site('hut81',-26.1,-145.32,'teach'),
 board:site('board81',-14.5,-145.36,'board'),launchPost:site('board81',-14.5,-145.36,'launchPost')
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],stationId:'kite81_'+id,detail:sites[id].label});
export const ringPosition=(fix:string)=>({x:fix==='stand'?-11.75:-15.85,z:-147.3});
export function roofHeight(room:string,p:{x:number;z:number}){
 if(room!=='roof81')return 0;
 return Math.max(0,Math.min(1,(p.x-4)/2.2,(-154-p.z)/2.3))*.88;
}
