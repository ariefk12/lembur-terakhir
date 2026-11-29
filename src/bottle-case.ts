import type {HotelEffect, HotelState} from './hotel-case';

export const bottleEntry={x:344.55,z:618.35,yaw:Math.PI};
export const bottleAreas={
  landing:{minX:342,maxX:347.75,minZ:619.9,maxZ:628},
  upper:{minX:342,maxX:345.5,minZ:628,maxZ:630},
  stairs:{minX:345.7,maxX:347.75,minZ:628,maxZ:636.5},
  lower:{minX:341.9,maxX:345.5,minZ:633.7,maxZ:636.5},
  desk:{minX:339.5,maxX:347.75,minZ:636.5,maxZ:640},
  back:{minX:339.5,maxX:341.4,minZ:619.9,maxZ:636.5},
};
type Point={x:number;z:number};
export function bottleHeight(p:Point){
  for(const [id,a] of Object.entries(bottleAreas)){
    if(p.x<a.minX||p.x>a.maxX||p.z<a.minZ||p.z>a.maxZ)continue;
    if(id==='stairs'||id==='back')return -3*Math.min(1,Math.max(0,(p.z-628)/8.5));
    return id==='desk'||id==='lower'?-3:0;
  }
  return null;
}
export const bottleStations={
  gate:{x:344.55,z:619.94,title:'Buka tangga sumur sampel'},
  winch:{x:342.48,z:626.85,title:'Putar engkol keranjang'},
  upper:{x:343.7,z:629.84,title:'Amati jendela atas'},
  lower:{x:343.7,z:633.84,title:'Amati jendela bawah'},
  desk:{x:344.45,z:639.37,title:'Periksa meja segel'},
  latch:{x:340.45,z:636.55,title:'Buka pintasan ke rak'},
};
export type BottleStation=keyof typeof bottleStations;
export const bottleControls={
  descend:'winch',ascend:'winch',press:'winch',retrieve:'winch',park:'winch',
  tag:'desk',book:'desk',entry21:'desk',entry22:'desk',entry24:'desk',compare:'desk',pickUpper:'desk',pickLower:'desk',file:'desk',
} as const;
export type BottleAction=BottleStation|keyof typeof bottleControls;
export type BottleCommand={kind:'bottle';action:BottleAction};
export type Niche='upper'|'lower';
export const nicheName={upper:'ceruk atas',lower:'ceruk bawah'};
export const groove={upper:'satu alur lebar',lower:'dua alur sempit'};
export const nicheAt=(n:number):Niche|null=>n===1?'upper':n===4?'lower':null;
export function newBottle(){return {
  reference:false,entered:false,shortcut:false,notch:0,imprint:null as Niche|null,
  upper:false,lower:false,scaleUpper:false,scaleLower:false,latched:false,haunt:'idle' as 'idle'|'waiting'|'rising'|'seen',
  tag:false,book:false,matched:false,compared:false,choice:null as Niche|null,reported:false,
};}
export type BottleState=ReturnType<typeof newBottle>;
export const bottleAvailable=(s:HotelState)=>s.bottle.reference||s.pias.reported;
export const bottleReport='13.45 · Buku serah terima mencatat botol B-04 disegel pukul 23.22. Dua alur sempit pada pelat lehernya cocok dengan cetakan rahang ceruk bawah. Di sanalah botol ditutup. Identitas penarik tali dan tinggi air selama jeda tinta masih terbuka.';
export const readyToFile=(v:BottleState)=>v.matched&&v.compared&&v.choice==='lower';
export function validBottle(v:BottleState){
  if(!v||!['reference','entered','shortcut','upper','lower','scaleUpper','scaleLower','latched','tag','book','matched','compared','reported'].every(k=>typeof v[k as keyof BottleState]==='boolean'))return false;
  if(!Number.isInteger(v.notch)||v.notch<0||v.notch>5||![null,'upper','lower'].includes(v.imprint)||![null,'upper','lower'].includes(v.choice)||!['idle','waiting','rising','seen'].includes(v.haunt))return false;
  if(!v.entered&&(v.shortcut||v.notch||v.imprint||v.upper||v.lower||v.latched||v.tag||v.book||v.choice||v.scaleUpper||v.scaleLower))return false;
  return (!v.latched||v.notch===0)&&(v.haunt==='idle'||v.latched&&(v.upper||v.lower))
    &&(!v.matched||v.tag&&v.book)&&(!v.compared||v.tag&&v.upper&&v.lower)&&(!v.reported||readyToFile(v));
}
export function bottleNext(v:BottleState):BottleStation{
  if(!v.entered)return 'gate';
  if(v.haunt==='waiting')return 'lower';
  if(v.haunt==='rising')return 'upper';
  return v.upper&&v.lower?'desk':'winch';
}
export function bottleObjective(v:BottleState){
  const next=bottleNext(v);
  if(v.reported)return {title:'Laporan 13.45 selesai',detail:'Pintu di samping meja segel menuju Ruang Transit Sampel. Laporan B-04 tersimpan di Tas.'};
  return {title:bottleStations[next].title,detail:{gate:'Di ujung rak pengering, buka pintu bertanda SUMUR SAMPEL.',winch:'Ambil cetakan dari dua rahang. Di takik nol, periksa pelat botol latihan.',lower:'Keranjang sudah diparkir. Susuri tangga di samping engkol dan lihat balik kaca bawah.',upper:'Botol kedua naik. Kembali ke jendela atas untuk melihat siapa yang mengulurkannya.',desk:'Cocokkan nomor botol dengan buku serah terima, lalu bandingkan ketiga pelat.',latch:''}[next]};
}
export function bottleAction(s:HotelState,op:BottleAction,p?:Point):HotelEffect{
  const v=s.bottle,id=op in bottleControls?bottleControls[op as keyof typeof bottleControls]:op as BottleStation;
  const station=bottleStations[id];
  const ok=(message='')=>({ok:true,message}),fail=(message:string)=>({ok:false,message});
  if(!bottleAvailable(s)||(!v.entered&&op!=='gate'))return fail('Baca laporan Rumah Pias 13.30 dan buka tangga servis.');
  if(!p||!station||s.dock.aboard||Math.hypot(p.x-station.x,p.z-station.z)>2.35||Math.abs((bottleHeight(p)??0)-(bottleHeight(station)??0))>.65)return fail('Dekati tempat pemeriksaan.');
  s.focus='bottle';
  switch(op){
    case 'gate':v.entered=true;return ok('Ikuti ubin putih menuju engkol dan jendela atas.');
    case 'latch':if(p.z<636.48)return fail('Kait terbuka dari sisi meja segel.');v.shortcut=true;return ok('Kait terbuka. Tangga ini kembali ke rak pengering.');
    case 'winch':case 'desk':return ok();
    case 'descend':case 'ascend':{
      const n=v.notch+(op==='descend'?1:-1);
      if(n<0||n>5)return fail('Tali mencapai ujungnya.');
      v.notch=n;v.latched=false;v.haunt='idle';return ok();
    }
    case 'press':{
      if(v.imprint)return fail('Angkat dan periksa pelat yang sudah tercetak.');
      const niche=nicheAt(v.notch);if(!niche)return fail('Tali menegang sebentar. Pelat tetap licin. Cek posisi keranjang dari jendela.');
      v.imprint=niche;return ok('Rahang menjepit pelat. Tarik keranjang ke takik nol.');
    }
    case 'retrieve':{
      if(v.notch!==0||!v.imprint)return fail('Angkat keranjang berisi pelat tercetak ke takik nol.');
      const n=v.imprint;v[n]=true;v.imprint=null;
      return ok('Pelat dari '+nicheName[n]+' menunjukkan '+groove[n]+'. Contoh masuk Tas. Pelat baru terpasang.');
    }
    case 'park':
      if(v.notch!==0||v.imprint)return fail('Angkat keranjang dan keluarkan pelat tercetak dahulu.');
      if(!v.latched){v.latched=true;if(v.upper||v.lower)v.haunt='waiting';}
      return ok(v.haunt==='waiting'?'Engkol terkait. Ada kilau botol di balik kaca bawah.':'Keranjang terkunci di atas.');
    case 'lower':
      v.scaleLower=true;
      if(v.haunt==='waiting'){v.haunt='rising';return ok('Botol kedua terangkat dari bawah kaca. Keranjang masih terkunci di atas. Ikuti ke jendela atas.');}
      return ok('Skala bawah · Rahang ganda sejajar dengan takik 4. Keranjang di takik '+v.notch+'.');
    case 'upper':
      v.scaleUpper=true;
      if(v.haunt==='rising'||v.haunt==='seen'){v.haunt='seen';return ok('Jari-jari basah menahan botol kedua dari dalam kaca. Keranjang masih di atas.');}
      return ok('Skala atas · Rahang tunggal sejajar dengan takik 1. Keranjang di takik '+v.notch+'.');
    case 'tag':v.tag=true;return ok();
    case 'book':v.book=true;return ok();
    case 'entry21':case 'entry22':case 'entry24':
      if(!v.tag||!v.book)return fail('Periksa label botol asli dan buka buku serah terima.');
      if(op!=='entry22')return fail('Nomor pada baris itu berbeda dari label botol asli.');
      v.matched=true;return ok('B-04 cocok dengan entri 23.22.');
    case 'compare':
      if(!v.tag||!v.upper||!v.lower)return fail('Periksa pelat asli dan kumpulkan kedua cetakan latihan.');
      v.compared=true;return ok();
    case 'pickUpper':case 'pickLower':
      if(v.reported)return ok();
      v.choice=op==='pickUpper'?'upper':'lower';return ok();
    case 'file':
      if(v.reported)return ok();
      if(!v.matched||!v.compared)return fail('Cocokkan nomor dengan buku lalu sandingkan tiga pelat.');
      if(!readyToFile(v))return fail('Periksa lagi jumlah dan lebar alur di pelat asli. Pilihanmu masih tercatat.');
      v.reported=true;return {ok:true,message:'Laporan 13.45 tersimpan di Tas.',evidence:{id:'bottle64_report',title:'Laporan sumur sampel · 13.45',note:bottleReport}};
  }
}
