import type {HotelState,HotelEffect} from './hotel-case';

export const gaugeAreas={
  stairs:{minX:362,maxX:370,minZ:662,maxZ:665.5},
  room:{minX:349,maxX:362,minZ:646,maxZ:666},
  returnStairs:{minX:362,maxX:370,minZ:646.5,maxZ:650},
};
export const gaugeEntry={x:371.55,z:663.8,yaw:Math.PI/2};
export const gaugeFloor=-2.4;
export function gaugeHeight(p:{x:number;z:number}){
  for(const a of Object.values(gaugeAreas)){
    if(p.x>=a.minX&&p.x<=a.maxX&&p.z>=a.minZ&&p.z<=a.maxZ)return gaugeFloor*Math.min(1,(370-p.x)/8);
  }
  return null;
}
export const gaugeStations={
  gate:{x:370,z:663.8,title:'Buka pagar servis'},
  pump:{x:354.1,z:659.45,title:'Pompa bak latihan'},
  drain:{x:356.6,z:659.45,title:'Kuras satu tingkat'},
  reset:{x:351.9,z:659.45,title:'Nolkan penanda puncak'},
  coat:{x:355.5,z:662.35,title:'Periksa lengan seragam'},
  ruler:{x:353.68,z:646.85,title:'Periksa mistar Pintu Bawah'},
  desk:{x:357.9,z:648.3,title:'Susun laporan Pintu Bawah'},
  shortcut:{x:369.45,z:648.25,title:'Buka pintu balik ke pos'},
};
export type GaugeStation=keyof typeof gaugeStations;
export type GaugeAction=GaugeStation|'original'|'training'|'above'|'below'|'from18'|'from19'|'until24'|'until26'|'certify';
export type GaugeCommand={kind:'gauge';action:GaugeAction};
export const gaugeCard='Pintu Bawah · PB-02 · Shift malam. 23.19 — penanda dikembalikan ke 0, di bawah ambang. 23.24 — petugas membaca kembali penanda pada mistar yang sama, di takik 4.';
export const gaugeRuler='PB-02 terpasang pada kusen Pintu Bawah. Garis ambang memotong takik 2. Segitiga merah tertahan di takik 4. Pelampung bulat kini berada di 0.';
export const gaugeReport='12.45 · Penanda puncak PB-02 menunjukkan bahwa air pernah melewati ambang Pintu Bawah antara 23.19 dan 23.24. Menit persis puncak air dan identitas pembawa jam ronda masih terbuka.';
export function newGauge(){return {reference:false,entered:false,shortcut:false,level:0,peak:0,face:0,offered:false,coatSeen:false,card:false,ruler:false,meter:'',relation:'',from:'',until:'',reported:false};}
export type GaugeState=ReturnType<typeof newGauge>;
export const gaugeAvailable=(s:HotelState)=>s.gauge.reference||s.patrol.reported;
const correct=(g:GaugeState)=>g.meter==='PB-02'&&g.relation==='above'&&g.from==='23.19'&&g.until==='23.24';
export function validGauge(g:GaugeState){
  return !!g&&['reference','entered','shortcut','offered','coatSeen','card','ruler','reported'].every(k=>typeof g[k as keyof GaugeState]==='boolean')
    &&[g.level,g.peak,g.face].every(n=>Number.isInteger(n)&&n>=0&&n<=4)&&g.level<=g.peak&&g.face<=g.peak&&(!g.face||g.offered)&&(!g.card||g.coatSeen)&&(!g.coatSeen||g.offered)
    &&['','PB-02','LT-01'].includes(g.meter)&&['','above','below'].includes(g.relation)
    &&['','23.18','23.19'].includes(g.from)&&['','23.24','23.26'].includes(g.until)
    &&(g.entered||!(g.shortcut||g.peak||g.offered||g.card||g.ruler||g.meter||g.relation||g.from||g.until))
    &&(!g.reported||g.card&&g.ruler&&correct(g));
}
export function gaugeNext(g:GaugeState):GaugeStation{
  if(!g.entered)return 'gate';
  if(!g.card){if(g.offered)return 'coat';return g.level?'drain':'pump';}
  return g.ruler?'desk':'ruler';
}
export function gaugeObjective(g:GaugeState){
  const station=gaugeNext(g);
  if(g.offered&&!g.coatSeen)return {title:'Amati kaca bak',detail:'Lihat apa yang tertinggal di kaca saat air surut. Titian timur mengitari bak.'};
  const hints={gate:'Ikuti pipa di belakang Gardu Pompa menuju pagar barat.',pump:'Tekan pompa tangan dan lihat pelampung bulat naik.',drain:'Putar katup penguras. Amati garis tertinggi di kaca.',coat:'Ikuti lantai berkisi di sisi timur bak menuju belakang kaca.',ruler:'Di ujung selatan ruang ukur, baca mistar pada kusen besi.',desk:'Sandingkan kartu inspeksi, penanda puncak, dan garis ambang.'};
  return g.reported?{title:'Garis Air di Pintu Bawah selesai · 12.45',detail:'Kartu, mistar dan laporan tersimpan di Tas.'}:{title:gaugeStations[station].title,detail:hints[station as keyof typeof hints]};
}
export function gaugeAction(s:HotelState,op:GaugeAction,pos?:{x:number;z:number;y?:number}):HotelEffect{
  const g=s.gauge,station:GaugeStation=Object.prototype.hasOwnProperty.call(gaugeStations,op)?op as GaugeStation:'desk',at=gaugeStations[station];
  const ok=(message='')=>({ok:true,message}),fail=(message:string)=>({ok:false,message});
  const found=(id:string,title:string,note:string)=>({ok:true,message:note,evidence:{id:'gauge60_'+id,title,note}});
  if(!gaugeAvailable(s))return fail('Periksa laporan ronda 12.30 dahulu.');
  if(!pos||Math.hypot(pos.x-at.x,pos.z-at.z)>2.45||Math.abs((pos.y??0)-(gaugeHeight(at)??0))>.82)return fail('Dekati '+at.title.toLowerCase()+'.');
  if(station!=='gate'&&!g.entered)return fail('Buka pagar servis di belakang Gardu Pompa.');
  s.focus='gauge';
  switch(op){
    case 'gate':g.entered=true;return ok('Pagar terbuka. Ikuti tangga di samping pipa.');
    case 'shortcut':if(pos.x>369.8)return fail('Geser palang dari tangga ruang ukur.');g.shortcut=true;return ok('Pintu balik ke pos jaga terbuka.');
    case 'pump':if(g.level===4)return fail('Bak penuh. Coba katup penguras.');g.level++;g.peak=Math.max(g.peak,g.level);return ok('Pelampung '+g.level+' · Puncak '+g.peak);
    case 'drain':if(!g.level)return fail('Bak kosong. Gunakan pompa tangan.');g.level--;g.offered=true;if(!g.face)g.face=g.peak;return ok('Pelampung '+g.level+' · Puncak '+g.peak);
    case 'reset':if(g.level)return fail('Kuras bak hingga kosong sebelum menolkan penanda.');g.peak=0;g.face=0;return ok('Penanda kembali ke nol. Bak siap dicoba lagi.');
    case 'coat':if(pos.z<661.9)return fail('Ikuti titian menuju sisi belakang kaca.');if(!g.offered)return fail('Lengan seragam masih kosong. Coba pompa lalu kuras bak.');if(g.card)return ok();g.coatSeen=true;g.card=true;return found('card','Kartu inspeksi PB-02',gaugeCard);
    case 'ruler':if(g.ruler)return ok();g.ruler=true;return found('ruler','Mistar asli Pintu Bawah',gaugeRuler);
    case 'desk':return ok();
  }
  if(g.reported)return ok();
  switch(op){
    case 'original':case 'training':g.meter=op==='original'?'PB-02':'LT-01';break;
    case 'above':case 'below':g.relation=op;break;
    case 'from18':case 'from19':g.from=op==='from19'?'23.19':'23.18';break;
    case 'until24':case 'until26':g.until=op==='until24'?'23.24':'23.26';break;
    case 'certify':
      if(!g.card||!g.ruler)return fail('Periksa kartu inspeksi dan mistar asli pada kusen dahulu.');
      if(!correct(g))return fail('Periksa kode mistar, posisi segitiga terhadap ambang dan kedua jam pada kartu.');
      g.reported=true;return found('report','Laporan 12.45 · Garis Air di Pintu Bawah',gaugeReport);
  }
  return ok();
}
