import {line,type Copy} from './exhibit-script';
const cells=[
 ['foyer74','foyer',-4,-31,0xa9906d],['gallery74','gallery',-4,-39,0x899b8a],['studio74','studio',4,-39,0xb09977],['store74','store',12,-39,0x84928a],
 ['press74','press',20,-39,0xa08171],['fold74','fold',4,-31,0x809ca0],['rest74','rest',12,-31,0xb4997c],['balcony74','balcony',20,-31,0x8a9ca9],
] as const;
export type ExhibitRoom=typeof cells[number][0];
export const exhibitRooms=cells.map(([id,k,x,z,color])=>({id,name:line(k),color,kind:'room' as const,bounds:{minX:x-4,maxX:x+4,minZ:z-4,maxZ:z+4}}));
export function perExhibitRoom<T>(fn:(r:typeof exhibitRooms[number])=>T){return Object.fromEntries(exhibitRooms.map(r=>[r.id,fn(r)])) as Record<ExhibitRoom,T>;}
export const inExhibit=(r:string)=>exhibitRooms.some(room=>room.id===r);
const joins=[
 ['foyerGallery74','foyer74','gallery74','z',-4,-35,true],['galleryStudio74','gallery74','studio74','x',0,-39,true],
 ['studioStore74','studio74','store74','x',8,-39,false],['storePress74','store74','press74','x',16,-39,false],
 ['foyerFold74','foyer74','fold74','x',0,-31,false],['foldStudio74','fold74','studio74','z',4,-35,false],
 ['foldRest74','fold74','rest74','x',8,-31,false],['restBalcony74','rest74','balcony74','x',16,-31,false],
] as const;
export type ExhibitDoor=typeof joins[number][0];
export const exhibitDoors=joins.map(([id,from,to,axis,x,z,initiallyOpen])=>({id,from,to,axis,position:{x,z},initiallyOpen,width:2.4,name:exhibitRooms.find(r=>r.id===to)!.name}));
function spot(room:ExhibitRoom|'atrium',x:number,z:number,key:Copy,y=1.08){return {room,x,z,y,label:line(key)};}
export const spots={
 tiny:spot('atrium',-.3,15.3,'tiny'),enter:spot('atrium',-2.8,14.12,'enter'),back:spot('foyer74',-6.7,-27.65,'back'),guest:spot('foyer74',-2,-27.9,'guest'),
 plans:spot('gallery74',-5.7,-41.8,'plans'),model:spot('studio74',5.45,-40.5,'model'),rack:spot('store74',9.7,-36.8,'rack'),pullHandle:spot('store74',12.8,-36.8,'pullHandle'),
 cover:spot('store74',12,-38.18,'mark',.17),clear:spot('store74',15,-39,'clear'),plate:spot('press74',20,-41.9,'plate'),pipe:spot('fold74',1.9,-28.3,'pipe'),tile:spot('fold74',5.8,-28.6,'tile',.16),
 hook:spot('fold74',4.9,-34.2,'hook'),furniture:spot('rest74',10.35,-33.9,'furniture'),photo:spot('rest74',13.75,-34,'photo'),
 ledger:spot('rest74',14,-28,'ledger'),hinges:spot('balcony74',20,-33.9,'hinges'),publicStair:spot('balcony74',22.8,-32.3,'publicStair'),staffStair:spot('balcony74',22.8,-29.8,'staffStair'),
 visitor:spot('gallery74',-6.7,-37,'visitor'),worker:spot('rest74',10,-28.6,'worker'),
};
export type Spot=keyof typeof spots;
