export interface OpeningPoint { x:number; z:number }
export interface EpisodeOpeningState {
  version:1;
  phase:'idle'|'walk'|'door'|'glass'|'complete';
  position:OpeningPoint;
  nextPoint:number;
  age:number;
  dwell:number;
  seen:boolean;
  recalled:boolean;
  wrongDoors:number;
  routeHelp:'none'|'offered'|'tracking'|'dismissed';
}
export interface OpeningInput {
  enabled:boolean;
  active:boolean;
  player:OpeningPoint;
  receptionOpen:boolean;
  register:boolean;
  looking:boolean;
}
export const OPENING_PATH:ReadonlyArray<OpeningPoint>=[
  {x:3.3,z:17.6},{x:3.3,z:18.1},{x:11.6,z:18.1},
  {x:12.55,z:17.6},{x:14.8,z:17.6},{x:18.6,z:17.6},
];
export function createEpisodeOpening(completed=false):EpisodeOpeningState {
  return {version:1,phase:completed?'complete':'idle',position:{...OPENING_PATH[0]},nextPoint:1,age:0,dwell:0,seen:false,recalled:false,wrongDoors:0,routeHelp:'none'};
}
export function normalizeEpisodeOpening(raw:unknown,alreadyRegistered=false):EpisodeOpeningState {
  if(!raw||typeof raw!=='object')return createEpisodeOpening(alreadyRegistered);
  const s=raw as EpisodeOpeningState;
  if(s.version!==1||!['idle','walk','door','glass','complete'].includes(s.phase)
    ||![s.position?.x,s.position?.z,s.age,s.dwell].every(Number.isFinite)
    ||s.position.x<3||s.position.x>19||s.position.z<17.2||s.position.z>18.5
    ||s.age<0||s.age>1e8||s.dwell<0||s.dwell>1e8
    ||!Number.isInteger(s.nextPoint)||s.nextPoint<1||s.nextPoint>=OPENING_PATH.length
    ||typeof s.seen!=='boolean'||typeof s.recalled!=='boolean')return createEpisodeOpening(alreadyRegistered);
  return {...structuredClone(s),wrongDoors:Number.isInteger(s.wrongDoors)?Math.max(0,Math.min(s.wrongDoors,2)):0,routeHelp:['offered','tracking','dismissed'].includes(s.routeHelp)?s.routeHelp:'none'};
}
export function isEpisodeOpeningActive(s:EpisodeOpeningState):boolean {
  return ['walk','door','glass'].includes(s.phase);
}
/** The bell's extra manifestation uses the same atrium actor behind the reception glass. */
export function recallEpisodeOpening(s:EpisodeOpeningState):boolean {
  if(s.recalled||s.phase!=='complete')return false;
  s.recalled=true;s.phase='glass';s.position={...OPENING_PATH[5]};s.nextPoint=5;s.dwell=0;
  return true;
}
export function showRegisterApparition(s:EpisodeOpeningState):void{
  s.phase='glass';
  s.position={x:16.3,z:17.6};
  s.nextPoint=OPENING_PATH.length-1;
  s.dwell=0;
}
export function tickEpisodeOpening(s:EpisodeOpeningState,dt:number,input:OpeningInput):{started:boolean;finished:boolean} {
  const effect={started:false,finished:false};
  if(!input.enabled||!input.active||!Number.isFinite(dt)||dt<=0)return effect;
  const step=Math.min(dt,.15);
  if(s.phase==='idle') {
    if(input.register){s.phase='complete';return effect;}
    if(input.player.x<0||input.player.x>21||input.player.z<7.2||input.player.z>21)return effect;
    s.phase='walk';effect.started=true;
  }
  if(!isEpisodeOpeningActive(s))return effect;
  s.age+=step;
  if(input.looking)s.seen=true;
  if(s.phase==='glass') {
    s.dwell+=step;
    if(s.dwell>=(s.seen?12:24)){s.phase='complete';effect.finished=true;}
    return effect;
  }
  if(s.age>100||input.register&&Math.hypot(input.player.x-s.position.x,input.player.z-s.position.z)>25) {
    s.phase='complete';effect.finished=true;return effect;
  }
  if(s.nextPoint===4&&!input.receptionOpen){s.phase='door';return effect;}
  s.phase='walk';
  const target=OPENING_PATH[s.nextPoint],dx=target.x-s.position.x,dz=target.z-s.position.z,distance=Math.hypot(dx,dz);
  const travel=Math.min(distance,step*1.1);
  if(distance>.001){s.position.x+=dx/distance*travel;s.position.z+=dz/distance*travel;}
  if(distance-travel<.01) {
    if(s.nextPoint===OPENING_PATH.length-1){s.phase='glass';s.dwell=0;}
    else s.nextPoint++;
  }
  return effect;
}
