import {displayText,text} from './language';
import {sectorFor,roomMapName} from './map-sectors';
import {sites as potterySites} from './pottery-layout';
import {sites as signSites} from './sign-layout';
import {sites as librarySites} from './library-layout';
import {sites as iceSites} from './ice-layout';
import {sites as fairSites} from './fair-layout';
import {sites as kiteSites} from './kite-layout';
import {sites as auctionSites} from './auction-layout';
import {sites as batikSites} from './batik-layout';
import {sites as planetSites} from './planet-layout';
import {sites as flatsSites} from './flats-layout';
import {sites as rallySites} from './rally-layout';
import {sites as daySites} from './daycare-layout';
import {spots as exhibitSpots} from './exhibit-layout';
import {sites as trainingSites} from './training-layout';
import {transitStations,transitAvailable,transitArea} from './transit-case';
import {bottleAreas,bottleAvailable,bottleStations,bottleHeight} from './bottle-case';
import {piasAreas,piasStations,piasAvailable,routeEnds} from './pias-case';
import {dockAreas,dockAvailable,dockStations} from './dock-case';
import {screenArea,screenAvailable,screenStations} from './screen-case';
import {gaugeAreas,gaugeStations,gaugeAvailable} from './gauge-case';
import {patrolAreas,patrolStations,patrolAvailable} from './patrol-case';
import {keyAreas,keyStations,keyAvailable} from './keyroom-case';
import {workshopAreas,workshopStations,workshopAvailable} from './workshop-case';
import {queueAreas,queueDoors,queueStations,queueAvailable} from './queue-case';
import {complaintAreas,complaintDoors,complaintStations,complaintAvailable} from './complaint-case';
import {payrollAreas,payrollDoors,payrollStations,warehouseAvailable,cashAvailable} from './payroll-case';
import {RECORDING_AREA,RECORDING_DOOR,RECORDING_SHORTCUT,recordingStations} from './recording-case';
import type {HotelState} from './hotel-case';
import {RENOVATION_AREA,RENOVATION_DOOR,RENOVATION_SHORTCUT,renovationStations} from './renovation-case';
import {FILM_AREA,filmStations} from './microfilm-case';
import {BUREAU_AREA,stations as bureauStations} from './bureau-case';
import {PRINT_AREAS,PRINT_POINTS} from './hotel-print-layout';
import {SHRED_AREAS,SHRED_POINTS} from './hotel-shred-layout';
import type {LoftState} from './hotel-loft-case';
import {LOFT_AREAS,LOFT_UPPER_AREAS,LOFT_BRIDGE_AREA,LOFT_POINTS,LOFT_LADDERS,loftInside} from './hotel-loft-layout';
import {COLLAR_AREAS, COLLAR_POINTS} from './hotel-collar-layout';
import {MEAL_AREAS, MEAL_POINTS} from './hotel-meal-layout';
import {WITNESS_AREAS, WITNESS_POINTS} from './hotel-witness-layout';
import {TRAIL_AREAS, TRAIL_POINTS} from './hotel-trail-layout';
import {MAGNET_AREAS, MAGNET_POINTS} from './hotel-magnet-layout';
import {CLOCK_AREAS, CLOCK_POINTS} from './hotel-clock-layout';
import {TURN_AREAS, TURN_POINTS} from './hotel-turn-layout';
import {SHADE_AREAS, SHADE_POINTS} from './hotel-shade-layout';
import {BRAKE_AREAS, BRAKE_POINTS} from './hotel-brake-layout';
import {ROPE_AREAS, ROPE_POINTS} from './hotel-rope-layout';
import {MAIL_AREAS, MAIL_POINTS} from './hotel-mail-layout';
import {WATER_AREAS, WATER_POINTS} from './hotel-water-layout';
import {SHUTTER_AREAS} from './hotel-shutter-layout';
import {ECHO_AREAS, ECHO_POINTS} from './hotel-echo-layout';
import {PLATFORM_AREAS, PLATFORM_POINTS} from './hotel-platform-layout';
import {VENT_AREAS, VENT_POINTS} from './hotel-vent-layout';
import {ROOM_DEFINITIONS, ROOM_DOORS, ROOM_FOOTPRINTS, getRoomAt, type RoomBounds} from './rooms';
import {episodeLevel} from './episode-wayfinding';
import {HOTEL_FOOTPRINTS, HOTEL_ROOMS, hotelLocation} from './hotel-config';
import {SERVICE_AREAS, SERVICE_POINTS} from './hotel-service-layout';
import {BUS_BOUNDS, BUS_STATIONS, busLocation} from './bus-chapter';
import {TERMINAL_BOUNDS, TERMINAL_STATIONS, terminalLocation} from './terminal-chapter';
import {BAGGAGE_FOOTPRINTS, BAGGAGE_POINTS} from './baggage-config';

type GroundArea = 'bus'|'terminal'|'baggage';
type Area = 'office'|'hotel'|GroundArea;
type Pose = {x:number;z:number;yaw:number};
type Feature = {id:string; x:number;z:number; label:string; level:string; kind:'door'|'stairs'|'lift'|'station'; rooms?:readonly string[]};
type FloorShape = RoomBounds & {name:string;level:string;mapName?:string};
const officeDoors:Feature[] = ROOM_DOORS.map(door=>({id:'o:'+door.id,...door.position,label:door.name,level:episodeLevel(door.from),kind:'door',rooms:[door.from,door.to]}));
const officeFeatures:Feature[] = [...officeDoors,
  ...(['entry','back','yardLink','shortcut','restA','restB','tag','weight','jointA','jointB','lamp','relay','arrival'] as const).map(id=>{
    const t=potterySites[id];return {id:'o:pottery87/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};
  }),
  ...(['entry','back','yardLink','shortcut','nearNook','farNook','pillar','angleBench','anglePath','viewDesk'] as const).map(id=>{
    const t=signSites[id];return {id:'o:sign86/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};
  }),
  ...(['entry','exit','garageShortcut' ,'shortcut','nookNear','nookFar','lastDesk','tableA','tableB','tableC'] as const).map(id=>{
    const t=librarySites[id];return {id:'o:library85/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};
  }),
  ...(['entry','back','shortcut','yardLink' ,'alcoveA','alcoveB','railProof','steamProof'] as const).map(id=>{
    const t=iceSites[id];return {id:'o:ice84/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};
  }),
  ...(['entry','back','rails' ,'mural'] as const).map(id=>{const t=fairSites[id];return {id:'o:fair82/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};}),
  ...(['entry','back','board','chair'] as const).map(id=>{const t=kiteSites[id];return {id:'o:kite81/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};}),
  ...(['entry','back','gate','deliver'] as const).map(id=>{const t=auctionSites[id];return {id:'o:auction80/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};}),
  ...(['frame','entry','back','latch'] as const).map(id=>{const t=batikSites[id];return {id:'o:batik79/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};}),
  ...(['entry','back','shortcut','latch'] as const).map(id=>{const t=planetSites[id];return {id:'o:planet78/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};}),
  ...(['entry','back','stairs','latch'] as const).map(id=>{const t=flatsSites[id];return {id:'o:flats77/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};}),
  ...(['window','entry','back','seatA','mat','hook','quick'] as const).map(id=>{
    const t=rallySites[id];return {id:'o:rally76/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};
  }),
  ...(['bell','enter','back','rug','duck','quick','shortcut'] as const).map(id=>{
    const t=daySites[id];return {id:'o:daycare75/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};
  }),
  ...(['tiny','enter','model','hook','publicStair','staffStair'] as const).map(id=>{
    const t=exhibitSpots[id];return {id:'o:exhibit74/'+id,x:t.x,z:t.z,label:t.label,level:'complex',kind:'station' as const,rooms:[t.room]};
  }),
  ...(['ride','back','shortcut','exit'] as const).map(id=>{
    const s=trainingSites[id];return {id:'o:training73/'+id,x:s.x,z:s.z,label:s.label,level:'complex',kind:'lift' as const,rooms:[s.room]};
  }),
  {id:'o:lift-genset',x:15.57,z:7.4,label:'Lift servis · B2 / atap',level:'complex',kind:'lift',rooms:['genset']},
  {id:'o:lift-b2',x:40.5,z:14.7,label:'Lift ke genset',level:'basement',kind:'lift',rooms:['basement_hall']},
  {id:'o:lift-atap',x:40.5,z:-13.6,label:'Lift ke genset',level:'roof',kind:'lift',rooms:['roof_cabin']},
];
const officeShapes:FloorShape[] = ROOM_DEFINITIONS.flatMap(room=>ROOM_FOOTPRINTS[room.id].map(bounds=>({...bounds,name:room.name,mapName:roomMapName(room),level:episodeLevel(room.id)})));
const doorLevel=(id:string)=>(id.startsWith('h:screen/')||id==='h:dock/entrance')?'0':'1';
const trackedDoors = [
  {id:'h:dock/entrance',x:359,z:626,label:'Galeri Saringan ↔ Tangga Dermaga',text:(s:HotelState)=>s.dock.entered?'● Bisa dilewati':'◐ Pagar tangga'},
  {id:'h:dock/shortcut',x:366.8,z:624,label:'Rumah Jaga ↔ Jalan Bilik',text:(s:HotelState)=>s.dock.shortcut?'● Bisa dilewati':'◐ Grendel di rumah jaga'},
  {id:'h:screen/entrance',x:351.85,z:646,label:'Galeri Saringan ↔ Pintu Bawah',text:(s:HotelState)=>s.screen.entered?'● Bisa dilewati':'◐ Pintu besi'},
  {id:'h:screen/shortcut',x:360.22,z:646,label:'Bilik Pengangkat ↔ Meja Inspeksi',text:(s:HotelState)=>s.screen.shortcut?'● Bisa dilewati':'◐ Grendel di bilik'},
  {id:'h:gauge/entrance',x:370,z:663.8,label:'Gardu Pompa ↔ Tangga Pipa',text:(s:HotelState)=>s.gauge.entered?'● Bisa dilewati':'◐ Pagar servis'},
  {id:'h:gauge/shortcut',x:370,z:648.25,label:'Pos Jaga ↔ Tangga Balik',text:(s:HotelState)=>s.gauge.shortcut?'● Bisa dilewati':'◐ Palang di sisi tangga'},
  {id:'h:patrol/entrance',x:375,z:645,label:'Ruang Gantungan ↔ Halaman Ronda',text:(s:HotelState)=>s.patrol.entered?'● Bisa dilewati':'◐ Pintu belakang gantungan'},
  {id:'h:patrol/shortcut',x:387,z:645,label:'Halaman ↔ Loket Kunci',text:(s:HotelState)=>s.patrol.shortcut?'● Bisa dilewati':'◐ Grendel di sisi halaman'},
  {id:'h:keyroom/entrance',x:387,z:629,label:'Gudang ↔ Lorong Penitipan',text:(s:HotelState)=>s.keyroom.entered?'● Bisa dilewati':'◐ Pintu samping gudang'},
  {id:'h:keyroom/shortcut',x:373,z:629,label:'Ruang Gantungan ↔ Bengkel',text:(s:HotelState)=>s.keyroom.shortcut?'● Bisa dilewati':'◐ Grendel di ruang gantungan'},
  {id:'h:workshop/entrance',x:373.5,z:605,label:'Bilik ↔ Jembatan servis',text:(s:HotelState)=>s.workshop.entered?'● Bisa dilewati':'◐ Pintu belakang bilik'},
  {id:'h:workshop/shortcut',x:387,z:605,label:'Gudang ↔ Galeri',text:(s:HotelState)=>s.workshop.shortcut?'● Bisa dilewati':'◐ Grendel di sisi gudang'},
  ...Object.entries(queueDoors).map(([k,d])=>({id:'h:queue/'+k,...d,text:(s:HotelState)=>k==='entrance'?(s.queue.entered?'● Bisa dilewati':queueAvailable(s)?'◐ Ambil karcis lalu buka pintu':'■ Baca laporan 11.30'):(s.queue.shortcut?'● Bisa dilewati':'◐ Grendel di bilik')})),
  ...Object.entries(complaintDoors).map(([k,d])=>({id:'h:complaint/'+k,...d,text:(s:HotelState)=>k==='entrance'?(complaintAvailable(s)?'● Bisa dilewati':'■ Baca laporan 11.15'):(s.complaint.shortcut?'● Bisa dilewati':'◐ Buka dari ruang tunggu')})),
  ...payrollDoors.map(d=>({id:'h:payroll/'+d.id,x:d.x,z:d.z,label:d.from+' ↔ '+d.to,text:(s:HotelState)=>(d.id==='warehouse'?warehouseAvailable(s):cashAvailable(s.payroll))?'● Bisa dilewati':d.id==='warehouse'?'■ Baca laporan 10.45':'■ Baca laporan 11.00'})),
  {id:'h:payroll/staff',x:386.5,z:553,label:'Aula Kas Malam ↔ Sisi Pegawai',text:()=>'● Pintu pegawai'},
  {id:'h:recording/entry',...RECORDING_DOOR,label:'Ruang S-4 ↔ Pos Rekaman',text:(s:HotelState)=>s.recording.listed?'● Bisa dilewati':'■ Baca daftar rekaman S-4'},
  {id:'h:recording/exit',...RECORDING_SHORTCUT,label:'Pintas Pos Rekaman ↔ Sayap Renovasi',text:(s:HotelState)=>s.recording.shortcut?'● Bisa dilewati':'◐ Buka dari sisi Pos Rekaman'},

  {id:'h:bureau/entry',x:296,z:602,label:'Percetakan ↔ Biro Arsip Pusat',text:(s:HotelState)=>s.bureau.started||s.print.reportRead?'● Bisa dilewati':'■ Baca laporan 09.45'},
  {id:'h:bureau/shortcut',x:311,z:611,label:'Ruang Retur ↔ Loket B',text:(s:HotelState)=>s.bureau.shortcut?'● Bisa dilewati':'◐ Buka dari sisi Ruang Retur'},
  {id:'h:film/entry',x:314,z:623.5,label:'Ruang Retur ↔ Lorong Mikrofilm',text:(s:HotelState)=>s.bureau.reported||s.film.started?'● Bisa dilewati':'■ Baca laporan 10.00'},
  {id:'h:film/latch',x:314,z:607,label:'Pintas Mikrofilm ↔ Loket B',text:(s:HotelState)=>s.film.shortcut?'● Bisa dilewati':s.film.started||s.bureau.reported?'◐ Buka dari sisi rak. Masuk lewat Ruang Retur, di samping baki B.':'■ Baca laporan 10.00'},
  {id:'h:renovation/door',...RENOVATION_DOOR,label:'Loket B ↔ Ruang Gambar',text:(s:HotelState)=>s.renovation.note?'● Bisa dilewati':s.film.reported||s.renovation.started?'■ Baca catatan Ratri di Loket B':'■ Baca laporan 10.15'},
  {id:'h:renovation/exit',...RENOVATION_SHORTCUT,label:'Pintas Ruang Simpan ↔ Loket B',text:(s:HotelState)=>s.renovation.shortcut?'● Bisa dilewati':'◐ Buka dari dalam ruang simpan'},
];
const doorAxis=(id:string):'x'|'z'=>id.startsWith('h:gauge/')||id.startsWith('h:film/')||id.startsWith('h:payroll/')&&id!=='h:payroll/staff'?'x':'z';
function entrySource(d:{id:string;x:number;z:number},side:number){
  const axis=doorAxis(d.id);
  return hotelLocation({x:d.x,z:d.z,[axis]:d[axis]-side*1.4});
}
const hotelFeatures:Feature[]=[
  ...trackedDoors.map(({id,x,z,label})=>({id,x,z,label,kind:'door' as const,level:doorLevel(id)})),
  ...Object.entries(transitStations).map(([id,p])=>({id:'h:transit/'+id,...p,label:p.title,level:'0',kind:'station' as const})),
  ...Object.entries(bottleStations).map(([id,p])=>({id:'h:bottle/'+id,...p,label:p.title,level:(bottleHeight(p)??0)<-1.2?'0':'1',kind:'station' as const})),
  ...Object.entries(piasStations).map(([id,p])=>({id:'h:pias/'+id,...p,label:p.title,level:'1',kind:'station' as const})),
  ...Object.entries(dockStations).filter(([id])=>id!=='gate'&&id!=='shortcut').map(([id,p])=>({id:'h:dock/'+id,...p,label:p.title,level:'1',kind:'station' as const})),
  ...Object.entries(screenStations).filter(([id])=>id!=='door'&&id!=='shortcut').map(([id,p])=>({id:'h:screen/'+id,...p,label:p.title,level:'0',kind:'station' as const})),
  ...Object.entries(gaugeStations).filter(([id])=>id!=='gate'&&id!=='shortcut').map(([id,p])=>({id:'h:gauge/'+id,...p,label:p.title,level:'0',kind:'station' as const})),
  ...Object.entries(patrolStations).filter(([id])=>id!=='door'&&id!=='latch').map(([id,p])=>({id:'h:patrol/'+id,...p,label:p.title,level:'1',kind:'station' as const})),
  ...Object.entries(keyStations).filter(([id])=>id!=='door'&&id!=='latch').map(([id,p])=>({id:'h:keyroom/'+id,...p,label:p.title,level:'1',kind:'station' as const})),
  ...Object.entries(workshopStations).filter(([id])=>id!=='door'&&id!=='latch').map(([id,p])=>({id:'h:workshop/'+id,...p,label:p.title,level:'1',kind:'station' as const})),
  ...Object.entries(queueStations).filter(([id])=>id!=='door'&&id!=='latch').map(([id,p])=>({id:'h:queue/'+id,...p,label:p.title,level:'1',kind:'station' as const})),
  ...Object.entries(complaintStations).map(([id,p])=>({id:'h:complaint/'+id,...p,label:p.title,level:'1',kind:'station' as const})),
  ...Object.entries(payrollStations).map(([id,p])=>({id:'h:payroll/'+id,...p,label:p.title,level:'1',kind:'station' as const})),
  ...Object.entries(recordingStations).map(([id,p])=>({id:'h:recording/'+id,...p,label:p.title,level:'1',kind:'station' as const})),
  ...Object.entries(renovationStations).filter(([id])=>id!=='latch').map(([id,p])=>({id:'h:renovation/'+id,...p,label:p.title,level:'1',kind:'station' as const})),

  ...Object.entries(filmStations).filter(([id])=>id!=='latch').map(([id,p])=>({id:'h:film/'+id,...p,label:p.title,level:'1',kind:(id==='latch'?'door':'station') as 'door'|'station'})),
  ...Object.entries(bureauStations).filter(([id])=>id!=='shortcut').map(([id,p])=>({id:'h:bureau/'+id,...p,label:p.title,level:'1',kind:(id==='shortcut'?'door':'station') as 'door'|'station'})),
  ...(['briefing','relief','specimen','load','controls','inspection','register','record','shortcut','report']as const).map(id=>({id:'h:print/'+id,...PRINT_POINTS[id],label:({briefing:'Percetakan · Penerimaan',relief:'Rak relief',specimen:'Meja spesimen',load:'Pelat dan kartu mesin',controls:'Pengaman dan rol tinta',inspection:'Meja pemeriksaan cetak',register:'Register distribusi asli',record:'Pencatatan register',shortcut:'Pintas ke halaman09.30',report:'Laporan09.45'})[id],level:'1',kind:(id==='shortcut'?'door':'station')as 'door'|'station'})),
  ...(['briefing','motor','gate','drawer','board','shortcut','report']as const).map(id=>({id:'h:shred/'+id,...SHRED_POINTS[id],label:({briefing:'Rumah Pemusnahan · Penerimaan',motor:'Konveyor servis',gate:'Pagar Penjaga',drawer:'Laci pemulihan',board:'Meja penyambung',shortcut:'Pintas ke halaman09.15',report:'Laporan09.30'})[id],level:'1',kind:(id==='shortcut'?'door':'station')as 'door'|'station'})),
  ...Object.entries(LOFT_LADDERS).flatMap(([id,l])=>[{id:'h:loft/'+id+'-lower',...l.bottom,label:'Tangga '+id+' · Naik ke loteng',level:'1',kind:'door' as const},{id:'h:loft/'+id+'-upper',...l.top,label:'Tangga '+id+' · Turun ke bengkel',level:'2',kind:'door' as const}]),
  {id:'h:loft/bridge',...LOFT_POINTS.bridgeWest,label:'Penghubung loteng barat–timur',level:'2',kind:'door'},
  {id:'h:loft/structure',...LOFT_POINTS.upper,label:'Penanda atas dan kompartemen balok',level:'2',kind:'station'},
  {id:'h:loft/briefing',...LOFT_POINTS.briefing,label:'Bengkel dan loteng · Penerimaan',level:'1',kind:'station'},
  {id:'h:loft/register',...LOFT_POINTS.register,label:'Pencatatan catatan Darman',level:'1',kind:'station'},
  {id:'h:loft/report',...LOFT_POINTS.report,label:'Laporan 09.15',level:'1',kind:'station'},
  {id:'h:collar/entry',...COLLAR_POINTS.entry,label:'Rumah Seragam · Nama di Kerah',level:'1',kind:'door'},
  {id:'h:collar/booth',...COLLAR_POINTS.booth,label:'Bilik ganti dan label',level:'1',kind:'station'},
  {id:'h:collar/racks',...COLLAR_POINTS.rackB,label:'Tiga seragam · Lorong rak',level:'1',kind:'station'},
  {id:'h:collar/queue',...COLLAR_POINTS.call,label:'Garis antrean · Pemeriksa Kerah',level:'1',kind:'station'},
  {id:'h:collar/locker',...COLLAR_POINTS.locker,label:'Loker penebusan',level:'1',kind:'station'},
  {id:'h:collar/register',...COLLAR_POINTS.register,label:'Pencatatan bukti seragam',level:'1',kind:'station'},
  {id:'h:collar/shortcut',...COLLAR_POINTS.shortcut,label:'Pintas Rumah Seragam dari dalam',level:'1',kind:'door'},
  {id:'h:collar/report',...COLLAR_POINTS.report,label:'Laporan seragam 09.00',level:'1',kind:'station'},
  {id:'h:meal/entry',...MEAL_POINTS.entry,label:'Kantin Pagi · Bekal Meja Empat',level:'1',kind:'door'},
  {id:'h:meal/demo',...MEAL_POINTS.demo,label:'Pengamatan Penunggu Meja Empat',level:'1',kind:'station'},
  {id:'h:meal/prep',...MEAL_POINTS.prep,label:'Meja persiapan bekal',level:'1',kind:'station'},
  {id:'h:meal/wrap',...MEAL_POINTS.wrap,label:'Meja bungkus empat panel',level:'1',kind:'station'},
  {id:'h:meal/ingredients',...MEAL_POINTS.ingredients,label:'Sumber takaran · Ruang Bahan',level:'1',kind:'station'},
  {id:'h:meal/serve',...MEAL_POINTS.serve,label:'Pegangan servis aman · Meja Empat',level:'1',kind:'station'},
  {id:'h:meal/recovery',...MEAL_POINTS.recovery,label:'Baki penampung berpengaman',level:'1',kind:'station'},
  {id:'h:meal/shortcut',...MEAL_POINTS.shortcut,label:'Pintas kantin dari dalam',level:'1',kind:'door'},
  {id:'h:meal/register',...MEAL_POINTS.register,label:'Pencatatan pemilik bekal',level:'1',kind:'station'},
  {id:'h:meal/report',...MEAL_POINTS.report,label:'Laporan kantin 08.45',level:'1',kind:'station'},
  {id:'h:witness/entry',...WITNESS_POINTS.entry,label:'Balai Kesaksian · Saksi yang Disela',level:'1',kind:'door'},
  {id:'h:witness/demo',...WITNESS_POINTS.demo,label:'Pengamatan Saksi Pucat',level:'1',kind:'station'},
  {id:'h:witness/interview',...WITNESS_POINTS.interview,label:'Loket wawancara Saksi Pucat',level:'1',kind:'station'},
  {id:'h:witness/access',...WITNESS_POINTS.access,label:'Log akses Arsip Timur',level:'1',kind:'station'},
  {id:'h:witness/handover',...WITNESS_POINTS.handover,label:'Lembar serah terima',level:'1',kind:'station'},
  {id:'h:witness/photo',...WITNESS_POINTS.photo,label:'Foto arsip dan baki',level:'1',kind:'station'},
  {id:'h:witness/board',...WITNESS_POINTS.board,label:'Papan rekonstruksi peristiwa',level:'1',kind:'station'},
  {id:'h:witness/shortcut',...WITNESS_POINTS.shortcut,label:'Pintas kembali ke serambi',level:'1',kind:'door'},
  {id:'h:witness/register',...WITNESS_POINTS.register,label:'Pencatatan salinan kesaksian',level:'1',kind:'station'},
  {id:'h:witness/exit',...WITNESS_POINTS.exit,label:'Gerbang laporan 08.30',level:'1',kind:'door'},
  {id:'h:witness/report',...WITNESS_POINTS.report,label:'Laporan kesaksian 08.30',level:'1',kind:'station'},
  {id:'h:trail/entry',...TRAIL_POINTS.entry,label:'Rumah Cuci Sepatu · Jejak yang Menunggu',level:'1',kind:'door'},
  {id:'h:trail/demo',...TRAIL_POINTS.demo,label:'Pengamatan Pemungut Jejak',level:'1',kind:'station'},
  {id:'h:trail/wet',...TRAIL_POINTS.wet,label:'Bak pembasah telapak',level:'1',kind:'station'},
  {id:'h:trail/soles',...TRAIL_POINTS.soles,label:'Cetakan sol penitipan',level:'1',kind:'station'},
  {id:'h:trail/repair',...TRAIL_POINTS.repair,label:'Catatan perbaikan tumit',level:'1',kind:'station'},
  {id:'h:trail/shoes',...TRAIL_POINTS.shoeB,label:'Tiga pasangan sepatu',level:'1',kind:'station'},
  {id:'h:trail/bench',...TRAIL_POINTS.bench,label:'Bangku pengembalian',level:'1',kind:'station'},
  {id:'h:trail/shortcut',...TRAIL_POINTS.shortcut,label:'Pintas kembali ke jalan pagi',level:'1',kind:'door'},
  {id:'h:trail/exit',...TRAIL_POINTS.exit,label:'Pintu serambi pulang',level:'1',kind:'door'},
  {id:'h:trail/report',...TRAIL_POINTS.report,label:'Serambi pulang · Laporan 08.15',level:'1',kind:'station'},
  {id:'h:magnet/entry',...MAGNET_POINTS.entry,label:'Halaman Dinamo · Kutub Berlawanan',level:'1',kind:'door'},
  {id:'h:magnet/demo',...MAGNET_POINTS.demo,label:'Pengamatan Penunggu Serpih Besi',level:'1',kind:'station'},
  {id:'h:magnet/control',...MAGNET_POINTS.westControl,label:'Pos kumparan · Kutub / Mati',level:'1',kind:'station'},
  {id:'h:magnet/pinA',...MAGNET_POINTS.pinA,label:'Pin pelat A',level:'1',kind:'station'},
  {id:'h:magnet/pinB',...MAGNET_POINTS.pinB,label:'Pin pelat B',level:'1',kind:'station'},
  {id:'h:magnet/gate',...MAGNET_POINTS.gate,label:'Sekat bilik isolasi',level:'1',kind:'door'},
  {id:'h:magnet/shortcut',...MAGNET_POINTS.shortcut,label:'Pintas ke Rumah Jam',level:'1',kind:'door'},
  {id:'h:magnet/report',...MAGNET_POINTS.report,label:'Jalan pagi · Laporan 08.00',level:'1',kind:'station'},
  {id:'h:clock/entry',...CLOCK_POINTS.entry,label:'Rumah Jam Gerbang · Detik yang Tertinggal',level:'1',kind:'door'},
  {id:'h:clock/demo',...CLOCK_POINTS.demo,label:'Pengamatan Penjaga Detik',level:'1',kind:'station'},
  {id:'h:clock/control',...CLOCK_POINTS.westControl,label:'Pendulum · Tahan / Maju ketukan',level:'1',kind:'station'},
  {id:'h:clock/gears',...CLOCK_POINTS.gears,label:'Bengkel roda gigi',level:'1',kind:'station'},
  {id:'h:clock/trial',...CLOCK_POINTS.trial,label:'Pos uji tiga ketukan',level:'1',kind:'station'},
  {id:'h:clock/shortcut',...CLOCK_POINTS.shortcut,label:'Pintu pintas galeri',level:'1',kind:'door'},
  {id:'h:clock/report',...CLOCK_POINTS.report,label:'Halaman jam · Laporan 07.45',level:'1',kind:'station'},
  {id:'h:turn/entry',...TURN_POINTS.entry,label:'Paviliun Gerbang · Putaran Terakhir',level:'1',kind:'door'},
  {id:'h:turn/demo',...TURN_POINTS.demo,label:'Pos pengamatan kompartemen',level:'1',kind:'station'},
  {id:'h:turn/control',...TURN_POINTS.cw,label:'Kendali poros · Pintu putar',level:'1',kind:'station'},
  {id:'h:turn/stamp',...TURN_POINTS.stamp,label:'Bilik cap barat',level:'1',kind:'station'},
  {id:'h:turn/emboss',...TURN_POINTS.emboss,label:'Bilik embos timur',level:'1',kind:'station'},
  {id:'h:turn/shortcut',...TURN_POINTS.shortcut,label:'Pintu pintas utara',level:'1',kind:'door'},
  {id:'h:turn/exit',...TURN_POINTS.exit,label:'Gerbang pulang · Laporan 07.30',level:'1',kind:'door'},
  {id:'h:shade/entry',...SHADE_POINTS.entry,label:'Halaman Penjemputan · Bayangan Kedua',level:'1',kind:'door'},
  {id:'h:shade/demo',...SHADE_POINTS.demo,label:'Pos pengamatan · Batas terang',level:'1',kind:'station'},
  {id:'h:shade/a',...SHADE_POINTS.aRight,label:'Engkol dan pengunci kanopi A',level:'1',kind:'station'},
  {id:'h:shade/b',...SHADE_POINTS.bRight,label:'Engkol dan pengunci kanopi B',level:'1',kind:'station'},
  {id:'h:shade/bays',...SHADE_POINTS.inspect2,label:'Tiga tempat penjemputan',level:'1',kind:'station'},
  {id:'h:shade/shortcut',...SHADE_POINTS.shortcut,label:'Pintas ke Rumah Troli',level:'1',kind:'door'},
  {id:'h:shade/exit',...SHADE_POINTS.exit,label:'Pos gerbang · Laporan 07.15',level:'1',kind:'door'},
  {id:'h:brake/entry',...BRAKE_POINTS.entry,label:'Rumah Troli · Jejak roda',level:'1',kind:'door'},
  {id:'h:brake/demo',...BRAKE_POINTS.demo,label:'Pos kaca · Pengamatan aman',level:'1',kind:'station'},
  {id:'h:brake/control',...BRAKE_POINTS.brakeUp,label:'Ceruk kendali rem',level:'1',kind:'station'},
  {id:'h:brake/print',...BRAKE_POINTS.roll,label:'Bengkel · Cetakan roda',level:'1',kind:'station'},
  {id:'h:brake/shortcut',...BRAKE_POINTS.shortcut,label:'Pintu pintas ke Balai Muat',level:'1',kind:'door'},
  {id:'h:brake/exit',...BRAKE_POINTS.exit,label:'Pintu pagi · Laporan 07.00',level:'1',kind:'door'},
  {id:'h:rope/entry',...ROPE_POINTS.briefing,label:'Pos pengerek · Balai Muat',level:'1',kind:'door'},
  {id:'h:rope/anchor',...ROPE_POINTS.anchorRight,label:'Rel jangkar dan drum tali',level:'1',kind:'station'},
  {id:'h:rope/hooks',...ROPE_POINTS.haul,label:'Peti dua kait',level:'1',kind:'station'},
  {id:'h:rope/tray',...ROPE_POINTS.stamp,label:'Baki pengesahan porter',level:'1',kind:'station'},
  {id:'h:rope/exit',...ROPE_POINTS.exit,label:'Gerbang porter',level:'1',kind:'door'},
  {id:'h:mail/entry',...MAIL_POINTS.briefing,label:'Loket masuk distribusi',level:'1',kind:'door'},
  {id:'h:mail/crank',...MAIL_POINTS.destination1,label:'Papan tujuan berengkol',level:'1',kind:'station'},
  {id:'h:mail/book',...MAIL_POINTS.book,label:'Buku distribusi',level:'1',kind:'station'},
  {id:'h:mail/receipt',...MAIL_POINTS.receipt,label:'Baki tanda terima',level:'1',kind:'station'},
  {id:'h:mail/exit',...MAIL_POINTS.exit,label:'Pintu kurir pagi',level:'1',kind:'door'},
  {id:'h:water/entry', ...WATER_POINTS.entry, label:'Pintu halaman drainase',level:'1',kind:'door'},
  {id:'h:water/divert', ...WATER_POINTS.divert, label:'Talang pengalih',level:'1',kind:'station'},
  {id:'h:water/latch', ...WATER_POINTS.latch, label:'Kait jembatan apung',level:'1',kind:'station'},
  {id:'h:water/gate', ...WATER_POINTS.gate, label:'Gerbang penerimaan',level:'1',kind:'door'},
  {id:'h:shutter/entry',x:48,z:0,label:'Jalur bengkel peron',level:'1',kind:'door'},
  {id:'h:shutter/bench',x:54,z:1.5,label:'Meja pembentuk kunci',level:'1',kind:'station'},
  {id:'h:shutter/roller',x:58,z:4,label:'Pintu rol rendah',level:'1',kind:'door'},
  {id:'h:shutter/service',x:67,z:4,label:'Pintu servis menuju pagi',level:'1',kind:'door'},
  {id:'h:shutter/shortcut',x:65,z:7.5,label:'Gerendel jalan pulang',level:'1',kind:'door'},

  ...Object.entries(HOTEL_ROOMS).map(([id,room])=>({id:'h:'+id,...room.door,label:'Kamar '+id,level:'3',kind:'door' as const})),
  {id:'h:jaga',x:1.1,z:-10,label:'Kamar jaga',level:'3',kind:'door'},
  {id:'h:staf',x:22,z:-12,label:'Kait tangga servis',level:'3',kind:'door'},
  ...[[1,-3.5,6],[3,-3.5,-10],[1,24.5,10],[3,24.5,-10]].map(([floor,x,z])=>({id:'h:tangga:'+floor+':'+x,x,z,label:x<0?'Tangga tamu':'Tangga servis',level:String(floor),kind:'stairs' as const})),
  ...[[1,SERVICE_POINTS.hall1],[2,SERVICE_POINTS.hall2],[4,SERVICE_POINTS.hall4]].map(([floor,p])=>({id:'h:lift:'+floor,...p as {x:number;z:number},label:'Lift servis',level:String(floor),kind:'lift' as const})),
  {id:'h:mesin',x:SERVICE_AREAS.machine.maxX,z:24,label:'Pintu ruang mesin',level:'2',kind:'door'},
  {id:'h:laundry/2',...SERVICE_POINTS.laundryLatch,label:'Tangga belakang ke lobi',level:'2',kind:'stairs'},
  {id:'h:laundry/1',x:6.5,z:14,label:'Tangga belakang laundry',level:'1',kind:'stairs'},
  {id:'h:atap/4',...SERVICE_POINTS.roofLatch,label:'Tangga kebakaran ke peron',level:'4',kind:'stairs'},
  {id:'h:atap/1',x:37.5,z:12,label:'Tangga kebakaran ke atap',level:'1',kind:'stairs'},
  {id:'h:echo/entry',x:32,z:-2,label:'Pintu Ruang Gema',level:'1',kind:'door'},
  {id:'h:echo/booth',x:32,z:-8,label:'Bilik kaca aman',level:'1',kind:'door'},
  {id:'h:echo/deck',...ECHO_POINTS.console,label:'Meja rekonstruksi rekaman',level:'1',kind:'station'},
  {id:'h:echo/a',...ECHO_POINTS.rackA,label:'Engkol rak A',level:'1',kind:'station'},
  {id:'h:echo/b',...ECHO_POINTS.rackB,label:'Engkol rak B',level:'1',kind:'station'},
  {id:'h:echo/shortcut',...ECHO_POINTS.shortcut,label:'Kait jalur pintas peron',level:'1',kind:'door'},
  {id:'h:echo/broadcast',...ECHO_POINTS.broadcast,label:'Pengumuman peron',level:'1',kind:'station'},
  {id:'h:platform/entry',x:35,z:9,label:'Pos pemeriksaan peron',level:'1',kind:'door'},
  {id:'h:platform/side',x:32,z:5.2,label:'Pintu samping pos',level:'1',kind:'door'},
  {id:'h:platform/north',x:35,z:2,label:'Penyeberangan utara',level:'1',kind:'door'},
  {id:'h:platform/plate',...PLATFORM_POINTS.plate,label:'Papan pijak berpegas',level:'1',kind:'station'},
  {id:'h:platform/tray',...PLATFORM_POINTS.tray,label:'Laci pelayanan putar',level:'1',kind:'station'},
  {id:'h:platform/gate',...PLATFORM_POINTS.gate,label:'Palang penyeberangan',level:'1',kind:'door'},
  {id:'h:platform/bench',...PLATFORM_POINTS.report,label:'Bangku aman dan laporan',level:'1',kind:'station'},
  {id:'h:peron',x:32,z:11,label:'Akses terminal',level:'1',kind:'door'},
  {id:'h:vent/laundry',...VENT_POINTS.stairs,label:'Tangga ke B1',level:'2',kind:'stairs'},
  {id:'h:vent/fan',x:18.3,z:40,label:'Tangga ke laundry',level:'0',kind:'stairs'},
  {id:'h:vent/panelA',...VENT_POINTS.panelA,label:'Sekat udara A',level:'0',kind:'station'},
  {id:'h:vent/panelB',...VENT_POINTS.panelB,label:'Sekat udara B',level:'0',kind:'station'},
  {id:'h:vent/post',...VENT_POINTS.release,label:'Pintu pos teknisi',level:'0',kind:'door'},
  {id:'h:vent/escape',...VENT_POINTS.escape,label:'Pintu evakuasi peron',level:'0',kind:'door'},
  {id:'h:vent/ramp',x:51.3,z:12,label:'Jalur bawah penginapan',level:'1',kind:'stairs'},
  {id:'h:vent/note',...VENT_POINTS.note,label:'Panel lampu dan laporan teknisi',level:'1',kind:'station'},
];
const hotelShapes:FloorShape[]=[
  ...['0','1'].flatMap(level=>[{...gaugeAreas.stairs,level,name:'Tangga Pipa'},{...gaugeAreas.returnStairs,level,name:'Tangga Balik'}]),
  {...transitArea,level:'0',name:'Ruang Transit'},
  ...Object.entries(bottleAreas).flatMap(([id,a])=>(id==='stairs'||id==='back'?['1','0']:id==='desk'||id==='lower'?['0']:['1']).map(level=>({...a,level,name:'Sumur Sampel'}))),
  ...Object.values(piasAreas).map(a=>({...a,level:'1',name:'Rumah Pias'})),
  ...Object.values(dockAreas).map(a=>({...a,level:'1',name:'Dermaga Retensi'})),
  {...dockAreas.stair,level:'0',name:'Tangga Dermaga'},
  {...screenArea,level:'0',name:'Galeri Saringan'},
  {...gaugeAreas.room,level:'0',name:'Ruang Ukur'},
  {...patrolAreas.post,level:'1',name:'Pos Jaga Ronda'},{...patrolAreas.yard,level:'1',name:'Halaman Ronda'},
  {...keyAreas.lockers,level:'1',name:'Lorong Penitipan'},{...keyAreas.counter,level:'1',name:'Loket Kunci Malam'},{...keyAreas.hooks,level:'1',name:'Ruang Gantungan'},
  {...workshopAreas.bridge,level:'1',name:'Jembatan Servis'},{...workshopAreas.pedal,level:'1',name:'Bengkel Pita Panggil'},{...workshopAreas.store,level:'1',name:'Gudang Gulungan'},{...workshopAreas.passage,level:'1',name:'Lorong Grendel'},
  {...queueAreas.gallery,level:'1',name:'Galeri Antrean Malam'},{...queueAreas.booth,level:'1',name:'Bilik Mesin Panggil'},
  {...complaintAreas.corridor,level:'1',name:'Selasar Biro Pengaduan'},
  {...complaintAreas.waiting,level:'1',name:'Ruang Tunggu Pengaduan'},
  {...payrollAreas.warehouse,level:'1',name:'Gudang Berita Acara'},
  {...payrollAreas.porch,level:'1',name:'Serambi Kantor Kas'},
  {...payrollAreas.hall,level:'1',name:'Aula Kas Malam'},
  {...RECORDING_AREA,level:'1',name:'Pos Rekaman'},
  {...RENOVATION_AREA,level:'1',name:'Sayap Renovasi'},
  {...FILM_AREA,level:'1',name:'Lorong Mikrofilm'},
  {...BUREAU_AREA,level:'1',name:'Biro Arsip Pusat'},
  ...Object.values(PRINT_AREAS).map(b=>({...b,level:'1',name:'Rumah Percetakan · Cetakan yang Terbalik'})),
  ...Object.values(SHRED_AREAS).map(b=>({...b,level:'1',name:'Rumah Pemusnahan · Sobekan yang Kembali'})),
  ...Object.values(LOFT_AREAS).map(b=>({...b,level:'1',name:'Bengkel bawah · Langkah di Atas'})),
  ...Object.entries(LOFT_UPPER_AREAS).map(([id,b])=>({...b,level:'2',name:id==='west'?'Loteng barat · Tangga A':'Balkon timur · Tangga B'})),
  {...LOFT_BRIDGE_AREA,level:'2',name:'Penghubung atas'},
  ...Object.values(COLLAR_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(MEAL_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(WITNESS_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(TRAIL_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(MAGNET_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(CLOCK_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(TURN_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(SHADE_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(BRAKE_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(ROPE_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(MAIL_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(WATER_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(SHUTTER_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(ECHO_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...Object.values(PLATFORM_AREAS).map(b=>({...b,level:'1',name:hotelLocation({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})})),
  ...HOTEL_FOOTPRINTS.flatMap((b:RoomBounds)=>{
    const center={x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2};
    const levels=b.minZ>=6?['1']:b.maxZ>=6?['1','3']:['3'];
    return levels.map(level=>({...b,level,name:hotelLocation(center)}));
  }),
  ...Object.entries(SERVICE_AREAS).flatMap(([id,b])=>{
    const levels:Record<string,string[]>={lift:['1','2','4'],laundry:['2'],machine:['2'],laundryRamp:['1','2'],roofWalk:['4'],roof:['4'],roofLanding:['4'],roofRamp:['1','4'],peron:['1']};
    const names:Record<string,string>={lift:'Lift servis',laundry:'Laundry',machine:'Ruang mesin',laundryRamp:'Tangga laundry',roofWalk:'Jalan atap',roof:'Teras atap',roofLanding:'Teras atap',roofRamp:'Tangga kebakaran',peron:'Peron'};
    return levels[id].map(level=>({...b,level,name:names[id]}));
  }),
];
for (const [id, bounds] of Object.entries(VENT_AREAS)) {
  const floors = id === 'stair' ? ['2', '0'] : id === 'peronLink' ? ['1'] : id === 'escapeRamp' ? ['0', '1'] : ['0'];
  const names: Record<string, string> = {
    stair: 'Tangga laundry', fan: 'Ruang kipas', corridor: 'Lorong kisi', post: 'Pos teknisi',
    escapeThroat: 'Pintu evakuasi', escapeHall: 'Jalur evakuasi', escapeRamp: 'Terowongan peron', peronLink: 'Peron',
  };
  for (const level of floors) hotelShapes.push({...bounds, name:names[id], level});
}
const simplifyName=(name:string)=>name.replace(/^Ruang(an)? /,'').replace(/^Kantor Utama$/,'Kantor').replace(/ · .*$/,'').replace(/ &.*$/,'');
const busNames = {bus:'Kabin Bus',warung:'Warung Persinggahan',depo:'Depo'};
const groundLevelNames:Record<GroundArea,string> = {bus:'Persinggahan bus',terminal:'Terminal Sebelum Subuh',baggage:'Penitipan bagasi'};
function groundShape(name:string,bounds:RoomBounds):FloorShape{return {...bounds,name,level:'ground'};}
function groundMark(id:string, label:string, point:{x:number;z:number}, kind:'door'|'station'='door', rooms?:string[]):Feature {
  return {id,label,x:point.x,z:point.z,kind,level:'ground',rooms};
}
const busStation=(id:string)=>BUS_STATIONS.find(station=>station.id===id)!;
const terminalStation=(id:string)=>TERMINAL_STATIONS.find(station=>station.id===id)!;
const [terminalHall,claimLane,warehouse,staffLane]=BAGGAGE_FOOTPRINTS;
const baggageShapes = [
  groundShape('Ruang Tunggu',{...terminalHall,minZ:2}),groundShape('Peron Penjemputan',{...terminalHall,maxZ:2}),
  groundShape('Loket Klaim',claimLane),groundShape('Lorong Staf',staffLane),
  groundShape('Ruang Sortir',{...warehouse,minZ:-5}),groundShape('Gudang Bagasi',{...warehouse,maxZ:-5}),
];
function baggageRoom(p:{x:number;z:number}):string{
  return baggageShapes.find(b=>p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ)?.name??'Penitipan bagasi';
}
const shapesByArea:Record<Area,FloorShape[]> = {
  office:officeShapes,hotel:hotelShapes,baggage:baggageShapes,
  bus:[groundShape(busNames.depo,{...BUS_BOUNDS,maxX:-2.3}),groundShape(busNames.bus,{minX:-2.3,maxX:2.3,minZ:-8.7,maxZ:7.7}),groundShape(busNames.warung,{...BUS_BOUNDS,minX:2.3})],
  terminal:[groundShape('Ruang Tunggu',{...TERMINAL_BOUNDS,minZ:2}),groundShape('Loket Dua Waktu',{...TERMINAL_BOUNDS,maxX:1.3,maxZ:2}),groundShape('Peron Fajar',{...TERMINAL_BOUNDS,minX:1.3,maxZ:2})],
};
const marksByArea:Record<Area,Feature[]>={
  office:officeFeatures,hotel:hotelFeatures,
  bus:[groundMark('b:depo','Gerbang depo',busStation('depot_entry'),'door',[busNames.bus,busNames.depo]),groundMark('b:warung','Pintu bus ke warung',{x:2.3,z:2.05},'door',[busNames.bus,busNames.warung]),
    groundMark('b:manifest','Bangku manifest',busStation('manifest'),'station',[busNames.bus]),groundMark('b:receipt','Meja karcis',busStation('receipt'),'station',[busNames.warung])],
  terminal:[groundMark('t:loket','Bukaan ke loket',{x:0,z:2},'door',['Loket Dua Waktu','Ruang Tunggu']),groundMark('t:teralis','Teralis peron',{x:1.3,z:-2.4},'door',['Loket Dua Waktu','Peron Fajar']),
    groundMark('t:bagasi-tunggu','Pintu penitipan',{x:8.95,z:7.7},'door',['Ruang Tunggu']),groundMark('t:bagasi-peron','Akses staf penitipan',{x:8.95,z:-5.1},'door',['Peron Fajar']),
    groundMark('t:hotel','Pintu penginapan',{x:3,z:-8.7},'door',['Peron Fajar']),groundMark('t:fajar','Pintu Fajar',terminalStation('depart'),'door',['Peron Fajar']),
    groundMark('t:jam','Jam loket',terminalStation('clock'),'station',['Loket Dua Waktu'])],
  baggage:[groundMark('g:peron','Bukaan ruang tunggu / peron',{x:0,z:2}),groundMark('g:klaim','Bukaan loket klaim',{x:claimLane.minX,z:5.5}),
    groundMark('g:sortir','Bukaan ruang sortir',{x:claimLane.maxX,z:5.5}),groundMark('g:gudang','Pintu samping gudang',BAGGAGE_POINTS.gate),
    groundMark('g:staf','Pintu staf ke peron',{x:staffLane.minX,z:-12}),groundMark('g:terminal-tunggu','Keluar dari ruang tunggu',{x:-5,z:7},'door',['Ruang Tunggu']),
    groundMark('g:terminal-peron','Pintu kembali terminal',BAGGAGE_POINTS.returnPortal,'door',['Peron Penjemputan']),groundMark('g:manifest','Meja manifest',BAGGAGE_POINTS.manifest,'station',['Loket Klaim'])],
};
const known = new Set(Object.values(marksByArea).flat().map(f=>f.id));
const esc=(value:string)=>value.replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]!));
const directions=['utara','timur laut','timur','tenggara','selatan','barat daya','barat','barat laut'];

class LocalFloorMap {
  private entry:{id:string;side:number}|null=null;
  captureEntry(){return this.entry?{...this.entry}:null;}
  officeEntry(){
    if(this.area!=='office'||!this.entry?.id.startsWith('o:'))return null;
    const d=ROOM_DOORS.find(d=>'o:'+d.id===this.entry!.id);
    if(!d)return null;
    const source=getRoomAt(d.position.x-(d.axis==='x'?this.entry.side:0),d.position.z-(d.axis==='z'?this.entry.side:0));
    return ROOM_DEFINITIONS.find(r=>r.id===source)??null;
  }
  private found = new Set<string>();
  private area:Area='office';
  private pose:Pose|null=null;
  private level='';
  private room='';
  private loft:LoftState|null=null;
  private lastScan:{x:number;z:number;key:string}|null=null;
  markKnown(id:string){if(known.has(id))this.found.add(id);}
  discovered(id:string):boolean{return this.found.has(id);}
  capture():string[]{return [...this.found].sort();}
  restore(raw:unknown,entry?:unknown):void {
    this.found.clear();
    if (Array.isArray(raw)) {
      for (const id of raw) {
        if (typeof id === 'string' && known.has(id)) this.found.add(id);
        if (this.found.size === known.size) break;
      }
    }
    this.entry=null;
    if(entry&&typeof entry==='object'&&'id' in entry&&'side' in entry&&typeof entry.id==='string'&&this.found.has(entry.id)&&(entry.side===1||entry.side===-1))this.entry={id:entry.id,side:entry.side};
    this.pose=null;this.lastScan=null;
  }
  update(area:Area,pose:Pose,hotelFloor?:number|null,loft?:LoftState):void {
    this.loft=area==='hotel'&&loft?.briefed?loft:null;
    if(!Number.isFinite(pose.x)||!Number.isFinite(pose.z)||!Number.isFinite(pose.yaw))return;
    const previous=this.area===area?this.pose:null;
    this.area=area;this.pose={...pose};
    const room=area==='office'?getRoomAt(pose.x,pose.z):null;
    this.level=room?episodeLevel(room):area==='hotel'?String(hotelFloor??(pose.z<-5?3:1)):'ground';
    switch(area){
      case 'office': this.room=ROOM_DEFINITIONS.find(d=>d.id===room)!.name; break;
      case 'hotel': this.room=hotelLocation({...pose,y:hotelFloor===2?4.8:0} as typeof pose); break;
      case 'bus': this.room=busNames[busLocation(pose)]; break;
      case 'terminal': this.room=terminalLocation(pose); break;
      case 'baggage': this.room=baggageRoom(pose); break;
    }
    if(previous&&(area==='office'||area==='hotel')&&Math.hypot(previous.x-pose.x,previous.z-pose.z)<3
      &&(previous.x!==pose.x||previous.z!==pose.z)){
      const passage=(id:string,d:{x:number;z:number},axis:'x'|'z',halfWidth:number)=>{
        const across=axis==='x'?'z':'x',side=pose[axis]>=d[axis]?1:-1;
        if((previous[axis]>=d[axis]?1:-1)===side)return false;
        const t=(d[axis]-previous[axis])/(pose[axis]-previous[axis]);
        if(Math.abs(previous[across]+(pose[across]-previous[across])*t-d[across])>halfWidth)return false;
        this.entry={id,side};this.found.add(id);return true;
      };
      if(area==='office')ROOM_DOORS.some(d=>passage('o:'+d.id,d.position,d.axis,d.width/2));
      else trackedDoors.some(d=>doorLevel(d.id)===this.level&&passage(d.id,d,doorAxis(d.id),1.85));
    }
    const key=area+':'+this.level+':'+this.room;
    if(this.lastScan?.key===key && Math.hypot(this.lastScan.x-pose.x,this.lastScan.z-pose.z)<.35)return;
    this.lastScan={...pose,key};
    for(const feature of marksByArea[area]){
      if(feature.level!==this.level||(feature.rooms&&!feature.rooms.includes(room??this.room)))continue;
      if(Math.hypot(feature.x-pose.x,feature.z-pose.z)<=3.3)this.found.add(feature.id);
    }
  }

  hotelDestination(id:string,hotel:HotelState,player:Pose|{x:number;z:number}){
    if(id==='return-entry'&&this.entry&&this.area==='hotel'&&this.level===doorLevel(this.entry.id)){
      const d=trackedDoors.find(d=>d.id===this.entry!.id);
      if(d){const axis=doorAxis(d.id);return {x:d.x,z:d.z,[axis]:d[axis]-2*this.entry.side,label:'Kembali ke '+entrySource(d,this.entry.side)};}
    }
    if(this.area==='hotel'&&id==='h:transit/gate'&&transitAvailable(hotel))return {id,x:346.55,z:hotel.transit.entered?642.35:638.95,label:hotel.transit.entered?'Loket transit':'Pintu transit di samping meja segel'};
    if(this.area==='hotel'&&id==='h:bottle/gate'&&bottleAvailable(hotel))return {id,x:344.55,z:618.85,label:'Tangga sumur sampel'};
    if(this.area==='hotel'&&piasAvailable(hotel)){
      if(id==='h:pias/home')return {id,...routeEnds.home,label:routeEnds.home.title};
      if(id==='h:pias/entrance'||id==='h:pias/inside'){
        if(hotel.pias.entered)return {id:'h:pias/inside',...routeEnds.pias,label:routeEnds.pias.title};
        return {id:'h:pias/entrance',x:364.5,z:621.65,label:'Buka pagar titian servis'};
      }
    }
    if(this.area==='hotel'&&id==='h:dock/signalGate'&&hotel.dock.reported)return {id,x:367.4,z:620.65,label:'Pintu samping Pos Sinyal'};
    if(this.area==='hotel'&&id==='h:dock/entrance'&&dockAvailable(hotel))return {id,x:359,z:player.z>=626?627.1:624.9,label:'Tangga dermaga · ujung galeri'};
    if(this.area==='hotel'&&id==='h:screen/entrance'&&screenAvailable(hotel))return {id,x:351.85,z:player.z>=646?647.1:644.9,label:'Pintu Bawah · dekat PB-02'};
    if(this.area==='hotel'&&id==='h:gauge/entrance'&&gaugeAvailable(hotel))return {id,x:player.x<370?369:371,z:663.8,label:'Pagar servis · belakang Gardu Pompa'};
    if(this.area==='hotel'&&id==='h:patrol/entrance'&&patrolAvailable(hotel))return {id,x:375,z:player.z<645?644:646,label:'Halaman Ronda · belakang Ruang Gantungan'};
    if(this.area==='hotel'&&id==='h:keyroom/entrance'&&keyAvailable(hotel))return {id,x:387,z:player.z<629?628:630,label:'Loket kunci · pintu Gudang Gulungan'};
    if(this.area==='hotel'&&id==='h:workshop/entrance'&&workshopAvailable(hotel))return {id,x:373.5,z:player.z<605?604:606,label:'Pintu belakang bilik · Jembatan servis'};
    if(this.area==='hotel'&&id==='h:queue/entrance'&&queueAvailable(hotel)){
      const door=queueDoors.entrance;return {id,x:door.x,z:door.z+(player.z<585?-1:1),label:'Pintu Galeri Antrean · dekat dispenser'};
    }
    if(this.area!=='hotel'||!this.found.has(id))return null;
    const feature=hotelFeatures.find(f=>f.id===id&&f.level===this.level);
    if(!feature)return null;
    // Aim past the wall so a closed shortcut sends the player around the building.
    if((id.startsWith('h:payroll/')||id.startsWith('h:complaint/')||id.startsWith('h:queue/')||id.startsWith('h:workshop/')||id.startsWith('h:keyroom/')||id.startsWith('h:patrol/')||id.startsWith('h:gauge/')||id.startsWith('h:screen/')||id.startsWith('h:dock/'))&&feature.kind==='door'){
      const axis=doorAxis(id);return {x:feature.x,z:feature.z,[axis]:feature[axis]+(player[axis]<feature[axis]?2:-2),label:feature.label};
    }
    switch(id){
      case 'h:film/latch': return {x:player.x>314?312:316,z:607,label:player.x>314?'Loket B':'Lorong Mikrofilm'};
      case 'h:film/entry': return {x:player.x>314?312:316,z:623.5,label:player.x>314?'Ruang Retur':'Lorong Mikrofilm'};
      case 'h:bureau/shortcut': return {x:311,z:player.z>611?609:613,label:player.z>611?'Loket B':'Ruang Retur'};
      case 'h:renovation/door':return {x:312.75,z:player.z>602?600:604,label:player.z>602?'Ruang Gambar':'Loket B'};
      case 'h:renovation/exit':return {x:306,z:player.z>602?600:604,label:player.z>602?'Ruang Simpan S-4':'Loket B'};
      case 'h:recording/entry':return !hotel.recording.listed?{...recordingStations.manifest,label:'Daftar rekaman S-4'}:{x:306.4,z:player.z>572?570:574,label:player.z>572?'Pos Rekaman':'Ruang Simpan S-4'};
      case 'h:recording/exit':return {x:333,z:player.z>572?570:574,label:player.z>572?'Pos Rekaman':'Sayap Renovasi'};
      default:return {x:feature.x,z:feature.z,label:feature.label};
    }
  }
  private notebookScale='near';
  bindScaleControl(root:Document):void {
    root.addEventListener('change',event=>{
      const select=event.target;
      if(!(select instanceof HTMLSelectElement)||!select.hasAttribute('data-local-map-scale'))return;
      const map=select.closest('[data-local-floor-map]');
      if(!map)return;
      this.notebookScale=select.value;
      for(const view of map.querySelectorAll<HTMLElement>('[data-local-map-view]'))view.hidden=view.dataset.localMapView!==select.value;
    });
  }
  get minimapKey(){return `${this.area}|${this.level}|${this.room}|${this.found.size}`;}
  surroundings(bounds:RoomBounds) {
    const inside=(p:{x:number;z:number})=>p.x>=bounds.minX&&p.x<=bounds.maxX&&p.z>=bounds.minZ&&p.z<=bounds.maxZ;
    const intersects=(s:RoomBounds)=>s.maxX>=bounds.minX&&s.minX<=bounds.maxX&&s.maxZ>=bounds.minZ&&s.minZ<=bounds.maxZ;
    return {
      office:this.area==='office',room:this.room,
      shapes:shapesByArea[this.area].filter(s=>s.level===this.level&&intersects(s)),
      features:marksByArea[this.area].filter(f=>f.level===this.level&&inside(f)&&this.found.has(f.id)),
    };
  }
  render(area:Area,hotel?:HotelState,mapRouteActive=false):string {
    const p=this.pose;if(!p||area!==this.area)return '';
    const ground=area!=='office'&&area!=='hotel';
    const levelName=ground?groundLevelNames[area]:area==='hotel'?(this.level==='0'?'B1':'Lantai '+this.level):({complex:'Kompleks kantor',basement:'Basement B2',roof:'Atap',outside:'Jalan pulang'}[this.level]??'Kompleks');
    const features=marksByArea[area].filter(f=>f.level===this.level&&this.found.has(f.id))
      .sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
    const shapes=shapesByArea[area].filter(b=>b.level===this.level);
    const inLoft=area==='hotel'&&this.loft&&Object.values(LOFT_AREAS).some(bounds=>loftInside(p,bounds));
    const hingeText=(h:{open:number;locked:boolean})=>h.open===1?(h.locked?'terbuka dan terkunci':'terbuka · belum dikunci'):h.open===0?'terlipat':Math.round(h.open*100)+'% · bergerak';
    const connections=inLoft?'<p data-map-loft-connections>Tangga A: '+hingeText(this.loft!.ladders.A)+' · Tangga B: '+hingeText(this.loft!.ladders.B)+' · Penghubung atas: '+hingeText(this.loft!.bridge)+'. A menghubungkan bengkel–loteng barat; B menghubungkan pos berpagar–balkon timur. Penghubung hanya menyambungkan kedua sisi atas.'+(this.loft!.player.climb?' Sedang memanjat '+this.loft!.player.climb.ladder+' · '+Math.round(this.loft!.player.climb.progress*100)+'%.':'')+'</p>':'';
    const heading=(-p.yaw*180/Math.PI%360+360)%360, direction=directions[Math.round(heading/45)%8];
    const draw=(view:RoomBounds,label:string)=>{
      const w=view.maxX-view.minX,h=view.maxZ-view.minZ,unit=w/160;
      const points=features.filter(f=>f.x>=view.minX&&f.x<=view.maxX&&f.z>=view.minZ&&f.z<=view.maxZ);
      const renderedLabels = new Set<string>();
      const visibleShapes = shapes.filter(b => b.maxX >= view.minX && b.minX <= view.maxX
        && b.maxZ >= view.minZ && b.minZ <= view.maxZ);
      const labels=visibleShapes.map(b=>{
        const left=Math.max(b.minX,view.minX),right=Math.min(b.maxX,view.maxX);
        const top=Math.max(b.minZ,view.minZ),bottom=Math.min(b.maxZ,view.maxZ);
        const x=(left+right)/2, y=(top+bottom)/2, name=simplifyName(b.mapName??displayText(b.name));
        if((right-left)/unit<name.length*4.2+5||(bottom-top)/unit<11||renderedLabels.has(name)||Math.hypot(x-p.x,y-p.z)<unit*8)return '';
        renderedLabels.add(name);
        return `<text x="${x}" y="${y}" font-size="${unit*7}" text-anchor="middle" fill="#e1ecd9">${esc(name)}</text>`;
      }).join('');
      return `<svg viewBox="${view.minX} ${view.minZ} ${w} ${h}" role="img" aria-label="${esc(label)} · menghadap ${direction}" style="display:block;width:100%;height:auto;max-height:34vh;background:#101e1b;border:1px solid #688574;border-radius:5px">
      ${visibleShapes.map(b=>`<rect ${b.name==='Penghubung atas'?'data-map-loft-link="'+(this.loft?.bridge.open===1&&this.loft.bridge.locked?'connected':'closed')+'" '+(this.loft?.bridge.open===1&&this.loft.bridge.locked?'':'stroke-dasharray="'+unit*2+' '+unit+'" '):''}x="${b.minX}" y="${b.minZ}" width="${b.maxX-b.minX}" height="${b.maxZ-b.minZ}" fill="${b.name===this.room?'#435a45':'#294237'}" stroke="#89a893" stroke-width="${unit*.75}"/>`).join('')}
      ${labels}
      ${points.map(f=>`<g transform="translate(${f.x} ${f.z}) scale(${unit})" ${f.kind==='station'?'data-map-landmark':'data-discovered-door'}="${esc(f.id)}"><title>${esc(f.label)}</title>${f.kind==='station'?'<circle r="2.2" fill="#a8c6e7"/>':f.kind==='door'?'<rect x="-2" y="-2" width="4" height="4" fill="#e1b478" stroke="#18281e" stroke-width=".6"/>':`<circle r="3.6" fill="#80d7cb" stroke="#17291e"/><text fill="#112521" font-size="5" font-weight="bold" text-anchor="middle" y="1.8">${f.kind==='lift'?'↕':'≋'}</text>`}</g>`).join('')}
      <g data-map-heading="${heading.toFixed(1)}" data-map-position="${p.x.toFixed(2)},${p.z.toFixed(2)}" transform="translate(${p.x} ${p.z}) rotate(${heading}) scale(${unit})"><path d="M0 -5 L3.4 3 L0 1.5 L-3.4 3 Z" fill="#fff1a2" stroke="#121f17" stroke-width=".8"/></g></svg>`;
    };
    const doors=area==='hotel'&&hotel?trackedDoors.filter(d=>doorLevel(d.id)===this.level&&this.found.has(d.id)):[];
    const routeButton=(id:string,label:string)=>'<button type="button" data-map-route="'+esc(id)+'" aria-label="Rute ke '+esc(label)+'">Rute ke sini</button>';
    const doorList=hotel&&doors.length?'<ul class="lt51-door-status">'+doors.map(d=>'<li data-door-status="'+d.id+'"><b>'+esc(d.label)+'</b> · '+esc(d.text(hotel))+routeButton(d.id,d.label)+'</li>').join('')+'</ul>':'';
    const landmarks=area==='hotel'&&hotel?features.filter(f=>!doors.some(d=>d.id===f.id)):[];
    const destinationList=landmarks.length?'<details><summary>Tujuan yang ditemukan</summary><ul class="lt51-door-status">'+landmarks.map(f=>'<li><b>'+esc(f.label)+'</b>'+routeButton(f.id,f.label)+'</li>').join('')+'</ul></details>':'';
    const entered=area==='hotel'&&this.entry?doors.find(d=>d.id===this.entry!.id):null;
    const returnButton=entered&&this.entry?'<p data-entry-door>Masuk dari '+esc(entrySource(entered,this.entry.side))+' · <button type="button" data-map-route="return-entry">Rute kembali</button></p>':'';
    const camera=(xRadius:number,zRadius:number)=>({minX:p.x-xRadius,maxX:p.x+xRadius,minZ:p.z-zRadius,maxZ:p.z+zRadius});
    const sector=area==='office'?sectorFor(getRoomAt(p.x,p.z)):null;
    const floorBounds=shapes.length?{
      minX:Math.min(...shapes.map(s=>s.minX))-2,maxX:Math.max(...shapes.map(s=>s.maxX))+2,
      minZ:Math.min(...shapes.map(s=>s.minZ))-2,maxZ:Math.max(...shapes.map(s=>s.maxZ))+2,
    }:camera(16,10);
    const localExtent=camera(34,23);
    const hotelWing={
      minX:Math.min(p.x-3,Math.max(localExtent.minX,floorBounds.minX)),maxX:Math.max(p.x+3,Math.min(localExtent.maxX,floorBounds.maxX)),
      minZ:Math.min(p.z-3,Math.max(localExtent.minZ,floorBounds.minZ)),maxZ:Math.max(p.z+3,Math.min(localExtent.maxZ,floorBounds.maxZ)),
    };
    const overview=sector?{minX:sector.minX-2,maxX:sector.maxX+2,minZ:sector.minZ-2,maxZ:sector.maxZ+2}:area==='hotel'?hotelWing:floorBounds;
    const views=[
      {id:'near',name:text('Sekitar kamu','Near you'),bounds:camera(12,8)},
      {id:'close',name:text('Lebih dekat','Close-up'),bounds:camera(7.5,5)},
      {id:'area',name:sector?sector.name:text('Wilayah sekitar','Surrounding area'),bounds:overview},
    ];
    const scaleControl=`<label class="lt-local-scale" translate="no">${text('Tampilan denah','Map view')}<select data-local-map-scale>${views.map(v=>`<option value="${v.id}" ${v.id===this.notebookScale?'selected':''}>${esc(v.name)}</option>`).join('')}</select></label>`;
    const nearby=scaleControl+views.map(v=>`<div data-local-map-view="${v.id}" ${v.id===this.notebookScale?'':'hidden'}>${draw(v.bounds,v.name)}</div>`).join('');
    const entireFloor=area==='hotel'?`<details><summary translate="no">${text('Lihat seluruh lantai','View entire floor')}</summary>${draw(floorBounds,text('Seluruh lantai','Entire floor'))}</details>`:'';
    return `<details class="lt27-journey-map" data-local-floor-map><summary>Denah lantai · ${esc(levelName)}</summary><div class="lt27-journey-current"><p><b>${esc(this.room)}</b> · menghadap ${direction}</p>${mapRouteActive?'<button type="button" data-map-route-cancel>Batalkan rute denah</button>':''}${returnButton}${nearby}${connections}${doorList}${destinationList}<p>▲ Kamu · atas = utara · ■ pintu${ground?' · ● benda ditemukan':' · ≋ tangga · ↕ lift'}</p>${features.length?`<p>${features.slice(0,4).map(f=>esc(f.label)+' ('+Math.round(Math.hypot(f.x-p.x,f.z-p.z))+' m)').join(' · ')}</p>`:'<p>Dekati akses di sekitar ruangan untuk mencatatnya.</p>'}${entireFloor}</div></details>`;
  }
}
export const localFloorMap = new LocalFloorMap();
