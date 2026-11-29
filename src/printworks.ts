export interface PrintPoint { x:number; z:number }
export interface PrintFootprint extends PrintPoint { id:number; at:number; yaw:number }
export type PrintAction = 'print_photo23'|'print_align23'|'print_drawer23'|'print_dry23'|'print_latch23';
export interface PrintworksState {
  version:1;
  elapsed:number;
  shortcut:boolean;
  photo:boolean;
  aligned:boolean;
  drawer:boolean;
  wetUntil:number;
  footprints:PrintFootprint[];
  sequence:number;
  lastStep:PrintPoint|null;
  tutorial:boolean;
  caught:number;
  ghost:{x:number;z:number;mode:'idle'|'following'|'searching';targetId:number;searchLeft:number;graceUntil:number};
}
export const PRINT_PHOTO_VIEW = {x:-44,z:25.5};
export const PRINT_PHOTO_TARGET = {x:-44,y:1.45,z:18.7};
export const PRINT_PUDDLES = [
  {x:-38.8,z:18.6,rx:1.5,rz:1.05},
  {x:-47.4,z:25.5,rx:1.35,rz:1.35},
];
export const PRINT_STATIONS:Array<{id:PrintAction;label:string;x:number;z:number;radius:number}> = [
  {id:'print_photo23',label:'Ambil foto lama Laras',x:-54,z:16,radius:1.8},
  {id:'print_align23',label:'Angkat foto · sejajarkan mesin cetak',...PRINT_PHOTO_VIEW,radius:1.7},
  {id:'print_drawer23',label:'Periksa laci mesin cetak',x:-44,z:19.8,radius:1.8},
  {id:'print_dry23',label:'Keringkan sepatu pada keset',x:-35.9,z:18.6,radius:1.55},
  {id:'print_latch23',label:'Lepas kait selasar balik',x:-60,z:28.2,radius:1.8},
];
export function createPrintworksState():PrintworksState {
  return {version:1,elapsed:0,shortcut:false,photo:false,aligned:false,drawer:false,wetUntil:0,footprints:[],sequence:0,lastStep:null,tutorial:false,caught:0,
    ghost:{x:-49,z:22,mode:'idle',targetId:0,searchLeft:0,graceUntil:0}};
}
export function normalizePrintworksState(raw:unknown):PrintworksState {
  if(!raw||typeof raw!=='object')return createPrintworksState();
  const s=raw as PrintworksState;
  const finite=(n:unknown)=>typeof n==='number'&&Number.isFinite(n);
  const point=(p:unknown):p is PrintPoint=>!!p&&typeof p==='object'&&finite((p as PrintPoint).x)&&finite((p as PrintPoint).z)&&Math.abs((p as PrintPoint).x)<200&&Math.abs((p as PrintPoint).z)<200;
  if(s.version!==1||!finite(s.elapsed)||s.elapsed<0||!finite(s.wetUntil)||s.wetUntil<0
    ||!['shortcut','photo','aligned','drawer','tutorial'].every(k=>typeof(s as unknown as Record<string,unknown>)[k]==='boolean')
    ||!Number.isSafeInteger(s.sequence)||s.sequence<0||!Number.isSafeInteger(s.caught)||s.caught<0
    ||!(s.lastStep===null||point(s.lastStep))||!Array.isArray(s.footprints)||s.footprints.length>48
    ||!s.footprints.every(p=>point(p)&&inPrintworks(p)&&finite(p.at)&&p.at>=0&&p.at<=s.elapsed&&finite(p.yaw)&&Number.isSafeInteger(p.id)&&p.id>0&&p.id<=s.sequence)
    ||new Set(s.footprints.map(p=>p.id)).size!==s.footprints.length
    ||!point(s.ghost)||!inPrintworks(s.ghost)||!['idle','following','searching'].includes(s.ghost.mode)||!finite(s.ghost.searchLeft)||s.ghost.searchLeft<0
    ||!finite(s.ghost.graceUntil)||s.ghost.graceUntil<0||!Number.isSafeInteger(s.ghost.targetId)||s.ghost.targetId<0||s.ghost.targetId>s.sequence
    ||s.aligned&&!s.photo||s.drawer&&!s.aligned)return createPrintworksState();
  return JSON.parse(JSON.stringify(s));
}
export function inPrintworks(p:PrintPoint):boolean {return p.x>=-62&&p.x<=-36&&p.z>=13.6&&p.z<=29.6;}
export function inPrintPuddle(p:PrintPoint):boolean {return PRINT_PUDDLES.some(w=>((p.x-w.x)/w.rx)**2+((p.z-w.z)/w.rz)**2<1);}
/** A trail is produced by movement through water, and survives drying until it evaporates. */
export function tickPrintTrail(s:PrintworksState,dt:number,p:PrintPoint,yaw:number):{newStep:boolean;firstWet:boolean} {
  s.elapsed+=Math.max(0,Math.min(.2,dt));
  s.footprints=s.footprints.filter(f=>s.elapsed-f.at<35);
  const wet=inPrintworks(p)&&inPrintPuddle(p),firstWet=wet&&!s.tutorial;
  if(wet){s.wetUntil=s.elapsed+14;s.tutorial=true;}
  if(!inPrintworks(p)||s.wetUntil<=s.elapsed){s.lastStep=null;return {newStep:false,firstWet};}
  if(s.lastStep&&Math.hypot(p.x-s.lastStep.x,p.z-s.lastStep.z)<.65)return {newStep:false,firstWet};
  const footprint={x:p.x,z:p.z,yaw,at:s.elapsed,id:++s.sequence};
  s.footprints.push(footprint);s.footprints=s.footprints.slice(-48);s.lastStep={x:p.x,z:p.z};
  return {newStep:true,firstWet};
}
/** The penunggu remembers only footprints it actually reaches; a dry player creates no new goal. */
export function printTrailGoal(s:PrintworksState,canSee:(p:PrintPoint)=>boolean):PrintFootprint|null {
  const known=s.footprints.find(p=>p.id===s.ghost.targetId);
  if(known&&Math.hypot(known.x-s.ghost.x,known.z-s.ghost.z)>.4)return known;
  const next=s.footprints.filter(p=>p.id>s.ghost.targetId&&Math.hypot(p.x-s.ghost.x,p.z-s.ghost.z)<11&&canSee(p));
  return next.sort((a,b)=>a.id-b.id)[0]??null;
}
export function photoAlignment(player:PrintPoint,forward:{x:number;y:number;z:number},eyeY=1.65):number {
  const distance=Math.hypot(player.x-PRINT_PHOTO_VIEW.x,player.z-PRINT_PHOTO_VIEW.z);
  if(distance>1.8)return 0;
  const x=PRINT_PHOTO_TARGET.x-player.x,y=PRINT_PHOTO_TARGET.y-eyeY,z=PRINT_PHOTO_TARGET.z-player.z,length=Math.hypot(x,y,z);
  const dot=(x*forward.x+y*forward.y+z*forward.z)/length;
  return Math.max(0,Math.min(1,(dot-.94)/.045))*Math.max(0,Math.min(1,(1.8-distance)/.7));
}
