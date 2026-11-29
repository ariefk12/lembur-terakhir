import { normalizeCheckpoint, type RunCheckpoint } from './checkpoint';
import { gameStorage, updateStorage } from './game-storage';
import type { EpisodeChoice } from './episode';
interface RadioEnding { choice:EpisodeChoice; story:string }
interface RadioArchive { checkpoint:RunCheckpoint; endings:RadioEnding[] }
const key=(slot:number,completed:boolean)=>'lembur_radio68_'+slot+(completed?'_end':'_radio');

export function readRadio(slot:number,completed=true):RadioArchive|null {
  try {
    const data=JSON.parse(gameStorage.getItem(key(slot,completed))||'null');
    const checkpoint=normalizeCheckpoint(data?.checkpoint);
    if(!checkpoint||!Array.isArray(data.endings)||data.endings.length>3||
      !data.endings.every((e:RadioEnding)=>e&&['expose','release','protect'].includes(e.choice)&&typeof e.story==='string'))return null;
    return {checkpoint,endings:data.endings};
  } catch {return null;}
}
export function captureRadio(slot:number,checkpoint:RunCheckpoint):boolean {
  if([false,true].some(completed=>readRadio(slot,completed)?.checkpoint.runId===checkpoint.runId))return true;
  try { gameStorage.setItem(key(slot,false),JSON.stringify({checkpoint,endings:[]}));return true; } catch {return false;}
}
export function recordRadioEnding(slot:number,runId:string,choice:EpisodeChoice,story:string):boolean {
  const archive=[readRadio(slot,false),readRadio(slot,true)].find(r=>r?.checkpoint.runId===runId);
  if(!archive)return false;
  if(!archive.endings.some(e=>e.choice===choice))archive.endings.push({choice,story});
  try {
    const changes:Record<string,string|null>={[key(slot,true)]:JSON.stringify(archive)};
    if(readRadio(slot,false)?.checkpoint.runId===runId)changes[key(slot,false)]=null;
    updateStorage(gameStorage,changes);return true;
  } catch {return false;}
}
