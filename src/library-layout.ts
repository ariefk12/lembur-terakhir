import {line,type Copy} from './library-script';

const cells=[
  ['garage85','garage',-32,-20,-286,-274,0x8c7f68],['covers85','covers',-20,-8,-286,-274,0x82765f],
  ['booth85','booth',-8,4,-286,-274,0x616b66],['stacks85','stacks',4,16,-286,-274,0x827561],
  ['porch85','porch',-8,4,-274,-262,0x748c82],['bindery85','bindery',4,16,-274,-262,0x8f826d],
  ['pictures85','pictures',16,28,-274,-262,0x887565],['terrace85','terrace',16,28,-262,-250,0x999775],
] as const;
export type LibraryRoom=typeof cells[number][0];
export const libraryRooms=cells.map(([id,key,minX,maxX,minZ,maxZ,color])=>({id,name:line(key),kind:'room' as const,color,bounds:{minX,maxX,minZ,maxZ}}));
export const inLibrary=(room:string)=>libraryRooms.some(r=>r.id===room);
export function perLibraryRoom<T>(fn:(r:typeof libraryRooms[number])=>T){
  return Object.fromEntries(libraryRooms.map(r=>[r.id,fn(r)])) as Record<LibraryRoom,T>;
}
const links=[
  ['coversDoor85','garage85','covers85','x',-20,-280],['boothDoor85','covers85','booth85','x',-8,-280],
  ['stacksDoor85','booth85','stacks85','x',4,-280],['porchDoor85','booth85','porch85','z',-2,-274],
  ['stacksBind85','stacks85','bindery85','z',13,-274],['porchBind85','porch85','bindery85','x',4,-268],
  ['picturesDoor85','bindery85','pictures85','x',16,-268],['terraceDoor85','pictures85','terrace85','z',22,-262],
] as const;
export type LibraryDoor=typeof links[number][0];
export const libraryDoors=links.map(([id,from,to,axis,x,z])=>({id,from,to,axis,position:{x,z},width:3,initiallyOpen:false,name:libraryRooms.find(r=>r.id===to)!.name}));
function spot(room:LibraryRoom|'clinic',x:number,z:number,key:Copy,y=1.1){return {room,x,z,y,label:line(key)};}
export const sites={
  entry:spot('clinic',-3.69,-16.84,'entry',1.02),
  exit:spot('garage85',-30.3,-276.2,'exit'),
  van:spot('garage85',-26,-281.6,'van'),
  garageShortcut:spot('garage85',-29.3,-283.8,'garageShortcut'),
  practice:spot('covers85',-15.2,-281.3,'practice'),
  lesson:spot('booth85',-2.7,-281.7,'lesson'),
  wheel:spot('stacks85',6.4,-280.4,'wheel'),
  nookNear:spot('stacks85',6.25,-276.75,'nookNear'),
  nookFar:spot('stacks85',12.4,-276.75,'nookFar'),
  catalog:spot('stacks85',13.75,-280.9,'catalog'),
  tableA:spot('porch85',-5.7,-270.25,'tableA'),
  tableB:spot('porch85',-1.8,-267.2,'tableB'),
  tableC:spot('porch85',1.15,-265.2,'tableC'),
  porchProof:spot('porch85',1.75,-269.55,'porchProof'),
  binding:spot('bindery85',9.6,-269.6,'binding'),
  pocket:spot('pictures85',19.4,-270.9,'pocket'),
  question:spot('pictures85',23,-268.85,'question'),
  lastDesk:spot('pictures85',24.6,-264.3,'lastDesk'),
  shortcut:spot('terrace85',18.2,-254.9,'shortcut'),
  choice:spot('terrace85',22.6,-259.0,'choice'),
  publicTable:spot('terrace85',24.95,-256.5,'publicTable'),
  bench:spot('terrace85',26.2,-252.5,'bench'),
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],stationId:'library85_'+id,detail:sites[id].label});
export const clinicSpawn={x:-2.45,z:-16.36};
export const garageSpawn={x:-28.9,z:-277.2};
export const terraceSpawn={x:19.45,z:-256.1};
export const porchTables=['tableA','tableB','tableC'] as const;
export const rackZ=[-277.75,-280.5,-283.1] as const;
export const foldup={x:-12.15,z:-283.55};
export const foldHomes={stacks85:{x:11.4,z:-282.1},pictures85:{x:24.95,z:-266.8}};
export const monitorHomes={booth85:{x:1.7,z:-284.2},porch85:{x:2.3,z:-272.2},terrace85:{x:25.9,z:-260.4}};
