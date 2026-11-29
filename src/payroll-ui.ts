import {transitSlip,transitReceipt,transitReport} from './transit-case';
import {bottleReport} from './bottle-case';
import {piasReport} from './pias-case';
import {signalPhoto,signalFinding} from './signal-case';
import {dockDocs} from './dock-case';
import {screenReport,frameArrow,frameCatch,installCard} from './screen-case';
import {gaugeCard,gaugeRuler,gaugeReport} from './gauge-case';
import {patrolReport} from './patrol-case';
import {firstSlip,secondSlip,inventoryText,keyReport} from './keyroom-case';
import {workshopReport,archiveId} from './workshop-case';
import {queueReport,issueText,tapeText} from './queue-case';
import {imprintNumber,imprintName,receiptText,complaintReport} from './complaint-case';
import {HOTEL_CASES,hotelCaseProgress,type HotelFocus} from './hotel-focus';
import type {HotelState} from './hotel-case';
import {attendanceReport,cashRoll,currency,payrollReport,payrollStations,type PayrollAction,type PayrollStation} from './payroll-case';
import {labelNote,recordingReport} from './recording-case';
import {renovationReport} from './renovation-case';

export type PayrollPanel='payBundle'|'payRegistry'|'payRoll'|'payDrawer'|'payFile';
export const payPanels:Record<PayrollStation,PayrollPanel>={
  bundle:'payBundle',registry:'payRegistry',roll:'payRoll',drawer:'payDrawer',file:'payFile',
};
const button=(op:PayrollAction,label:string,disabled=false)=>'<button type="button" data-payroll="'+op+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
const tapeLine=(i:number)=>{const r=cashRoll[i];return r.slip+' · '+r.name+' · '+r.side+' · '+currency(r.balance);};
const card=(tag:string,body:string)=>'<section class="pay54-card"><small>'+tag+'</small><p>'+body+'</p></section>';
export function payrollPanel(panel:PayrollPanel,state:HotelState,player?:{x:number;z:number}|null){
  const p=state.payroll;
  const station=(Object.keys(payPanels) as PayrollStation[]).find(id=>payPanels[id]===panel)!;
  const pos=payrollStations[station];
  const near=!!player&&Math.hypot(player.x-pos.x,player.z-pos.z)<=2.4&&(station!=='drawer'||player.z>=553.3);
  let content='',buttons='';
  switch(panel){
    case 'payBundle':
      content=card('K-43 · LEMBAR A / HAL. 12','Darman hadir · jumlah 18 jam. Lubang benang berpasangan pada lipatan.')+
        card('LEMBAR B / HAL. 12','Nama Darman kosong · jumlah 12 jam. Sisi dalam rata, dengan garis lem.')+
        card('HAL. 13 · JUMLAH PINDAHAN','Dibawa dari lembar sebelumnya · 18 jam.');
      if(p.page)content+='<p>Lembar ditandai · '+p.page+'</p>';
      if(near&&!p.attendance)buttons=button('pageA','Tandai lembar A')+button('pageB','Tandai lembar B');
      break;
    case 'payRegistry':
      if(p.attendance||p.reference){
        content=card('LAPORAN ABSENSI · 11.00',attendanceReport)+'<p>Di sebelah timur loket, lewati serambi beratap menuju Kantor Kas Malam.</p>';
      }else{
        content='<p>Periksa bundel K-43 di meja penjilidan, lalu bawa pilihan lembar dengan jahitan asli ke sini.</p>';
        if(near&&p.page)buttons=button('attendance','Sahkan lembar '+p.page+' · Laporan 11.00');
      }
      break;
    case 'payRoll':
      content=card('DAFTAR UPAH MALAM','U-16 · Mira · Rp40.000 · Lunas<br>U-17 · Darman · Rp30.000 · Lunas<br>U-18 · Anton · Rp30.000 · Lunas')+
        card('GULUNGAN KAS · '+(p.row+1)+' / '+cashRoll.length,tapeLine(p.row));
      if(p.copy)content+=card('SALINAN PITA',tapeLine(2)+'<br>'+tapeLine(3));
      if(near){
        buttons=button('back','◀ Mundur',p.row===0)+button('forward','Maju ▶',p.row===cashRoll.length-1);
        if(p.before>=0||p.after>=0){
          content+='<div class="hotel-buttons" aria-label="Kembali ke baris bertanda">'+
            button('gotoBefore','Sebelum · '+(p.before<0?'kosong':tapeLine(p.before)),p.before<0)+
            button('gotoAfter','Sesudah · '+(p.after<0?'kosong':tapeLine(p.after)),p.after<0)+'</div>';
        }
        if(!p.sample){content+='<p>Mulai dengan baris sebelum dan sesudah U-16. Berapa kas yang keluar?</p>';buttons+=button('sample','Periksa pembayaran contoh');}
        else if(!p.copy){

          buttons+=button('markBefore','Tandai sebagai sebelum')+button('markAfter','Tandai sebagai sesudah')+button('copy','Ambil salinan kedua baris');
        }
      }
      break;
    case 'payDrawer':
      content=card('LOKET PELANGGAN',p.envelope?'Amplop sudah diambil. Periksa segel di meja laporan.':p.offered?(p.service===6?'Satu amplop menunggu di laci.':'Kasir sedang menuju lemari retur. Kembali berjalan untuk mengamati dari aula.'):'Cukup masukkan salinan pita ke laci. Tunggu dari sisi pelanggan.');
      if(near&&!p.envelope)buttons=p.offered?button('take','Ambil amplop',p.service<6):button('offer','Serahkan salinan pita',!p.copy);
      break;
    case 'payFile':
      if(p.copy)content=card('PITA MESIN HITUNG',tapeLine(2)+'<br>'+tapeLine(3));
      if(p.envelope)content+=card('AMPLOP RETUR',p.seal?'U-17 · DARMAN · RETUR KAS. Segel lilin masih menyambung di sepanjang lipatan.':'Amplop masih tertutup. Periksa lipatan dan nomor slip.');
      if(p.reported)content+=card('LAPORAN KAS · 11.15',payrollReport);
      else if(near&&p.envelope)buttons=p.seal?button('paid','Upah sudah diambil')+button('returned','Upah kembali ke kas · Catat 11.15'):button('inspect','Periksa segel dan nomor slip');
      if(!content)content='<p>Meja laporan menunggu bukti dari mesin hitung dan lemari retur.</p>';
  }
  return {title:pos.title,content,buttons};
}

export function chronology(s:HotelState){
  const rows:string[]=[];
  const item=(time:string,fact:string,panel:string,source:string,reference=false)=>rows.push(
    '<li><b>'+time+'</b> · <small>'+(reference?'Rujukan awal':'Ditemukan di shift ini')+'</small><p>'+fact+
    '</p><button type="button" data-chronology-source="'+panel+'" data-hotel-panel="'+panel+'">'+source+'</button></li>');
  const oldReports:Partial<Record<HotelFocus,string>>={
    guest:'checkout',echo:'echoReport',shutter:'shutterReport',water:'waterReport',mail:'mailReport',rope:'ropeReport',
    brake:'brakeReport',shade:'shadeReport',turn:'turnReport',clock:'clockReport',magnet:'magnetReport',
    trail:'trailReport',witness:'witnessReport',meal:'mealReport',collar:'collarReport',loft:'loftReport',
    shred:'shredReport',print:'printReport',bureau:'bureauDesk',film:'filmDesk',
  };
  const prior=HOTEL_CASES.flatMap(c=>{
    const time=hotelCaseProgress(s,c.id).match(/^Selesai · (\d{2}\.\d{2})$/)?.[1],panel=oldReports[c.id];
    return time&&panel?[{time,panel,title:c.title}]:[];
  }).sort((a,b)=>a.time.localeCompare(b.time));
  for(const r of prior.filter(r=>r.time<'10.08'))item('Laporan '+r.time,r.title,r.panel,'Buka sumber');
  if(s.recording.label)item('Kejadian 10.08',labelNote,'recordingClips','Buka rekaman');
  for(const r of prior.filter(r=>r.time>='10.08'))item('Laporan '+r.time,r.title,r.panel,'Buka sumber');
  if(s.renovation.reported)item('Laporan 10.30',renovationReport,'renovationDesk','Buka buku ruang simpan');
  else if(s.recording.listed)item('Laporan 10.30',renovationReport,'recordingManifest','Buka rujukan S-4',true);
  if(s.recording.reported)item('Laporan 10.45',recordingReport,'recordingDesk','Buka slip pengalihan');
  if(s.payroll.attendance||s.payroll.reference)item('Laporan 11.00',attendanceReport,'payRegistry','Buka laporan absensi',!s.payroll.attendance);
  if(s.payroll.reported)item('Laporan 11.15',payrollReport,'payFile','Buka laporan kas');
  else if(s.complaint.reference)item('Laporan 11.15',payrollReport,'claimReference','Buka rujukan kas',true);
  if(s.complaint.reported)item('Laporan 11.30',complaintReport,'claimDesk','Buka laporan pengaduan');
  else if(s.queue.reference)item('Laporan 11.30',complaintReport,'queueReference','Buka rujukan pengaduan',true);
  if(s.queue.reported)item('Laporan 11.45',queueReport,'queueDesk','Buka laporan pemanggilan');
  else if(s.workshop.reference)item('Laporan 11.45',queueReport,'workshopReference','Baca laporan pemanggilan',true);
  if(s.queue.reported||s.workshop.reference)item('Pita arsip · Gulungan C',archiveId,'workshopArchive','Baca label dan takik arsip',!s.queue.archived);
  if(s.workshop.sample)item('Dugaan · pita latihan','Lubang, utuh, lubang','workshopLamp','Lihat hasil di bawah lampu');
  if(s.workshop.card)item('Kartu pencatat',archiveId,'workshopCard','Baca lima baris injakan');
  if(s.workshop.reported)item('Laporan 12.00',workshopReport,'workshopDesk','Baca hasil penyandingan');
  else if(s.keyroom.reference)item('Laporan 12.00',workshopReport,'keyReference','Buka laporan bengkel',true);
  if(s.keyroom.first)item('Carik pengembalian I',firstSlip,'keyFirst','Baca carik pertama');
  if(s.keyroom.second)item('Carik pengembalian II',secondSlip,'keySecond','Baca carik kedua');
  if(s.keyroom.inventory)item('Inventaris PP-04',inventoryText,'keyInventory','Buka buku inventaris');
  if(s.keyroom.solved)item('Papan replika','Susunan setelah carik pertama','keyBoard','Buka rekonstruksi');
  if(s.keyroom.reported)item('Laporan 12.15',keyReport,'keyDesk','Baca laporan akses bengkel');
  else if(s.patrol.reference)item('Laporan 12.15',keyReport,'patrolReference','Buka laporan pengembalian',true);
  if(s.patrol.discs.length)item('Latihan ronda','Urutan cap di lapangan','patrolDiscs','Baca cakram latihan');
  if(s.patrol.archive)item('Arsip jam R-03','Cakram shift malam Darman','patrolArchive','Buka amplop arsip');
  if(s.patrol.reported)item('Laporan 12.30',patrolReport,'patrolDesk','Baca laporan ronda');
  else if(s.gauge.reference)item('Laporan 12.30',patrolReport,'gaugeReference','Baca laporan ronda',true);
  if(s.gauge.card)item('Kartu inspeksi PB-02',gaugeCard,'gaugeCard','Baca kartu');
  if(s.gauge.ruler)item('Mistar Pintu Bawah',gaugeRuler,'gaugeRuler','Periksa pengamatan');
  if(s.gauge.reported)item('Laporan 12.45',gaugeReport,'gaugeDesk','Baca laporan Pintu Bawah');
  else if(s.screen.reference)item('Laporan 12.45',gaugeReport,'screenReference','Baca laporan Pintu Bawah',true);
  else if(s.dock.reference)item('Laporan 12.45',gaugeReport,'dockHeightReport','Baca laporan Pintu Bawah',true);
  if(s.screen.straight||s.screen.cross)item('Percobaan talang T-01','Dua kantong talang latihan','screenSamples','Periksa tangkapan');
  if(s.screen.rim)item('Orientasi bingkai S-02',frameArrow,'screenRim','Baca panah');
  if(s.screen.seam)item('Kantong asli S-02',frameCatch,'screenSeam','Baca jahitan');
  if(s.screen.card)item('Kartu pemasangan S-02',installCard,'screenCard','Baca kartu');
  if(s.screen.reported)item('Laporan 13.00',screenReport,'screenDesk','Baca laporan galeri');
  else if(s.dock.reference)item('Laporan 13.00',screenReport,'dockReference','Baca laporan galeri',true);
  for(const [key,panel,title] of [['hull','dockHull','Haluan P-03'],['post','dockPost','Bantalan tiang timur'],['log','dockLog','Buku jaga'],['photo','dockPhoto','Foto 23.23']] as const)if(s.dock[key])item(title,dockDocs[key],panel,'Baca sumber');
  if(s.dock.reported)item('Laporan 13.15',dockDocs.report,'dockDesk','Baca laporan dermaga');
  else if(s.pias.reference)item('Laporan 13.15',dockDocs.report,'piasReference','Baca laporan dermaga',true);
  if(s.pias.moving.length||s.pias.stopped.length)item('Contoh drum latihan','Tusukan pada lembar latihan','piasSamples','Bandingkan contoh');
  if(s.pias.inspected.length)item('Lembar asli 23.21–23.24','Pias pencatat air shift malam','piasArchive','Periksa lembar asli');
  if(s.pias.reported)item('Laporan 13.30',piasReport,'piasReport','Baca laporan Rumah Pias');
  else if(s.bottle.reference)item('Laporan 13.30',piasReport,'bottleReference','Baca laporan Rumah Pias',true);
  if(s.bottle.tag)item('Botol B-04','Label logam dan pelat leher asli','bottleOriginal','Periksa botol');
  if(s.bottle.book)item('Buku serah terima','Tiga penyegelan shift malam','bottleBook','Baca buku');
  if(s.bottle.upper||s.bottle.lower)item('Cetakan sumur','Pelat botol latihan','bottleSamples','Lihat cetakan');
  if(s.bottle.reported)item('Laporan 13.45',bottleReport,'bottleReport','Baca laporan sumur');
  else if(s.transit.reference)item('Laporan 13.45',bottleReport,'transitReference','Baca laporan sumur',true);
  if(s.transit.slip)item('Slip B-04/T17',transitSlip,'transitSlip','Periksa slip');
  if(s.transit.read.includes('2E'))item('Tanda terima T17',transitReceipt,'transitReceipt','Periksa tanda terima');
  if(s.transit.reported)item('Laporan 14.00',transitReport,'transitReport','Baca laporan transit');
  if(s.dock.signal.photo)item('Foto perawatan 23.22',signalPhoto,'dockSignalPrint','Lihat foto kap');
  if(s.dock.signal.filed)item('Lampiran 13.15',signalFinding,'dockSignalBook','Baca lampiran garis pandang');
  if(s.queue.book)item('Karcis arsip · shift Darman',issueText,'queueBook','Buka buku penerbitan');
  if(s.queue.archived)item('Panggilan · shift Darman',tapeText,'queueBoard','Buka salinan pita panggil');
  if(s.payroll.copy)item('Shift Darman · jam transaksi belum diketahui','Pita U-17 memperlihatkan saldo sebelum dan sesudah.','payRoll','Buka pita');
  if(s.complaint.number||s.complaint.name)item('Lembar alas · jam belum diketahui',[s.complaint.number&&imprintNumber,s.complaint.name&&imprintName].filter(Boolean).join(' / '),'claimPad','Buka lembar alas');
  if(s.complaint.receipt)item('Tanda terima · jam belum diketahui',receiptText,'claimTray','Buka sobekan arsip');
  return '<details data-pay-chronology><summary>Kronologi bukti</summary>'+(rows.length?'<ol>'+rows.join('')+'</ol>':'<p>Kejadian dan laporan muncul setelah buktinya ditemukan.</p>')+'</details>';
}
