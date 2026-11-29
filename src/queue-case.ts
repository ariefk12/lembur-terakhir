import type {HotelState, HotelEffect} from './hotel-case';

export const queueAreas = {
  gallery: {minX:377, maxX:391, minZ:585, maxZ:605},
  booth: {minX:370, maxX:377, minZ:585, maxZ:605},
};
export const queueEntry = {x:382.55,z:582.65,yaw:0};
export const queueStations = {
  ticket:{x:382.55,z:580.9,title:'Ambil karcis kunjungan'},
  door:{x:383.6,z:584.82,title:'Buka pintu Galeri Antrean'},
  book:{x:387.8,z:593.9,title:'Baca buku penerbitan karcis'},
  clip:{x:379.4,z:599.35,title:'Letakkan karcis di penjepit'},
  board:{x:373.5,z:599.7,title:'Putar pembaca pita panggilan'},
  desk:{x:373.5,z:590.4,title:'Catat laporan pemanggilan'},
  latch:{x:372.25,z:585.8,title:'Buka grendel kembali ke biro'},
};
export const queueDoors = {entrance:{x:383.6,z:585,label:'Biro Pengaduan ↔ Galeri Antrean'},shortcut:{x:372.25,z:585,label:'Biro Pengaduan ↔ Bilik Mesin Panggil'}};
export const calls = ['C-22','C-23',null,'C-25','C-26'] as const;
export const issueText='Shift malam Darman · Perkara P-08 · Karcis antrean C-24.';
export const tapeText='Pita asli shift malam Darman · C-23, satu takik utuh tanpa lubang cetak, lalu C-25.';
export const queueReport='11.45 · Buku penerbitan memasangkan P-08 dengan C-24. Pada pita shift yang sama, papan berpindah dari C-23 ke C-25 melewati takik kosong. Giliran Darman terlewati saat pemanggilan. Penyebabnya belum diketahui.';
export const serviceSeconds=2.5;
export function newQueue(){
  return {reference:false,ticket:false,entered:false,book:false,blocked:false,offered:false,service:0,
    keeperZ:591,forward:true,mounted:false,index:0,blank:false,before:-1,after:-1,archived:false,shortcut:false,reported:false};
}
export type QueueState=ReturnType<typeof newQueue>;
export type QueueStation=keyof typeof queueStations;
export type QueueAction=QueueStation|'mount'|'prev'|'next'|'inspect'|'before'|'after'|'archive'|'abandoned'|'skipped';
export type QueueCommand={kind:'queue';action:QueueAction};
export const queueAvailable=(s:HotelState)=>s.queue.reference||s.complaint.reported;
export const ropeOpen=(q:QueueState)=>q.service===serviceSeconds;
const bracketed=(q:QueueState)=>q.blank&&q.before===1&&q.after===3;
export function validQueue(q:QueueState){
  if(!q||typeof q!=='object')return false;
  const bools=['reference','ticket','entered','book','blocked','offered','forward','mounted','blank','archived','shortcut','reported'] as const;
  return bools.every(k=>typeof q[k]==='boolean')
    && [q.index,q.before,q.after].every((v,i)=>Number.isInteger(v)&&v>=(i===0?0:-1)&&v<calls.length)
    && Number.isFinite(q.service)&&q.service>=0&&q.service<=serviceSeconds&&Number.isFinite(q.keeperZ)&&q.keeperZ>=590&&q.keeperZ<=600
    &&(!q.entered||q.ticket)&&(!(q.book||q.offered||q.blocked)||q.entered)&&(!q.service||q.offered)
    &&(!(q.mounted||q.shortcut)||ropeOpen(q))&&(!(q.blank||q.index||q.before>=0||q.after>=0)||q.mounted)
    &&(!q.archived||bracketed(q))&&(!q.reported||q.archived&&q.book);
}
export function queueStation(op:QueueAction):QueueStation{
  if(op in queueStations)return op as QueueStation;
  return op==='skipped'||op==='abandoned'?'desk':'board';
}
export function nextQueue(q:QueueState):QueueStation{
  if(!q.ticket)return 'ticket';
  if(!q.entered)return 'door';
  if(!q.book)return 'book';
  if(!ropeOpen(q))return 'clip';
  return q.archived?'desk':'board';
}
export function queueObjective(q:QueueState){
  if(q.reported)return {title:'Nomor yang Dilewati selesai · 11.45',detail:'Buka laporan pemanggilan dan sumbernya dari Tas.'};
  const station=nextQueue(q);
  const hints:Record<QueueStation,string>={ticket:'Dari meja pengaduan, cari dispenser di sebelah kursi tunggu.',door:'Gunakan karcis kunjungan di pintu sebelah dispenser.',
    book:'Ikuti lorong kursi ke loket kaca. Cari baris perkara P-08 di buku penerbitan.',
    clip:q.offered?'Perhatikan tangan Penjaga Giliran sampai tali terbuka.':'Ikuti antrean sampai penjepit karcis. Penjaga menunggu giliranmu.',
    board:'Di bilik belakang tali, pasang pita dan periksa urutan takiknya.',desk:'Bandingkan catatan penerbitan dan pita arsip shift itu.',latch:'Geser grendel dari sisi bilik.'};
  return {title:queueStations[station].title,detail:hints[station]};
}
export function advanceKeeper(q:QueueState,dt:number,cutting:boolean){
  if(!q.entered||!Number.isFinite(dt)||dt<=0||ropeOpen(q))return;
  if(cutting&&!q.offered)q.blocked=true;
  const target=q.offered?599.35:cutting?596.5:q.forward?600:590;
  const distance=target-q.keeperZ;
  const speed=q.offered||cutting?3.25:1.25;
  const travel=Math.min(dt,Math.abs(distance)/speed);
  q.keeperZ=Math.abs(distance)<=dt*speed?target:q.keeperZ+Math.sign(distance)*travel*speed;
  if(q.keeperZ!==target)return;
  if(q.offered)q.service=Math.min(serviceSeconds,q.service+dt-travel);
  else if(!cutting)q.forward=!q.forward;
}
export function queueAction(s:HotelState,op:QueueAction,p?:{x:number;z:number;y?:number}):HotelEffect{
  const q=s.queue, station=queueStation(op),point=queueStations[station];
  const fail=(message:string)=>({ok:false,message});
  const ok=(message='')=>({ok:true,message});
  const found=(id:string,title:string,note:string)=>({ok:true,message:note,evidence:{id:'queue56_'+id,title,note}});
  if(!queueAvailable(s))return fail('Periksa laporan pengaduan 11.30 dahulu.');
  if(!p||Math.abs(p.y??0)>.85||Math.hypot(p.x-point.x,p.z-point.z)>2.4)return fail('Dekati '+point.title.toLowerCase()+'.');
  if(station!=='ticket'&&station!=='door'&&!q.entered)return fail('Masuk melalui pintu Galeri Antrean dahulu.');
  if(station==='latch'&&p.z<585.3)return fail('Grendel hanya terjangkau dari dalam bilik.');
  if((station==='board'||station==='desk'||station==='latch')&&!ropeOpen(q))return fail('Tunggu Penjaga Giliran membuka tali.');
  s.focus='queue';
  switch(op){
    case 'ticket':
      if(q.ticket)return ok('Karcis kunjungan K-01 sudah di tanganmu.');
      q.ticket=true;return found('ticket','Karcis kunjungan K-01','Berlaku untuk kunjunganmu ke galeri hari ini.');
    case 'door':
      if(!q.ticket)return fail('Ambil satu karcis kunjungan dari dispenser.');
      q.entered=true;return ok('Pintu terbuka. Ikuti lorong kursi ke loket kaca.');
    case 'book':
      if(q.book)return ok();
      q.book=true;return found('book','Buku penerbitan · P-08',issueText);
    case 'clip':
      if(q.offered)return ok(ropeOpen(q)?'Karcis telah dilubangi. Tali terbuka.':'Penjaga sedang menuju penjepit.');
      q.offered=true;return ok('Karcis masuk penjepit. Penjaga berjalan mendekat.');
    case 'board':case 'desk':return ok();
    case 'mount':q.mounted=true;return ok();
    case 'prev':case 'next':case 'before':case 'after':case 'inspect':case 'archive':
      if(!q.mounted)return fail('Pasang pita arsip pada pembaca dahulu.');
      if(op==='prev'||op==='next'){q.index=Math.max(0,Math.min(calls.length-1,q.index+(op==='next'?1:-1)));return ok();}
      if(op==='inspect'){
        if(calls[q.index]!==null)return ok('Lubang cetak terlihat di takik ini.');
        q.blank=true;return ok('Takik kosong ditandai. Kedua tepi pita masih utuh.');
      }
      if(op==='archive'){
        if(!bracketed(q))return fail('Periksa takik kosong dan tandai angka tepat sebelum dan sesudahnya.');
        if(q.archived)return ok();
        q.archived=true;return found('tape','Urutan pita panggilan',tapeText);
      }
      if(q.archived)return ok();
      if(!calls[q.index])return fail('Pilih takik yang memuat angka.');
      q[op]=q.index;return ok();
    case 'latch':q.shortcut=true;return ok('Grendel terbuka. Biro Pengaduan berada di seberang pintu.');
    case 'abandoned':case 'skipped':
      if(!q.book||!q.archived)return fail('Baca buku penerbitan dan periksa pita arsip terlebih dahulu.');
      if(op==='abandoned')return fail('Kedua sumber mencatat penerbitan dan urutan panggil. Kepergian pemohon belum terbukti.');
      if(q.reported)return ok();
      q.reported=true;return found('report','Laporan 11.45 · Nomor yang Dilewati',queueReport);
  }
}
