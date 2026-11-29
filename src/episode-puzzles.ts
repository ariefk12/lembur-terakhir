/** Domain-only puzzle rules. Values come from the run seed, never from timers. */
export type PuzzleHintLevel = 0 | 1 | 2 | 3;
export type CrewCommand = 'follow' | 'wait' | 'hide';
export type DepthCrewId = 'mira' | 'anton' | 'tia';
export interface EpisodeDepth {
  version: 1;
  /** Older checkpoints retain their original mission/puzzle contract. */
  legacy: boolean;
  pressure: [number, number];
  pressureRead: boolean;
  pressureSolved: boolean;
  pressureAttempts: number;
  antennaScans: number;
  scanCursor: number;
  hintLevel: PuzzleHintLevel;
  hintStage: string;
  evidencePolicy: 'sealed' | 'copied' | null;
  approach: 'assist' | 'urgent' | null;
  routeRead: boolean;
  crewCommands: Record<DepthCrewId, CrewCommand>;
  crewHelp: Record<DepthCrewId, boolean>;
}
export const DEPTH_CREW_IDS: DepthCrewId[] = ['mira', 'anton', 'tia'];
export function puzzleSeed(seed: string): number {
  let hash=2166136261;
  for(const c of seed.slice(0,80))hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return hash>>>0;
}
export function pressureTarget(seed: string): [number,number] {
  const n=puzzleSeed(seed);
  // The outlet is never zero, so repeatedly pressing only the old inlet cannot solve it.
  return [2+(n>>>9)%3,1+(n>>>15)%3];
}
export const pressureGauge=(values:readonly number[])=>values[0]*12-values[1]*7;
export function pressureReading(seed:string,values:[number,number],solved=false){
  const target=pressureTarget(seed),current=pressureGauge(values),goal=pressureGauge(target);
  return {values:[...values] as [number,number],target,current,goal,solved,
    status:solved?'AMAN':current===goal?'STABIL · TEKAN VERIFIKASI':current<goal?'TEKANAN RENDAH':'TEKANAN TINGGI',
    relation:'Masuk × 12 − Buang × 7',range:'Kedua katup mempunyai posisi 0 sampai 4'};
}
export function createEpisodeDepth(legacy=false,crew?:Record<DepthCrewId,string>,valveTurns=0):EpisodeDepth {
  return {version:1,legacy,pressure:[0,0],pressureRead:false,pressureSolved:legacy&&valveTurns===3,
    pressureAttempts:0,antennaScans:0,scanCursor:0,hintLevel:0,hintStage:'begin',evidencePolicy:null,approach:null,routeRead:false,
    crewCommands:{mira:crew?.mira==='following'?'follow':'wait',anton:crew?.anton==='following'?'follow':'wait',tia:crew?.tia==='following'?'follow':'wait'},
    crewHelp:{mira:false,anton:false,tia:false}};
}
export function normalizeEpisodeDepth(raw:unknown,crew:Record<DepthCrewId,string>,valveTurns:number):EpisodeDepth|null {
  if(raw===undefined)return createEpisodeDepth(true,crew,valveTurns);
  if(!raw||typeof raw!=='object')return null;
  const d=raw as EpisodeDepth;
  if(d.version!==1||typeof d.legacy!=='boolean'||!Array.isArray(d.pressure)||d.pressure.length!==2
    ||!d.pressure.every(n=>Number.isInteger(n)&&n>=0&&n<=4)
    ||typeof d.pressureRead!=='boolean'||typeof d.pressureSolved!=='boolean'||typeof d.routeRead!=='boolean'
    ||!Number.isInteger(d.pressureAttempts)||d.pressureAttempts<0||d.pressureAttempts>100000
    ||!Number.isInteger(d.antennaScans)||d.antennaScans<0||d.antennaScans>3
    ||!(d.scanCursor===undefined||(Number.isInteger(d.scanCursor)&&d.scanCursor>=0&&d.scanCursor<=2))
    ||!Number.isInteger(d.hintLevel)||d.hintLevel<0||d.hintLevel>3||typeof d.hintStage!=='string'||d.hintStage.length>40
    ||!(d.evidencePolicy===null||['sealed','copied'].includes(d.evidencePolicy))
    ||!(d.approach===null||['assist','urgent'].includes(d.approach))||!d.crewCommands||!d.crewHelp
    ||DEPTH_CREW_IDS.some(id=>!['follow','wait','hide'].includes(d.crewCommands[id])||typeof d.crewHelp[id]!=='boolean'))return null;
  if(!d.legacy&&d.pressureSolved!==(valveTurns===3))return null;
  return {...structuredClone(d),scanCursor:d.scanCursor??0};
}
export const pulseWords=(n:number)=>['nol','satu','dua','tiga','empat'][n]??String(n);
