import type {HotelEffect,HotelState} from './hotel-case';

export const payrollAreas = {
  warehouse:{minX:340,maxX:361,minZ:548,maxZ:568},
  porch:{minX:361,maxX:370,minZ:554,maxZ:560},
  hall:{minX:370,maxX:391,minZ:546,maxZ:566},
};
export const payrollDoors = [
  {id:'warehouse',x:340,z:557,from:'Meja Pengalihan',to:'Gudang Berita Acara'},
  {id:'porch',x:361,z:557,from:'Gudang Berita Acara',to:'Serambi Kantor Kas'},
  {id:'hall',x:370,z:557,from:'Serambi Kantor Kas',to:'Aula Kas Malam'},
] as const;
export const payrollStations={
  bundle:{x:348,z:552,title:'Periksa jilid bundel K-43'},
  registry:{x:355.5,z:556,title:'Baca laporan absensi di loket gudang'},
  roll:{x:373.7,z:561.5,title:'Putar gulungan mesin hitung'},
  drawer:{x:378,z:553.7,title:'Gunakan laci pelanggan'},
  file:{x:386,z:562,title:'Catat hasil pemeriksaan upah'},
};
export type PayrollStation=keyof typeof payrollStations;
export const warehouseEntry={x:337.4,z:557,yaw:-Math.PI/2};
export const payrollEntry={x:355.5,z:557.6,yaw:0};
export const hallSafe={x:384,z:558,yaw:0};
export const attendanceReport='11.00 · Halaman asli K-43 mencatat Darman hadir. Benang menembus lipatan lembar A dan jumlah 18 jamnya berlanjut ke halaman berikut. Lembar B tanpa nama Darman ditambahkan setelah buku dijilid.';
export const payrollReport='11.15 · Slip U-17 tercatat lunas atas nama Darman. Saldo sebelum dan sesudah slip tetap Rp360.000. Amplop U-17 ditemukan dengan segel utuh di lemari retur. Upah sudah disiapkan dan dikembalikan ke kas tanpa diserahkan.';
export const cashRoll=[
  {slip:'U-16',name:'Mira',side:'Sebelum',balance:400000},
  {slip:'U-16',name:'Mira',side:'Sesudah',balance:360000},
  {slip:'U-17',name:'Darman',side:'Sebelum',balance:360000},
  {slip:'U-17',name:'Darman',side:'Sesudah',balance:360000},
  {slip:'U-18',name:'Anton',side:'Sebelum',balance:360000},
  {slip:'U-18',name:'Anton',side:'Sesudah',balance:330000},
] as const;
export const currency=(n:number)=>'Rp'+n.toLocaleString('id-ID');
export type PayrollAction=PayrollStation|'pageA'|'pageB'|'attendance'|'back'|'forward'|'sample'|'gotoBefore'|'gotoAfter'|'markBefore'|'markAfter'|'copy'|'offer'|'take'|'inspect'|'paid'|'returned';
export type PayrollCommand={kind:'payroll';action:PayrollAction};
export function newPayroll(){
  return {warehouse:false,reference:false,opened:false,page:'',attendance:false,started:false,
    read:false,row:0,sample:false,before:-1,after:-1,copy:false,offered:false,service:0,
    envelope:false,seal:false,reported:false};
}
export type PayrollState=ReturnType<typeof newPayroll>;
export function validPayroll(p:PayrollState){
  if(!p||typeof p!=='object')return false;
  const defaults=newPayroll();
  for(const key of Object.keys(defaults) as (keyof PayrollState)[]){
    if(typeof p[key]!==typeof defaults[key])return false;
  }
  return ['','A','B'].includes(p.page)&&Number.isInteger(p.row)&&p.row>=0&&p.row<cashRoll.length
    && [p.before,p.after].every(n=>Number.isInteger(n)&&n>=-1&&n<cashRoll.length)
    && Number.isFinite(p.service)&&p.service>=0&&p.service<=6
    && (!p.opened||p.warehouse)&&(!p.page||p.opened)&&(!p.attendance||p.page==='A')
    && (!p.started||p.attendance||p.reference)&&(!p.read||p.started)&&(!p.sample||p.read)
    && (!p.copy||p.sample&&p.before===2&&p.after===3)&&(!p.offered||p.copy)
    && (!p.service||p.offered)&&(!p.envelope||p.service===6)&&(!p.seal||p.envelope)&&(!p.reported||p.seal);
}
export const warehouseAvailable=(s:HotelState)=>s.recording.reported||s.payroll.warehouse||s.payroll.reference;
export const cashAvailable=(p:PayrollState)=>p.reference||p.attendance;
export function nextPayroll(p:PayrollState):PayrollStation{
  if(!cashAvailable(p))return p.page==='A'?'registry':'bundle';
  if(!p.started)return 'registry';
  if(!p.copy)return 'roll';
  return p.envelope?'file':'drawer';
}
export function payrollObjective(p:PayrollState){
  if(p.reported)return {title:'Upah yang Tertahan selesai · 11.15',detail:'Buka Tas untuk melihat laporan dan amplop U-17.'};
  const station=nextPayroll(p);
  const tips={bundle:'Di timur meja pengalihan, cari bundel K-43. Bandingkan jahitan dan jumlah jam kedua lembar.',
    registry:'Periksa laporan 11.00 di loket gudang. Papan kas mengarah ke serambi timur.',
    roll:'Lewati serambi beratap dan bandingkan transaksi contoh dengan slip Darman pada gulungan.',
    drawer:p.offered?'Tunggu Kasir mengambil amplop dari lemari, lalu ambil dari laci pelanggan.':'Bawa salinan pita ke sisi pelanggan pada loket kaca.',
    file:p.seal?'Bandingkan segel dengan saldo, lalu sahkan laporan.':'Periksa nomor dan segel amplop di meja laporan.'};
  return {title:payrollStations[station].title,detail:tips[station]};
}
export function actionStation(op:PayrollAction):PayrollStation{
  if(op in payrollStations)return op as PayrollStation;
  if(op==='pageA'||op==='pageB')return 'bundle';
  if(op==='attendance')return 'registry';
  if(op==='offer'||op==='take')return 'drawer';
  if(op==='inspect'||op==='paid'||op==='returned')return 'file';
  return 'roll';
}
export function payrollAction(s:HotelState,op:PayrollAction,player?:{x:number;z:number;y?:number}):HotelEffect{
  const p=s.payroll, station=actionStation(op), t=payrollStations[station];
  const no=(message:string)=>({ok:false,message});
  const ok=(message='')=>({ok:true,message});
  const evidence=(id:string,title:string,note:string)=>({ok:true,message:note,evidence:{id:'payroll_'+id,title,note}});
  if(!player||Math.abs(player.y??0)>.9||Math.hypot(player.x-t.x,player.z-t.z)>2.4)return no('Gunakan alat ini dari lokasinya di dunia.');
  if(station==='drawer'&&player.z<553.3)return no('Gunakan laci dari sisi pelanggan di aula.');
  if(!warehouseAvailable(s))return no('Selesaikan laporan pengalihan K-43 pukul 10.45.');
  if(station==='bundle'){
    p.warehouse=p.opened=true;
    if(!p.started)s.focus='warehouse';
    if(op==='bundle')return ok();
    if(p.attendance)return no('Lembar asli sudah dicatat di loket.');
    p.page=op==='pageA'?'A':'B';
    return ok('Lembar '+p.page+' ditandai. Bawa hasil pemeriksaan ke loket gudang.');
  }
  if(station==='registry'){
    if(op==='attendance'){
      if(p.page!=='A')return no('Lembar pilihan harus memiliki bekas jahitan dan jumlah jam yang berlanjut ke halaman berikut.');
      p.attendance=p.started=true;s.focus='payroll';
      return evidence('attendance','Laporan 11.00 · Halaman Sisipan',attendanceReport);
    }
    if(cashAvailable(p)){p.started=true;s.focus='payroll';}
    return ok();
  }
  if(!cashAvailable(p))return no('Catat laporan absensi di loket gudang dahulu.');
  s.focus='payroll';p.started=true;
  switch(op){
    case 'roll':p.read=true;return ok();
    case 'back':case 'forward':p.row=Math.max(0,Math.min(cashRoll.length-1,p.row+(op==='back'?-1:1)));return ok();
    case 'sample':
      if(p.row!==1)return no('Periksa baris sesudah transaksi contoh U-16.');
      p.sample=true;return ok('U-16 mengurangi kas Rp40.000. Sekarang periksa slip Darman.');
    case 'gotoBefore':case 'gotoAfter':{
      const row=op==='gotoBefore'?p.before:p.after;
      if(row<0)return no('Tandai baris ini lebih dahulu.');
      p.row=row;return ok();
    }
    case 'markBefore':case 'markAfter':
      if(!p.sample||p.copy)return no('Periksa pembayaran contoh lebih dahulu, atau baca salinan yang sudah diambil.');
      if(op==='markBefore')p.before=p.row;else p.after=p.row;
      return ok('Baris ditandai.');
    case 'copy':
      if(!p.sample||p.before!==2||p.after!==3)return no('Periksa nomor slip dan urutan sebelum–sesudah pada kedua tanda.');
      p.copy=true;return evidence('tape','Pita hitung U-17','Slip Darman U-17 tercatat lunas. Saldo sebelum dan sesudah sama, Rp360.000.');
    case 'drawer':case 'file':return ok();
    case 'offer':
      if(!p.copy)return no('Bawa salinan pita dari mesin hitung.');
      if(p.offered)return no('Pita sudah berada di laci.');
      p.offered=true;return ok('Kasir menerima pita. Lihat lewat kaca saat ia mengambil amplop.');
    case 'take':
      if(!p.offered||p.service<6)return no('Kasir belum meletakkan amplop di laci.');
      if(p.envelope)return no('Amplop sudah kamu bawa.');
      p.envelope=true;return evidence('envelope','Amplop dari lemari retur','Amplop dari laci Kasir dibawa ke meja laporan untuk memeriksa segelnya.');
    case 'inspect':
      if(!p.envelope)return no('Ambil amplop di laci pelanggan.');
      p.seal=true;return evidence('seal','Segel lemari retur','U-17 · DARMAN · RETUR KAS. Segel lilin utuh di sepanjang lipatan amplop.');
    case 'paid':return no('Saldo dan segel belum mendukung kesimpulan itu. Baca kembali kedua sumber.');
    case 'returned':
      if(!p.seal||!p.copy)return no('Periksa nomor dan segel amplop serta salinan pita.');
      p.reported=true;return evidence('report','Laporan 11.15 · Upah yang Tertahan',payrollReport);
    default:return no('Tindakan belum tersedia.');
  }
}
