import {line,type Copy} from './auction-script';
const cells=[
 ['terrace80','terrace',-32,-20,-138,-126,0x9da395],['hall80','hall',-20,-8,-138,-126,0xb09978],['store80','store',-8,4,-138,-126,0x997c63],['weigh80','weigh',4,16,-138,-126,0x809c97],
 ['booth80','carbon',-32,-20,-126,-114,0xa09b81],['quay80','quay',-20,-8,-126,-114,0xbba578],['sort80','seat',-8,4,-126,-114,0x9d9988],['lane80','lane',4,16,-126,-114,0x819096],
] as const;
export type AuctionRoom=typeof cells[number][0];
export const auctionRooms=cells.map(([id,key,minX,maxX,minZ,maxZ,color])=>({id,name:line(key),kind:'room' as const,color,bounds:{minX,maxX,minZ,maxZ}}));
export const inAuction=(room:string)=>room.endsWith('80')&&auctionRooms.some(r=>r.id===room);
export function perAuctionRoom<T>(fn:(r:typeof auctionRooms[number])=>T){return Object.fromEntries(auctionRooms.map(r=>[r.id,fn(r)])) as Record<AuctionRoom,T>;}
const links=[
 ['hallDoor80','terrace80','hall80','x',-20,-132],['storeDoor80','hall80','store80','x',-8,-132],['scaleDoor80','store80','weigh80','x',4,-132],
 ['laneDoor80','weigh80','lane80','z',14,-126],['sortDoor80','lane80','sort80','x',4,-120],['quayDoor80','sort80','quay80','x',-8,-120],
 ['boothDoor80','quay80','booth80','x',-20,-120],['gate80','quay80','hall80','z',-14,-126]
] as const;
export type AuctionDoor=typeof links[number][0];
export const auctionDoors=links.map(([id,from,to,axis,x,z])=>({id,from,to,axis,position:{x,z},width:2.6,initiallyOpen:false,name:auctionRooms.find(r=>r.id===to)!.name}));
function site(room:AuctionRoom|'loading',x:number,z:number,key:Copy,y=1.15){return {room,x,y,z,label:line(key)};}
export const sites={
 lid:site('loading',21.2,43.6,'lid'),entry:site('loading',21.2,43.6,'entry'),keepsake:site('loading',22.8,43.6,'keepsake'),
 back:site('terrace80',-29.8,-133.8,'back'),practice:site('hall80',-16.8,-134.6,'practice'),bench:site('hall80',-12.2,-134.55,'bench'),
 stack:site('store80',-2,-134.75,'stack'),scale:site('weigh80',10,-135,'scale'),flag:site('lane80',14,-121,'flag'),
 overlook:site('lane80',13.75,-123.6,'overlook'),signal:site('lane80',10,-123.65,'send',2.05),unload:site('lane80',5.55,-119.85,'unload'),
 stool:site('sort80',-1.8,-117.45,'stool'),hear:site('sort80',-1.8,-117.45,'hear'),copies:site('booth80',-26,-117.1,'copies'),
 gate:site('quay80',-14.9,-124.65,'gate'),rostrum:site('hall80',-14.55,-136.4,'rostrum'),deliver:site('quay80',-14.4,-116.15,'deliver')
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],stationId:'auction80_'+id,detail:sites[id].label});
export function height(room:string,p:{x:number;z:number}){if(room!=='lane80')return 0;return 1.05*Math.max(0,Math.min(1,(p.x-5.6)/2.5,(14.35-p.x)/2.5))*Math.max(0,Math.min(1,(-122.35-p.z)/.65));}
