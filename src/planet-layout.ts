import {line,type Copy} from './planet-script';
const cells=[
 ['foyer78','foyer',16,26,-78,-66,0xa08768],['shop78','shop',26,38,-78,-66,0x728d92],
 ['dome78','dome',38,50,-78,-66,0x525b78],['eclipse78','eclipse',50,62,-78,-66,0x847b89],
 ['hall78','hall',50,62,-66,-54,0x576978],['tower78','tower',50,62,-54,-45,0x758a91],
 ['terrace78','terrace',38,50,-54,-45,0x9a8d7b],['booth78','booth',38,50,-66,-54,0x99846c],
] as const;
export type PlanetRoom=typeof cells[number][0];
export const planetRooms=cells.map(([id,k,minX,maxX,minZ,maxZ,color])=>({id,name:line(k),kind:'room' as const,color,bounds:{minX,maxX,minZ,maxZ}}));
export const inPlanet=(room:string)=>planetRooms.some(r=>r.id===room);
export function perPlanetRoom<T>(fn:(r:typeof planetRooms[number])=>T){return Object.fromEntries(planetRooms.map(r=>[r.id,fn(r)])) as Record<PlanetRoom,T>;}
const links=[
 ['work78','foyer78','shop78','x',26,-72],['sky78','shop78','dome78','x',38,-72],['light78','dome78','eclipse78','x',50,-72],['loop78','eclipse78','hall78','z',56,-66],['sight78','hall78','tower78','z',56,-54],['east78','tower78','terrace78','x',50,-49.5],['film78','terrace78','booth78','z',44,-54]
] as const;
export type PlanetDoor=typeof links[number][0];
export const planetDoors=links.map(([id,from,to,axis,x,z])=>({id,from,to,axis,position:{x,z},width:2.8,floorY:['sight78','east78','film78'].includes(id)?1.12:0,initiallyOpen:false,name:planetRooms.find(r=>r.id===to)!.name}));
export const ramp=(v:number)=>Math.max(0,Math.min(1,v));
export function ground(room:string,p:{x:number;z:number},trial:boolean,hall:boolean){
 if(room==='shop78'&&trial&&Math.abs(p.z+72)<.98)return .4*ramp((p.x-29.4)/1.2)*ramp((35.8-p.x)/1.2);
 if(room==='hall78'){
  const onSpan=hall&&Math.abs(p.x-56)<1.12||p.x>=59.5;
  return onSpan||p.z>=-58?1.12*ramp((p.z+62.4)/4.4):0;
 }
 if(room==='tower78'||room==='terrace78')return 1.12;
 return room==='booth78'?1.12*ramp((p.z+63)/7):0;
}
function spot(room:PlanetRoom|'creative',x:number,z:number,k:Copy,y=1.10){return {room,x,z,y:y+ground(room,{x,z},true,true),label:line(k)};}
export const sites={
 ticketDrawer:spot('creative',25.57,-17.40,'entry'),entry:spot('creative',25.58,-16.53,'ride'),back:spot('foyer78',17.28,-67.35,'back'),ticket:spot('foyer78',21.3,-75.8,'ticket'),shortcut:spot('foyer78',24.4,-67.2,'shortcut'),
 trial:spot('shop78',28.65,-72,'trial'),endTrial:spot('shop78',35.75,-72,'endTrial'),seat:spot('dome78',42.8,-72.6,'seat'),wrongSeat:spot('dome78',42.8,-75.6,'otherSeat'),exitSign:spot('dome78',48.55,-74.1,'exitSign'),
 mask:spot('eclipse78',55,-75.65,'mask'),globe:spot('hall78',56,-64.12,'globe'),frame:spot('hall78',54.2,-63.45,'frame'),alcove:spot('hall78',60.64,-60.0,'alcove'),endHall:spot('hall78',56,-55.85,'endHall'),
 slitA:spot('tower78',52.0,-52.35,'slitA'),slitB:spot('tower78',52.0,-46.9,'slitB'),shutters:spot('terrace78',40.25,-48.0,'shutters'),latch:spot('terrace78',39.45,-52.4,'latch'),
 ratri:spot('booth78',46.55,-63.80,'ratri'),crank:spot('booth78',43.1,-63.85,'crank'),morning:spot('terrace78',43.1,-46.25,'morning'),
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],stationId:'planet78_'+id,detail:sites[id].label});
