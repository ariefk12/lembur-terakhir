import {line,type Copy} from './pottery-script';

const bounds=[
  ['porch87','porch',-34,-22,-364,-352,0xb98b6e],['wheel87','wheelRoom',-22,-10,-364,-352,0x929083],
  ['marks87','marks',-10,2,-364,-352,0xac8267],['dry87','dry',2,24,-364,-352,0x997c59],
  ['service87','service',-10,2,-352,-340,0x73847d],['light87','light',2,24,-352,-340,0x85938d],
  ['repair87','repair',24,37,-352,-340,0xaa8672],['yard87','yard',24,37,-340,-328,0x9f9876]
] as const;
export type PotteryRoom=typeof bounds[number][0];
export const potteryRooms=bounds.map(([id,key,minX,maxX,minZ,maxZ,color])=>({id,name:line(key),kind:'room' as const,color,bounds:{minX,maxX,minZ,maxZ}}));
export const inPottery=(room:string)=>potteryRooms.some(r=>r.id===room);
export function perPotteryRoom<T>(fn:(r:typeof potteryRooms[number])=>T){
  return Object.fromEntries(potteryRooms.map(r=>[r.id,fn(r)])) as Record<PotteryRoom,T>;
}
const links=[
  ['wheelDoor87','porch87','wheel87','x',-22,-358],['marksDoor87','wheel87','marks87','x',-10,-358],
  ['dryDoor87','marks87','dry87','x',2,-358],['serviceDoor87','marks87','service87','z',-4,-352],
  ['dryLamp87','dry87','light87','z',20,-352],['cartLamp87','service87','light87','x',2,-342.4],
  ['repairDoor87','light87','repair87','x',24,-346],['patioDoor87','repair87','yard87','z',30.6,-340]
] as const;
export type PotteryDoor=typeof links[number][0];
export const potteryDoors=links.map(([id,from,to,axis,x,z])=>({id,from,to,axis,position:{x,z},width:3,initiallyOpen:false,name:potteryRooms.find(r=>r.id===to)!.name}));
function spot(room:PotteryRoom|'pantry',x:number,z:number,key:Copy,y=1.1){return {room,x,z,y,label:line(key)};}
export const sites={
  entry:spot('pantry',27.36,-10.52,'entry'),back:spot('porch87',-32,-354.5,'back'),rack:spot('porch87',-27,-360,'rack'),yardLink:spot('porch87',-31,-361.65,'yardLink'),
  handle:spot('wheel87',-19.1,-359.9,'handle'),bend:spot('wheel87',-17.8,-355.05,'bend',.55),rest:spot('wheel87',-13,-355.45,'rest'),wheel:spot('wheel87',-13.4,-360.9,'wheel'),safeMat:spot('wheel87',-16.4,-359.4,'safeMat',.55),
  mark:spot('marks87',-4.7,-360.45,'mark'),saucer:spot('dry87',4.8,-359.7,'saucer'),restA:spot('dry87',9.85,-354.25,'restA'),restB:spot('dry87',17.4,-360.75,'restB'),tag:spot('dry87',21.8,-356.65,'tag'),
  cart:spot('service87',-4.1,-350.45,'cart'),jointA:spot('service87',-5.15,-347.57,'jointA',.5),jointB:spot('service87',-3.05,-344.13,'jointB',.5),weight:spot('service87',-.45,-342.5,'weight'),
  lamp:spot('light87',12.8,-347.6,'lamp'),bench:spot('repair87',28.0,-348.55,'bench'),relay:spot('repair87',33.55,-342.55,'relay'),arrival:spot('yard87',30.65,-336.55,'arrival'),shortcut:spot('yard87',26.15,-334.2,'shortcut'),place:spot('yard87',30.0,-332.65,'place'),waterTable:spot('yard87',26.6,-330.05,'waterTable'),display:spot('yard87',34.65,-331.65,'display')
};
export type Site=keyof typeof sites;
export const point=(id:Site)=>({...sites[id],stationId:'pottery87_'+id,detail:sites[id].label});
export const officeSpawn={x:26.15,z:-10.53},porchSpawn={x:-31.1,z:-356.05},yardSpawn={x:27.2,z:-333.55};
