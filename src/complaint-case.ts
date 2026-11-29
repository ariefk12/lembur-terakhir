import type {HotelState,HotelEffect} from './hotel-case';

export const complaintAreas = {
  corridor:{minX:383,maxX:391,minZ:566,maxZ:585},
  waiting:{minX:370,maxX:383,minZ:566,maxZ:585},
};
export const complaintDoors = {
  entrance:{x:387,z:566,label:'Aula Kas ↔ Selasar Pengaduan'},
  shortcut:{x:371.8,z:566,label:'Aula Kas ↔ Pintu Pengembalian Berkas'},
};
export const complaintEntry={x:387,z:563.65,yaw:Math.PI};
export const complaintStations={
  pad:{x:381,z:578.4,title:'Periksa lembar alas di bawah lampu'},
  lever:{x:378.7,z:572.9,title:'Tarik tuas pengembali kereta'},
  tray:{x:375.1,z:572.95,title:'Periksa baki tanda terima'},
  desk:{x:372.25,z:576.5,title:'Catat keberatan di meja pengaduan'},
  latch:{x:371.8,z:567.45,title:'Buka pintu pengembalian ke aula kas'},
};
export type ComplaintStation=keyof typeof complaintStations;
export type ComplaintAction=ComplaintStation|'left'|'right'|'zoom'|'contrast'|'markHead'|'markBody'
  |'hypothesis'|'resolved'|'pending';
export type ComplaintCommand={kind:'complaint';action:ComplaintAction};

export const imprintNumber='Nomor perkara P-08 · Slip upah U-17';
export const imprintName='Pemohon Darman · Upah shift malam belum saya terima.';
export const receiptText='Sobekan register lama · P-08 · Diterima di Biro Pengaduan Shift Malam. Status saat pengarsipan · Menunggu pemeriksaan.';
export const complaintReport='11.30 · Pada lembar alas P-08, Darman mengajukan keberatan atas upah U-17 yang belum ia terima. Sobekan tanda terima P-08 membuktikan biro menerima keberatan itu. Status terakhir yang tercatat adalah Menunggu pemeriksaan.';
export const lineSeconds=3.5, retrievalSeconds=4;
export const lampDirections=['atas','kanan','bawah','kiri'] as const;

export function newComplaint(){
  return {reference:false,started:false,pad:false,direction:0,zoom:false,contrast:false,copyZoom:false,copyContrast:false,number:false,name:false,
    line:0,typing:0,retrieval:0,receipt:false,hypothesis:false,reported:false,shortcut:false};
}
export type ComplaintState=ReturnType<typeof newComplaint>;
export function validComplaint(v:ComplaintState){
  if(!v||typeof v!=='object')return false;
  const keys=['reference','started','pad','copyZoom','copyContrast','zoom','contrast','number','name','receipt','hypothesis','reported','shortcut'] as const;
  if(!keys.every(k=>typeof v[k]==='boolean'))return false;
  return Number.isInteger(v.direction)&&v.direction>=0&&v.direction<4&&Number.isInteger(v.line)&&v.line>=0&&v.line<=2
    &&Number.isFinite(v.typing)&&v.typing>=0&&v.typing<=lineSeconds&&Number.isFinite(v.retrieval)&&v.retrieval>=0&&v.retrieval<=retrievalSeconds
    &&(!(v.direction||v.zoom||v.contrast||v.number||v.name)||v.pad)
    &&(!(v.pad||v.line||v.typing||v.shortcut)||v.started)
    &&(!v.retrieval||v.line===2&&v.typing===lineSeconds)
    &&(!v.receipt||v.retrieval===retrievalSeconds)
    &&(!v.hypothesis||v.receipt||v.number&&v.name)
    &&(!v.reported||v.number&&v.name&&v.receipt);
}
export const complaintAvailable=(s:HotelState)=>s.complaint.reference||s.payroll.reported;
export function complaintStation(op:ComplaintAction):ComplaintStation{
  if(op in complaintStations)return op as ComplaintStation;
  if(op==='pending'||op==='resolved'||op==='hypothesis')return 'desk';
  return 'pad';
}
export function nextComplaint(c:ComplaintState):ComplaintStation{
  if(!c.number||!c.name)return 'pad';
  if(c.retrieval<retrievalSeconds)return 'lever';
  return c.receipt?'desk':'tray';
}
export function complaintObjective(c:ComplaintState){
  if(c.reported)return {title:'Tembusan yang Tertinggal selesai · 11.30',detail:'Laporan pengaduan dan kedua sumber tersimpan di Tas.'};
  const station=nextComplaint(c);
  const hints:Record<ComplaintStation,string>={
    pad:'Ikuti selasar dari pintu samping aula kas. Putar lampu di ruang tunggu dan tandai dua bagian yang terbaca.',
    lever:c.line===2?'Amati baris terakhir. Tunggu hingga Juru Ketik mengulurkan baki.':'Amati posisi kereta mesin dari luar kisi. Tarik tuas di ujung baris.',
    tray:'Ambil sobekan lama yang diulurkan lewat kisi.',desk:'Cocokkan nomor perkara dan status pada kedua sumber.',
    latch:'Buka pintasan dari sisi ruang tunggu.',
  };
  return {title:complaintStations[station].title,detail:hints[station]};
}

/** The first two lines wait at the margin as long as needed. The last releases the archived receipt. */
export function advanceTypist(c:ComplaintState,dt:number){
  if(!(dt>0)||!Number.isFinite(dt)||c.retrieval===retrievalSeconds)return;
  const typingTime=Math.min(dt,lineSeconds-c.typing);
  c.typing=Math.min(lineSeconds,c.typing+typingTime);
  if(c.line===2&&c.typing===lineSeconds)c.retrieval=Math.min(retrievalSeconds,c.retrieval+dt-typingTime);
}
export function complaintAction(s:HotelState,op:ComplaintAction,p?:{x:number;z:number;y?:number}):HotelEffect{
  const c=s.complaint,station=complaintStation(op),t=complaintStations[station];
  const reject=(message:string)=>({ok:false,message});
  const ok=(message='')=>({ok:true,message});
  const evidence=(id:string,title:string,note:string)=>({ok:true,message:note,evidence:{id:'complaint55_'+id,title,note}});
  if(!p||Math.abs(p.y??0)>.85||Math.hypot(p.x-t.x,p.z-t.z)>2.4)return reject('Dekati '+t.title.toLowerCase()+'.');
  if(!complaintAvailable(s))return reject('Baca laporan kas 11.15 dahulu.');
  if(station==='latch'&&p.z<=566.3)return reject('Buka grendel dari ruang tunggu.');
  if((station==='lever'||station==='tray')&&p.z<572.48)return reject('Gunakan bukaan dari sisi ruang tunggu.');
  c.started=true;s.focus='complaint';
  switch(op){
    case 'pad':c.pad=true;return ok();
    case 'left':case 'right':case 'zoom':case 'contrast':case 'markHead':case 'markBody':
      if(!c.pad)return reject('Buka lembar alas di meja lampu dahulu.');
      if(op==='zoom'||op==='contrast'){c[op]=!c[op];return ok();}
      if(op==='left'||op==='right'){c.direction=(c.direction+(op==='left'?3:1))%4;return ok();}
      if(op==='markHead'&&c.direction===3){if(c.number)return ok();c.number=true;return evidence('number','Nomor pada lembar alas',imprintNumber);}
      if(op==='markBody'&&c.direction===1){if(c.name)return ok();c.name=true;return evidence('name','Keberatan pada lembar alas',imprintName);}
      return reject('Alur di bagian ini belum terbaca. Coba arah cahaya lain.');
    case 'lever':
      if(c.line===2)return ok('Baris terakhir. Amati tangan Juru Ketik dan baki di sebelah kiri.');
      if(c.typing<lineSeconds)return reject('Kereta masih bergerak. Tunggu hingga penanda mencapai ujung rel.');
      c.line++;c.typing=0;return ok('Kereta kembali ke awal baris '+(c.line+1)+'.');
    case 'tray':
      if(c.retrieval<retrievalSeconds)return reject('Baki masih kosong. Perhatikan mesin di balik kisi.');
      if(c.receipt)return ok();
      c.receipt=true;return evidence('receipt','Tanda terima lama P-08',receiptText);
    case 'latch':c.shortcut=true;return ok('Grendel terbuka. Pintu pengembalian langsung menuju aula kas.');
    case 'desk':return ok();
    case 'hypothesis':
      if(!c.receipt&&!(c.name&&c.number))return reject('Periksa satu sumber lengkap dahulu.');
      if(c.hypothesis||c.reported)return ok();
      c.hypothesis=true;return evidence('hypothesis','Dugaan pengaduan shift malam','P-08 mungkin berkaitan dengan pengaduan upah. Periksa lembar alas dan sobekan tanda terima.');
    case 'resolved':case 'pending':
      if(!c.number||!c.name||!c.receipt)return reject('Periksa nomor dan pemohon pada lembar alas serta sobekan dari baki.');
      if(op==='resolved')return reject('Tanda terima mencatat status perkara. Baca kembali baris terakhir sebelum mengesahkan.');
      if(c.reported)return ok();
      c.reported=true;return evidence('report','Laporan 11.30 · Tembusan yang Tertinggal',complaintReport);
  }
}
