import {point as potteryPoint} from './pottery-layout';
import {line as potteryLine} from './pottery-script';
import {point as signPoint} from './sign-layout';
import {line as signLine} from './sign-script';
import {point as libraryPoint} from './library-layout';
import {line as libraryLine} from './library-script';
import {point as icePoint} from './ice-layout';
import {line as iceLine} from './ice-script';
import {point as fairPoint} from './fair-layout';
import {point as kitePoint} from './kite-layout';
import {point as auctionPoint} from './auction-layout';
import {point as batikPoint} from './batik-layout';
import {line as fairLine} from './fair-script';
import {line as kiteLine} from './kite-script';
import {line as auctionLine} from './auction-script';
import {line as batikLine} from './batik-script';
import {point as planetPoint} from './planet-layout';
import {line as planetLine} from './planet-script';
import {point as flatsPoint} from './flats-layout';
import {point as rallyPoint} from './rally-layout';
import {stationPoint as dayPoint} from './daycare-layout';
import {stationPoint as exhibitPoint} from './exhibit-case';
import {liftWaypoint} from './training-case';
import { EPISODE_STATIONS, episodeObjective, episodeDoorAccess, episodeDoorReason, type EpisodeState } from './episode';
import { ROOM_DEFINITIONS, ROOM_DOORS, ROOM_FOOTPRINTS, getRoomAt, type RoomDoorStatus, type RoomId, type RoomDoorDefinition, type RoomDoorId } from './rooms';

export interface Waypoint { room:RoomId; x:number; z:number; label:string; detail:string; stationId:string }
export interface DestinationOptions {
  missionPower?:boolean;
  vaultUnlocked?:boolean;
  outdoorReady?:boolean;
  outdoorGate?:boolean;
  blockedDoors?:Partial<Record<RoomDoorId,string>>;
}
export interface DestinationRoute { waypoint:Waypoint; steps:string[]; locked:boolean; reason:string; destination:RoomId }
export const episodeLevel = (room:RoomId):'complex'|'basement'|'roof'|'outside' =>
  ['service_alley','street_gate','night_stop'].includes(room) ? 'outside' : room.startsWith('basement') ? 'basement'
    : ['roof_cabin','rooftop','helipad'].includes(room) ? 'roof' : 'complex';

interface RouteEdge {
  to:RoomId;
  label:string;
  door?:RoomDoorDefinition;
  station?:Waypoint;
  reason:string;
}
interface RouteStep { from:RoomId; edge:RouteEdge }
const stationPoint = (id:string):Waypoint => {
  const station=EPISODE_STATIONS.find(point=>point.id===id)!;
  return {...station,stationId:station.id,detail:'E / Interaksi pada panel lift.'};
};
const roomName = (id:RoomId) => ROOM_DEFINITIONS.find(room=>room.id===id)!.name;

// Corridor footprints never move. Door locks and lifts still depend on the current shift.
const corridorLinks:RouteStep[]=[];
const corridors=ROOM_DEFINITIONS.filter(room=>room.kind==='corridor');
for(const a of corridors)for(const b of corridors) {
    if(a.id===b.id||ROOM_DOORS.some(d=>(d.from===a.id&&d.to===b.id)||(d.from===b.id&&d.to===a.id)))continue;
    const connected=ROOM_FOOTPRINTS[a.id].some(x=>ROOM_FOOTPRINTS[b.id].some(y=>
      ((Math.abs(x.maxX-y.minX)<.01||Math.abs(x.minX-y.maxX)<.01)&&Math.min(x.maxZ,y.maxZ)-Math.max(x.minZ,y.minZ)>1)
      ||((Math.abs(x.maxZ-y.minZ)<.01||Math.abs(x.minZ-y.maxZ)<.01)&&Math.min(x.maxX,y.maxX)-Math.max(x.minX,y.minX)>1)));
    if(connected)corridorLinks.push({from:a.id,edge:{to:b.id,label:roomName(b.id),reason:''}});
  }

function graphFor(s:EpisodeState,options:DestinationOptions) {
  const graph=new Map<RoomId,RouteEdge[]>(ROOM_DEFINITIONS.map(room=>[room.id,[]]));
  const add=(from:RoomId,edge:RouteEdge)=>graph.get(from)!.push(edge);
  for(const door of ROOM_DOORS) {
    let reason=options.blockedDoors?.[door.id]??'';
    if(!reason&&!episodeDoorAccess(s,door.id))reason=episodeDoorReason(s,door.id);
    if(door.id==='basement_archive'&&s.valveTurns<3)reason='Amankan tekanan di ruang kontrol B2 sebelum membuka arsip.';
    if(door.id==='roof_gate'&&(!s.antenna||!s.choice))reason='Stabilkan antena dan pilih keputusan radio untuk membuka gerbang helipad.';
    if(door.id==='stop_gate'&&!options.outdoorGate)reason='Pasang surat jalan dan baterai pada panel gerbang.';
    add(door.from,{to:door.to,label:door.name,door,reason});
    add(door.to,{to:door.from,label:door.name,door,reason});
  }
  for(const {from,edge} of corridorLinks)add(from,edge);
  const vaultLabel = 'Panel Brankas Arsip · Kunci A → B → C';
  const vaultHint = 'Baca memo, log server dan buku besar untuk menyusun tiga digit';
  add('archive',{to:'vault',label:roomName('vault'),reason:options.vaultUnlocked?'':vaultHint,
    station:options.vaultUnlocked?undefined:{room:'archive',x:21,z:-.6,label:vaultLabel,stationId:'case_vault',detail:vaultHint}});
  add('vault',{to:'archive',label:roomName('archive'),reason:''});
  for(const [id,to] of [['ride','reg73'],['back','office'],['shortcut','office'],['exit','office']] as const){
    if((id==='shortcut'&&!s.training.lockerNote)||(id==='exit'&&s.training.step<10))continue;
    const station=liftWaypoint(id);
    add(station.room,{to,station,label:station.label,reason:''});
  }
  for(const [id,to] of [['enter','foyer74'],['back','atrium'],['publicStair','gallery74'],['staffStair','rest74']] as const){
    if((id==='publicStair'&&s.exhibit.choice!=='gallery')||(id==='staffStair'&&s.exhibit.choice!=='staff'))continue;
    const station=exhibitPoint(id);
    add(station.room,{to,station,label:station.label,reason:id==='enter'&&!s.exhibit.tiny?exhibitPoint('tiny').label:''});
  }
  for(const [id,to] of [['enter','counter75'],['back','canteen'],['quick','walk75'],['shortcut','counter75']] as const){
    if((id==='quick'||id==='shortcut')&&!s.daycare.shortcut)continue;
    const station=dayPoint(id);add(station.room,{to,station,label:station.label,reason:id==='enter'&&!s.daycare.peek?dayPoint('bell').label:''});
  }
  for(const [id,to] of [['entry','hall76'],['back','parking'],['quick','score76'],['hook','warm76']] as const){
    if((id==='quick'||id==='hook')&&!s.rally.shortcut)continue;
    const station=rallyPoint(id);add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.rally.step?rallyPoint('window').label:''});
  }
  for(const [id,to] of [['entry','post77'],['back','canteen'],['stairs','landing77'],['latch','yard77']] as const){
    if((id==='stairs'||id==='latch')&&!s.flats.shortcut)continue;
    const station=flatsPoint(id);add(station.room,{to,station,label:station.label,reason:''});
  }
  for(const [id,to] of [['entry','foyer78'],['back','creative'],['shortcut','terrace78'],['latch','foyer78']] as const){
    if((id==='shortcut'||id==='latch')&&!s.planet.shortcut)continue;
    const station=planetPoint(id);add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.planet.ticket?planetLine('entry'):''});
  }
  for(const [id,to] of [['entry','porch87'],['back','pantry'],['shortcut','porch87'],['yardLink','yard87']] as const){
    if((id==='shortcut'||id==='yardLink')&&!s.pottery.shortcut)continue;
    const station=potteryPoint(id);
    add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.pottery.inspected?potteryLine('h1'):''});
  }
  for(const [id,to] of [['entry','counter86'],['back','storage'],['shortcut','counter86'],['yardLink','yard86']] as const){
    if((id==='shortcut'||id==='yardLink')&&!s.sign.shortcut)continue;
    const station=signPoint(id);
    add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.sign.stencil?signLine('h1'):''});
  }
  for(const [id,to] of [['entry','garage85'],['exit','clinic'],['shortcut','garage85'],['garageShortcut','terrace85']] as const){
    if((id==='shortcut'||id==='garageShortcut')&&!s.library.shortcut)continue;
    const station=libraryPoint(id);
    add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.library.inspected?libraryLine('h1'):''});
  }
  for(const [id,to] of [['entry','intake84'],['back','loading'],['shortcut','intake84'],['yardLink','yard84']] as const){
    if((id==='shortcut'||id==='yardLink')&&!s.ice.shortcut)continue;
    const station=icePoint(id);add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.ice.slip?iceLine('h1'):''});
  }
  if(s.ice.shortcut&&s.ice.step===11&&s.ice.tray===2){
    const station=icePoint('entry');add('loading',{to:'yard84',station,label:station.label,reason:''});
  }
  for(const [id,to] of [['entry','ticket82'],['back','parking']] as const){const station=fairPoint(id);add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.fair.tracks?fairLine('h1'):''});}
  for(const [id,to] of [['entry','yard81'],['back','guard_post']] as const){const station=kitePoint(id);add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.kite.step?kiteLine('h1'):''});}
  for(const [id,to] of [['entry','terrace80'],['back','loading']] as const){const station=auctionPoint(id);add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.auction.step?auctionLine('h1'):''});}
  for(const [id,to] of [['entry','sample79'],['back','hrd']] as const){const station=batikPoint(id);add(station.room,{to,station,label:station.label,reason:id==='entry'&&!s.batik.step?batikLine('h1'):''});}
  const powerReason=options.missionPower===false?'Alihkan daya ke perangkat misi di panel Genset.':'';
  add('genset',{to:'basement_hall',label:'Lift servis turun ke B2',station:stationPoint('lift_b2'),reason:!s.card?'Temukan kartu akses pada tas kurir di parkir.':powerReason});
  add('basement_hall',{to:'genset',label:'Lift B2 kembali ke Genset',station:stationPoint('b2_return'),reason:''});
  add('genset',{to:'roof_cabin',label:'Lift servis naik ke Rooftop',station:stationPoint('lift_roof'),reason:!s.report?'Selesaikan laporan identitas di kantor untuk membuka rooftop.':powerReason});
  add('roof_cabin',{to:'genset',label:'Lift Rooftop kembali ke Genset',station:stationPoint('roof_return'),reason:''});
  add('helipad',{to:'service_alley',label:'Gerbang evakuasi menuju Jalan Pulang',station:stationPoint('depart'),reason:!options.outdoorReady?'Selesaikan tantangan penutup episode untuk menuju Jalan Pulang.':''});
  add('service_alley',{to:'roof_cabin',label:'Lift evakuasi kembali ke Rooftop',station:{room:'service_alley',x:40.3,z:41.2,label:'Lift Evakuasi · Kembali ke Rooftop',detail:'E / Interaksi pada panel lift.',stationId:'outdoor_return'},reason:''});
  return graph;
}

function findRoute(graph:Map<RoomId,RouteEdge[]>,from:RoomId,to:RoomId,allowLocked:boolean,openDoors:ReadonlySet<RoomDoorId>):RouteStep[]|null {
  const queue=new Set<RoomId>([from]),parents=new Map<RoomId,RouteStep>(),costs=new Map<RoomId,number>([[from,0]]);
  while(queue.size){
    const current=[...queue].reduce((closest,id)=>costs.get(id)!<costs.get(closest)!?id:closest);
    queue.delete(current);
    if(current===to)break;
    for(const edge of graph.get(current)??[]) {
      if(!allowLocked&&edge.reason)continue;
      const cost=costs.get(current)!+1+(edge.door&&!openDoors.has(edge.door.id)?1:0)+(edge.reason?10:0);
      if(cost>=(costs.get(edge.to)??Infinity))continue;
      costs.set(edge.to,cost);parents.set(edge.to,{from:current,edge});queue.add(edge.to);
    }
  }
  if(!parents.has(to))return null;
  const result:RouteStep[]=[];
  let current=to;
  while(current!==from) {const step=parents.get(current)!;result.unshift(step);current=step.from;}
  return result;
}

function insideDoor(door:RoomDoorDefinition,room:RoomId,distance:number):{x:number;z:number} {
  const candidates=[1,-1].map(side=>({x:door.position.x+(door.axis==='x'?side*distance:0),z:door.position.z+(door.axis==='z'?side*distance:0)}));
  return candidates.find(point=>ROOM_FOOTPRINTS[room].some(bounds=>point.x>=bounds.minX&&point.x<=bounds.maxX&&point.z>=bounds.minZ&&point.z<=bounds.maxZ))??candidates[0];
}

function doorPoint(step:RouteStep,detail:string):Waypoint {
  const door=step.edge.door!,point=insideDoor(door,step.from,.95);
  return {room:step.from,...point,
    label:(step.edge.reason?'Akses terkunci · ':'Buka ')+door.name,detail,stationId:'room_door_'+door.id};
}

function routeBetween(s:EpisodeState,current:RoomId,destination:RoomId,options:DestinationOptions,doors:RoomDoorStatus[]):RouteStep[] {
  if(current===destination)return [];
  const graph=graphFor(s,options);
  const open=new Set(doors.filter(door=>door.open&&!door.blocked).map(door=>door.id));
  return findRoute(graph,current,destination,false,open)??findRoute(graph,current,destination,true,open)??[];
}

export function routeTo(s:EpisodeState,player:{x:number;z:number},doors:RoomDoorStatus[],target:Waypoint,options:DestinationOptions):DestinationRoute {
  const current=getRoomAt(player.x,player.z);
  const route=routeBetween(s,current,target.room,options,doors);
  const blocked=route.find(step=>step.edge.reason);
  const steps=route.map(step=>step.edge.label);
  const description=steps.length?`Rute ke ${roomName(target.room)}: ${steps.join(' → ')}.`:`Kamu sudah berada di ${roomName(target.room)}.`;
  const reason=blocked?.edge.reason??'';
  const detail=[description,reason,target.detail].filter(Boolean).join(' ');
  let waypoint={...target,detail};
  for(const step of route) {
    if(step.edge.station) {waypoint={...step.edge.station,detail};break;}
    if(step.edge.door) {
      const status=doors.find(value=>value.id===step.edge.door!.id);
      if(step.edge.reason||!status?.open||status.amount<.92||status.blocked) {waypoint=doorPoint(step,detail);break;}
    }
  }
  return {waypoint,steps,locked:!!reason,reason,destination:target.room};
}

/** Mission callers retain the same waypoint contract. */
export function episodeWaypoint(s:EpisodeState,player:{x:number;z:number},doors:RoomDoorStatus[],options:DestinationOptions={},objective:Pick<Waypoint,'stationId'|'detail'>=episodeObjective(s)):Waypoint {
  let station=EPISODE_STATIONS.find(point=>point.id===objective.stationId)!;
  if(objective.stationId.startsWith('rescue_')) {
    const id=objective.stationId.slice(7) as 'mira'|'anton'|'tia';
    station={...station,...s.crewPositions[id]};station.room=getRoomAt(station.x,station.z);
  }
  return routeTo(s,player,doors,{...station,stationId:station.id,detail:objective.detail},{outdoorReady:s.finished,...options}).waypoint;
}

export function normalizeDestination(raw:unknown):RoomId|null {
  return typeof raw==='string'&&ROOM_DEFINITIONS.some(room=>room.id===raw)?raw as RoomId:null;
}

/** Arrival is just inside a doorway, away from central props such as the atrium fountain. */
export function episodeDestinationWaypoint(s:EpisodeState,player:{x:number;z:number},doors:RoomDoorStatus[],destination:RoomId,options:DestinationOptions={}):DestinationRoute {
  const room=ROOM_DEFINITIONS.find(value=>value.id===destination)!;
  const door=ROOM_DOORS.find(value=>value.from===destination||value.to===destination);
  let x=(room.bounds.minX+room.bounds.maxX)/2,z=(room.bounds.minZ+room.bounds.maxZ)/2;
  if(door) {
    const point=insideDoor(door,destination,1.5);x=point.x;z=point.z;
  }
  return routeTo(s,player,doors,{room:destination,x,z,label:'Tujuan pribadi · '+room.name,
    stationId:'personal_'+destination,detail:'M membuka denah. Hapus tujuan untuk kembali ke panduan misi.'},options);
}

/** The requested guide always names the next doorway, including doors already open. */
export function episodeDoorGuideWaypoint(s:EpisodeState,player:{x:number;z:number},doors:RoomDoorStatus[],target:Waypoint,options:DestinationOptions={}):Waypoint {
  const current=getRoomAt(player.x,player.z);
  const explicit=target.stationId.startsWith('room_door_')?ROOM_DOORS.find(door=>'room_door_'+door.id===target.stationId):undefined;
  const route=routeBetween(s,current,target.room,options,doors);
  const first=route.find(step=>step.edge.door);
  const door=first?.edge.door??explicit;
  if(!door)return target;
  const from=first?.from??current;
  const destination=door.from===from?door.to:door.from;
  const status=doors.find(value=>value.id===door.id);
  const reason=options.blockedDoors?.[door.id]??(!episodeDoorAccess(s,door.id)?episodeDoorReason(s,door.id):'');
  const open=!!status?.open&&status.amount>=.92;
  return {room:from,...door.position,stationId:'room_door_'+door.id,
    label:reason?'Akses terkunci · '+roomName(destination):(open?'Lewati pintu ke ':'Buka pintu ke ')+roomName(destination),
    detail:reason||target.detail};
}
