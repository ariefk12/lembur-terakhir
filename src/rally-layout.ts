import {line,type Copy} from './rally-script';
const cells=[
 ['hall76','hall',-32,-24,52,68,0xb39568],['gear76','gear',-24,-16,52,68,0x899a95],
 ['warm76','warm',-16,-4,52,68,0x5b8979],['stands76','upper',-4,4,52,60,0xab8062],
 ['under76','lower',-4,4,60,68,0x776e66],['score76','booth',4,12,52,68,0x84919a],
 ['final76','finalCourt',12,24,52,68,0x568980],['yard76','yard',24,32,52,68,0x8f9184],
] as const;
export type RallyRoom=typeof cells[number][0];
export const rallyRooms=cells.map(([id,key,minX,maxX,minZ,maxZ,color])=>({id,name:line(key),color,kind:'room' as const,bounds:{minX,maxX,minZ,maxZ}}));
export function perRallyRoom<T>(fn:(r:typeof rallyRooms[number])=>T){return Object.fromEntries(rallyRooms.map(r=>[r.id,fn(r)])) as Record<RallyRoom,T>;}
export const inRally=(id:string)=>rallyRooms.some(r=>r.id===id);
const links=[
 ['hallGear76','hall76','gear76',-24,60],['gearWarm76','gear76','warm76',-16,60],
 ['warmStands76','warm76','stands76',-4,56],['warmUnder76','warm76','under76',-4,64],
 ['standsScore76','stands76','score76',4,56],['underScore76','under76','score76',4,64],
 ['scoreFinal76','score76','final76',12,62],['finalYard76','final76','yard76',24,62],
] as const;
export type RallyDoor=typeof links[number][0];
export const rallyDoors=links.map(([id,from,to,x,z])=>({id,from,to,axis:'x' as const,position:{x,z},initiallyOpen:false,width:2.6,name:rallyRooms.find(r=>r.id===to)!.name}));
function site(room:RallyRoom|'parking',x:number,z:number,k:Copy,y=1.12){return {room,x,z,y,label:line(k)};}
export const sites={
 window:site('parking',-.8,44.95,'window',1.49),entry:site('parking',-3.15,44.96,'entry'),
 back:site('hall76',-30.25,66.9,'back'),tile:site('hall76',-28,56.65,'tile',1.1),photo:site('hall76',-25.4,59.05,'photo'),cabinet:site('hall76',-29.9,53.6,'case'),
 rack:site('gear76',-20.7,56.0,'rack'),serve:site('warm76',-10,64.25,'serve',.58),quick:site('warm76',-6.55,66.95,'quick'),
 seatA:site('stands76',-2.95,56.12,'seatA'),seatB:site('stands76',-.64,56.12,'seatB',1.43),perch:site('stands76',2.33,54.72,'perch',1.76),
 mat:site('under76',-2.75,64.0,'mat',.71),prints:site('under76',2.45,64.95,'prints'),
 rail:site('score76',7.55,54.35,'rail'),score:site('score76',9.92,54.35,'score'),hook:site('score76',6.3,66.92,'hook'),report:site('score76',9.65,65.85,'report'),
 match:site('final76',18,64.25,'match',.58),bench:site('final76',21.6,59.03,'bench'),
 first:site('yard76',26.5,59.1,'first'),second:site('yard76',29.35,59.1,'second'),
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],stationId:'rally76_'+id,detail:sites[id].label});
export function standHeight(x:number,z:number){return z>=53.5&&z<=58.5&&x>=-3.6&&x<=3.7?Math.min(.78,(x+3.6)*.30,(3.7-x)*.46):0;}
