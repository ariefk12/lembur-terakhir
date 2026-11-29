import {line as pottery} from './pottery-script';
import {sites as potterySites,inPottery} from './pottery-layout';
import {line as sign} from './sign-script';
import {sites as signSites,inSign} from './sign-layout';
import {line as library} from './library-script';
import {sites as librarySites,inLibrary} from './library-layout';
import {line as ice} from './ice-script';
import {sites as iceSites,inIce} from './ice-layout';
import {line as fair} from './fair-script';
import {line as kite} from './kite-script';
import {line as auction} from './auction-script';
import {line as batik} from './batik-script';
import {line as planet} from './planet-script';
import {line as flats} from './flats-script';
import {line as rally} from './rally-script';
import {line as daycare} from './daycare-script';
import {line as exhibit} from './exhibit-script';
import {line as training} from './training-script';
import {sites as fairSites,inFair} from './fair-layout';
import {sites as kiteSites,inKite} from './kite-layout';
import {sites as auctionSites,inAuction} from './auction-layout';
import {sites as batikSites,inBatik} from './batik-layout';
import {sites as planetSites,inPlanet} from './planet-layout';
import {sites as flatsSites,inFlats} from './flats-layout';
import {sites as rallySites,inRally} from './rally-layout';
import {sites as daySites,inDaycare} from './daycare-layout';
import {spots as exhibitSites,inExhibit} from './exhibit-layout';
import {sites as trainingSites,inTraining} from './training-layout';

export const SIDE_CHAPTERS = {
  pottery: {mapName:pottery('short'), title:pottery('title'),launch:pottery('launch'),place:'Pantry Karyawan',style:pottery('style'),entrance:potterySites.entry,contains:inPottery,total:12},
  sign: {mapName:sign('short'), title:sign('title'),launch:sign('launch'),place:'Ruang Fotokopi & ATK',style:sign('style'),entrance:signSites.entry,contains:inSign,total:12},
  library: {mapName:library('short'), title:library('title'),launch:library('launch'),place:'Klinik & Ruang Laktasi',style:library('style'),entrance:librarySites.entry,contains:inLibrary,total:12},
  ice: {mapName:ice('short'), title:ice('title'),launch:ice('launch'),place:'Loading Dock & Ekspedisi',style:ice('style'),entrance:iceSites.entry,contains:inIce,total:12},
  fair: {mapName:fair('short'), title:fair('title'), launch:fair('launch'), place:'Parkir Karyawan', style:'Pendamping & sembunyi', entrance:fairSites.tracks, contains:inFair, total:12},
  kite: {mapName:kite('short'), title:kite('title'), launch:kite('launch'), place:'Pos Satpam', style:'Terbang & investigasi', entrance:kiteSites.spool, contains:inKite, total:12},
  auction: {mapName:auction('short'), title:auction('title'), launch:auction('launch'), place:'Loading Dock & Ekspedisi', style:'Investigasi & teka-teki', entrance:auctionSites.lid, contains:inAuction, total:12},
  batik: {mapName:batik('short'), title:batik('title'), launch:batik('launch'), place:'Ruang HRD', style:'Teka-teki & sembunyi', entrance:batikSites.frame, contains:inBatik, total:12},
  planet: {mapName:planet('short'), title:planet('title'), launch:planet('launch'), place:'Studio Creative', style:'Teka-teki & penampakan', entrance:planetSites.ticketDrawer, contains:inPlanet, total:12},
  flats: {mapName:flats('short'), title:flats('title'), launch:flats('launch'), place:'Kantin Shift Malam', style:'Investigasi & teka-teki', entrance:flatsSites.entry, contains:inFlats, total:12},
  rally: {mapName:rally('short'), title:rally('title'), launch:rally('launch'), place:'Parkir Karyawan', style:'Olahraga & sembunyi', entrance:rallySites.window, contains:inRally, total:12},
  daycare: {mapName:daycare('short'), title:daycare('title'), launch:daycare('launch'), place:'Kantin Shift Malam', style:'Pendamping & sembunyi', entrance:daySites.bell, contains:inDaycare, total:12},
  exhibit: {mapName:exhibit('short'), title:exhibit('title'), launch:exhibit('launch'), place:'Atrium', style:'Teka-teki & sembunyi', entrance:exhibitSites.tiny, contains:inExhibit, total:12},
  training: {mapName:training('short'), title:training('title'), launch:training('launch'), place:'Kantor Utama', style:'Investigasi & teka-teki', entrance:trainingSites.invite, contains:inTraining, total:10},
} as const;
export type SideChapter = keyof typeof SIDE_CHAPTERS;
export const sideChapters = Object.keys(SIDE_CHAPTERS) as SideChapter[];
export function sideChapterNear(room:string, position:{x:number;z:number}, radius=5.8):SideChapter[]{
  return sideChapters.filter(key=>{
    const {entrance,contains}=SIDE_CHAPTERS[key];
    return contains(room)||entrance.room===room&&Math.hypot(position.x-entrance.x,position.z-entrance.z)<=radius;
  });
}
