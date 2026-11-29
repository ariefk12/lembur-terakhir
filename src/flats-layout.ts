import {line,type Copy} from './flats-script';
const cells=[
 ['post77','post',-44,-36,-66,-50,0xb99a71],['kitchen77','kitchen',-36,-28,-66,-50,0x8aa69a],
 ['yard77','yard',-28,-20,-66,-50,0xad9277],['sew77','sew',-20,-12,-66,-58,0xb38e83],
 ['wash77','wash',-20,-12,-58,-50,0x88a5ae],['gallery77','gallery',-12,-4,-66,-50,0xa7876b],
 ['landing77','landing',-4,4,-66,-50,0x9c9b86],['flat77','flat',4,12,-66,-50,0xbd997f],
] as const;
export type FlatsRoom=typeof cells[number][0];
export const flatsRooms=cells.map(([id,key,minX,maxX,minZ,maxZ,color])=>({id,name:line(key),color,kind:'room' as const,bounds:{minX,maxX,minZ,maxZ}}));
export const inFlats=(id:string)=>flatsRooms.some(r=>r.id===id);
export function perFlatsRoom<T>(fn:(r:typeof flatsRooms[number])=>T){return Object.fromEntries(flatsRooms.map(r=>[r.id,fn(r)])) as Record<FlatsRoom,T>;}
const links=[
 ['cook77','post77','kitchen77',-36,-58],['court77','kitchen77','yard77',-28,-58],['thread77','yard77','sew77',-20,-62],['water77','yard77','wash77',-20,-54],
 ['linen77','sew77','gallery77',-12,-62],['linenBack77','wash77','gallery77',-12,-54],['flight77','gallery77','landing77',-4,-58],['home77','landing77','flat77',4,-58],
] as const;
export type FlatsDoor=typeof links[number][0];
export const flatsDoors=links.map(([id,from,to,x,z])=>({id,from,to,axis:'x' as const,position:{x,z},width:2.8,initiallyOpen:false,name:flatsRooms.find(r=>r.id===to)!.name}));
export const height=(x:number)=>Math.min(2.7,Math.max(0,(x+12)*.36));
function site(room:FlatsRoom|'canteen',x:number,z:number,key:Copy,y=1.18){return {room,x,z,y:y+(room==='canteen'?0:height(x)),label:line(key)};}
export const sites={
 entry:site('canteen',-20.94,18.55,'entry'),back:site('post77',-42.75,-51.28,'back'),cup:site('post77',-40.25,-64.45,'cup'),practice:site('post77',-37.75,-62.35,'practice'),
 sugar:site('kitchen77',-33.9,-63.62,'sugar'),window:site('kitchen77',-30.1,-64.65,'window'),wrap:site('kitchen77',-30.5,-53.12,'wrap'),
 archA:site('yard77',-25.75,-61.45,'archA'),archB:site('yard77',-22.35,-54.85,'archB'),stairs:site('yard77',-25.25,-51.4,'stairs'),
 cloth:site('sew77',-16.6,-64.18,'cloth'),tray:site('wash77',-15.4,-51.55,'tray'),peg:site('gallery77',-9.25,-63.95,'peg'),winch:site('gallery77',-6.65,-62.6,'winch'),
 latch:site('landing77',-2.35,-51.55,'latch'),grille:site('landing77',3.22,-60.32,'grille'),doorA:site('landing77',3.22,-62.65,'doorA'),doorB:site('landing77',3.17,-58.25,'doorB'),
 invite:site('landing77',3.17,-58.25,'invite'),table:site('flat77',8,-61.65,'table'),sendInvite:site('landing77',.9,-52.95,'sendInvite')
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],detail:sites[id].label,stationId:'flats77_'+id});
