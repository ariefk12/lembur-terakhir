import type { HotelState } from './hotel-case';

export const HOTEL_FOCUS = ['auto', 'guest', 'mirror', 'vent', 'platform', 'echo', 'shutter', 'water', 'mail', 'rope', 'brake', 'shade', 'turn', 'clock', 'magnet', 'trail', 'witness', 'meal', 'collar', 'loft', 'shred', 'print', 'bureau', 'film', 'renovation', 'recording', 'warehouse', 'payroll', 'complaint', 'queue', 'workshop', 'keyroom', 'patrol', 'gauge', 'screen', 'dock', 'pias', 'bottle', 'transit'] as const;
export type HotelFocus = typeof HOTEL_FOCUS[number];
export const HOTEL_CASES: { id: Exclude<HotelFocus, 'auto'>; title: string }[] = [
  { id: 'guest', title: 'Tamu Kamar 307' }, { id: 'mirror', title: 'Penjaga Cermin' },
  { id: 'vent', title: 'Lorong yang Bernapas' }, { id: 'platform', title: 'Penumpang Tanpa Berat' },
  { id: 'echo', title: 'Ruang Gema' }, { id: 'shutter', title: 'Pintu Setengah' },
  { id: 'water', title: 'Genangan Terakhir' },
  { id: 'mail', title: 'Alamat yang Hilang' },
  { id: 'rope', title: 'Ujung Tali' },
  { id: 'brake', title: 'Rem Terakhir' },
  { id: 'shade', title: 'Bayangan Kedua' },
  {id:'transit',title:'Lorong yang Bergeser'},
  {id:'bottle',title:'Botol yang Naik Sendiri'},
  {id:'pias',title:'Tiga Menit Tanpa Tinta'},
  {id:'dock',title:'Ketukan di Bawah Dermaga'},
  {id:'screen',title:'Daun yang Kembali ke Hulu'},
  {id:'gauge',title:'Garis Air di Pintu Bawah'},
  {id:'patrol',title:'Cap di Gardu Kosong'},
  {id:'keyroom',title:'Kunci yang Pulang Dua Kali'},
  {id:'workshop',title:'Satu Takik Tanpa Bunyi'},
  {id:'queue',title:'Nomor yang Dilewati'},
  {id:'complaint',title:'Tembusan yang Tertinggal'},
  {id:'warehouse',title:'Halaman Sisipan'}, {id:'payroll',title:'Upah yang Tertahan'},
  { id:'recording', title:'Sudut yang Hilang' },
  { id:'renovation', title:'Dinding yang Tidak Tercatat' },
  { id:'film', title:'Bingkai yang Kosong' },
  { id:'bureau', title:'Tabung Tanpa Pengirim' },
  { id: 'print', title: 'Cetakan yang Terbalik' },
  { id: 'shred', title: 'Sobekan yang Kembali' },
  { id: 'loft', title: 'Langkah di Atas' },
  { id: 'collar', title: 'Nama di Kerah' },
  { id: 'meal', title: 'Bekal Meja Empat' },
  { id: 'witness', title: 'Saksi yang Disela' },
  { id: 'trail', title: 'Jejak yang Menunggu' },
  { id: 'magnet', title: 'Kutub Berlawanan' },
  { id: 'clock', title: 'Detik yang Tertinggal' },
  { id: 'turn', title: 'Putaran Terakhir' },
];
export function hotelFocus(state: HotelState): Exclude<HotelFocus, 'auto'> {
  if (state.focus !== 'auto') return state.focus;
  if(state.transit.entered||state.bottle.reported)return 'transit';
  if(state.bottle.reference||state.bottle.entered||state.pias.reported)return 'bottle';
  if(state.pias.reference||state.pias.entered)return 'pias';
  if(state.dock.reference||state.dock.entered||state.screen.reported)return 'dock';
  if(state.screen.reference||state.screen.entered||state.gauge.reported)return 'screen';
  if(state.gauge.reference||state.gauge.entered||state.patrol.reported)return 'gauge';
  if(state.patrol.reference||state.patrol.entered||state.keyroom.reported)return 'patrol';
  if(state.keyroom.reference||state.keyroom.entered||state.workshop.reported)return 'keyroom';
  if(state.workshop.reference||state.workshop.entered||state.queue.reported)return 'workshop';
  if(state.queue.ticket||state.queue.reference)return 'queue';
  if(state.complaint.started||state.complaint.reference)return 'complaint';
  if(state.payroll.started||state.payroll.reference)return 'payroll';
  if(state.payroll.warehouse)return 'warehouse';
  if(state.recording.started)return 'recording';
  if(state.renovation.started)return 'renovation';
  if(state.film.started)return 'film';
  if(state.bureau.started)return 'bureau';
  if(state.print.started)return 'print';
  if(state.shred.started)return 'shred';
  if (state.loft.started) return 'loft';
  if (state.collar.started) return 'collar';
  if (state.meal.started) return 'meal';
  if (state.witness.started) return 'witness';
  if (state.trail.started) return 'trail';
  if (state.magnet.started) return 'magnet';
  if (state.clock.started) return 'clock';
  if (state.turn.started) return 'turn';
  if (state.shade.started) return 'shade';
  if (state.brake.started) return 'brake';
  if (state.rope.started) return 'rope';
  if (state.mail.started) return 'mail';
  if (state.water.started) return 'water';
  if (state.shutter.started) return 'shutter';
  if (state.echo.started) return 'echo';
  if (state.platform.started) return 'platform';
  if (state.vent.visited.fan || state.service.roofLatch) return 'vent';
  if (state.finished || state.service.witness) return 'mirror';
  return 'guest';
}
export function hotelCaseTitle(state: HotelState): string {
  return HOTEL_CASES.find(item => item.id === hotelFocus(state))!.title;
}
export function hotelCaseProgress(state: HotelState, id: HotelFocus): string {
  switch (id) {
    case 'guest': return state.finished ? 'Selesai · 05.10' : state.ledger ? 'Sedang diselidiki' : 'Belum dimulai';
    case 'mirror': return state.service.roofLatch ? 'Selesai · 05.12' : state.service.witness ? 'Sedang diselidiki' : 'Belum dimulai';
    case 'vent': return state.vent.restored ? 'Selesai · lobi menyala' : state.vent.visited.fan ? 'Sedang diselidiki' : 'Belum dimulai';
    case 'platform': return state.platform.phase === 'done' ? 'Selesai · 05.30' : state.platform.started ? 'Sedang diselidiki' : 'Belum dimulai';
    case 'echo': return state.echo.broadcastClock === 7.2 ? 'Selesai · 05.45' : state.echo.started ? 'Sedang diselidiki' : 'Belum dimulai';
    case 'transit':return state.transit.reported?'Selesai · 14.00':state.transit.entered?'Sedang diselidiki':state.bottle.reported?'Pintu transit terbuka':'Baca laporan 13.45 dahulu';
    case 'bottle':return state.bottle.reported?'Selesai · 13.45':state.bottle.entered?'Sedang diselidiki':state.bottle.reference||state.pias.reported?'Tangga sumur tersedia':'Baca laporan 13.30 dahulu';
    case 'pias':return state.pias.reported?'Selesai · 13.30':state.pias.entered?'Sedang diselidiki':state.pias.reference||state.dock.reported?'Titian servis tersedia':'Baca laporan 13.15 dahulu';
    case 'dock':return state.dock.signal.filed?'Selesai · 13.15 dan lampiran':state.dock.reported?'Selesai · 13.15 · Pos Sinyal tersedia':state.dock.entered?'Sedang diselidiki':state.dock.reference||state.screen.reported?'Tangga tersedia':'Baca laporan 13.00 dahulu';
    case 'screen':return state.screen.reported?'Selesai · 13.00':state.screen.entered?'Sedang diselidiki':state.screen.reference||state.gauge.reported?'Pintu tersedia':'Baca laporan 12.45 dahulu';
    case 'gauge':return state.gauge.reported?'Selesai · 12.45':state.gauge.entered?'Sedang diselidiki':state.gauge.reference||state.patrol.reported?'Pagar tersedia':'Baca laporan 12.30 dahulu';
    case 'patrol':return state.patrol.reported?'Selesai · 12.30':state.patrol.entered?'Sedang diselidiki':state.patrol.reference||state.keyroom.reported?'Halaman terbuka':'Baca laporan 12.15 dahulu';
    case 'keyroom':return state.keyroom.reported?'Selesai · 12.15':state.keyroom.entered?'Sedang diselidiki':state.keyroom.reference||state.workshop.reported?'Loket tersedia':'Baca laporan bengkel 12.00 dahulu';
    case 'workshop':return state.workshop.reported?'Selesai · 12.00':state.workshop.entered?'Sedang diselidiki':state.workshop.reference||state.queue.reported?'Jembatan terbuka':'Baca laporan 11.45 dahulu';
    case 'queue':return state.queue.reported?'Selesai · 11.45':state.queue.ticket?'Sedang diselidiki':state.queue.reference||state.complaint.reported?'Galeri terbuka':'Baca laporan pengaduan 11.30 dahulu';
    case 'complaint':return state.complaint.reported?'Selesai · 11.30':state.complaint.started?'Sedang diselidiki':state.complaint.reference||state.payroll.reported?'Biro terbuka':'Baca laporan kas 11.15 dahulu';
    case 'warehouse':return state.payroll.attendance?'Selesai · 11.00':state.payroll.warehouse||state.recording.reported?'Bundel tersedia':'Baca laporan 10.45 dahulu';
    case 'payroll':return state.payroll.reported?'Selesai · 11.15':state.payroll.started?'Sedang diselidiki':state.payroll.reference||state.payroll.attendance?'Loket kas tersedia':'Baca laporan 11.00 dahulu';
    case 'recording': return state.recording.reported?'Selesai · 10.45':state.recording.listed?'Sedang diselidiki':state.recording.started||state.renovation.reported?'Daftar kamera tersedia':'Baca laporan 10.30 dahulu';
    case 'renovation': return state.renovation.reported?'Selesai · 10.30':state.renovation.note?'Sedang diselidiki':state.renovation.started||state.film.reported?'Catatan Ratri tersedia':'Baca laporan 10.15 dahulu';
    case 'film': return state.film.reported?'Selesai · 10.15':state.film.indexed?'Sedang diselidiki':state.film.started||state.bureau.reported?'Pintu mikrofilm terbuka':'Baca laporan 10.00 dahulu';
    case 'bureau': return state.bureau.reported?'Selesai · 10.00':state.bureau.started?'Sedang diselidiki':state.print.reportRead?'Pintu biro terbuka':'Baca laporan 09.45 dahulu';
    case 'print': return state.print.reportRead?'Selesai · 09.45':state.print.started?'Sedang diselidiki':state.shred.recorded?state.shred.reportRead?'Rujukan surat siap':'Baca laporan09.30 dahulu':'Catat surat asli dahulu';
    case 'shred': return state.shred.reportRead?'Selesai · 09.30':state.shred.started?'Sedang diselidiki':state.loft.recorded?state.loft.reportRead?'Rujukan loteng siap':'Baca laporan09.15 dahulu':'Catat arsip loteng dahulu';
    case 'loft': return state.loft.reportRead ? 'Selesai · 09.15' : state.loft.started ? 'Sedang diselidiki' : state.collar.recorded ? state.collar.reportRead ? 'Rujukan seragam siap' : 'Baca laporan 09.00 dahulu' : 'Catat bukti seragam dahulu';
    case 'collar': return state.collar.reportRead ? 'Selesai · 09.00' : state.collar.started ? 'Sedang diselidiki' : state.meal.recorded ? state.meal.reportRead ? 'Rujukan kantin siap' : 'Baca laporan 08.45 dahulu' : 'Catat pemilik bekal dahulu';
    case 'meal': return state.meal.reportRead ? 'Selesai · 08.45' : state.meal.started ? 'Sedang diselidiki' : state.witness.recorded ? 'Rujukan kesaksian siap' : 'Catat pernyataan saksi dahulu';
    case 'witness': return state.witness.reportRead ? 'Selesai · 08.30' : state.witness.started ? 'Sedang diselidiki' : state.trail.recorded ? 'Catatan petugas siap' : 'Tutup pengembalian petugas dahulu';
    case 'trail': return state.trail.reportRead ? 'Selesai · 08.15' : state.trail.started ? 'Sedang diselidiki' : state.magnet.recorded ? 'Lembar dinamo siap' : 'Tutup pencatatan dinamo dahulu';
    case 'magnet': return state.magnet.reportRead ? 'Selesai · 08.00' : state.magnet.started ? 'Sedang diselidiki' : state.clock.recorded ? 'Lembar pencatatan siap' : 'Tutup pencatatan Rumah Jam dahulu';
    case 'clock': return state.clock.reportRead ? 'Selesai · 07.45' : state.clock.started ? 'Sedang diselidiki' : state.turn.recorded ? 'Salinan serah terima siap' : 'Tutup pencatatan paviliun dahulu';
    case 'turn': return state.turn.reportRead ? 'Selesai · 07.30' : state.turn.started ? 'Sedang diselidiki' : state.shade.recorded ? 'Salinan serah terima siap' : 'Tutup pencatatan penjemputan dahulu';
    case 'shade': return state.shade.reportRead ? 'Selesai · 07.15' : state.shade.started ? 'Sedang diselidiki' : state.brake.recorded ? 'Kartu keluar siap' : 'Catat kartu keluar dahulu';
    case 'brake': return state.brake.reportRead ? 'Selesai · 07.00' : state.brake.started ? 'Sedang diselidiki' : state.rope.copyTaken ? 'Salinan Seno siap' : 'Ambil salinan porter dahulu';
    case 'rope': return state.rope.reportRead ? 'Selesai · 06.45' : state.rope.started ? 'Sedang diselidiki' : state.mail.receiptTaken ? 'Tanda terima siap' : 'Ambil tanda terima dahulu';
    case 'mail': return state.mail.reportRead ? 'Selesai · 06.30' : state.mail.started ? 'Sedang diselidiki' : state.water.letterReceived ? 'Surat siap diantar' : 'Terima surat kurir dahulu';
    case 'water': return state.water.reportRead ? 'Selesai · 06.15' : state.water.started ? 'Sedang diselidiki' : 'Belum dimulai';
    case 'shutter': return state.shutter.reportRead ? 'Selesai · 06.00' : state.shutter.started ? 'Sedang diselidiki' : 'Belum dimulai';
    default: return 'Ikuti perjalanan';
  }
}
