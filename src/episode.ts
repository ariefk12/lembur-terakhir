import {newPottery,readPottery,gate as potteryGate,objective as potteryObjective,ending as potteryEnding,type PotteryState} from './pottery-case';
import type {PotteryDoor} from './pottery-layout';
import {newSign,readSign,gate as signGate,objective as signObjective,ending as signEnding,type SignState} from './sign-case';
import type {SignDoor} from './sign-layout';
import {newLibrary,readLibrary,gate as libraryGate,objective as libraryObjective,ending as libraryEnding,type LibraryState} from './library-case';
import type {LibraryDoor} from './library-layout';
import {newIce,readIce,gate as iceGate,objective as iceObjective,ending as iceEnding,type IceState} from './ice-case';
import type {IceDoor} from './ice-layout';
import {newFair,readFair,gate as fairGate,objective as fairObjective,ending as fairEnding,type FairState} from './fair-case';
import {newKite,readKite,gate as kiteGate,objective as kiteObjective,ending as kiteEnding,type KiteState} from './kite-case';
import {newAuction,readAuction,gate as auctionGate,objective as auctionObjective,ending as auctionEnding,type AuctionState} from './auction-case';
import {newBatik,readBatik,gate as batikGate,objective as batikObjective,ending as batikEnding,type BatikState} from './batik-case';
import {newPlanet,readPlanet,gate as planetGate,objective as planetObjective,ending as planetEnding,type PlanetState} from './planet-case';
import {newFlats,readFlats,gate as flatsGate,objective as flatsObjective,ending as flatsEnding,type FlatsState} from './flats-case';
import type {FairDoor} from './fair-layout';
import type {KiteDoor} from './kite-layout';
import type {AuctionDoor} from './auction-layout';
import type {BatikDoor} from './batik-layout';
import type {PlanetDoor} from './planet-layout';
import type {FlatsDoor} from './flats-layout';
import {newRally,readRally,gate as rallyGate,objective as rallyObjective,ending as rallyEnding,type RallyState} from './rally-case';
import type {RallyDoor} from './rally-layout';
import {newDaycare,readDaycare,gate as dayGate,objective as dayObjective,ending as dayEnding,type Daycare} from './daycare-case';
import type {DayDoor} from './daycare-layout';
import {newExhibit,readExhibit,gate,exhibitEnding,objective as exhibitObjective,type ExhibitState} from './exhibit-case';
import type {ExhibitDoor} from './exhibit-layout';
import {newTraining,readTraining,trainingEnding,doorHint,type TrainingState} from './training-case';
import {newGarden,readGarden,gardenEpilogue,type GardenState} from './glasshouse-case';
import {newCinema,readCinema,cinemaEpilogue,type CinemaState} from './cinema-case';
import {readUniformStep} from './uniform-case';
import {newPersonnelPhoto,readPersonnelPhoto,photoEnding,type PersonnelPhoto} from './personnel-photo';
import {pendingRadioMission} from './campaign-steps';
import { createEpisodeCasework, normalizeEpisodeCasework, episodeCaseAction, episodeFinaleAction, episodeFinaleObjective, episodeFinaleReady, episodeCasePerks,episodeEvidence,DEDUCTIONS, type EpisodeCasework } from './episode-casework';
export { episodeEvidence, DEDUCTIONS, episodeDeductionHint, episodeMenuAnchor, episodeCaseMenuActor, tickEpisodeSocial, episodeCrewCanMove, episodeBranchDanger, tickEpisodeFinale, receiveEpisodeFinaleNoise, episodeCasePerks, episodeFinaleReady, studioPattern, clinicPair, antonChannel } from './episode-casework';
import type { RoomId, RoomDoorId } from './rooms';
import { createEpisodeDepth, normalizeEpisodeDepth, pressureTarget, pressureReading, pulseWords, type EpisodeDepth, type PuzzleHintLevel } from './episode-puzzles';
export type { EpisodeDepth, CrewCommand } from './episode-puzzles';

export type EpisodeDifficulty = 'explore' | 'story' | 'hard';
export type EpisodeChoice = 'protect' | 'expose' | 'release';
export type EpisodeCrewId = 'mira' | 'anton' | 'tia';
export type EpisodeAction = 'register'|'fuse'|'install'|'witness'|'valve'|'tape'|'report'|'name'
  |'dial_a'|'dial_b'|'dial_c'|'tune'|'protect'|'expose'|'release'|'depart'
  |'to_basement'|'to_roof'|'to_complex'|'rest'|'recharge'|'hide'|'unhide'|'decoy'
  |'rescue_mira'|'rescue_anton'|'rescue_tia'
  |'evidence_seal'|'evidence_copy'|'approach_assist'|'approach_urgent'|'route_inspect'
  |'pressure_outlet'|'pressure_check'|'pressure_clue'|'antenna_scan'|'hint'
  |`crew_${'follow'|'wait'|'hide'|'help'}_${EpisodeCrewId}`|`case_${string}`|`arc_${string}`|`finale_${string}`;
export interface EpisodePoint { x: number; z: number }
export interface EpisodeStation {
  id: string; action: EpisodeAction; label: string; room: RoomId; x: number; z: number;
}
export const EPISODE_STATIONS: EpisodeStation[] = [
  {id:'deduction_board',action:'case_board',label:'Papan Deduksi Jam Nol',room:'office',x:-3.8,z:6.2},
  {id:'mystery_clinic_file',action:'case_clinic_file',label:'Klinik · Daftar Pasien Hilang',room:'clinic',x:-4,z:-21.4},
  {id:'mystery_clinic_tag',action:'case_clinic_tag',label:'Klinik · Baki Gelang Pasien',room:'clinic',x:-.4,z:-17.2},
  {id:'mystery_clinic_pair',action:'case_clinic_pair',label:'Klinik · Pasangkan Penanda Gelang',room:'clinic',x:-2.2,z:-22.4},
  {id:'mystery_studio_tape',action:'case_studio_tape',label:'Studio · Putar Suara Shift Lama',room:'studio',x:1,z:-18.2},
  {id:'mystery_studio_console',action:'case_studio_console',label:'Studio · Konsol Pemisah Rekaman',room:'studio',x:4.3,z:-22.1},
  {id:'mystery_pantry_note',action:'case_pantry_note',label:'Pantry · Pesan Terakhir',room:'pantry',x:24.6,z:-10.8},
  {id:'mystery_pantry_lamp',action:'case_pantry_lamp',label:'Pantry · Lampu Pemeriksa Noda',room:'pantry',x:26.8,z:-5.4},
  {id:'arc_mira_badge',action:'arc_inspect_mira',label:'Mira · Kartu Identitas Berlapis',room:'roof_cabin',x:40.6,z:-9.4},
  {id:'arc_anton_note',action:'arc_inspect_anton',label:'Anton · Catatan Teknisi Radio',room:'rooftop',x:54.2,z:-7},
  {id:'arc_anton_dial',action:'arc_dial_anton',label:'Anton · Penyetel Radio Pribadi',room:'rooftop',x:50.5,z:-7},
  {id:'arc_anton_check',action:'arc_check_anton',label:'Anton · Verifikasi Suara',room:'rooftop',x:52.2,z:-7},
  {id:'arc_tia_map',action:'arc_inspect_tia',label:'Tia · Peta Titik Kumpul',room:'helipad',x:45.4,z:4.2},
  {id:'finale_beacon',action:'finale_beacon',label:'Pengawalan · Nyalakan Jalur Hijau',room:'rooftop',x:49.5,z:2.5},
  {id:'finale_transmit',action:'finale_transmit',label:'Audit · Jaga Konsol Uplink',room:'rooftop',x:61.7,z:-6},
  {id:'finale_relay_a',action:'finale_relay_a',label:'Audit · Selaraskan Relay A',room:'rooftop',x:54,z:2.6},
  {id:'finale_relay_b',action:'finale_relay_b',label:'Audit · Selaraskan Relay B',room:'rooftop',x:63,z:1.4},
  {id:'finale_bell',action:'finale_bell',label:'Lonceng Pengalih Bayangan',room:'rooftop',x:49.5,z:4.3},
  {id:'finale_bell_atrium',action:'finale_bell',label:'Lonceng Taman · Alihkan Gangguan',room:'atrium',x:10.7,z:25.6},
  {id:'finale_return_0',action:'finale_return_0',label:'Laras · Kembalikan Absensi',room:'atrium',x:-1.8,z:15.8},
  {id:'finale_return_1',action:'finale_return_1',label:'Laras · Kembalikan Suara',room:'atrium',x:6.2,z:25.5},
  {id:'finale_return_2',action:'finale_return_2',label:'Laras · Kembalikan Kesaksian',room:'atrium',x:-3.2,z:27.7},
  { id:'register',action:'register',label:'Catatan Absen Jam Nol',room:'reception',x:20.8,z:17.2 },
  { id:'evidence_seal',action:'evidence_seal',label:'Amankan Catatan · Segel Nama',room:'reception',x:20.1,z:19.9 },
  { id:'evidence_copy',action:'evidence_copy',label:'Salin Catatan · Cari Kurir Loading',room:'reception',x:22,z:19.9 },
  { id:'approach_assist',action:'approach_assist',label:'Interkom · Bantu Tim Tia',room:'guard_post',x:16.4,z:25 },
  { id:'approach_urgent',action:'approach_urgent',label:'Interkom · Buka Jalur Cepat',room:'guard_post',x:20.8,z:25 },
  { id:'route_clinic',action:'route_inspect',label:'Catatan Shift · Klinik',room:'clinic',x:-3,z:-19.7 },
  { id:'route_studio',action:'route_inspect',label:'Catatan Shift · Studio',room:'studio',x:3.7,z:-20.5 },
  { id:'route_pantry',action:'route_inspect',label:'Catatan Shift · Pantry',room:'pantry',x:25.5,z:-7.4 },
  { id:'fuse_a',action:'fuse',label:'Loker Sekring A',room:'storage',x:6.05,z:-21 },
  { id:'fuse_b',action:'fuse',label:'Loker Sekring B',room:'storage',x:6.05,z:-17.1 },
  { id:'install',action:'install',label:'Panel Jalur Kompleks',room:'genset',x:15.57,z:8.35 },
  { id:'witness_a',action:'witness',label:'Tas Kurir · Bay Timur',room:'parking',x:10.5,z:40 },
  { id:'witness_b',action:'witness',label:'Tas Kurir · Bay Barat',room:'parking',x:-18,z:39.4 },
  { id:'witness_loading',action:'witness',label:'Kotak Kesaksian · Loading Dock',room:'loading',x:25.5,z:38.5 },
  { id:'pressure_clue',action:'pressure_clue',label:'Diagram Aliran Tekanan B2',room:'basement_control',x:43.8,z:23.7 },
  { id:'pressure_outlet',action:'pressure_outlet',label:'Katup Buang B2',room:'basement_control',x:44,z:29.4 },
  { id:'pressure_check',action:'pressure_check',label:'Verifikasi Tekanan B2',room:'basement_control',x:45.8,z:29.4 },
  { id:'valve',action:'valve',label:'Katup Masuk B2',room:'basement_control',x:42.2,z:29.4 },
  { id:'tape',action:'tape',label:'Rekaman Identitas Laras',room:'basement_archive',x:57.6,z:28.7 },
  { id:'report',action:'report',label:'Terminal Laporan Jam Nol',room:'office',x:-1.2,z:6.3 },
  { id:'name',action:'name',label:'Kembalikan Nama Laras',room:'atrium',x:3.3,z:18.55 },
  { id:'antenna_scan',action:'antenna_scan',label:'Penerima Sinyal A–B–C',room:'rooftop',x:54.9,z:-9.85 },
  { id:'dial_a',action:'dial_a',label:'Antena · Kanal A',room:'rooftop',x:57,z:-9.85 },
  { id:'dial_b',action:'dial_b',label:'Antena · Kanal B',room:'rooftop',x:58.6,z:-9.85 },
  { id:'dial_c',action:'dial_c',label:'Antena · Kanal C',room:'rooftop',x:60.2,z:-9.85 },
  { id:'tune',action:'tune',label:'Verifikasi Antena',room:'rooftop',x:62.3,z:-9.85 },
  { id:'protect',action:'protect',label:'Radio · Lindungi Tim',room:'rooftop',x:52,z:-4.5 },
  { id:'expose',action:'expose',label:'Radio · Siarkan Bukti',room:'rooftop',x:55,z:-4.5 },
  { id:'release',action:'release',label:'Radio · Bebaskan Laras',room:'rooftop',x:58,z:-4.5 },
  { id:'depart',action:'depart',label:'Gerbang Evakuasi Rooftop',room:'helipad',x:42.8,z:4.3 },
  { id:'lift_b2',action:'to_basement',label:'Lift Servis · Basement B2',room:'genset',x:15.57,z:6.55 },
  { id:'lift_roof',action:'to_roof',label:'Lift Servis · Rooftop',room:'genset',x:15.57,z:7.4 },
  { id:'b2_return',action:'to_complex',label:'Lift B2 · Kembali ke Genset',room:'basement_hall',x:40.5,z:14.7 },
  { id:'roof_return',action:'to_complex',label:'Lift Rooftop · Kembali ke Genset',room:'roof_cabin',x:40.5,z:-13.6 },
  { id:'rest',action:'rest',label:'Teh Hangat & Istirahat',room:'canteen',x:-18.8,z:16.1 },
  { id:'recharge',action:'recharge',label:'Powerbank Kamera',room:'canteen',x:-16.8,z:15.5 },
  { id:'hide_reception',action:'hide',label:'Berlindung di Bilik Resepsionis',room:'reception',x:15.65,z:20.2 },
  { id:'hide_parking',action:'hide',label:'Berlindung di Pos Parkir',room:'parking',x:12,z:33.5 },
  { id:'hide_b2',action:'hide',label:'Berlindung di Bilik Teknisi',room:'basement_control',x:46.8,z:20.7 },
  { id:'rescue_mira',action:'rescue_mira',label:'Mira · Ajak ke Helipad',room:'rooftop',x:51.2,z:-.8 },
  { id:'rescue_anton',action:'rescue_anton',label:'Anton · Ajak ke Helipad',room:'rooftop',x:56,z:-.8 },
  { id:'rescue_tia',action:'rescue_tia',label:'Tia · Ajak ke Helipad',room:'rooftop',x:61,z:-.8 },
];
export const EPISODE_TRAVEL = {
  complex:{ x:16.4,z:5,yaw:-Math.PI/2 }, basement:{ x:42,z:16.3,yaw:Math.PI }, roof:{ x:43,z:-11.7,yaw:-Math.PI/2 },
} as const;
export const DIFFICULTIES = {
  explore:{name:'Jelajah',description:'Penunggu tetap terlihat; tanpa penalti tangkapan. Energi turun pelan.',speed:.72,penalty:0,drain:.25},
  story:{name:'Cerita',description:'Peringatan sebelum dikejar. Tangkapan mengurangi 8 kewarasan.',speed:1,penalty:8,drain:.5},
  hard:{name:'Sulit',description:'Penunggu lebih cepat dan peka. Tangkapan mengurangi 15 kewarasan.',speed:1.3,penalty:15,drain:.85},
} as const;
export interface EpisodeState {
  campaignLength?:50;
  pottery:PotteryState;
  sign:SignState;
  library:LibraryState;
  ice:IceState;
  fair:FairState;
  kite:KiteState;
  auction:AuctionState;
  batik:BatikState;
  planet:PlanetState;
  flats:FlatsState;
  rally:RallyState;
  daycare:Daycare;
  exhibit:ExhibitState;
  training:TrainingState;
  garden:GardenState;
  cinema:CinemaState;
  uniformStep:number;
  personnelPhoto:PersonnelPhoto;
  version:1; enabled:boolean; seed:string; difficulty:EpisodeDifficulty; elapsed:number;
  register:boolean; fuse:boolean; powered:boolean; photos:string[]; card:boolean; valveTurns:number;
  tape:boolean; report:boolean; named:boolean; requestedRelease:boolean; dials:[number,number,number]; antenna:boolean;
  choice:EpisodeChoice|null; crew:Record<EpisodeCrewId,'waiting'|'following'|'safe'>;
  crewPositions:Record<EpisodeCrewId,EpisodePoint>; finished:boolean; rewardPaid:boolean;
  depth:EpisodeDepth;
  casework:EpisodeCasework;
  hiding:string|null; bolts:number; decoyCooldown:number; restAt:number; rechargeAt:number; caught:number;
}
export function episodeVariant(seed:string) {
  let hash=2166136261;for(const c of seed.slice(0,80))hash=Math.imul(hash^c.charCodeAt(0),16777619);
  const n=hash>>>0;const code:[number,number,number]=[1+n%4,1+(n>>>4)%4,1+(n>>>8)%4];
  if(code.every(x=>x===1))code[2]=2;
  return { fuseId:n%2?'fuse_b':'fuse_a',witnessId:(n>>>2)%2?'witness_b':'witness_a',code,
    dossier:`JN-${100+n%900}`,label:n%2?'Jejak karbon':'Salinan yang tersisa',
    routeId:['route_clinic','route_studio','route_pantry'][(n>>>12)%3],
    routeName:['Klinik','Studio Podcast','Pantry'][(n>>>12)%3],
    pressureTarget:pressureTarget(seed),patrolOffset:(n>>>19)%4 };
}
export function createEpisode(seed='',difficulty:EpisodeDifficulty='story',enabled=false):EpisodeState {
  return {version:1,enabled,seed:seed.slice(0,80),difficulty,elapsed:0,register:false,fuse:false,powered:false,photos:[],
    card:false,valveTurns:0,tape:false,report:false,named:false,requestedRelease:false,dials:[1,1,1],antenna:false,choice:null,
    crew:{mira:'waiting',anton:'waiting',tia:'waiting'},crewPositions:{mira:{x:51.2,z:-.8},anton:{x:56,z:-.8},tia:{x:61,z:-.8}},
    pottery:newPottery(),sign:newSign(),library:newLibrary(),ice:newIce(),fair:newFair(),kite:newKite(),auction:newAuction(),batik:newBatik(),planet:newPlanet(),flats:newFlats(),rally:newRally(),daycare:newDaycare(),exhibit:newExhibit(),training:newTraining(),garden:newGarden(),cinema:newCinema(),uniformStep:0,personnelPhoto:newPersonnelPhoto(),depth:createEpisodeDepth(),casework:createEpisodeCasework(),finished:false,rewardPaid:false,hiding:null,bolts:2,decoyCooldown:0,restAt:-100,rechargeAt:-100,caught:0};
}
export function normalizeEpisode(raw:unknown, extendStory=false):EpisodeState|null {
  if(!raw||typeof raw!=='object')return null;const v=raw as EpisodeState;
  const flags=['enabled','register','fuse','powered','card','tape','report','named','requestedRelease','antenna','finished','rewardPaid'] as const;
  if(v.version!==1||typeof v.seed!=='string'||v.seed.length>80||!['explore','story','hard'].includes(v.difficulty)
    ||flags.some(k=>typeof v[k]!=='boolean')||!Number.isFinite(v.elapsed)||v.elapsed<0
    ||!Number.isInteger(v.valveTurns)||v.valveTurns<0||v.valveTurns>3||!Array.isArray(v.dials)||v.dials.length!==3
    ||!v.dials.every(n=>Number.isInteger(n)&&n>=1&&n<=4)||!Array.isArray(v.photos)||v.photos.length>3
    ||new Set(v.photos).size!==v.photos.length||v.photos.some(id=>!['hantu_kuntilanak_atrium','hantu_pocong_parkir','hantu_satpam_resepsionis'].includes(id))
    ||!(v.choice===null||['protect','expose','release'].includes(v.choice))||!v.crew||!v.crewPositions
    ||(['mira','anton','tia'] as const).some(id=>!['waiting','following','safe'].includes(v.crew[id])||!v.crewPositions[id]
      ||!Number.isFinite(v.crewPositions[id].x)||!Number.isFinite(v.crewPositions[id].z)
      ||v.crewPositions[id].x<38.3||v.crewPositions[id].x>65.7||v.crewPositions[id].z<-14.7||v.crewPositions[id].z>6.7)
    ||!(v.hiding===null||EPISODE_STATIONS.some(s=>s.action==='hide'&&s.id===v.hiding)||['locker_reception22','underdesk_office22'].includes(v.hiding))
    ||!Number.isInteger(v.bolts)||v.bolts<0||v.bolts>2||!Number.isInteger(v.caught)||v.caught<0
    ||![v.decoyCooldown,v.restAt,v.rechargeAt].every(Number.isFinite))return null;
  if((v.fuse&&!v.register)||(v.valveTurns>0&&!v.card)||(v.powered&&!v.fuse)||(v.card&&!v.powered)||(v.tape&&(v.valveTurns<3||!v.card))||(v.report&&!v.tape)
    ||(v.antenna&&!v.report)||(v.choice&&!v.antenna)||(v.named&&!v.tape)||(v.finished&&!v.choice))return null;
  const depth=normalizeEpisodeDepth(v.depth,v.crew,v.valveTurns);if(!depth)return null;
  if(!depth.legacy&&((v.fuse&&(!depth.evidencePolicy||!depth.approach))||(depth.routeRead&&!v.powered)||(v.card&&!depth.routeRead)))return null;
  const casework=normalizeEpisodeCasework(v.casework);if(!casework)return null;
  const result={...structuredClone(v),depth,casework,pottery:readPottery(v.pottery),sign:readSign(v.sign),library:readLibrary(v.library),ice:readIce(v.ice),fair:readFair(v.fair),kite:readKite(v.kite),auction:readAuction(v.auction),batik:readBatik(v.batik),planet:readPlanet(v.planet),flats:readFlats(v.flats),rally:readRally(v.rally),daycare:readDaycare(v.daycare),exhibit:readExhibit(v.exhibit),training:readTraining(v.training),garden:readGarden(v.garden),cinema:readCinema(v.cinema),uniformStep:readUniformStep(v.uniformStep),personnelPhoto:readPersonnelPhoto(v.personnelPhoto)};
  if(v.campaignLength!==undefined&&(v.campaignLength!==50||depth.legacy||casework.legacyFinale))return null;
  if(extendStory&&v.enabled&&!v.choice&&!depth.legacy&&!casework.legacyFinale)result.campaignLength=50;
  for(const def of DEDUCTIONS){const d=casework.deductions[def.id];if(d.confirmed&&(d.answer!==def.correct||!def.required.every(id=>d.links.includes(id)&&episodeEvidence(result).find(e=>e.id===id)?.found)))return null;}
  return result;
}
export function episodeWitnessStation(s:EpisodeState):string {
  return !s.depth.legacy&&s.depth.evidencePolicy==='copied'?'witness_loading':episodeVariant(s.seed).witnessId;
}
export function episodePressureReading(s:EpisodeState){
  if(s.depth.legacy)return {values:[s.valveTurns,0] as [number,number],target:[3,0] as [number,number],current:s.valveTurns*12,goal:36,solved:s.valveTurns===3,status:s.valveTurns===3?'AMAN':'PUTAR MASUK TIGA KALI',relation:'Simpanan v20 · tiga putaran katup masuk',range:'Posisi 0 sampai 3'};
  return pressureReading(s.seed,s.depth.pressure,s.depth.pressureSolved);
}
export function episodeCrewRole(id:EpisodeCrewId){return {
  mira:{title:'Penjaga gerbang',detail:'Menahan gerbang helipad setelah antena dan keputusan radio disahkan.'},
  anton:{title:'Teknisi radio',detail:'Mengkalibrasi penerima agar ketiga pola pulsa antena terbaca sekaligus.'},
  tia:{title:'Pemandu tim',detail:'Menuntun rekan; kecepatan seluruh tim menuju helipad bertambah.'},
}[id];}
export function episodeCrewSpeed(s:EpisodeState,id?:EpisodeCrewId):number{const panic=id?s.casework.arcs[id].panic:0;return ((s.depth.crewHelp.tia?2.05:1.7)+(s.casework.arcs.tia.decision==='push'?.2:0))*(panic>=45?.8:1);}
export function episodeThreatMultiplier(s:EpisodeState):number {
  if(s.depth.legacy)return 1;
  return (s.depth.evidencePolicy==='sealed'?.82:s.depth.evidencePolicy==='copied'?1.14:1)*(s.depth.approach==='urgent'?1.12:1)*(episodeCasePerks(s).quiet?.88:1);
}
export function episodeDoorAccess(s:EpisodeState,id:RoomDoorId):boolean {
  if(id.endsWith('87'))return s.enabled&&potteryGate(s.pottery,id as PotteryDoor);
  if(id.endsWith('86'))return s.enabled&&signGate(s.sign,id as SignDoor);
  if(id.endsWith('85'))return s.enabled&&libraryGate(s.library,id as LibraryDoor);
  if(id.endsWith('84'))return s.enabled&&iceGate(s.ice,id as IceDoor);
  if(id.endsWith('82'))return s.enabled&&fairGate(s.fair,id as FairDoor);
  if(id.endsWith('81'))return s.enabled&&kiteGate(s.kite,id as KiteDoor);
  if(id.endsWith('80'))return s.enabled&&auctionGate(s.auction,id as AuctionDoor);
  if(id.endsWith('79'))return s.enabled&&batikGate(s.batik,id as BatikDoor);
  if(id.endsWith('78'))return s.enabled&&planetGate(s.planet,id as PlanetDoor);
  if(id.endsWith('77'))return s.enabled&&flatsGate(s.flats,id as FlatsDoor);
  if(id.endsWith('76'))return s.enabled&&rallyGate(s.rally,id as RallyDoor);
  if(id.endsWith('75'))return s.enabled&&dayGate(s.daycare,id as DayDoor);
  if(id.endsWith('74'))return s.enabled&&gate(s.exhibit,id as ExhibitDoor);
  if(id.endsWith('73'))return s.enabled&&!doorHint(s.training,id);
  if(id==='office_garden71')return s.enabled;
  if(id==='veranda_cistern71'||id==='veranda_beds71')return s.enabled&&s.garden.journal;
  if(id==='cistern_arbor71')return s.enabled&&s.garden.dew;
  if(id==='beds_arbor71')return s.enabled&&s.garden.root;
  if(id==='arbor_herbarium71')return s.enabled&&s.garden.escorted;
  if(id==='atrium_cinema70')return s.enabled;
  if(id==='cinema_gallery70'||id==='cinema_foley70')return s.enabled&&s.cinema.ticket;
  if(id==='cinema_projection70')return s.enabled&&s.cinema.negative&&s.cinema.sound;
  if(id==='cinema_parking70')return s.enabled&&!!s.cinema.ending;
  if(id==='west_wardrobe69')return s.enabled;
  if(id==='wardrobe_press69')return s.enabled&&s.uniformStep>=2;
  if(id==='press_claim69')return s.enabled&&s.uniformStep>=4;
  if(id==='operator_studio68')return s.enabled&&s.report;
  if(!s.enabled||s.depth.legacy)return true;
  if(id==='genset_service'||id==='service_reception')return s.depth.approach==='urgent'||s.depth.routeRead;
  if(id==='basement_archive')return s.depth.pressureSolved;
  if(id==='roof_gate')return s.antenna&&!!s.choice;
  return true;
}
export function episodeDoorReason(s:EpisodeState,id:RoomDoorId):string {
  if(id.endsWith('87'))return potteryObjective(s.pottery).detail;
  if(id.endsWith('86'))return signObjective(s.sign).detail;
  if(id.endsWith('85'))return libraryObjective(s.library).detail;
  if(id.endsWith('84'))return iceObjective(s.ice).detail;
  if(id.endsWith('82'))return fairObjective(s.fair).detail;
  if(id.endsWith('81'))return kiteObjective(s.kite).detail;
  if(id.endsWith('80'))return auctionObjective(s.auction).detail;
  if(id.endsWith('79'))return batikObjective(s.batik).detail;
  if(id.endsWith('78'))return planetObjective(s.planet).detail;
  if(id.endsWith('77'))return flatsObjective(s.flats).detail;
  if(id.endsWith('76'))return rallyObjective(s.rally).detail;
  if(id.endsWith('75'))return dayObjective(s.daycare).detail;
  if(id.endsWith('74'))return exhibitObjective(s.exhibit).detail;
  if(id.endsWith('73'))return doorHint(s.training,id);
  if(id==='office_garden71')return 'Rumah kaca dibuka dalam cerita Penunggu Jam Nol.';
  if(id==='veranda_cistern71'||id==='veranda_beds71')return 'Baca buku kebun Ningsih di Beranda Kaca.';
  if(id==='cistern_arbor71')return 'Ambil botol embun untuk membuka jalan ke pergola dari sini.';
  if(id==='beds_arbor71')return 'Ambil akar dari bak pasir untuk membuka jalan ke pergola dari sini.';
  if(id==='arbor_herbarium71')return 'Tuntun Anak Pot sampai batu ketiga.';
  if(id==='atrium_cinema70')return 'Bioskop Pegawai dibuka dalam cerita Penunggu Jam Nol.';
  if(id==='cinema_gallery70'||id==='cinema_foley70')return 'Ambil karcis Wening dari loket foyer.';
  if(id==='cinema_projection70')return 'Pulihkan negatif di galeri dan pita di bilik efek agar ruang proyeksi terbuka.';
  if(id==='cinema_parking70')return 'Pintu samping dibuka setelah rekaman Wening diserahkan di ruang proyeksi.';
  if(id==='west_wardrobe69')return 'Depo Seragam dibuka pada cerita Penunggu Jam Nol.';
  if(id==='wardrobe_press69')return 'Baca bon Diah dan ambil label di bawah rel baju di depo.';
  if(id==='press_claim69')return 'Cap label Diah di mesin setrika untuk membuka loket.';
  if(id==='operator_studio68')return 'Studio personalia dibuka setelah laporan Jam Nol disusun di kantor.';
  if(id==='basement_archive')return 'Tekanan arsip belum aman. Periksa diagram, atur katup masuk/buang, lalu verifikasi.';
  if(id==='roof_gate')return 'Gerbang menunggu antena stabil dan keputusan radio.';
  return `Jalur servis menunggu catatan ${episodeVariant(s.seed).routeName}. Interkom Jalur Cepat dapat membukanya lebih awal.`;
}
export function episodeAutoOpenDoors(s:EpisodeState):RoomDoorId[] {
  if(!s.enabled||s.depth.legacy)return [];
  const doors:RoomDoorId[]=[];
  if(s.depth.approach==='urgent'||s.depth.routeRead)doors.push('genset_service','service_reception');
  if(s.depth.routeRead&&s.depth.evidencePolicy==='copied')doors.push('guard_loading');
  if(s.antenna&&s.choice&&s.depth.crewHelp.mira)doors.push('roof_gate');
  return doors;
}
export function episodeConsequences(s:EpisodeState):string[] {
  if(s.depth.legacy)return [];
  return [
    s.depth.evidencePolicy==='sealed'&&'Nama disegel: kurir menunggu di parkir, dan satpam lebih lambat merespons jejakmu.',
    s.depth.evidencePolicy==='copied'&&'Salinan dibuat: kesaksian dialihkan ke loading dock. Satpam lebih peka terhadap pencarianmu.',
    s.depth.approach==='assist'&&'Tia dibantu melalui interkom; ia menyiapkan jalur tim dan mempercepat evakuasi.',
    s.depth.approach==='urgent'&&'Jalur cepat dibuka sebelum log diperiksa. Suara otorisasi membuat penunggu lebih waspada.',
    s.depth.routeRead&&`Catatan ${episodeVariant(s.seed).routeName} dikonfirmasi. Jalur servis selatan sudah dapat dilewati.`,
    s.depth.crewHelp.mira&&'Mira siap menjaga gerbang setelah siaran selesai.',
    s.depth.crewHelp.anton&&'Anton sudah mengkalibrasi tiga pola pulsa radio.',
    episodeCasePerks(s).releaseAnyOrder&&'Deduksi identitas dan pelepasan lengkap: ketiga fragmen Laras boleh dikembalikan dalam urutan bebas.',
    episodeCasePerks(s).transmitBackup&&'Cadangan kesaksian tersedia: uplink audit cukup dijaga 8 detik, bukan 12.',
    episodeCasePerks(s).quiet&&'Pilihan kasus menghapus pancingan atau menyegel berkas: jejakmu lebih sulit diikuti penunggu.',
    s.casework.arcs.tia.decision==='push'&&'Tia memimpin lebih cepat, tetapi perlu lebih sering didampingi agar tidak panik.',
    s.casework.arcs.tia.decision==='wait'&&'Tia menjaga tim berkumpul: rekan lebih cepat tenang ketika kamu berada di dekatnya.',
  ].filter(Boolean) as string[];
}
function episodeHintStage(s:EpisodeState):string {
  if(!s.register)return 'register';if(!s.depth.legacy&&!s.depth.evidencePolicy)return 'evidence';
  if(!s.depth.legacy&&!s.depth.approach)return 'approach';if(!s.fuse)return 'fuse';if(!s.powered)return 'install';
  if(!s.depth.legacy&&!s.depth.routeRead)return 'route';if(!s.photos.includes('hantu_kuntilanak_atrium'))return 'photo';
  if(!s.card)return 'witness';if(s.valveTurns<3)return 'pressure';if(!s.tape)return 'tape';if(!s.report)return 'report';
  if(!s.antenna)return 'antenna';if(s.requestedRelease&&!s.named)return 'name';if(!s.choice)return 'choice';return 'evacuation';
}
export function episodeHintText(s:EpisodeState,level:PuzzleHintLevel=s.depth.hintLevel):string {
  const stage=episodeHintStage(s),v=episodeVariant(s.seed),pressure=episodePressureReading(s),prefix=`Bantuan ${level}/3: `;
  if(s.campaignLength===50) {
    const mission=pendingRadioMission(s);
    if(mission?.detail && mission.stationId!=='pressure_check' && mission.stationId!=='tune' && mission.stationId!=='antenna_scan')return mission.detail;
    if(!mission && s.choice && !s.finished)return episodeObjective(s).detail;
  }
  if(stage==='pressure')return prefix+(level<2?'Cari diagram aliran pada dinding ruang kontrol B2.':level<3?
    `Katup masuk menaikkan 12 kPa per posisi; buang mengurangi 7 kPa. Target pada diagram ${pressure.goal} kPa. Tekan verifikasi setelah stabil.`:
    `Setel MASUK ${pressure.target[0]}, BUANG ${pressure.target[1]}, lalu tekan VERIFIKASI. Katup berulang dari 4 ke 0.`);
  if(stage==='antenna')return prefix+(level<2?'Penerima sinyal berada di sebelah tiga kanal pada rooftop.':level<3?
    'Dengarkan atau baca jumlah pulsa kanal A, B, dan C. Satu sampai empat pulsa sama dengan posisi kanal. Anton dapat mengkalibrasinya.':
    `Setel A–B–C menjadi ${v.code.join('–')}, kemudian tekan VERIFIKASI ANTENA.`);
  if(stage==='route')return prefix+(level<3?`Log shift berada di ${v.routeName}; cari panel catatan yang ditandai pada denah.`:`Baca ${EPISODE_STATIONS.find(p=>p.id===v.routeId)!.label} memakai E. Jalur servis akan dibuka.`);
  if(stage==='fuse')return prefix+(level<2?'Lihat catatan absen dan cari gudang ATK.':`Sekring berada di loker ${v.fuseId==='fuse_a'?'A (bagian dalam)':'B (dekat pintu)'}.`);
  if(stage==='witness')return prefix+(episodeWitnessStation(s)==='witness_loading'?'Salinanmu mengalihkan kurir ke kotak kesaksian loading dock.':`Periksa tas kurir di ${v.witnessId==='witness_a'?'bay timur':'bay barat'} parkir.`);
  if(stage==='evidence')return prefix+'Dua panel resepsionis memilih Segel Nama (kurir parkir, pencarian tenang) atau Salin Catatan (kurir loading, satpam lebih waspada).';
  if(stage==='approach')return prefix+'Datangi interkom pos satpam. Bantu Tim menyiapkan pemandu; Jalur Cepat membuka pintu servis lebih awal dengan kewaspadaan lebih tinggi.';
  if(stage==='evacuation'&&episodeFinaleObjective(s))return prefix+episodeFinaleObjective(s)!.detail;
  if(stage==='evacuation')return prefix+'Dekati rekan untuk perintah Ikut, Tunggu, atau Berlindung. Buka gerbang; jumlah rekan aman dihitung setelah mereka benar-benar tiba.';
  return prefix+legacyEpisodeObjective(s).detail;
}
export function episodeAntennaReading(s:EpisodeState){
  const v=episodeVariant(s.seed),correct=s.dials.map((n,i)=>n===v.code[i]);
  return {dials:[...s.dials],correct,matched:correct.filter(Boolean).length,scanned:s.depth.antennaScans,
    transcript:v.code.slice(0,s.depth.antennaScans).map((n,i)=>`${['A','B','C'][i]}: ${pulseWords(n)} pulsa`),calibrated:s.depth.crewHelp.anton};
}
export function episodeInventory(s:EpisodeState) {
  return [s.register&&{id:'register',name:'Catatan Absen',detail:`${episodeVariant(s.seed).dossier} · nama Laras dicoret`},
    s.fuse&&{id:'fuse',name:'Sekring Cadangan',detail:s.powered?'Terpasang pada jalur kompleks':'Bawa ke panel genset'},
    s.card&&{id:'card',name:'Kartu Akses Servis',detail:'Membuka lift B2; rooftop setelah laporan'},
    s.tape&&{id:'tape',name:'Rekaman Laras',detail:s.depth.legacy||s.antenna||(s.depth.hintStage==='antenna'&&s.depth.hintLevel===3)?`Kode antena A–B–C: ${episodeVariant(s.seed).code.join('–')}`:'Jumlah pulsa penerima rooftop menunjukkan posisi setiap kanal. Dengarkan atau baca transkripnya.'},
    s.depth.pressureRead&&{id:'pressure',name:'Diagram Tekanan B2',detail:s.depth.legacy?'Simpanan v20: putar katup MASUK tiga kali.':`MASUK × 12 − BUANG × 7. Target ${episodePressureReading(s).goal} kPa; posisi katup 0 sampai 4.`},
    s.depth.antennaScans>0&&{id:'signal',name:'Transkrip Pulsa Antena',detail:episodeAntennaReading(s).transcript.join(' · ')},
    {id:'bolts',name:`Baut Pengalih ×${s.bolts}`,detail:'Lempar ke depan untuk menarik perhatian satpam'}].filter(Boolean) as Array<{id:string;name:string;detail:string}>;
}
export function episodeObjective(s:EpisodeState):{title:string;detail:string;stationId:string;step:number} {
  if(s.depth.legacy)return legacyEpisodeObjective(s);
  if(s.finished)return {title:'Kembali ke panel evakuasi helipad',detail:'Gunakan panel untuk kembali ke gang servis dan meneruskan perjalanan ke halte.',stationId:'depart',step:12};
  const v=episodeVariant(s.seed);
  if(!s.register)return legacyEpisodeObjective(s);
  if(!s.depth.evidencePolicy)return {title:'Tentukan perlindungan catatan',detail:'Panel resepsionis: segel nama untuk jalur parkir yang tenang, atau buat salinan untuk kesaksian loading dock.',stationId:'evidence_seal',step:2};
  if(!s.depth.approach)return {title:'Hubungi tim melalui pos satpam',detail:'Pilih Bantu Tim untuk menyiapkan Tia, atau Jalur Cepat untuk akses servis awal dengan penunggu lebih waspada.',stationId:'approach_assist',step:2};
  if(!s.fuse||!s.powered)return legacyEpisodeObjective(s);
  if(!s.depth.routeRead)return {title:`Ikuti jejak shift di ${v.routeName}`,detail:`Seed shift ini mengarah ke catatan ${v.routeName}. Konfirmasi log untuk membuka kembali jalur servis.`,stationId:v.routeId,step:3};
  if(!s.photos.includes('hantu_kuntilanak_atrium'))return legacyEpisodeObjective(s);
  if(!s.card){const loading=episodeWitnessStation(s)==='witness_loading';return {title:loading?'Ambil kesaksian di loading dock':'Temukan kesaksian kurir di parkir',detail:loading?'Salinan catatan mengalihkan kurir ke kotak loading dock. Akses dari pos satpam telah dibuka.':`Catatan menunjuk tas di ${v.witnessId==='witness_a'?'bay timur':'bay barat'} parkir.`,stationId:episodeWitnessStation(s),step:5};}
  if(!s.depth.pressureSolved)return {title:'Stabilkan aliran ruang arsip B2',detail:s.depth.pressureRead?'Atur katup MASUK dan BUANG sesuai diagram. Lihat meter, lalu tekan VERIFIKASI. Bantuan tambahan tersedia di tas.':'Naik lift B2. Cari diagram aliran di ruang kontrol sebelum mengatur dua katup.',stationId:s.depth.pressureRead?'pressure_check':'pressure_clue',step:6};
  if(!s.tape||!s.report)return legacyEpisodeObjective(s);
  if(!s.antenna)return {title:'Temukan tiga pola sinyal rooftop',detail:s.depth.antennaScans<3?'Gunakan penerima di sebelah kanal. Jumlah pulsa suara dan transkrip menunjukkan posisi A, B, dan C. Anton dapat membantu.':'Tiga pola telah direkam di tas. Atur setiap kanal sesuai jumlah pulsa lalu tekan VERIFIKASI.',stationId:s.depth.antennaScans<3?'antenna_scan':'tune',step:9};
  const branch=episodeFinaleObjective(s);if(branch)return branch;
  if(s.choice==='protect'){
    const waiting=(['mira','anton','tia'] as const).find(id=>s.crew[id]!=='safe'&&s.depth.crewCommands[id]!=='follow');
    if(waiting)return {title:'Pimpin rekan menuju helipad',detail:'Dekati rekan: pilih Ikut, Tunggu, atau Berlindung. Mira dapat menjaga gerbang; Tia menuntun tim.',stationId:`rescue_${waiting}`,step:11};
  }
  return legacyEpisodeObjective(s);
}
function legacyEpisodeObjective(s:EpisodeState):{title:string;detail:string;stationId:string;step:number} {
  const v=episodeVariant(s.seed);
  if(!s.register)return {title:'Baca buku absen di resepsionis',detail:'Ikuti papan RESEPSIONIS di atrium. Dekati buku absen dan tekan E atau tombol Interaksi.',stationId:'register',step:1};
  if(!s.fuse)return {title:'Ambil sekring di gudang ATK',detail:`Petunjuk absen mengarah ke loker ${v.fuseId==='fuse_a'?'A di bagian dalam':'B dekat pintu'}.`,stationId:v.fuseId,step:2};
  if(!s.powered)return {title:'Pulihkan jalur listrik kompleks',detail:'Gunakan sekring pada panel kecil di sisi kanan lift servis ruang genset.',stationId:'install',step:3};
  if(!s.photos.includes('hantu_kuntilanak_atrium'))return {title:'Foto kuntilanak di taman atrium',detail:'C atau tombol Foto. Mundur agar seluruh sosok masuk bingkai.',stationId:'name',step:4};
  if(!s.card)return {title:'Temukan kesaksian kurir di parkir',detail:`Periksa tas di ${v.witnessId==='witness_a'?'bay timur':'bay barat'} untuk kartu servis.`,stationId:v.witnessId,step:5};
  if(s.valveTurns<3)return {title:'Turunkan tekanan ruang arsip B2',detail:`Naik lift B2 dari genset. Putar katup fisik tiga kali (${s.valveTurns}/3).`,stationId:'valve',step:6};
  if(!s.tape)return {title:'Ambil rekaman identitas Laras',detail:'Buka pintu arsip B2, lalu periksa pembaca kaset.',stationId:'tape',step:7};
  if(!s.report)return {title:'Susun laporan di kantor utama',detail:'Kembali dengan lift. Terminal laporan berada dekat pantry kantor utama.',stationId:'report',step:8};
  if(!s.antenna)return {title:'Selaraskan antena rooftop',detail:`Naik lift rooftop. Cocokkan kanal A–B–C dengan ${v.code.join('–')}, kemudian verifikasi.`,stationId:'tune',step:9};
  if(s.requestedRelease&&!s.named)return {title:'Kembalikan nama Laras di atrium',detail:'Letakkan catatan identitas pada penanda di depan kolam, kemudian kembali ke radio rooftop.',stationId:'name',step:10};
  if(!s.choice)return {title:'Pilih siapa yang menerima bukti',detail:'Tiga radio fisik: lindungi tim, siarkan ke audit, atau bebaskan Laras.',stationId:'protect',step:10};
  const waiting=(['mira','anton','tia'] as const).find(id=>s.crew[id]==='waiting');
  if(s.choice==='protect'&&waiting)return {title:'Antar rekan ke helipad',detail:'Ajak Mira, Anton, dan Tia. Buka gerbang helipad agar mereka benar-benar berjalan keluar.',stationId:`rescue_${waiting}`,step:11};
  if(s.choice==='protect'&&Object.values(s.crew).some(x=>x==='following'))return {title:'Buka gerbang dan tunggu rekan tiba',detail:`${Object.values(s.crew).filter(x=>x==='safe').length}/3 rekan aman. Buka gerbang lalu berjalan masuk ke helipad bersama mereka. Tunggu di garis hijau sebelum berangkat.`,stationId:'depart',step:11};
  return {title:'Tinggalkan gedung melalui helipad',detail:s.choice==='release'?'Nama Laras telah dikembalikan. Pagi akhirnya bisa tiba.':'Bawa hasil keputusanmu ke gerbang evakuasi rooftop.',stationId:'depart',step:12};
}
export function episodeEnding(s:EpisodeState):'pulang_bersama'|'whistleblower'|'resign_elegan'|'budak_abadi' {
  if(s.choice==='protect'&&Object.values(s.crew).every(x=>x==='safe'))return 'pulang_bersama';
  if(s.choice==='expose')return 'whistleblower';
  if(s.choice==='release'&&s.named)return 'resign_elegan';return 'budak_abadi';
}
export function episodeEpilogue(s:EpisodeState):string {
  const ending=episodeEnding(s),all=s.photos.length===3;
  const story=ending==='pulang_bersama'?'Mira, Anton, dan Tia naik ke jalur evakuasi bersamamu. Salinan bukti tetap utuh, sementara nama rekan tidak disiarkan. Tidak ada lagi karyawan yang dijadikan penanggung jawab malam sendirian.'
    :ending==='whistleblower'?`Siaran ${episodeVariant(s.seed).dossier} menembus antena gedung. Audit menerima suara Laras, bukan sekadar angka lembur yang direvisi.${all?' Tiga foto penunggu menguatkan kesaksian itu.':''}`
    :ending==='resign_elegan'?'Nama Laras kembali ke daftar pegawai. Tawa di taman berhenti; pintu gedung tidak lagi meminta seseorang tinggal sebagai pengganti. Kamu meninggalkan surat pengunduran diri di meja yang akhirnya sunyi.'
    :'Kamu keluar sebelum semua rekan mencapai helipad. Radio masih memanggil dari rooftop. Bukti selamat, tetapi malam itu belum selesai bagi orang yang ditinggalkan.';
  const attachment=[potteryEnding(s.pottery),signEnding(s.sign),libraryEnding(s.library),iceEnding(s.ice),fairEnding(s.fair),kiteEnding(s.kite),auctionEnding(s.auction),batikEnding(s.batik),planetEnding(s.planet),flatsEnding(s.flats),rallyEnding(s.rally),dayEnding(s.daycare),exhibitEnding(s.exhibit),trainingEnding(s.training),gardenEpilogue(s.garden?.ending),cinemaEpilogue(s.cinema?.ending),photoEnding(s.personnelPhoto?.version,s.choice),s.uniformStep===7?'Di buku pengembalian, Diah akhirnya menandatangani kolom penerima.':''].filter(Boolean).join(' ');
  if(s.depth.legacy)return [story,attachment].filter(Boolean).join(' ');
  const personal=(['mira','anton','tia'] as const).filter(id=>s.casework.arcs[id].decision).map(id=>id.toUpperCase()+': '+({protect:'nama dilindungi',publish:'nama masuk kesaksian',backup:'suara dicadangkan',erase:'panggilan palsu dihapus',wait:'menunggu bersama',push:'memimpin lebih cepat'}[s.casework.arcs[id].decision!]??'')).join(', ');
  return story+(personal?' Keputusan pribadi yang dibawa pulang: '+personal+'.':'')+(s.depth.evidencePolicy==='copied'?' Salinan yang dibuat di resepsionis tetap mempunyai saksi di loading dock.':' Nama yang disegel di resepsionis tetap terlindungi dalam catatan akhir.')+(s.depth.approach==='assist'?' Bantuanmu kepada Tia menjadi jalur aman untuk tim.':' Otorisasi jalur cepat tercatat sebagai bagian dari malam itu.')+(attachment?' '+attachment:'');
}
export interface EpisodeEffect {ok:boolean;message:string;rewardRp?:number;rewardKey?:string;sanity?:number;caffeine?:number;travel?:keyof typeof EPISODE_TRAVEL;finished?:boolean;recharge?:boolean;puzzleSolved?:'pressure'|'antenna';signal?:{channel:number;pulses:number};openDoors?:RoomDoorId[]}
export function episodeAction(s:EpisodeState,action:EpisodeAction,stationId?:string):EpisodeEffect {
  const fail=(message:string):EpisodeEffect=>({ok:false,message}),done=(message:string,rewardRp=0):EpisodeEffect=>({ok:true,message,rewardRp});
  if(!s.enabled)return fail('Episode Penunggu Jam Nol dapat dimulai dari beranda.');
  const v=episodeVariant(s.seed),d=s.depth;
  if(action==='case_board')return {ok:true,message:'Papan investigasi: buka Tas, pilih bukti yang ditemukan di perjalanan ini, lalu ajukan kesimpulan. Hubungan dan alasannya disimpan di slot.'};
  const caseEffect=episodeCaseAction(s,action,stationId);if(caseEffect)return caseEffect;
  const finaleEffect=episodeFinaleAction(s,action);if(finaleEffect)return finaleEffect;
  if(action==='hint'){
    const stage=episodeHintStage(s);if(d.hintStage!==stage){d.hintStage=stage;d.hintLevel=0;}
    d.hintLevel=Math.min(3,d.hintLevel+1) as PuzzleHintLevel;
    return done(episodeHintText(s));
  }
  if(action.startsWith('crew_')){
    const [,command,rawId]=action.split('_'),id=rawId as EpisodeCrewId;
    if(!['mira','anton','tia'].includes(id)||!['follow','wait','hide','help'].includes(command))return fail('Perintah rekan tidak dikenal.');
    if(!s.report)return fail('Hubungi rekan setelah laporan kantor selesai.');
    if(s.crew[id]==='safe')return done(`${id.toUpperCase()} sudah aman. ${episodeCrewRole(id).title} telah selesai bertugas.`);
    if(command==='help'){
      if(d.crewHelp[id])return done(`${id.toUpperCase()} sudah membantu: ${episodeCrewRole(id).detail}`);
      d.crewHelp[id]=true;
      if(id==='anton'){d.antennaScans=3;return {...done(`Anton mengkalibrasi penerima. ${v.code.map((n,i)=>`${['A','B','C'][i]}: ${pulseWords(n)} pulsa`).join(' · ')}. Transkrip tersimpan di tas.`),signal:{channel:0,pulses:v.code[0]}};}
      if(id==='mira')return {...done('Mira menyiapkan gerbang dan akan menahannya setelah siaran radio disahkan.'),openDoors:episodeAutoOpenDoors(s)};
      return {...done('Tia menandai jalur aman. Kecepatan seluruh tim menuju helipad bertambah.'),sanity:3};
    }
    if(command==='follow'&&!s.antenna)return fail('Stabilkan antena sebelum mengantar rekan ke helipad.');
    d.crewCommands[id]=command as 'follow'|'wait'|'hide';s.crew[id]=command==='follow'?'following':'waiting';
    return done(command==='follow'?`${id.toUpperCase()} mengikuti langkahmu menuju helipad. Perintah Tunggu atau Berlindung dapat diberikan di dekatnya.`:
      command==='wait'?`${id.toUpperCase()} menunggu di tempat. Dekati dan pilih Ikut untuk melanjutkan.`:`${id.toUpperCase()} merendah dan berlindung. Pilih Ikut saat jalur aman.`);
  }
  if(action==='evidence_seal'||action==='evidence_copy'){
    if(d.legacy)return done('Simpanan ini mengikuti kontrak penyelidikan shift sebelumnya.');
    if(!s.register)return fail('Baca catatan absen sebelum memilih perlindungan bukti.');
    if(d.evidencePolicy)return done(d.evidencePolicy==='sealed'?'Nama sudah disegel. Kurir menunggu di parkir.':'Salinan sudah dibuat. Kurir mengalihkan kesaksian ke loading dock.');
    d.evidencePolicy=action==='evidence_seal'?'sealed':'copied';
    return done(d.evidencePolicy==='sealed'?'Nama rekan disegel. Jejak penyelidikan lebih tenang; cari kesaksian di parkir.':
      'Salinan dibuat. Satpam lebih peka; kurir kini menaruh kesaksian di loading dock. Catatan berikut akan membuka aksesnya.');
  }
  if(action==='approach_assist'||action==='approach_urgent'){
    if(d.legacy)return done('Otorisasi jalur simpanan lama tetap berlaku.');
    if(!d.evidencePolicy)return fail('Tentukan perlindungan catatan pada panel resepsionis dahulu.');
    if(d.approach)return done(d.approach==='assist'?'Tia sudah menyiapkan panduan tim.':'Otorisasi jalur cepat sudah aktif.');
    d.approach=action==='approach_assist'?'assist':'urgent';
    if(d.approach==='assist'){d.crewHelp.tia=true;return {...done('Kamu membantu Tia memetakan jalur. Ia akan menuntun seluruh tim lebih cepat. Jalan servis dibuka setelah catatan divisi dikonfirmasi.'),sanity:5};}
    return {...done('Jalur servis selatan dibuka lebih awal. Suara otorisasi membuat penunggu lebih waspada; gunakan pintu atau baut untuk mengalihkan.'),openDoors:episodeAutoOpenDoors(s)};
  }
  if(action==='route_inspect'){
    if(d.legacy)return done('Catatan ini melengkapi arsip; rute simpanan lama tetap berlaku.');
    if(!s.powered)return fail('Pulihkan jalur kompleks agar terminal catatan shift dapat dibaca.');
    if(stationId!==v.routeId)return fail(`Log ini bukan milik shiftmu. Catatan absen mengarah ke ${v.routeName}.`);
    if(d.routeRead)return done(`Log ${v.routeName} sudah dikonfirmasi. Jalur servis selatan terbuka.`);
    d.routeRead=true;
    return {...done(`${v.routeName}: Laras membawa rekaman ke B2 setelah menolak menghapus pegawai yang belum pulang. Jejak kurir ${episodeWitnessStation(s)==='witness_loading'?'berlanjut ke loading dock':'berlanjut ke parkir'}. Pintu servis selatan dibuka.`,5000),openDoors:episodeAutoOpenDoors(s)};
  }
  if(action==='pressure_clue'){
    if(!s.card)return fail('Diagram tekanan dapat diperiksa setelah kartu servis ditemukan.');
    d.pressureRead=true;const p=episodePressureReading(s);
    return done(d.legacy?'Simpanan lama: putar katup MASUK tiga kali untuk menurunkan tekanan.':
      `Diagram B2: MASUK × 12 − BUANG × 7. Target aman ${p.goal} kPa. Kedua katup mempunyai posisi 0–4. Atur aliran lalu tekan VERIFIKASI; diagram tersimpan di tas.`);
  }
  if(action==='pressure_outlet'){
    if(!s.card)return fail('Panel kontrol B2 memerlukan kartu servis.');
    if(d.legacy)return done('Pada simpanan ini cukup putar katup MASUK tiga kali.');
    if(d.pressureSolved)return done('Tekanan sudah dikunci aman. Pintu arsip dapat dibuka.');
    d.pressure[1]=(d.pressure[1]+1)%5;const p=episodePressureReading(s);
    return done(`BUANG → ${d.pressure[1]}. Meter ${p.current} kPa. ${p.status}; gunakan VERIFIKASI setelah cocok dengan diagram.`);
  }
  if(action==='pressure_check'){
    if(!s.card)return fail('Panel kontrol B2 memerlukan kartu servis.');
    if(d.legacy)return s.valveTurns===3?done('Tekanan aman; buka pintu arsip.'):fail('Putar katup MASUK tiga kali pada simpanan ini.');
    if(d.pressureSolved)return done('Tekanan sudah aman. Pintu arsip dapat dibuka.');
    if(!d.pressureRead)return fail('Baca diagram aliran pada dinding sebelum memverifikasi tekanan.');
    const p=episodePressureReading(s);d.pressureAttempts++;
    if(p.current!==p.goal)return fail(`Belum stabil: meter ${p.current} kPa; target diagram ${p.goal} kPa. Atur MASUK atau BUANG. Tidak ada barang yang hilang.`);
    d.pressureSolved=true;s.valveTurns=3;return {...done('Aliran terkunci stabil. Tekanan arsip aman; pintu B2 dapat dibuka.',5000),puzzleSolved:'pressure'};
  }
  if(action==='antenna_scan'){
    if(!s.report)return fail('Otorisasi penerima tersedia setelah laporan kantor disusun.');
    const channel=d.scanCursor,pulses=v.code[channel];d.scanCursor=(channel+1)%3;d.antennaScans=Math.min(3,d.antennaScans+1);
    return {...done(`Penerima ${['A','B','C'][channel]}: ${pulseWords(pulses)} pulsa. ${Array(pulses).fill('●').join(' ')} · Setiap pulsa sama dengan satu posisi kanal. Transkrip tersedia di tas.`),signal:{channel,pulses}};
  }
  if(action==='tape'&&!d.legacy){
    if(!d.pressureSolved)return fail('Stabilkan tekanan melalui dua katup dan verifikasi sebelum mengambil rekaman.');
    if(s.tape)return done('Rekaman Laras: “Jangan hapus nama orang yang belum pulang.” Di atap, jumlah pulsa penerima menentukan posisi tiga kanal antena.');
    s.tape=true;return done('Rekaman tersalin. Laras menolak penghapusan nama pegawai malam. Petunjuk radio ada pada pola pulsa rooftop; susun laporan dahulu di kantor.',10000);
  }
  if(action==='fuse'&&!d.legacy&&(!d.evidencePolicy||!d.approach))return fail('Pilih perlindungan catatan di resepsionis dan hubungi tim di pos satpam sebelum mengambil sekring.');
  if(action==='witness'&&!d.legacy&&!d.routeRead)return fail(`Konfirmasi catatan shift di ${v.routeName} sebelum mengambil kesaksian kurir.`);
  if(action==='unhide'){s.hiding=null;return done('Kamu keluar dari persembunyian.');}
  if(action==='hide'){s.hiding=stationId||null;return done('Berlindung. Senter dimatikan; gunakan tombol Keluar untuk bergerak lagi.');}
  if(action==='decoy'){if(s.bolts===0||s.decoyCooldown>s.elapsed)return fail('Baut habis atau masih menunggu suara sebelumnya reda. Isi ulang di loker ATK.');s.bolts--;s.decoyCooldown=s.elapsed+5;return done('Baut dilempar. Satpam akan memeriksa sumber suara jika cukup dekat.');}
  if(action==='rest'){if(s.elapsed-s.restAt<30)return fail('Teh sedang diseduh. Kembali dalam beberapa saat.');s.restAt=s.elapsed;return {...done('Teh hangat: +20 kafein dan +10 kewarasan. Dapat digunakan lagi setelah 30 detik.'),sanity:10,caffeine:20};}
  if(action==='recharge'){if(s.elapsed-s.rechargeAt<20)return fail('Powerbank sedang mengisi ulang. Tunggu sebentar.');s.rechargeAt=s.elapsed;return {...done('Baterai kamera diisi kembali. Foto yang sudah dikumpulkan tetap tersimpan.'),recharge:true};}
  if(action==='to_complex')return {...done('Lift servis kembali ke ruang genset.'),travel:'complex'};
  if(action==='to_basement'){if(!s.card)return fail('Lift B2 memerlukan kartu akses pada tas kurir di parkir.');return {...done('Lift servis turun ke Basement B2.'),travel:'basement'};}
  if(action==='to_roof'){if(!s.report)return fail('Akses rooftop dibuka setelah laporan identitas selesai di kantor utama.');return {...done('Lift servis naik ke rooftop.'),travel:'roof'};}
  if(action==='register'){if(s.register)return done(`Catatan ${v.dossier}: Laras, petugas arsip, dihapus dari daftar. Loker ${v.fuseId==='fuse_a'?'A':'B'} menyimpan sekring jalur kompleks.`);s.register=true;return done(`Catatan ${v.dossier}: nama Laras dicoret pada pukul 00:00. Ambil sekring di loker ${v.fuseId==='fuse_a'?'A':'B'} gudang ATK.`,5000);}
  if(action==='fuse'){if(!s.register)return fail('Periksa catatan resepsionis untuk mengetahui loker yang benar.');if(stationId!==v.fuseId)return fail('Loker ini hanya berisi baut. Loker yang benar tertulis pada catatan absen.');if(s.fuse){s.bolts=2;return done('Baut pengalih diisi kembali ×2. Sekring sudah dibawa atau terpasang.');}s.fuse=true;s.bolts=2;return done('Sekring cadangan dan dua baut pengalih masuk inventaris. Bawa sekring ke genset.');}
  if(action==='install'){if(!s.fuse)return fail('Slot sekring kosong. Cari sekring di gudang ATK.');if(s.powered)return done('Jalur kompleks sudah pulih. Lampu atrium, resepsionis, dan parkir menyala.');s.powered=true;return done('Sekring terpasang. Jalur kompleks pulih; sekarang dokumentasikan penunggu atrium.',10000);}
  if(action==='witness'){if(!s.powered||!s.photos.includes('hantu_kuntilanak_atrium'))return fail('Pulihkan listrik dan ambil foto penunggu atrium sebelum membuka tas kesaksian.');if(stationId!==episodeWitnessStation(s))return fail(episodeWitnessStation(s)==='witness_loading'?'Salinanmu mengalihkan kurir ke kotak loading dock.':'Tas kosong. Catatan mengarah ke bay parkir yang lain.');if(s.card)return done('Kartu akses servis sudah dibawa. Buka lift B2 di ruang genset.');s.card=true;return done('Kartu servis ditemukan. Kurir mencatat: Laras terakhir terlihat membawa rekaman menuju arsip B2.',5000);}
  if(action==='valve'&&!d.legacy){
    if(!s.card)return fail('Panel kontrol B2 memerlukan kartu servis.');
    if(d.pressureSolved)return done('Tekanan sudah dikunci aman. Pintu arsip dapat dibuka.');
    d.pressure[0]=(d.pressure[0]+1)%5;const p=episodePressureReading(s);
    return done(`MASUK → ${d.pressure[0]}. Meter ${p.current} kPa. ${p.status}; katup BUANG mengurangi tekanan.`);
  }
  if(action==='valve'){if(!s.card)return fail('Akses kontrol B2 memerlukan kartu servis.');if(s.valveTurns===3)return done('Tekanan sudah aman. Pintu arsip B2 kini dapat dibuka.');s.valveTurns++;return done(`Katup diputar ${s.valveTurns}/3.${s.valveTurns===3?' Tekanan turun; buka pintu arsip B2.':' Putar sekali lagi.'}`);}
  if(action==='tape'){if(s.valveTurns<3)return fail('Tekanan belum aman; putar katup di ruang kontrol B2 tiga kali.');if(s.tape)return done(`Rekaman Laras: jangan hapus nama orang yang masih di gedung. Frekuensi rooftop A–B–C: ${v.code.join('–')}.`);s.tape=true;return done(`Rekaman tersalin. Laras menolak menandatangani penghapusan nama karyawan malam. Kode antena ${v.code.join('–')}; susun laporan di kantor.`,10000);}
  if(action==='name'){if(!s.tape)return fail('Identitas penunggu belum lengkap. Temukan rekaman Laras di arsip B2.');if(s.named)return done('Nama Laras sudah dikembalikan. Ia tidak lagi mengejarmu.');s.named=true;return done('Nama Laras dikembalikan ke daftar pegawai. Sosok di taman menjadi tenang.',5000);}
  if(action==='report'){if(!s.tape)return fail('Laporan memerlukan catatan absen dan rekaman identitas B2.');if(s.report)return done('Laporan tersimpan. Naik lift rooftop dan selaraskan antena.');s.report=true;return done('Laporan Jam Nol selesai. Kartu servis kini mengizinkan akses rooftop. Tentukan siapa yang menerima bukti melalui radio.',10000);}
  if(action.startsWith('dial_')){if(!s.report)return fail('Susun laporan terlebih dahulu. Kode antena tersimpan bersama rekaman di inventaris.');if(s.antenna)return done('Antena sudah terkunci pada frekuensi yang benar.');const i=action==='dial_a'?0:action==='dial_b'?1:2;s.dials[i]=s.dials[i]%4+1;return done(`Kanal ${['A','B','C'][i]} → ${s.dials[i]}. Setelan sekarang ${s.dials.join('–')}.`);}
  if(action==='tune'){if(!s.report)return fail('Otorisasi antena belum tersedia.');if(s.antenna)return done('Sinyal stabil. Gunakan salah satu radio keputusan.');if(!s.dials.every((n,i)=>n===v.code[i]))return fail(d.legacy?`Belum cocok. Catatan rekaman menunjukkan ${v.code.join('–')}; setelan sekarang ${s.dials.join('–')}.`:`Sinyal belum stabil: ${episodeAntennaReading(s).matched}/3 kanal cocok. Dengarkan penerima atau baca transkrip. Bantuan bertahap tersedia di tas.`);s.antenna=true;return {...done('Antena selaras. Tiga radio keputusan kini aktif; gerbang helipad dapat dibuka setelah keputusan.',10000),puzzleSolved:'antenna'};}
  if(s.campaignLength===50 && s.antenna && !s.choice && ['protect','expose','release'].includes(action)) {
    const next = pendingRadioMission(s);
    if(next)return fail('Sebelum memakai radio, tuntaskan misi berikut · '+next.title+'. '+(next.detail??'Buka Tas untuk melihat petunjuk.'));
  }
  if(['protect','expose','release'].includes(action)){if(!s.antenna)return fail('Selaraskan antena dan tekan verifikasi terlebih dahulu.');if(s.choice)return done('Keputusan sudah disiarkan. Lanjutkan ke helipad.');if(action==='release'&&!s.named){s.requestedRelease=true;return fail('Untuk membebaskan Laras, kembalikan dahulu namanya pada penanda atrium. Lift dapat dipakai kembali.');}s.choice=action as EpisodeChoice;if(!s.casework.legacyFinale){s.casework.finale.shade={x:action==='release'?5.8:64,z:action==='release'?27.2:-3,mode:'idle',warning:0};}return {...done(action==='protect'?'Nama rekan dilindungi. Ajak Mira, Anton, dan Tia ke helipad sebelum berangkat.':action==='expose'?'Jalur audit dipilih. Aktifkan uplink, selaraskan dua relay, lalu pertahankan konsol sambil mengalihkan bayangan dengan lonceng.':'Kesaksian Laras dipilih. Kembali ke atrium: letakkan absensi, suara, dan kesaksian pada tiga penanda identitas. Lonceng dapat mengalihkan gangguan.'),openDoors:episodeAutoOpenDoors(s)};}
  if(action.startsWith('rescue_')){if(!s.antenna)return fail('Stabilkan radio agar rute evakuasi dapat dikonfirmasi.');const id=action.slice(7) as EpisodeCrewId;if(s.crew[id]==='safe')return done('Rekan ini sudah aman di helipad.');s.crew[id]='following';d.crewCommands[id]='follow';return done(`${id==='mira'?'Mira':id==='anton'?'Anton':'Tia'} berjalan menuju helipad. Buka pintunya dan tunggu sampai ia benar-benar tiba.`);}
  if(action==='depart'&&!episodeFinaleReady(s))return {ok:false,message:'Tantangan penutup belum selesai. '+(episodeFinaleObjective(s)?.detail??'Dampingi rekan atau selesaikan perangkat cabang.')};
  if(action==='depart'){if(!s.choice)return fail('Selesaikan penyelarasan antena dan pilih keputusan pada salah satu radio.');if(s.finished)return done('Evakuasi sudah selesai.');s.finished=true;s.rewardPaid=true;return {...done(episodeEpilogue(s),20000),finished:true};}
  return fail('Tindakan belum tersedia.');
}

/** Legal chapter entry snapshots. Preparation discards effects: it never pays profile rewards. */
export function buildEpisodeChapterStart(chapter:'office'|'basement'|'rooftop'|'outdoor',seed='',difficulty:EpisodeDifficulty='story') {
  const episode=createEpisode(seed,difficulty,true),run=(action:EpisodeAction,stationId?:string)=>{const effect=episodeAction(episode,action,stationId);if(!effect.ok)throw Error('Persiapan bab gagal: '+effect.message);};
  const openDoors:RoomDoorId[]=[],pose:{x:number;z:number;yaw:number}={x:20.8,z:18.8,yaw:Math.PI};
  if(chapter==='office')return {episode,pose,openDoors};
  const v=episodeVariant(seed);run('register');run('evidence_seal');run('approach_assist');run('fuse',v.fuseId);run('install');run('route_inspect',v.routeId);
  // These are acquired prerequisites of a chapter entry, not active run actions or rewards.
  episode.photos.push('hantu_kuntilanak_atrium');run('witness',episodeWitnessStation(episode));openDoors.push('genset_service','service_reception');
  Object.assign(pose,EPISODE_TRAVEL.basement);
  if(chapter==='basement')return {episode,pose,openDoors};
  run('pressure_clue');const target=episodePressureReading(episode).target;for(let i=0;i<target[0];i++)run('valve');for(let i=0;i<target[1];i++)run('pressure_outlet');run('pressure_check');run('tape');run('report');openDoors.push('basement_archive');Object.assign(pose,EPISODE_TRAVEL.roof);
  if(chapter==='rooftop')return {episode,pose,openDoors};
  for(let i=0;i<3;i++)run('antenna_scan');for(const [i,action] of (['dial_a','dial_b','dial_c'] as const).entries())while(episode.dials[i]!==v.code[i])run(action);run('tune');run('protect');run('finale_beacon');
  for(const [index,id] of (['mira','anton','tia'] as const).entries()){run(`crew_follow_${id}`);episode.crew[id]='safe';episode.crewPositions[id]={x:41.2+index*1.6,z:2.1};episode.casework.arcs[id].panic=0;}
  run('depart');openDoors.push('roof_gate');return {episode,pose,openDoors};
}
