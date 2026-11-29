import {line,type Copy} from './sign-script';

const bounds=[
  ['counter86','counter',-34,-22,-320,-308,0x8b856e],['trial86','trialRoom',-22,-10,-320,-308,0x677e78],
  ['plans86','plans',-10,2,-320,-308,0x888067],['passage86','passage',2,24,-320,-308,0x717d77],
  ['gallery86','gallery',-10,2,-308,-296,0x756f68],['letters86','letters',2,24,-308,-296,0x9d8a6f],
  ['angles86','angles',24,37,-308,-296,0x777668],['yard86','yard',24,37,-296,-284,0x88816c]
] as const;
export type SignRoom=typeof bounds[number][0];
export const signRooms=bounds.map(([id,key,minX,maxX,minZ,maxZ,color])=>({id,name:line(key),kind:'room' as const,color,bounds:{minX,maxX,minZ,maxZ}}));
export const inSign=(room:string)=>signRooms.some(r=>r.id===room);
export function perSignRoom<T>(fn:(r:typeof signRooms[number])=>T){
  return Object.fromEntries(signRooms.map(r=>[r.id,fn(r)])) as Record<SignRoom,T>;
}
const links=[
  ['trialDoor86','counter86','trial86','x',-22,-314],['plansDoor86','trial86','plans86','x',-10,-314],
  ['passDoor86','plans86','passage86','x',2,-314],['galleryDoor86','plans86','gallery86','z',-4,-308],
  ['passLetters86','passage86','letters86','z',20,-308],['galleryLetters86','gallery86','letters86','x',2,-298.4],
  ['anglesDoor86','letters86','angles86','x',24,-302],['yardDoor86','angles86','yard86','z',30.6,-296],
] as const;
export type SignDoor=typeof links[number][0];
export const signDoors=links.map(([id,from,to,axis,x,z])=>({id,from,to,axis,position:{x,z},width:3,initiallyOpen:false,name:signRooms.find(r=>r.id===to)!.name}));
function spot(room:SignRoom|'storage',x:number,z:number,key:Copy,y=1.12){return {room,x,z,y,label:line(key)};}

export const sites={
  entry:spot('storage',9.18,-18.55,'entry',1.14),
  back:spot('counter86',-32.05,-310.4,'back'),loan:spot('counter86',-27.1,-315.8,'loan'),
  yardLink:spot('counter86',-31.0,-317.6,'yardLink'),
  trial:spot('trial86',-17.65,-315,'trial'),watchMat:spot('trial86',-15.2,-310.7,'watchMat',.6),
  diagram:spot('plans86',-5.2,-315.4,'diagram'),floor:spot('plans86',-2.45,-312.6,'floor',.55),
  signA:spot('passage86',5.8,-315.75,'signA'),signB:spot('passage86',13.75,-317.95,'signB'),
  nearNook:spot('passage86',7.0,-310.35,'nearNook',.72),farNook:spot('passage86',19.2,-310.35,'farNook',.72),
  plate:spot('passage86',21.5,-311.8,'plate'),
  latchA:spot('gallery86',-4.9,-305.9,'latchA'),pillar:spot('gallery86',-4.2,-302.45,'pillar',.71),
  latchB:spot('gallery86',-3.0,-302.15,'latchB'),bolts:spot('gallery86',-.6,-298.2,'bolts'),
  bench:spot('letters86',14.3,-304.4,'bench'),
  angleBench:spot('angles86',26.35,-303.5,'angleBench',.74),anglePath:spot('angles86',33.85,-303.5,'anglePath',.74),
  viewDesk:spot('angles86',30.1,-305.9,'viewDesk'),hinge:spot('angles86',30.0,-301.3,'hinge'),
  relayA:spot('angles86',32.95,-298.35,'relayA'),relayB:spot('yard86',28.0,-292.9,'relayB'),
  shortcut:spot('yard86',25.85,-288.9,'shortcut'),decision:spot('yard86',27.6,-289.8,'decision'),
  gate:spot('yard86',32.15,-288.55,'gate'),name:spot('yard86',34.9,-291.0,'name'),
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],stationId:'sign86_'+id,detail:sites[id].label});
export const officeSpawn={x:9.22,z:-17.36},counterSpawn={x:-31.2,z:-311.9},yardSpawn={x:27.0,z:-288.9};
export const trialStart={x:-16.1,z:-317.65};
export const trialStops=[-19.55,-12.45] as const;
export const passageNodes={
  start:{x:8.2,z:-314.3}, loadingTurn:{x:12.95,z:-315.55}, aisleTurn:{x:14,z:-312.45},
  bay:{x:21.2,z:-317.6}, aisleEnd:{x:22,z:-310.9},
};
export const galleryBoards=[{x:-4,z:-304.45},{x:-4,z:-299.95}] as const;
export const relayPath=[{x:30.6,z:-303.65},{x:30.6,z:-294.4},{x:32.15,z:-289.6},{x:32.15,z:-285.0}] as const;
