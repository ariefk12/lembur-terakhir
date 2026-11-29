import type {HotelEffect,HotelState} from './hotel-case';

export const BUREAU_AREA = {minX:288,maxX:314,minZ:602,maxZ:628};
export const BUREAU_ENTRY = {x:296,z:603.4,yaw:Math.PI};
export const stations = {
  register:{x:294,z:606,title:'Baca salinan register'},
  first:{x:292,z:614,title:'Putar tuas jalur'},
  second:{x:298,z:618,title:'Putar tuas silang'},
  send:{x:297,z:613,title:'Kirim tabung'},
  trayA:{x:292,z:625,title:'Ambil tabung dari baki A'},
  trayB:{x:304,z:625,title:'Ambil tabung dari baki B'},
  slip:{x:306.7,z:625,title:'Ambil slip pengalihan'},
  shortcut:{x:311,z:624,title:'Buka pintas ke loket'},
  compare:{x:301,z:606,title:'Bandingkan dua dokumen'},
} as const;
export type BureauStation = keyof typeof stations;
export type BureauAction = BureauStation|'answerA'|'answerB'|'report';
export type BureauCommand = {kind:'bureau';action:BureauAction};
type Tray = 'A'|'B';
export interface BureauState {
  started:boolean; register:boolean; first:boolean; second:boolean;
  tube:'held'|'flight'|'A'|'B'; pathFirst:boolean; pathCross:boolean; travel:number;
  deliveredB:boolean; bell:Tray|null; flash:number; ghostX:number;
  shortcut:boolean; slip:boolean; solved:boolean; reported:boolean;
}
export function newBureau():BureauState {
  return {started:false,register:false,first:false,second:false,tube:'held',pathFirst:false,pathCross:false,travel:0,
    deliveredB:false,bell:null,flash:0,ghostX:305,shortcut:false,slip:false,solved:false,reported:false};
}
export function validBureau(raw:unknown):raw is BureauState {
  if (!raw||typeof raw!=='object') return false;
  const b=raw as BureauState;
  for(const key of ['started','register','first','second','pathFirst','pathCross','deliveredB','shortcut','slip','solved','reported'] as const) if(typeof b[key]!=='boolean')return false;
  return ['held','flight','A','B'].includes(b.tube) && (b.bell===null||b.bell==='A'||b.bell==='B') &&
    Number.isFinite(b.travel)&&b.travel>=0&&b.travel<=1 && Number.isFinite(b.flash)&&b.flash>=0&&b.flash<=3 &&
    Number.isFinite(b.ghostX)&&b.ghostX>=292&&b.ghostX<=305 && (!b.reported||b.solved)&&(!b.solved||b.slip)&&(!b.slip||b.deliveredB)&&(!b.register||b.started);
}
export const registerText='Tabung yang kembali ke loket ternyata kosong. Salinan register 09.45 · Perintah R. Adiwangsa diterima S. Wiratma di Biro Arsip Pusat. Pada salinan penerimaan biro, Wiratma menulis nomor kiriman 061.';
export const slipText='Slip asli · 016 — cap bulan, Loket A. 061 — cap kunci, Loket B. Paraf penerusan S.W. · Lampiran pengalihan internal.';
export const finalReport='10.00 · Nomor 061 pada salinan Wiratma cocok dengan cap kunci. Perintah atas nama Darman diteruskan ke Loket B. Slip asli tercatat di biro dan register 09.45 tersimpan di percetakan.';
export const destination=(first:boolean,cross:boolean):Tray=>first!==cross?'B':'A';
export function nextBureau(b:BureauState):BureauStation{
  if(!b.register)return 'register';
  if(b.slip)return 'compare';
  if(b.deliveredB && b.ghostX<301)return 'slip';
  if(b.tube==='A'||b.tube==='B')return b.tube==='A'?'trayA':'trayB';
  return 'send';
}
export function bureauObjective(b:BureauState){
  const detail=!b.register?'Masuk dari halaman 09.45. Baca salinan penerimaan di loket.':b.reported?finalReport:b.solved?'Bacalah laporan 10.00 di meja pencatatan.':b.slip?'Kembali ke meja pencatatan. Cocokkan nomor kiriman dengan cap pada slip.':b.tube==='flight'?'Ikuti tabung di jendela pipa sampai bel berbunyi.':!b.deliveredB?'Kirim tabung ke B untuk membuka laci slip. Tuas jalur memilih sisi, tuas silang menukar tujuan.':'Pancing Petugas Retur ke A, lalu periksa laci di samping baki B.';
  return {title:b.reported?'Tabung Tanpa Pengirim selesai · 10.00':stations[nextBureau(b)].title,detail};
}
export function bureauAction(state:HotelState,op:BureauAction,p?:{x:number;z:number;y?:number}):HotelEffect {
  const b=state.bureau,station=stations[op==='answerA'||op==='answerB'||op==='report'?'compare':op];
  const fail=(message:string)=>({ok:false,message});
  if(!p||Math.abs(p.y??0)>.85||Math.hypot(p.x-station.x,p.z-station.z)>2.45)return fail('Dekati '+station.title.toLowerCase()+'.');
  if(!b.started&&!state.print.reportRead)return fail('Baca laporan 09.45 di halaman percetakan.');
  const ok=(message:string):HotelEffect=>({ok:true,message});
  const evidence=(id:string,title:string,note:string):HotelEffect=>({ok:true,message:note,evidence:{id:'bureau49_'+id,title,note}});
  if(op==='register'){b.started=true;b.register=true;state.focus='bureau';return evidence('register','Salinan penerimaan Wiratma',registerText);}
  if(!b.register)return fail('Periksa tabung kosong dan salinan register di loket penerimaan.');
  switch(op){
    case 'first':b.first=!b.first;return ok('Tuas jalur menunjuk '+(b.first?'kanan.':'kiri.'));
    case 'second':b.second=!b.second;return ok('Tuas silang pada posisi '+(b.second?'menyilang.':'lurus.'));
    case 'send':
      if(b.tube!=='held')return fail(b.tube==='flight'?'Tabung sedang bergerak.':'Ambil kembali tabung di baki '+b.tube+'.');
      b.pathFirst=b.first;b.pathCross=b.second;b.tube='flight';b.travel=0;return ok('Tabung meluncur. Lihat jalurnya di atas galeri.');
    case 'trayA':case 'trayB':
      if(b.tube!==op.slice(-1))return fail('Baki ini kosong.');
      b.tube='held';return ok('Tabung uji kembali di tangan.');
    case 'shortcut':
      if(p.z<622.5)return fail('Kait pintas berada di sisi ruang retur.');
      b.shortcut=true;return ok('Pintu pintas ke loket terbuka.');
    case 'slip':
      if(!b.deliveredB)return fail('Laci baru terbuka setelah tabung tiba di B.');
      if(!b.slip&&b.ghostX>=301)return fail('Petugas mengawasi laci. Bunyikan bel di loket A.');
      b.slip=true;return evidence('slip','Slip pengalihan asli',slipText);
    case 'compare':return ok(b.slip?'Cocokkan nomor yang sama pada kedua sumber.':'Temukan slip asli di ruang retur.');
    case 'answerA':case 'answerB':
      if(!b.slip)return fail('Bawa slip pengalihan ke meja pencatatan.');
      if(op==='answerA')return fail('Nomor pada baris Loket A berbeda. Periksa angka pada salinan Wiratma.');
      b.solved=true;return ok('Nomor dan cap cocok. Laporan 10.00 siap dibaca.');
    case 'report':
      if(!b.solved)return fail('Cocokkan kedua dokumen dahulu.');
      b.reported=true;return evidence('report','Laporan 10.00 · Biro Arsip Pusat',finalReport);
  }
}
export function tickBureau(b:BureauState,dt:number):HotelEffect|null {
  if(!b.register)return null;
  b.flash=Math.max(0,b.flash-dt);
  if(b.bell){const delta=(b.bell==='A'?292:305)-b.ghostX;b.ghostX+=Math.sign(delta)*Math.min(Math.abs(delta),2.4*dt);}
  if(b.tube!=='flight')return null;
  b.travel=Math.min(1,b.travel+dt/7);
  if(b.travel<1)return null;
  const tray=destination(b.pathFirst,b.pathCross);
  b.tube=tray;b.bell=tray;b.flash=3;if(tray==='B')b.deliveredB=true;
  const pt=stations[tray==='A'?'trayA':'trayB'];
  return {ok:true,message:'Bel loket '+tray+' berbunyi. Petugas Retur menuju lampunya.',cue:'bell',cuePosition:{x:pt.x,y:2,z:pt.z}};
}
