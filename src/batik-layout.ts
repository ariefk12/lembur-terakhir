import {line,type Copy} from './batik-script';
const cells=[
 ['sample79','lobby',-32,-20,-110,-98,0xae8864],['pattern79','pattern',-20,-8,-110,-98,0xb89770],['baths79','baths',-8,4,-110,-98,0x668788],['rails79','rails',4,18,-110,-98,0x847968],
 ['stamps79','stamps',4,18,-98,-86,0xa07b58],['rain79','rain',-8,4,-98,-86,0x7b8e85],['seams79','seams',-20,-8,-98,-86,0xb59775],['gallery79','gallery',-32,-20,-98,-86,0xa98e75],
] as const;
export type BatikRoom=typeof cells[number][0];
export const batikRooms=cells.map(([id,k,minX,maxX,minZ,maxZ,color])=>({id,name:line(k),kind:'room' as const,color,bounds:{minX,maxX,minZ,maxZ}}));
export const inBatik=(r:string)=>batikRooms.some(room=>room.id===r);
export function perBatikRoom<T>(fn:(r:typeof batikRooms[number])=>T){return Object.fromEntries(batikRooms.map(r=>[r.id,fn(r)])) as Record<BatikRoom,T>;}
const links=[
 ['pola79','sample79','pattern79','x',-20,-104],['bak79','pattern79','baths79','x',-8,-104],['rel79','baths79','rails79','x',4,-104],
 ['cap79','rails79','stamps79','z',15,-98],['talang79','stamps79','rain79','x',4,-92],['jahit79','rain79','seams79','x',-8,-92],
 ['galeri79','seams79','gallery79','x',-20,-92],['selot79','gallery79','sample79','z',-26,-98]
] as const;
export type BatikDoor=typeof links[number][0];
export const batikDoors=links.map(([id,from,to,axis,x,z])=>({id,from,to,axis,position:{x,z},width:2.6,initiallyOpen:false,name:batikRooms.find(r=>r.id===to)!.name}));
export function height(room:string,p:{x:number;z:number}){
 if(room!=='rails79'||p.z> -106.9)return 0;
 return 1.48*Math.max(0,Math.min(1,(p.x-6.8)/3,(16.5-p.x)/3))*Math.min(1,(-106.9-p.z)/.65);
}
function site(room:BatikRoom|'hrd',x:number,z:number,key:Copy,y=1.12){return {room,x,y,z,label:line(key)};}
export const sites={
 frame:site('hrd',15.02,-17.65,'frame',1.5),entry:site('hrd',15.0,-16.55,'entry'),back:site('sample79',-30.6,-100.05,'back'),sample:site('sample79',-26,-107.3,'sample'),
 desk:site('pattern79',-14.8,-107.1,'desk'),vat:site('baths79',-3.4,-107,'vat'),repair:site('baths79',.40,-106.75,'repair'),
 rack:site('rails79',6.24,-101.55,'rack'),lever:site('rails79',7.5,-104.2,'lever'),landing:site('rails79',15.2,-101.4,'landing'),
 cabinet:site('stamps79',12.5,-89.1,'cabinet'),line:site('rain79',-1.9,-94,'line'),gutterA:site('rain79',1.45,-95.65,'gutterA'),gutterB:site('rain79',-5.4,-95.55,'gutterB'),
 doors:site('gallery79',-26,-88.65,'doors'),latch:site('gallery79',-27.85,-96.83,'latch'),stitch:site('seams79',-13.9,-89,'stitch'),hang:site('gallery79',-26,-88.65,'hang'),finish:site('gallery79',-26,-88.65,'finish')
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],stationId:'batik79_'+id,detail:sites[id].label});
