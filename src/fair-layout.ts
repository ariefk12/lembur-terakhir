import {line,type Copy} from './fair-script';
const cells=[
 ['ticket82','ticket',-32,-20,-208,-196,0xb6946e],['ring82','ring',-20,-8,-208,-196,0xa77a64],
 ['barn82','barn',-8,10,-208,-196,0x8f9185],['arch82','arch',10,22,-208,-196,0xaf976d],
 ['wood82','wood',-20,-8,-196,-172,0xbaa182],['organ82','organ',-8,4,-196,-184,0x84999a],
 ['screen82','screen',-8,4,-184,-172,0xb29b86],['span82','span',4,16,-196,-172,0xa08c79]
] as const;
export type FairRoom=typeof cells[number][0];
export const fairRooms=cells.map(([id,k,minX,maxX,minZ,maxZ,color])=>({id,name:line(k),kind:'room' as const,color,bounds:{minX,maxX,minZ,maxZ}}));
export const inFair=(r:string)=>r.endsWith('82')&&fairRooms.some(c=>c.id===r);
export function perFairRoom<T>(fn:(r:typeof fairRooms[number])=>T){return Object.fromEntries(fairRooms.map(r=>[r.id,fn(r)])) as Record<FairRoom,T>;}
const links=[
 ['admit82','ticket82','ring82','x',-20,-201],['shed82','ring82','wood82','z',-14,-196],
 ['music82','wood82','organ82','x',-8,-190],['silk82','wood82','screen82','x',-8,-178],
 ['organSpan82','organ82','span82','x',4,-190],['screenSpan82','screen82','span82','x',4,-178],
 ['prop82','span82','barn82','z',7,-196],['shortcut82','barn82','ring82','x',-8,-201],['exit82','barn82','arch82','x',10,-201]
] as const;
export type FairDoor=typeof links[number][0];
export const fairDoors=links.map(([id,from,to,axis,x,z])=>({id,from,to,axis,position:{x,z},width:3,initiallyOpen:false,name:fairRooms.find(r=>r.id===to)!.name}));
function spot(room:FairRoom|'parking',x:number,z:number,k:Copy,y=1.12){return {room,x,z,y,label:line(k)};}
export const sites={
 tracks:spot('parking',8.9,43.2,'tracks',.8),entry:spot('parking',8.9,43.2,'entry',.92),relic:spot('parking',10.6,43.25,'relic'),
 back:spot('ticket82',-28.8,-199.0,'back'),rack:spot('ticket82',-26,-204.1,'rack'),
 ride:spot('ring82',-13.8,-203.7,'ride'),plate:spot('ring82',-15.8,-200.0,'plate',.7),
 bench:spot('wood82',-16.6,-191.9,'bench'),palm:spot('wood82',-15,-189.1,'palm'),
 photo:spot('wood82',-15.8,-181,'photo'),booth:spot('wood82',-11.2,-184,'booth'),
 roll:spot('organ82',-2.4,-191.5,'roll'),silk:spot('screen82',-2.4,-179.5,'silk'),
 rails:spot('span82',12.8,-184.4,'rails'),bell:spot('span82',13.2,-188.5,'bell'),
 mural:spot('barn82',0,-204.6,'mural'),cart:spot('barn82',6,-203.4,'cart'),
 gate:spot('arch82',15.8,-203.6,'gate'),decision:spot('arch82',18.4,-202.7,'decision'),
 parade:spot('arch82',18.6,-198.5,'parade'),rest:spot('wood82',-16.6,-191.9,'rest')
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],stationId:'fair82_'+id,detail:sites[id].label});
