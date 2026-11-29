import {transitNext} from './transit-case';
import {bottleStations,bottleNext} from './bottle-case';
import {piasStations,piasNext} from './pias-case';
import {dockTarget} from './dock-case';
import {screenNext,screenStations} from './screen-case';
import {gaugeNext,gaugeStations} from './gauge-case';
import {patrolStations,patrolNext,patrolObjective} from './patrol-case';
import {keyStations,keyNext,keyObjective} from './keyroom-case';
import {workshopStations,workshopNext,workshopObjective} from './workshop-case';
import {queueStations,queueObjective,nextQueue,ropeOpen} from './queue-case';
import {complaintStations,nextComplaint,complaintObjective} from './complaint-case';
import {payrollStations,nextPayroll,payrollObjective} from './payroll-case';
import {nextRecording,recordingObjective,recordingStations} from './recording-case';
import {nextRenovation,renovationObjective,renovationStations} from './renovation-case';
import {filmStations,nextFilm,filmObjective} from './microfilm-case';
import {stations,nextBureau,bureauObjective} from './bureau-case';
import {printNextAction,printActionPoint,printObjective,printGuideTarget} from './hotel-print-case';
import {shredNextAction,shredActionPoint,shredObjective,shredGuideTarget} from './hotel-shred-case';
import {loftNextAction,loftActionPoint,loftObjective,loftGuideTarget,loftGroundHeight,loftPlayerPose} from './hotel-loft-case';
import {loftHeight} from './hotel-loft-layout';
import {collarNextAction, collarActionPoint, collarObjective, collarGuideTarget} from './hotel-collar-case';
import {mealNextAction, mealActionPoint, mealObjective, mealGuideTarget} from './hotel-meal-case';
import {witnessNextAction, witnessActionPoint, witnessObjective, witnessGuideTarget} from './hotel-witness-case';
import {trailNextAction, trailActionPoint, trailObjective, trailGuideTarget} from './hotel-trail-case';
import {magnetNextAction, magnetActionPoint, magnetObjective, magnetGuideTarget} from './hotel-magnet-case';
import {clockNextAction, clockActionPoint, clockObjective, clockGuideTarget} from './hotel-clock-case';
import {turnNextAction, turnActionPoint, turnObjective, turnGuideTarget, turnRiderSector, turnSectorPoint} from './hotel-turn-case';
import {shadeNextAction, shadeActionPoint, shadeObjective, shadeCovered} from './hotel-shade-case';
import {brakeActionPoint, brakeNextAction, brakeObjective, brakeGuideWait, brakeWaitingPoints} from './hotel-brake-case';
import {ropeActionPoint, ropeNextAction, ropeObjective, ropePlayerReach, ropeWaitingPoints} from './hotel-rope-case';
import {TURN_GHOST_SECTOR} from './hotel-turn-layout';
import {MAIL_POINTS as M} from './hotel-mail-layout';
import {mailNextAction, mailObjective, mailReceiverStatus} from './hotel-mail-case';
import * as THREE from 'three';
import { hotelFocus } from './hotel-focus';
import type { HotelState } from './hotel-case';
import { HOTEL_BOUNDS, HOTEL_POINTS, HOTEL_ROOMS, hotelGroundHeightAt, type HotelPoint } from './hotel-config';
import { SERVICE_POINTS as S } from './hotel-service-layout';
import { VENT_POINTS as V } from './hotel-vent-layout';
import { PLATFORM_POINTS as P } from './hotel-platform-layout';
import { echoTraceLength } from './hotel-echo-case';
import { ECHO_POINTS as E } from './hotel-echo-layout';
import { SHUTTER_POINTS as D } from './hotel-shutter-layout';
import { shutterKeyFits } from './hotel-shutter-case';
import { WATER_POINTS as W } from './hotel-water-layout';
import { waterNextAction, waterObjective, waterPlayerConnected } from './hotel-water-case';

type Stop = HotelPoint & { y?:number; label: string; radius?: number; id?:string };
type Clearance = (point: HotelPoint, crouching?: boolean) => boolean;
const stop = (p: HotelPoint&{y?:number}, label: string): Stop => ({x: p.x, z: p.z,...p.y!==undefined?{y:p.y}:{},label});
const routeHeight=(s:HotelState,p:HotelPoint&{y?:number})=>p.y??(loftHeight(p)!==null?loftGroundHeight(s.loft,p):hotelGroundHeightAt(p,s.service.lift.height));
const at = (x: number, z: number, label: string): Stop => ({x,z,label});
const distance = (a: HotelPoint, b: HotelPoint) => Math.hypot(a.x - b.x, a.z - b.z);
const junctions = [
  at(306.4,572,'Pintu Pos Rekaman'),at(317.45,561.8,'Masuk Lorong Kabel'),at(322,561.8,'Lorong Kabel'),at(325,563.8,'Pintas Pos Rekaman'),
  at(312.2,602,'Pintu servis'),at(319.5,595.6,'Ceruk aman'),at(319.5,588,'Koridor renovasi'),at(310.5,582,'Panel B'),at(307.5,582,'Ruang simpan'),
  at(296,609,'Bukaan galeri pipa'),at(296,612.2,'Galeri pipa'),at(299,620.2,'Pintu ruang retur'),at(299,623.4,'Baki retur'),
  at(311,608.8,'Pintas sisi loket'),at(311,623.4,'Sisi baki B'),at(316.7,623.5,'Pintu mikrofilm'),
  at(317.5,621,'Meja indeks'),at(325,620.5,'Bilik pembaca'),at(334,620.5,'Ujung bilik'),
  at(334,612,'Lewat kaca'),at(325,611,'Rak pengembalian'),at(316.9,611,'Sisi grendel'),at(314.5,607,'Pintas ke Loket B'),
  at(30.5,8.8,'Gang samping pos'), at(30.5,.4,'Penyeberangan utara'), at(35,9,'Pintu pos pemeriksaan'),
  at(48,.2,'Masuk bengkel'), at(51.7,7.5,'Jalur balik bengkel'), at(65,7.5,'Kait jalur balik'),
  at(58,4,'Ambang pintu rol'), at(67,4,'Pintu servis'), at(76,5.8,'Halaman drainase'),
  at(85,1.4,'Rumah pompa'), at(87,5,'Titian inspeksi'), at(32,-2.5,'Masuk arsip'),
  at(32,-8,'Bilik kaca'), at(32,-17.7,'Bilik pemutaran'), at(-3.5,6,'Tangga tamu'),
  at(-3.5,-10.5,'Koridor kamar'), at(18.3,29,'Tangga bawah laundry'), at(32.5,48.5,'Pintu evakuasi'),
  at(79.5,35,'Balai Muat Pagi'),at(79,39,'Pos pengerek'),at(82,46,'Aula muat'),at(87.5,37,'Pintu pintas balai'),
  at(79.5,55.2,'Halaman Balai Muat'),at(83.5,55.5,'Jejak roda menuju Rumah Troli'),
  at(96.1,114.2,'Sisi meja laporan penjemputan'),at(96.1,117,'Masuk Paviliun Gerbang'),
  at(268,546,'Gang percetakan dari09.30'),at(268,554,'Penerimaan percetakan'),at(258,560,'Ruang pelat'),at(270,566,'Sisi aman mesin'),at(286,580,'Pemeriksaan cetakan'),at(296,590,'Register distribusi'),at(296,598,'Halaman09.45'),
  at(238,484,'Gang pemusnahan dari09.15'),at(238,492,'Pos Rumah Pemusnahan'),at(256,500,'Loket layanan konveyor'),at(258,506,'Kendali pagar luar'),at(256,514,'Laci pemulihan'),at(242,527,'Meja penyambung sobekan'),at(268,537,'Halaman09.30'),
  at(214,426,'Gang loteng dari laporan09.00'),at(214,433.5,'Penerimaan bengkel bawah'),at(208,440,'Kaki tangga A'),at(226,440,'Pos pengamatan B'),at(226,459,'Struktur balok dari bawah'),at(228,470,'Jalur pencatatan bengkel'),
  at(190,380,'Gang Rumah Seragam'),at(190,386,'Pos penerimaan pakaian'),at(190,396,'Pintu bilik ganti'),at(190,411,'Lorong selatan rak'),at(210,411,'Sisi pemeriksaan'),at(206,406,'Sisi kaca pemeriksaan'),at(210,406,'Masuk antrean'),at(210,402,'Garis antrean'),at(206,386,'Pintas rumah seragam'),at(206,376,'Jalur kembali kantin'),at(214,421,'Halaman penutup seragam'),
  at(170,329,'Gang Kantin Pagi'),at(170,333,'Masuk kantin'),at(170,339,'Pos kupon'),at(168,346,'Meja persiapan'),at(173,351,'Meja bungkus'),at(188,340,'Lorong bahan'),at(188,356,'Selasar pengantar'),at(184,360,'Tanda servis aman'),at(190,372,'Halaman penutup kantin'),
  at(160,283,'Gang dari serambi'),at(160,287,'Masuk Balai Kesaksian'),at(160,293,'Pos penerimaan kesaksian'),at(162,299,'Lorong bilik saksi'),at(174,299,'Lorong log akses'),at(174,316,'Ruang rekonstruksi'),at(170,324,'Halaman pencatatan kesaksian'),
  at(150,236,'Bukaan jalan pagi'),at(150,241,'Gang Rumah Cuci Sepatu'),at(150,247,'Pos penitipan'),at(140.5,249,'Pagar pengamatan'),at(162.8,249,'Lorong rak sepatu'),at(162.8,273,'Jalur kering ke serambi'),at(158,278,'Pintu serambi pulang'),
  at(136,192,'Bukaan halaman jam'),at(136,196.5,'Masuk Halaman Dinamo'),at(136,200,'Ambang pos kumparan'),at(130,203,'Pos kumparan aman'),at(130,223,'Pintas sisi barat dinamo'),at(156.8,203,'Jalur luar rel'),at(156.8,223,'Sisi selatan bilik isolasi'),
  at(120.5,145.5,'Sisi meja laporan paviliun'),at(120.5,149,'Masuk Rumah Jam Gerbang'),at(119,152,'Ambang Rumah Jam'),
  at(126,164,'Ceruk kisi barat'),at(130,164,'Sisi dalam kisi barat'),at(136,166.4,'Depan kisi selatan'),at(136,170,'Galeri mesin'),at(126,176,'Pintas galeri'),
  at(94.5,83,'Keluar ke halaman penjemputan'),at(94.5,86,'Pos kanopi'),
  at(91.5,57.3,'Ambang Rumah Troli'),at(98.5,65,'Ceruk kendali rem'),at(98.5,71,'Bengkel rem'),
  at(79.5,13,'Kantor distribusi'), at(79.5,18,'Bilik pengamatan'), at(82,22,'Lorong loket'),
  stop(S.hall1,'Lift lobi'), stop(S.hall2,'Lift laundry'), stop(S.hall4,'Lift atap'),
];

function shutterStop(s: HotelState, player: HotelPoint): Stop {
  const v = s.shutter;
  if (!v.started) return stop(D.briefing,'Papan bengkel');
  if (v.demo !== 'done') return at(56.95,1.05,'Jendela pengamatan');
  if (!v.key.impression) {
    if (player.x < 58 && v.door.opening < 1.08) return stop(D.jack,'Dongkrak rendah');
    return stop(D.impression,'Cetakan di balik rol');
  }
  if (player.x >= 58 && player.x < 67 && !v.shortcut) return stop(D.shortcut,'Gerendel dari dalam');
  if (!shutterKeyFits(s)) return stop(D.bench,'Meja pembentuk kunci');
  if (!v.exitOpen) return stop(D.lock,'Lubang kunci servis');
  return stop(D.report,'Laporan di halaman');
}

function carriedTurnStop(state:HotelState,player:HotelPoint):Stop|null {
  const v=state.turn,sector=turnRiderSector(v,player);
  if(!v.started||v.rotor.phase==='idle'||sector===null||sector===TURN_GHOST_SECTOR)return null;
  if(v.rotor.phase==='paused')return {...stop(turnActionPoint(v,'resume',player),'Lanjutkan putaran dari pegangan dalam'),radius:.5};
  return stop(turnSectorPoint(v.rotor.target,sector,3.55),'Tetap di kompartemen kosong sampai poros berhenti');
}

function goals(state: HotelState, player: HotelPoint): Stop[] {
  const carried=carriedTurnStop(state,player);if(carried)return[carried];
  const focus = hotelFocus(state);
  if(focus==='transit'){const t=transitNext(state.transit);return [stop(t,t.title)];}
  if(focus==='bottle'){const target=bottleStations[bottleNext(state.bottle)];return [stop(target,target.title)];}
  if(focus==='pias'){const target=piasStations[piasNext(state.pias)];return [stop(target,target.title)];}
  if(focus==='dock'||focus==='screen'&&state.screen.reported){const p=dockTarget(state.dock);return [stop(p,p.title)];}
  if(focus==='screen'||focus==='gauge'&&state.gauge.reported){const p=screenStations[screenNext(state.screen)];return [stop(p,p.title)];}
  if(focus==='gauge'||focus==='patrol'&&state.patrol.reported){if(state.gauge.offered&&!state.gauge.coatSeen)return [stop({x:359.8,z:663.55},'Ujung titian · kaca bak')];const p=gaugeStations[gaugeNext(state.gauge)];return [stop(p,p.title)];}
  if(focus==='patrol'||focus==='keyroom'&&state.keyroom.reported)return [stop(patrolStations[patrolNext(state.patrol)],patrolObjective(state.patrol).title)];
  if(focus==='keyroom'||focus==='workshop'&&state.workshop.reported)return [stop(keyStations[keyNext(state.keyroom)],keyObjective(state.keyroom).title)];
  if(focus==='workshop'||focus==='queue'&&state.queue.reported)return [stop(workshopStations[workshopNext(state.workshop)],workshopObjective(state.workshop).title)];
  if(focus==='queue'||focus==='complaint'&&state.complaint.reported)return [stop(queueStations[nextQueue(state.queue)],queueObjective(state.queue).title)];
  if(focus==='complaint'||(focus==='warehouse'||focus==='payroll')&&state.payroll.reported)return [stop(complaintStations[nextComplaint(state.complaint)],complaintObjective(state.complaint).title)];
  if(focus==='payroll'||focus==='warehouse'||focus==='recording'&&state.recording.reported)return [stop(payrollStations[nextPayroll(state.payroll)],payrollObjective(state.payroll).title)];
  if(focus==='recording'||focus==='renovation'&&state.renovation.reported&&!state.recording.listed)return [stop(recordingStations[nextRecording(state.recording)],recordingObjective(state.recording).title)];
  if(focus==='renovation'||focus==='film'&&state.film.reported&&!state.renovation.note)return [stop(renovationStations[nextRenovation(state.renovation)],renovationObjective(state.renovation).title)];
  if(focus==='film'||focus==='bureau'&&state.bureau.reported&&!state.film.indexed)return [stop(filmStations[nextFilm(state.film)],filmObjective(state.film).title)];
  if(focus==='bureau'||focus==='print'&&state.print.reportRead)return [stop(stations[nextBureau(state.bureau)],bureauObjective(state.bureau).title)];
  if(focus==='print'||focus==='shred'&&state.shred.reportRead){
    if(!state.print.started&&(!state.shred.recorded||!state.shred.reportRead))return goals({...state,focus:'shred'},player);
    const guide=printGuideTarget(state.print,player);if(guide)return[{...stop(guide.point,guide.label),radius:guide.radius??.7}];
    const action=printNextAction(state.print,player);return[stop(printActionPoint(state.print,action,player),printObjective(state.print).title)];
  }
  if(focus==='shred'||focus==='loft'&&state.loft.reportRead){
    if(!state.shred.started&&(!state.loft.recorded||!state.loft.reportRead))return goals({...state,focus:'loft'},player);
    const guide=shredGuideTarget(state.shred,player);if(guide)return[{...stop(guide.point,guide.label),radius:guide.radius??.7}];
    const action=shredNextAction(state.shred,player);return[stop(shredActionPoint(state.shred,action,player),shredObjective(state.shred).title)];
  }
  if(focus==='loft'||focus==='collar'&&state.collar.reportRead){
    if(!state.loft.started&&(!state.collar.recorded||!state.collar.reportRead))return goals({...state,focus:'collar'},player);
    const guide=loftGuideTarget(state.loft,player);
    if(guide)return[{...stop(guide.point,guide.label),radius:guide.radius??.7}];
    const action=loftNextAction(state.loft,player);
    return[stop(loftActionPoint(state.loft,action,player),loftObjective(state.loft).title)];
  }
  if(focus==='collar'||focus==='meal'&&state.meal.reportRead){
    if(!state.collar.started&&(!state.meal.recorded||!state.meal.reportRead))return goals({...state,focus:'meal'},player);
    const guide=collarGuideTarget(state.collar,player);
    if(guide)return [{...stop(guide.point,guide.label),radius:guide.radius??.7}];
    const action=collarNextAction(state.collar,player);
    return [stop(collarActionPoint(state.collar,action,player),collarObjective(state.collar).title)];
  }
  if(focus==='meal'||focus==='witness'&&state.witness.reportRead){
    if(!state.meal.started&&!state.witness.recorded)return goals({...state,focus:'witness'},player);
    const guide=mealGuideTarget(state.meal,player);
    if(guide)return [{...stop(guide.point,guide.label),radius:guide.radius??.7}];
    const action=mealNextAction(state.meal,player);
    return [stop(mealActionPoint(state.meal,action,player),mealObjective(state.meal).title)];
  }
  if(focus==='witness'||focus==='trail'&&state.trail.reportRead){
    if(!state.witness.started&&!state.trail.recorded)return goals({...state,focus:'trail'},player);
    const guide=witnessGuideTarget(state.witness,player);
    if(guide)return [{...stop(guide.point,guide.label),radius:guide.radius??.6}];
    const action=witnessNextAction(state.witness,player);
    return [stop(witnessActionPoint(state.witness,action,player),witnessObjective(state.witness).title)];
  }
  if(focus==='trail'||focus==='magnet'&&state.magnet.reportRead){
    if(!state.trail.started&&!state.magnet.recorded)return goals({...state,focus:'magnet'},player);
    const guide=trailGuideTarget(state.trail,player);
    if(guide)return [{...stop(guide.point,guide.label),radius:guide.radius??.5}];
    const action=trailNextAction(state.trail,player);
    return [stop(trailActionPoint(state.trail,action,player),trailObjective(state.trail).title)];
  }
  if(focus==='magnet'||focus==='clock'&&state.clock.reportRead){
    if(!state.magnet.started&&!state.clock.recorded)return goals({...state,focus:'clock'},player);
    const guide=magnetGuideTarget(state.magnet,player);
    if(guide)return [{...stop(guide.point,guide.label),radius:guide.radius??.5}];
    const action=magnetNextAction(state.magnet,player);
    return [stop(magnetActionPoint(state.magnet,action,player),magnetObjective(state.magnet).title)];
  }
  if(focus==='clock'||focus==='turn'&&state.turn.reportRead){
    if(!state.clock.started&&!state.turn.recorded)return goals({...state,focus:'turn'},player);
    const guide=clockGuideTarget(state.clock,player);
    if(guide)return [{...stop(guide.point,guide.label),radius:guide.radius??.4}];
    const action=clockNextAction(state.clock,player);
    return [stop(clockActionPoint(state.clock,action,player),clockObjective(state.clock).title)];
  }
  if(focus==='turn'||focus==='shade'&&state.shade.reportRead){
    if(!state.turn.started&&!state.shade.recorded)return goals({...state,focus:'shade'},player);
    const guide=turnGuideTarget(state.turn,player);
    if(guide)return [{...stop(guide.point,guide.label),radius:guide.radius}];
    const action=turnNextAction(state.turn,player);
    return [stop(turnActionPoint(state.turn,action,player),turnObjective(state.turn,player).title)];
  }
  if(focus==='shade'||focus==='brake'&&state.brake.reportRead){
    if(!state.shade.started&&!state.brake.recorded)return goals({...state,focus:'brake'},player);
    const action=shadeNextAction(state.shade);
    return [stop(shadeActionPoint(state.shade,action),shadeObjective(state.shade).title)];
  }
  if (focus === 'brake' || focus === 'rope' && state.rope.reportRead) {
    if (!state.brake.started && !state.rope.copyTaken) {
      if (!state.rope.started && !state.mail.receiptTaken) {
        if (!state.mail.started && !state.water.letterReceived) return [stop(W[waterNextAction(state.water)],waterObjective(state.water).title),shutterStop(state,player)];
        return [stop(M[mailNextAction(state.mail)],mailObjective(state.mail).title)];
      }
      if(state.rope.crate.moving) return ropeWaitingPoints(state.rope).sort((a,b)=>distance(a,player)-distance(b,player)).map(point=>stop(point,'Tunggu di luar garis muatan'));
      return [stop(ropeActionPoint(ropeNextAction(state.rope)),ropeObjective(state.rope).title)];
    }
    const wait=brakeGuideWait(state.brake,player);
    if(wait)return [stop(wait.point,wait.label),...brakeWaitingPoints().filter(p=>distance(p,wait.point)>.1).map(p=>stop(p,wait.label))];
    const action=brakeNextAction(state.brake);
    return [stop(brakeActionPoint(state.brake,action),brakeObjective(state.brake).title)];
  }
  if (focus === 'rope' || focus === 'mail' && state.mail.reportRead) {
    if (!state.rope.started && !state.mail.receiptTaken) {
      if (!state.mail.started && !state.water.letterReceived) return [stop(W[waterNextAction(state.water)],waterObjective(state.water).title),shutterStop(state,player)];
      return [stop(M[mailNextAction(state.mail)],mailObjective(state.mail).title)];
    }
    if(state.rope.crate.moving) return ropeWaitingPoints(state.rope)
      .sort((a,b)=>distance(a,player)-distance(b,player))
      .map(point=>stop(point,'Tunggu di luar garis muatan'));
    return [stop(ropeActionPoint(ropeNextAction(state.rope)),ropeObjective(state.rope).title),stop(M[mailNextAction(state.mail)],mailObjective(state.mail).title)];
  }
  if (focus === 'mail' && !state.mail.started && !state.water.letterReceived) {
    return [stop(W[waterNextAction(state.water)],waterObjective(state.water).title), shutterStop(state,player)];
  }
  if (focus === 'mail' || focus === 'water' && state.water.reportRead) {
    const next = mailNextAction(state.mail);
    return [stop(M[next],mailObjective(state.mail).title)];
  }
  if (focus === 'water' || focus === 'shutter' && state.shutter.reportRead) {
    const next = waterNextAction(state.water);
    return [stop(W[next], waterObjective(state.water).title), shutterStop(state, player)];
  }
  switch (focus) {
    case 'shutter': return [shutterStop(state, player)];
    case 'guest': {
      if (state.finished || state.keyReturned) return [stop(HOTEL_POINTS.peron,'Jemputan di peron')];
      if (state.announced || !state.ledger) return [stop(HOTEL_POINTS.ledger,'Buku tamu lobi')];
      if (!state.observed) return [stop(HOTEL_POINTS.peek,'Kamar jaga')];
      if (!state.postcard) return [stop(HOTEL_POINTS.postcard,'Meja kartu pos')];
      if (!state.roomOpen['302']) return [stop(HOTEL_ROOMS['302'].door,'Pintu kamar 302')];
      if (!state.identified) return [stop(HOTEL_ROOMS['302'].window,'Jendela kamar 302')];
      if (!state.list) return [stop(HOTEL_POINTS.list,'Daftar jemputan')];
      return [stop(HOTEL_POINTS.announce,'Mikrofon lobi')];
    }
    case 'platform': {
      const p = state.platform;
      if (!p.started) return [stop(P.briefing,'Pos pemeriksaan')];
      if (p.demo !== 'done') return [stop(P.demo,'Jendela pengamatan')];
      if (p.phase === 'done') return [stop(P.report,'Bangku penyeberangan')];
      if (p.mimic === 'crossing' || p.mimic === 'loose') return [stop(P.tray,'Laci pemanggil peniru')];
      if (p.phase === 'mimic' && p.tray.checked && p.weight === 0) return [stop(P.seal,'Gerendel palang')];
      return [p.tray.checked ? stop(P.weight,'Pemberat palang') : stop(P.tray,'Laci pemeriksaan')];
    }
    case 'echo': {
      const e = state.echo;
      if (!e.recorder) return [stop(E.recorder,'Bilik perekam')];
      if (e.demo !== 'done') return [stop(E.demo,'Jendela bilik')];
      if (e.broadcast) return [stop(E.report,'Laporan arsip')];
      if (e.reconstructed) return [stop(E.broadcast,'Pengeras suara')];
      if (e.original) return [stop(E.console,'Meja rekonstruksi')];
      if (e.trace.heldA) return [e.racks.positionB === 1 ? stop(E.archive,'Lemari arsip') : stop(E.rackB,'Engkol rak B')];
      return [(e.trace.mode === 'recording' || e.trace.duration >= 1 && echoTraceLength(e) >= 4) ? stop(E.rackA,'Engkol rak A') : stop(E.recordStart,'Garis rekaman')];
    }
    case 'mirror': {
      const s = state.service;
      if (!s.witness) return [stop(S.witness,'Saksi laundry')];
      if (s.demo !== 'done') return [stop(S.demo,'Tanda pengamatan cermin')];
      if (!s.machineOpen) return [stop(S.release,'Tuas ruang mesin')];
      if (!s.motor) return [stop(S.machine,'Motor lift')];
      return [s.roofNote ? stop(S.roofLatch,'Kait teras') : stop(S.roofNote,'Buku antena')];
    }
    case 'vent': {
      const v = state.vent;
      if (v.restored || v.technician === 'following') return [stop(V.note,'Panel lobi')];
      if (!v.rod) return [stop(V.cabinet,'Lemari kamera tongkat')];
      if (v.demo !== 'done') return [stop(V.demo,'Pagar pengamatan')];
      if (!v.panels.a || !v.panels.b) return [v.panels.a ? stop(V.panelB,'Sekat B') : stop(V.panelA,'Sekat A')];
      if (!v.latchSeen) return [stop(V.scope,'Kisi inspeksi')];
      return [v.postOpen ? stop(V.tech,'Pos teknisi') : stop(V.release,'Tali gerendel pos')];
    }
  }
  return [];
}

/** Sample the same body clearance used by walking; never smooth a route through
 * a wall, table corner or a newly moving collider. */
export function hotelGuideSegmentClear(a:HotelPoint,b:HotelPoint,free:(p:HotelPoint,crouching?:boolean)=>boolean,heightAt:(p:HotelPoint)=>number=hotelGroundHeightAt):boolean{
 const steps=Math.max(1,Math.ceil(distance(a,b)/.1));
 let previous=heightAt(a);
 for(let i=1;i<=steps;i++){
  const p={x:a.x+(b.x-a.x)*i/steps,z:a.z+(b.z-a.z)*i/steps},height=heightAt(p);
  if(Math.abs(height-previous)>.48||!free(p,true))return false;
  previous=height;
 }
 return Math.abs(previous-heightAt(b))<=.48;
}

/** Half-metre route search runs when requested or when guidance advances.
 * It samples the same body collision as Continue, including the crouched roller. */
export function nextHotelStop(state: HotelState, player: HotelPoint, free: Clearance, destination?:Stop): Stop {
  if(state.loft.player.climb)return{...loftPlayerPose(state.loft,player),label:'Panjat bertahap · Balik arah tersedia',radius:.35};
  const carried=carriedTurnStop(state,player);if(carried)return carried;
  const height = (p: HotelPoint) => routeHeight(state,p);
  const wanted = destination?[destination]:goals(state,player);
  const avoidWater = !waterPlayerConnected(state.water, player);
  const avoidRope = !ropePlayerReach(state.rope,player);
  const avoidShade = state.shade.briefed && !state.shade.departed && !shadeCovered(state.shade,player);
  const lift = height(player)>2.4 ? (height(player)>6 ? S.hall4 : S.hall2) : S.hall1;
  if(!destination||Math.abs(height(destination)-height(player))>.6)wanted.push(stop(lift,'Panel lift servis'));
  const traversable = (p: HotelPoint) => !(avoidWater && p.x >= 82 && waterPlayerConnected(state.water, p))
    && !(avoidRope && ropePlayerReach(state.rope, p)) && !(avoidShade && shadeCovered(state.shade, p)) && free(p, true);
  const visible = (from: HotelPoint, to: HotelPoint) => hotelGuideSegmentClear(from, to, traversable, height);
  if (visible(player, wanted[0])) return wanted[0];

  const b = HOTEL_BOUNDS, width = Math.ceil((b.maxX-b.minX)*2)+1;
  const total = width * (Math.ceil((b.maxZ-b.minZ)*2)+1);
  const cell = (p: HotelPoint) => Math.round((p.z-b.minZ)*2)*width + Math.round((p.x-b.minX)*2);
  const point = (i: number) => ({x: b.minX+(i%width)/2, z:b.minZ+Math.floor(i/width)/2});
  const previous = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);
  const first = cell(player);
  let head = 0, tail = 1;
  queue[0] = first;
  previous[first] = first;
  const endpoints = wanted.map(()=>-1);
  while (head < tail && endpoints[0] < 0) {
    const here = queue[head++], p = point(here), level = height(p);
    for (let n=0;n<wanted.length;n++) {
      if (endpoints[n] < 0 && distance(wanted[n],p) <= 1.15 && Math.abs(level-height(wanted[n]))<.6) endpoints[n]=here;
    }
    for (const next of [here-1,here+1,here-width,here+width]) {
      if (next < 0 || next >= total || previous[next] !== -1) continue;
      const q = point(next);
      if (Math.abs(p.x-q.x)>.51 || Math.abs(height(q)-level)>.48) continue;
      if (!traversable(q)) { previous[next]=-2; continue; }
      previous[next]=here;
      queue[tail++]=next;
    }
  }
  const index = endpoints.findIndex(n=>n>=0);
  if(index<0) return at(player.x,player.z,'Periksa pintu dan panel terdekat');
  const target = wanted[index], path: HotelPoint[]=[];
  for (let i=endpoints[index];i!==first;i=previous[i]) path.push(point(i));
  path.reverse();
  if(index>0&&visible(player,target))return target;
  // A short path can still bend around a table. Only point along an actually
  // clear body-width segment, including the last few metres before a handle.
  const prefix=path.slice(0,24);
  const visiblePoints=prefix.filter(p=>distance(player,p)>.28&&visible(player,p));
  const bend=visiblePoints[visiblePoints.length-1];
  if(!bend)return path.length?{...path[0],label:'Lewati sisi penghalang',radius:.35}:target;
  const portal=junctions.find(j=>distance(player,j)>1.5&&distance(j,bend)<.8&&visible(player,j)&&free(j,true));
  if(portal)return{...portal,radius:.35};
  if (bend.x===58&&bend.z>=2.4&&bend.z<=5.6&&Math.abs(player.x-58)>.5)return{...bend,label:state.shutter.door.opening<1.83?'Merunduk di bawah rol':'Ambang pintu rol',radius:.35};
  return {...bend,label:distance(bend,target)<1.4?'Dekati '+target.label.toLocaleLowerCase('id'):'Lewati sudut · '+target.label.toLocaleLowerCase('id'),radius:.35};
}

export type HotelGuideMode = 'brief' | 'route';

function routeKey(state: HotelState, player: HotelPoint): string {
  const opening=state.shutter.door.opening;
  const rackStage=(position: number)=>position===0?0:position===1?1:'moving';
  return JSON.stringify([
    hotelFocus(state),goals(state,player),state.bureau.shortcut,state.film.shortcut,state.film.started,state.bureau.reported,state.renovation.note,state.renovation.shortcut,state.recording.listed,state.recording.shortcut,state.payroll.reported,state.complaint.shortcut,state.queue.entered,state.transit.entered,state.transit.gap,state.transit.shortcut,state.bottle.entered,state.bottle.shortcut,state.pias.entered,state.pias.shortcut,state.dock.entered,state.dock.signal.entered,state.dock.shortcut,state.screen.entered,state.screen.shortcut,state.gauge.entered,state.gauge.shortcut,state.patrol.entered,state.patrol.shortcut,state.keyroom.entered,state.keyroom.shortcut,state.workshop.entered,state.workshop.shortcut,state.queue.shortcut,ropeOpen(state.queue),state.loft.player.level,state.loft.player.climb?.ladder,state.loft.player.climb?.direction,state.roomOpen,state.staffOpen,
    state.service.laundryLatch,state.service.roofLatch,state.service.machineOpen,state.service.lift.phase,state.service.lift.targetFloor,
    state.vent.postOpen,state.vent.restored,state.platform.weight,state.platform.gate<.05?'closed':state.platform.gate>.95?'open':'moving',
    state.echo.shortcut,rackStage(state.echo.racks.positionA),rackStage(state.echo.racks.positionB),
    state.shutter.shortcut,state.shutter.exitOpen,opening<1.08?'low':opening<1.83?'crouch':'full',
    state.water.bridgeLatched,state.water.gateOpen,state.water.gutter,state.water.a>=.58,state.water.b>=.58,
    state.rope.shortcutOpen,state.rope.exitOpen,state.rope.stamped,state.rope.anchor.target,state.rope.anchor.x===state.rope.anchor.target,
    state.rope.rope.target,state.rope.rope.length===state.rope.rope.target,state.rope.rigBlocked,
    state.rope.crate.target,state.rope.crate.moving,state.rope.crate.blocked,
    state.mail.shortcutOpen,state.mail.exitOpen,state.mail.board.target,state.mail.board.settled,mailReceiverStatus(state.mail).phase,
    state.turn.shortcutOpen,state.turn.exitOpen,state.turn.rotor.phase,state.turn.rotor.target,state.turn.rotor.locked,state.turn.rotor.blocked,Math.round(state.turn.rotor.gates*4),
    state.shade.shortcutOpen,state.shade.exitOpen,state.shade.called,state.shade.departed,
    ...(['a','b'] as const).flatMap(key=>{const c=state.shade.canopies[key];return[c.target,c.x===c.target,c.locked,c.blocked];}),
    state.brake.shortcutOpen,state.brake.exitOpen,state.brake.test,state.brake.cart.phase,state.brake.chocked,
  ]);
}

export class HotelRouteBeacon {
  private marker: HTMLElement | null = null;
  private cancel: HTMLButtonElement | null = null;
  private expires = 0;
  private destination:Stop|undefined;
  get destinationId(){return this.destination?.id;}
  hasDestination():boolean{return this.destination!==undefined;}
  finishDestination(id:string):void{if(this.destination?.id===id)this.clear();}
  private following = false;
  private stateKey = '';
  private reached = '';
  private goal: Stop | null = null;
  private plannedFrom: HotelPoint = {x:0,z:0};
  private plannedDistance = 0;
  private nextObstructionCheck = 0;
  private location = new THREE.Vector3();
  private projection = new THREE.Vector3();

  constructor(private camera: THREE.Camera, private free: Clearance,private cancelRoute?:()=>void) {}

  request(state: HotelState, player: HotelPoint, mode: HotelGuideMode = 'brief', destination?:Stop): void {
    this.ensureElements();
    this.destination=destination;
    this.following=mode==='route';
    this.expires=this.following?Infinity:performance.now()+3000;
    this.refresh(state,player);
    this.update(true,state,player);
  }

  private ensureElements(): void {
    if(this.marker)return;
    const el=document.createElement('output');el.id='lt33-door-beacon';el.hidden=true;
    el.style.cssText='position:fixed;z-index:47;pointer-events:none;transform:translate(-50%,-50%);color:#fff1a9;text-shadow:0 1px 4px #142821,0 0 5px #000;font:bold 12px monospace;text-align:center;max-width:145px';
    document.body.append(el);this.marker=el;
    const button=document.createElement('button');button.type='button';button.id='lt35-guide-cancel';button.hidden=true;
    button.textContent='× Panduan';button.setAttribute('aria-label','Hentikan panduan jalan');
    button.style.cssText='position:fixed;z-index:48;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 174px);min-height:44px;padding:7px 10px;border:1px solid #a89b6a;border-radius:5px;background:#19382de8;color:#f1deb1;font:11px monospace;cursor:pointer;touch-action:manipulation';
    button.addEventListener('pointerdown',event=>event.stopPropagation());
    button.addEventListener('click',event=>{event.stopPropagation();this.clear();this.cancelRoute?.();});
    document.body.append(button);this.cancel=button;
  }

  private refresh(state: HotelState, player: HotelPoint): void {
    const goal=nextHotelStop(state,player,this.free,this.destination);
    this.goal=goal;
    this.stateKey=routeKey(state,player);
    this.reached=distance(player,goal)<=(goal.radius??1.6)?this.stopKey(goal):'';
    this.plannedFrom={...player};this.plannedDistance=distance(player,goal);
    this.nextObstructionCheck=performance.now()+500;
    this.marker!.textContent='◇ '+goal.label;
    this.location.set(goal.x,routeHeight(state,goal)+1.4,goal.z);
    this.marker!.dataset.x=String(goal.x);this.marker!.dataset.z=String(goal.z);
    this.marker!.dataset.mode=this.following?'route':'brief';
  }

  private stopKey(goal: Stop): string { return [goal.x,goal.z,goal.label].join('|'); }

  update(active: boolean, state?: HotelState, player?: HotelPoint): void {
    if(!this.marker)return;
    if(!active||performance.now()>=this.expires){this.marker.hidden=true;if(this.cancel)this.cancel.hidden=true;return;}
    if(this.following&&state&&player&&this.goal){
      const key=routeKey(state,player),stopKey=this.stopKey(this.goal);
      const arrived=distance(player,this.goal)<=(this.goal.radius??1.6)&&this.reached!==stopKey;
      const walkedAway=distance(player,this.plannedFrom)>8&&distance(player,this.goal)>this.plannedDistance+3;
      let newlyBlocked=false;
      if(!carriedTurnStop(state,player)&&performance.now()>=this.nextObstructionCheck){
        this.nextObstructionCheck=performance.now()+500;
        newlyBlocked=distance(player,this.goal)>(this.goal.radius??1.6)+.4&&!hotelGuideSegmentClear(player,this.goal,this.free,p=>routeHeight(state,p));
      }
      if(key!==this.stateKey||arrived||walkedAway||newlyBlocked)this.refresh(state,player);
      if(distance(player,this.goal!)>(this.goal!.radius??1.6)+.35)this.reached='';
    }
    this.projection.copy(this.location).project(this.camera);
    let {x,y,z}=this.projection;
    if(z>1||z< -1){x=x>0?-1:1;y=0;}
    this.marker.style.left=Math.max(20,Math.min(80,50+50*x))+'%';
    this.marker.style.top=Math.max(19,Math.min(71,50-50*y))+'%';
    this.marker.hidden=false;
    if(this.cancel)this.cancel.hidden=!this.following;
  }

  clear(): void {
    this.destination=undefined;
    this.expires=0;this.following=false;this.goal=null;this.nextObstructionCheck=0;this.stateKey='';this.reached='';
    if(this.marker)this.marker.hidden=true;
    if(this.cancel)this.cancel.hidden=true;
  }
}
