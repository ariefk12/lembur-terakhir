import {line,type TrainingLine} from './training-script';

const cells=[
  ['reg73','lobby',36,-31,0x9d987e],['class73','class',44,-31,0x8eab99],
  ['lab73','lab',36,-39,0x799bac],['booth73','booth',44,-39,0xa88da6],
  ['sim73','sim',52,-31,0x968b6e],['locker73','lockers',60,-31,0x96a89e],
  ['super73','control',52,-39,0xa99575],['bridge73','bridge',60,-39,0x86adbe],
] as const;
export type TrainingRoom=typeof cells[number][0];
export const trainingRooms=cells.map(([id,key,x,z,color])=>({
  id,name:line(key),kind:'room' as const,color,bounds:{minX:x-4,maxX:x+4,minZ:z-4,maxZ:z+4},
}));
export const inTraining=(room:string)=>trainingRooms.some(r=>r.id===room);
const passages=[
  ['regClass73','reg73','class73','x',40,-31,true],['regLab73','reg73','lab73','z',36,-35,true],
  ['labBooth73','lab73','booth73','x',40,-39,true],['classBooth73','class73','booth73','z',44,-35,true],
  ['classSim73','class73','sim73','x',48,-31,false],['simLocker73','sim73','locker73','x',56,-31,true],
  ['simSuper73','sim73','super73','z',52,-35,false],['superBridge73','super73','bridge73','x',56,-39,false],
] as const;
export type TrainingDoor=typeof passages[number][0];
export const trainingDoors=passages.map(([id,from,to,axis,x,z,initiallyOpen])=>({
  id,from,to,axis,position:{x,z},width:2.4,initiallyOpen,name:trainingRooms.find(r=>r.id===to)!.name,
}));
function site(room:TrainingRoom|'office',x:number,z:number,key:TrainingLine,y=1.15){
  return {room,x,z,y,label:line(key)};
}
export const sites={
  invite:site('office',3.5,-8.85,'invite'),ride:site('office',2.15,-8.9,'ride'),back:site('reg73',33,-29,'back'),
  seat:site('class73',42.4,-29,'seat',.8),otherSeat:site('class73',42.4,-32.9,'otherSeat',.8),
  rosterA:site('class73',46.3,-34.1,'rosterA'),rosterB:site('lab73',33.1,-36.4,'rosterB'),
  pc1:site('lab73',33.5,-42,'pc1'),pc2:site('lab73',36,-42,'pc2'),pc3:site('lab73',38.5,-42,'pc3'),
  listen:site('booth73',44,-42,'listen'),green:site('booth73',41.5,-42,'green'),red:site('booth73',46.5,-42,'red'),
  stripe:site('class73',47.1,-28.6,'stripe'),plate:site('sim73',51,-30.5,'plate',.12),lever:site('sim73',53.8,-30.5,'lever'),
  witness:site('locker73',62.8,-31.6,'witness'),shortcut:site('locker73',58.2,-28,'shortcut'),
  dark:site('super73',49.6,-42,'dark'),call:site('super73',52,-42,'call'),latch:site('super73',54.4,-42,'latch'),
  fina:site('super73',50.3,-36.2,'fina'),idris:site('super73',54.1,-36.2,'idris'),
  exit:site('bridge73',63,-39,'exit'),
};
export type Station=keyof typeof sites;

export function perTrainingRoom<T>(make:(room:typeof trainingRooms[number])=>T){
  return Object.fromEntries(trainingRooms.map(room=>[room.id,make(room)])) as Record<TrainingRoom,T>;
}
