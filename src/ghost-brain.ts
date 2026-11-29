import type { GhostKind } from './ghost-encounters';
import {episodeVariant,type EpisodeState} from './episode';
import type { GhostPacing } from './episode-horror';
import type { GhostHideOrder } from './episode-stealth-state';
export type GhostMode = 'patrol'|'investigate'|'chase'|'search'|'stalk'|'held'|'telegraph'|'hop'|'settled'|'recover'|'alert'|'inspect_warning'|'inspect';
export interface GhostBrain {
  version:1; mode:GhostMode; age:number; timer:number; cueAt:number; noiseAt:number;
  lastKnown:{x:number;z:number}; patrolIndex:number; hopLeft:number; cooldown:number;
  notice:number; warningAt:number;
}
export const createGhostBrain=(x:number,z:number):GhostBrain=>({version:1,mode:'patrol',age:0,timer:0,cueAt:-100,noiseAt:-100,
  lastKnown:{x,z},patrolIndex:0,hopLeft:0,cooldown:0,notice:0,warningAt:-100});
export function restoreGhostBrain(raw:unknown):GhostBrain|null {
  if(!raw||typeof raw!=='object')return null;const b=raw as GhostBrain;
  if(b.version!==1||!['patrol','investigate','chase','search','stalk','held','telegraph','hop','settled','recover','alert','inspect_warning','inspect'].includes(b.mode)
    ||![b.age,b.timer,b.cueAt,b.noiseAt,b.hopLeft,b.cooldown,b.lastKnown?.x,b.lastKnown?.z].every(Number.isFinite)
    ||b.age<0||b.timer<0||b.cooldown<0||!Number.isInteger(b.patrolIndex)||b.patrolIndex<0||b.patrolIndex>3
    ||(b.notice!==undefined&&(!Number.isFinite(b.notice)||b.notice<0||b.notice>20))
    ||(b.warningAt!==undefined&&!Number.isFinite(b.warningAt)))return null;
  return {...structuredClone(b),notice:b.notice??0,warningAt:b.warningAt??-100};
}
export interface BrainSenses {
  clear:boolean;watched:boolean;lit:boolean;distance:number;hidden:boolean;
  player:{x:number;z:number};position:{x:number;z:number};
  noise?:{x:number;z:number;at:number;radius:number};episode:EpisodeState;
  posture?:{crouching:boolean;noise:number}; pacing?:GhostPacing;
  /** A stored witnessed entrance or nearby squeak, never a hidden player's live position. */
  hideOrder?:GhostHideOrder|null;
}
export function tickGhostBrain(b:GhostBrain,kind:GhostKind,dt:number,s:BrainSenses):{
  move:boolean;speed:number;goal:{x:number;z:number}|null;cue?:'whisper'|'laugh'|'cloth'|'step';catch:boolean;
} {
  const step=Math.min(.1,Math.max(0,dt));b.age+=step;b.timer+=step;b.cooldown=Math.max(0,b.cooldown-step);
  const change=(mode:GhostMode)=>{if(b.mode!==mode){b.mode=mode;b.timer=0;}};
  const result=(move=false,speed=0,goal:{x:number;z:number}|null=null, caught=false)=>({move,speed,goal,cue,catch:caught});
  let cue:'whisper'|'laugh'|'cloth'|'step'|undefined;
  const visible=s.clear&&!s.hidden&&s.distance<(s.posture?.crouching?8.5:14);
  const exploration=s.episode.difficulty==='explore', canHunt=(s.pacing?.canAttack??true)&&s.episode.register;
  const safeDistance=canHunt&&!exploration?1.12:2.25;
  b.notice=canHunt&&visible?Math.min(3,b.notice+step):Math.max(0,b.notice-step*2);
  if(visible&&s.distance<9&&b.age-b.cueAt>18){cue=kind==='kuntilanak'?'laugh':kind==='pocong'?'cloth':'whisper';b.cueAt=b.age;}
  if(!s.episode.register){change(kind==='satpam'?'patrol':'held');b.notice=0;return result();}
  if(kind==='kuntilanak'&&s.episode.named){change('settled');return result();}
  if(s.hideOrder&&!visible){
    b.lastKnown={...s.hideOrder.goal};b.notice=0;
    if(s.hideOrder.phase==='approach'){change('investigate');return result(true,1.15,b.lastKnown);}
    change(s.hideOrder.phase==='warning'?'inspect_warning':'inspect');
    if(b.timer<step*1.5){cue=kind==='satpam'?'step':'cloth';}
    return result();
  }
  if(b.mode==='inspect'||b.mode==='inspect_warning')change('search');
  const lookStops=kind!=='satpam'&&s.watched;
  // A close encounter always has a readable warning before its consequence.
  if(canHunt&&visible&&!lookStops&&s.distance<3.5&&b.notice<1.05&&b.age-b.warningAt>2){
    b.warningAt=b.age;cue=kind==='kuntilanak'?'laugh':kind==='pocong'?'cloth':'whisper';
  }
  const caught=canHunt&&visible&&!lookStops&&s.distance<1.18&&b.notice>=1.05&&b.cooldown===0&&!exploration;
  if(caught){b.cooldown=12;b.notice=0;change('recover');return result(false,0,null,true);}
  if(b.mode==='recover'&&b.timer<5)return result();
  if(visible&&s.distance<safeDistance){change('held');return result();}
  if(kind==='kuntilanak'){
    if(s.hidden||!visible||s.distance>12||s.watched){change('held');return result();}
    change('stalk');return result(true,canHunt?(s.lit?.32:.78):.35,s.player);
  }
  if(kind==='pocong'){
    if(s.watched||!visible||s.distance>13){change('held');b.hopLeft=0;return result();}
    if(b.mode==='hop'&&b.hopLeft>0){b.hopLeft=Math.max(0,b.hopLeft-step);return result(true,canHunt?3.5:2.2,b.lastKnown);}
    if(b.mode==='telegraph'&&b.timer>1.25*(s.pacing?.warningScale??1)){
      change('hop');b.hopLeft=.38;b.lastKnown={...s.player};return result(true,canHunt?3.5:2.2,b.lastKnown);
    }
    if(b.mode!=='telegraph'&&b.timer>1.5){change('telegraph');cue='cloth';}
    return result();
  }
  const noise=s.noise;
  if(visible&&canHunt){
    b.lastKnown={...s.player};
    if(b.notice<1.05){change('alert');return result();}
    change('chase');b.timer=0;
  }else if(noise&&noise.at>b.noiseAt&&s.episode.elapsed-noise.at<2
    &&Math.hypot(noise.x-s.position.x,noise.z-s.position.z)<noise.radius*(s.clear?1:.58)){
    b.noiseAt=noise.at;b.lastKnown={x:noise.x,z:noise.z};change('investigate');cue='whisper';
  }else if(b.mode==='chase'||b.mode==='alert'){change('search');}
  const reached=Math.hypot(b.lastKnown.x-s.position.x,b.lastKnown.z-s.position.z)<.7;
  if(b.mode==='investigate'&&b.timer<.32&&!reached)return result(false,0,b.lastKnown);
  if(b.mode==='investigate'&&(reached||b.timer>8))change('search');
  if(b.mode==='search'&&b.timer>6){change('patrol');b.patrolIndex=(b.patrolIndex+1)%4;}
  if(b.mode==='recover')change('patrol');
  if(b.mode==='chase')return result(true,2.05,b.lastKnown);
  if(b.mode==='investigate'||b.mode==='search')return result(!reached,canHunt?1.35:.95,b.lastKnown);
  change('patrol');
  const route=[{x:18,z:18.8},{x:22,z:24.3},{x:16.2,z:25.3},{x:16.4,z:15.7}];
  // patrolIndex is the persisted relative route step; legacy saves retain their old route.
  const offset=s.episode.depth?.legacy?0:episodeVariant(s.episode.seed).patrolOffset;
  let goal=route[(b.patrolIndex+offset)%route.length];
  if(Math.hypot(goal.x-s.position.x,goal.z-s.position.z)<.8||b.timer>12){b.patrolIndex=(b.patrolIndex+1)%4;b.timer=0;goal=route[(b.patrolIndex+offset)%route.length];}
  return result(true,.85,goal);
}
