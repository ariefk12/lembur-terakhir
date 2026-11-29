import { gameStorage } from './game-storage';
import { buildEpisodeChapterStart, type EpisodeState, type EpisodeDifficulty } from './episode';
import { createOutdoor, OUTDOOR_ENTRY, type OutdoorState } from './outdoor-chapter';
import type { PlayerProfile, EndingType } from './types';
import { version as REPLAY_BUILD } from '../package.json';
import { getPublicShareBase } from './commercial-config';
export { REPLAY_BUILD };
export type ReplayChapter='office'|'basement'|'rooftop'|'outdoor';
export type ReplayModifier='limited_supplies'|'silent_shift'|'no_waypoints'|'no_catches';
export interface ReplayConfig{version:1;build:string;chapter:ReplayChapter;seed:string;difficulty:EpisodeDifficulty;modifiers:ReplayModifier[];}
export interface ReplayRun{version:1;id:string;config:ReplayConfig;elapsed:number;caught:number;noise:number;hints:number;recoveries:number;finished:boolean;}
export interface ReplayScore{runId:string;config:ReplayConfig;score:number;elapsed:number;caught:number;noise:number;hints:number;recoveries:number;eligible:boolean;completedAt:number;}
export interface ReplayResult{ok:boolean;score:ReplayScore|null;firstClear:boolean;rewardRp:0;alreadyRecorded:boolean;}
export const REPLAY_CHAPTERS:Array<{id:ReplayChapter;title:string;detail:string}>=[
 {id:'office',title:'Kompleks Jam Nol',detail:'Dari catatan absen sampai kartu servis ditemukan di kesaksian kurir.'},
 {id:'basement',title:'Arsip Basement B2',detail:'Dari lift B2: selesaikan tekanan, ambil rekaman, kembali ke kantor, lalu kirim laporan.'},
 {id:'rooftop',title:'Radio Rooftop',detail:'Dari kabin atap: selaraskan antena, pilih keputusan, tuntaskan tantangan cabang, lalu berangkat.'},
 {id:'outdoor',title:'Gang hingga Halte',detail:'Dari gang servis sampai naik angkutan di halte, setelah keputusan dan evakuasi yang sah.'},
];
export const REPLAY_MODIFIERS:Array<{id:ReplayModifier;title:string;detail:string}>=[
 {id:'limited_supplies',title:'Perlengkapan terbatas',detail:'Mulai dengan 1 foto, 0 baut, 60 kafein. Pemulihan tetap tersedia tetapi mengurangi skor.'},
 {id:'silent_shift',title:'Langkah tenang',detail:'Selesaikan tanpa sprint atau melempar pengalih. Pintu wajib tidak membatalkan aturan.'},
 {id:'no_waypoints',title:'Tanpa penanda tujuan',detail:'Tujuan dan catatan tetap tersedia; penanda arah dan lokasi tujuan dimatikan.'},
 {id:'no_catches',title:'Tidak tersergap',detail:'Tangkapan membatalkan kelayakan skor, tetapi perjalanan tetap dapat diselesaikan untuk latihan.'},
];
const KEY='lembur_terakhir_replay_unlocks_v22',SCORES='lembur_terakhir_replay_scores_v22';
interface Unlocks{version:1;chapters:ReplayChapter[];episodeEndings:string[];busEndings:string[];firstClears:string[];oneTimeRewards:string[];}
const fresh=():Unlocks=>({version:1,chapters:['office'],episodeEndings:[],busEndings:[],firstClears:[],oneTimeRewards:[]});
const chapters=REPLAY_CHAPTERS.map(x=>x.id),mods=REPLAY_MODIFIERS.map(x=>x.id);
const normalizeSeed=(seed:unknown)=>typeof seed==='string'?seed.trim().toUpperCase().replace(/[^A-Z0-9 _-]/g,'').slice(0,60):'';
const validReplayBuild=(b:unknown)=>typeof b==='string'&&/^\d+\.\d+\.\d+$/.test(b)&&Number(b.split('.')[0])>=22;
export function normalizeReplayConfig(raw:unknown):ReplayConfig|null{if(!raw||typeof raw!=='object')return null;const c=raw as ReplayConfig;
 if(c.version!==1||!validReplayBuild(c.build)||!chapters.includes(c.chapter)||!['explore','story','hard'].includes(c.difficulty)||!normalizeSeed(c.seed)||normalizeSeed(c.seed)!==c.seed||!Array.isArray(c.modifiers)||c.modifiers.length>mods.length||new Set(c.modifiers).size!==c.modifiers.length||c.modifiers.some(x=>!mods.includes(x)))return null;
 return {...c,modifiers:[...c.modifiers].sort()};}
export function makeReplayConfig(chapter:ReplayChapter='office',seed='SHIFT-JAM-NOL',difficulty:EpisodeDifficulty='story',modifiers:ReplayModifier[]=[]):ReplayConfig{return {version:1,build:REPLAY_BUILD,chapter,seed:normalizeSeed(seed)||'SHIFT-JAM-NOL',difficulty,modifiers:[...new Set(modifiers)].filter(m=>mods.includes(m)).sort()};}
export function replayConfigKey(config:ReplayConfig):string{return JSON.stringify([config.build,config.chapter,config.seed,config.difficulty,[...config.modifiers].sort()]);}
export function encodeReplayConfig(config:ReplayConfig):string{const c=normalizeReplayConfig(config);if(!c)throw Error('Konfigurasi tantangan tidak valid.');return 'LT22.'+btoa(JSON.stringify(c)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
export function decodeReplayConfig(value:string):ReplayConfig|null{try{let code=value.trim();if(code.includes('://'))code=new URL(code).searchParams.get('replay')||'';if(!code.startsWith('LT22.')||code.length>1200)return null;const raw=code.slice(5).replace(/-/g,'+').replace(/_/g,'/');return normalizeReplayConfig(JSON.parse(atob(raw+'='.repeat((4-raw.length%4)%4))));}catch{return null;}}
export function replayShareUrl(config:ReplayConfig,base=getPublicShareBase()){const url=new URL(base);url.search='';url.hash='';url.searchParams.set('replay',encodeReplayConfig(config));return url.toString();}
export function replayRules(c:ReplayConfig){const limited=c.modifiers.includes('limited_supplies');return {initialCamera:limited?1:2,initialBolts:limited?0:2,initialCaffeine:limited?60:100,hideWaypoints:c.modifiers.includes('no_waypoints'),silentRequired:c.modifiers.includes('silent_shift'),noCatchRequired:c.modifiers.includes('no_catches')};}
export function normalizeReplayRun(raw:unknown):ReplayRun|null{if(!raw||typeof raw!=='object')return null;const r=raw as ReplayRun,c=normalizeReplayConfig(r.config);if(r.version!==1||!c||typeof r.id!=='string'||r.id.length>120||!r.id||![r.elapsed,r.caught,r.noise,r.hints,r.recoveries].every(n=>Number.isFinite(n)&&n>=0&&n<=1e8)||![r.caught,r.noise,r.hints,r.recoveries].every(Number.isInteger)||typeof r.finished!=='boolean')return null;return {...r,config:c};}
export function tickReplayRun(r:ReplayRun,dt:number,active=true){if(active&&!r.finished&&Number.isFinite(dt)&&dt>0)r.elapsed+=Math.min(.1,dt);}
export function recordReplayEvent(r:ReplayRun,event:'caught'|'noise'|'hint'|'recovery'){if(r.finished)return;const key=event==='recovery'?'recoveries':event==='hint'?'hints':event;r[key]++;}
export function replayScore(r:ReplayRun):ReplayScore{const eligible=(!r.config.modifiers.includes('silent_shift')||r.noise===0)&&(!r.config.modifiers.includes('no_catches')||r.caught===0);return {runId:r.id,config:structuredClone(r.config),score:eligible?Math.max(0,Math.round(100000-r.elapsed*10-r.caught*2500-r.noise*500-r.hints*350-r.recoveries*750)):0,elapsed:r.elapsed,caught:r.caught,noise:r.noise,hints:r.hints,recoveries:r.recoveries,eligible,completedAt:Date.now()};}
export function buildReplayStart(config:ReplayConfig){const c=normalizeReplayConfig(config);if(!c)throw Error('Konfigurasi tantangan tidak cocok versi ini.');const start=buildEpisodeChapterStart(c.chapter,c.seed,c.difficulty);const outdoor:OutdoorState=c.chapter==='outdoor'?{...createOutdoor(),active:true,started:true}:createOutdoor();
 return {...start,openDoorIds:start.openDoors,config:c,outdoor,pose:c.chapter==='outdoor'?OUTDOOR_ENTRY:start.pose,equipment:replayRules(c)};}
export class ReplayChallengeStore{
 lastError='';private unlocks:Unlocks=fresh();
 constructor(private storage:Pick<Storage,'getItem'|'setItem'>=gameStorage){try{const raw=JSON.parse(storage.getItem(KEY)||'null');if(raw?.version===1&&Array.isArray(raw.chapters)&&Array.isArray(raw.episodeEndings)&&Array.isArray(raw.busEndings)&&Array.isArray(raw.firstClears)&&Array.isArray(raw.oneTimeRewards))this.unlocks={version:1,chapters:raw.chapters.filter((x:ReplayChapter)=>chapters.includes(x)),episodeEndings:raw.episodeEndings.filter((x:unknown)=>typeof x==='string'&&['pulang_bersama','whistleblower','resign_elegan','budak_abadi'].includes(x)).slice(0,5),busEndings:raw.busEndings.filter((x:unknown)=>typeof x==='string'&&['pagi_pertama','kursi_kosong','laporan_depo'].includes(x)).slice(0,5),firstClears:raw.firstClears.filter((x:unknown)=>typeof x==='string').slice(0,20),oneTimeRewards:raw.oneTimeRewards.filter((x:unknown)=>typeof x==='string').slice(0,60)};}catch{this.lastError='Catatan tantangan belum dapat dibaca.';}}
 private save(){try{this.storage.setItem(KEY,JSON.stringify(this.unlocks));return true;}catch{this.lastError='Catatan tantangan belum tersimpan di perangkat.';return false;}}
 unlockedChapters():ReplayChapter[]{return chapters.filter(id=>this.unlocks.chapters.includes(id));}
 canStartBus(){return this.unlocks.episodeEndings.length>0;}
 completedBusEndings():Array<'pagi_pertama'|'kursi_kosong'|'laporan_depo'>{return this.unlocks.busEndings.filter((ending):ending is 'pagi_pertama'|'kursi_kosong'|'laporan_depo'=>['pagi_pertama','kursi_kosong','laporan_depo'].includes(ending));}
 syncProfile(profile:Pick<PlayerProfile,'topRuns'>){for(const run of profile.topRuns??[])if(run.ending!=='tumbal_proyek'&&run.floorsCleared===0)this.recordEnding(run.ending);}
 observeEpisode(s:EpisodeState,outdoor?:OutdoorState){if(!s.enabled)return;const before=[...this.unlocks.chapters],add:ReplayChapter[]=['office'];if(s.card)add.push('basement');if(s.report)add.push('rooftop');if(s.finished||outdoor?.started)add.push('outdoor');for(const id of add)if(!this.unlocks.chapters.includes(id))this.unlocks.chapters.push(id);if(this.unlocks.chapters.length!==before.length&&!this.save())this.unlocks.chapters=before;}
 recordEnding(ending:EndingType|string){if(ending==='tumbal_proyek'||!['pulang_bersama','whistleblower','resign_elegan','budak_abadi'].includes(ending))return false;const before=structuredClone(this.unlocks);if(this.unlocks.episodeEndings.includes(ending)&&chapters.every(id=>this.unlocks.chapters.includes(id)))return true;this.unlocks.episodeEndings=[...new Set([...this.unlocks.episodeEndings,ending])];this.unlocks.chapters=[...chapters];if(this.save())return true;this.unlocks=before;return false;}
 recordBusEnding(ending:string){if(!['pagi_pertama','kursi_kosong','laporan_depo'].includes(ending))return false;if(this.unlocks.busEndings.includes(ending))return true;this.unlocks.busEndings.push(ending);if(this.save())return true;this.unlocks.busEndings=this.unlocks.busEndings.filter(id=>id!==ending);return false;}
 createRun(config:ReplayConfig):ReplayRun|null{const c=normalizeReplayConfig(config);if(!c||!this.unlocks.chapters.includes(c.chapter)){this.lastError='Bab ini belum terbuka. Capai babnya dalam perjalanan utama terlebih dahulu.';return null;}return {version:1,id:'replay-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),config:c,elapsed:0,caught:0,noise:0,hints:0,recoveries:0,finished:false};}
 scores(config?:ReplayConfig):ReplayScore[]{try{const raw=JSON.parse(this.storage.getItem(SCORES)||'[]');if(!Array.isArray(raw))return [];return raw.filter((s:any)=>s&&normalizeReplayConfig(s.config)&&typeof s.runId==='string'&&Number.isFinite(s.score)&&Number.isFinite(s.elapsed)&&typeof s.eligible==='boolean'&&Number.isFinite(s.completedAt)).filter((s:ReplayScore)=>!config||replayConfigKey(s.config)===replayConfigKey(config)).sort((a:ReplayScore,b:ReplayScore)=>b.score-a.score||a.elapsed-b.elapsed).slice(0,80);}catch{return [];}}
 completeRun(run:ReplayRun):ReplayResult{
  const valid=normalizeReplayRun(run);if(!valid)return {ok:false,score:null,firstClear:false,rewardRp:0,alreadyRecorded:false};
  const all=this.scores(),existing=all.find(s=>s.runId===run.id),score=existing??replayScore(valid),firstClear=score.eligible&&!this.unlocks.firstClears.includes(run.config.chapter);
  try{
   if(!existing)this.storage.setItem(SCORES,JSON.stringify([...all,score].sort((a,b)=>b.completedAt-a.completedAt).slice(0,80)));
   if(firstClear)this.unlocks.firstClears.push(run.config.chapter);
   if(!this.save()){if(firstClear)this.unlocks.firstClears=this.unlocks.firstClears.filter(x=>x!==run.config.chapter);return {ok:false,score,firstClear:false,rewardRp:0,alreadyRecorded:!!existing};}
   run.finished=true;return {ok:true,score,firstClear,rewardRp:0,alreadyRecorded:!!existing};
  }catch{this.lastError='Skor belum tersimpan; penyelesaian dapat dicoba lagi.';return {ok:false,score:null,firstClear:false,rewardRp:0,alreadyRecorded:false};}
 }

 claimOneTimeReward(key:string){if(!key||key.length>120||this.unlocks.oneTimeRewards.includes(key))return false;this.unlocks.oneTimeRewards.push(key);if(this.save())return true;this.unlocks.oneTimeRewards=this.unlocks.oneTimeRewards.filter(x=>x!==key);return false;}
}
