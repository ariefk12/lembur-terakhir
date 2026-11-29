import type {HotelState,HotelEffect} from './hotel-case';

export const piasEntry={x:365.3,z:622.7,yaw:Math.PI/2};
export const piasAreas={
  rear:{minX:361.6,maxX:364,minZ:617.15,maxZ:622.65},
  crossing:{minX:360.5,maxX:362.5,minZ:617.15,maxZ:618.75},
  service:{minX:348,maxX:350.4,minZ:604,maxZ:612.95},
  threshold:{minX:346.55,maxX:350.4,minZ:604,maxZ:606},
  house:{minX:339.5,maxX:346.7,minZ:602,maxZ:620},
  returnPath:{minX:346.6,maxX:349.5,minZ:617.15,maxZ:619},
};
export function inPias(x:number,z:number){return Object.values(piasAreas).some(a=>x>=a.minX&&x<=a.maxX&&z>=a.minZ&&z<=a.maxZ);}
export const piasStations={
  gate:{x:363.72,z:621.65,title:'Buka pagar titian servis'},
  float:{x:341,z:604.5,title:'Gerakkan pelampung'},
  drum:{x:341.15,z:610.4,title:'Gunakan drum latihan'},
  archive:{x:341.15,z:616.7,title:'Periksa lembar shift malam'},
  latch:{x:346.5,z:618.05,title:'Buka kait pintas ke dermaga'},
};
export const routeEnds={
  home:{x:366.6,z:620.15,title:'Kembali ke rumah jaga'},
  pias:{x:345.5,z:605,title:'Menuju Rumah Pias'},
};
export type PiasStation=keyof typeof piasStations;
type SampleKind='moving'|'stopped';
export type PiasMark={x:number;level:number;ink:boolean};
export type PiasRoute=''|keyof typeof routeEnds;
export const newPias=()=>({
  reference:false,entered:false,shortcut:false,floatSeen:false,level:1,penDown:true,drive:true,
  marks:[] as PiasMark[],previousSheet:null as PiasMark[]|null,moving:[] as PiasMark[],stopped:[] as PiasMark[],
  haunted:false,hauntCount:0,lens:0,inspected:[] as number[],reported:false,route:'' as PiasRoute,
});
export type PiasState=ReturnType<typeof newPias>;
export const piasReport='13.30 · Di antara cap 23.21 dan 23.24, lubang menit menempati posisi berbeda pada pias shift malam. Kertas sempat bergerak selama jeda tinta. Tinggi air saat itu dan identitas penjaga masih terbuka.';
export const piasAvailable=(s:HotelState)=>s.pias.reference||s.dock.reported;
export const controls={
  raise:'float',lower:'float',pen:'drum',clutch:'drum',tick:'drum',sample:'drum',refit:'drum',undoSheet:'drum',
  minute0:'archive',minute1:'archive',minute2:'archive',minute3:'archive',fileMoving:'archive',fileStill:'archive',
} as const;
export type PiasAction=PiasStation|keyof typeof controls;
export type PiasCommand={kind:'pias';action:PiasAction};
const int=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max;
function validMarks(rows:PiasMark[]){
  return Array.isArray(rows)&&rows.length<=12&&rows.every((m,i)=>m&&int(m.x,0,12)&&int(m.level,0,2)&&typeof m.ink==='boolean'&&(!i||int(m.x-rows[i-1].x,0,1)));
}
export function pattern(marks:PiasMark[]):SampleKind|undefined{
  if(marks.length<3)return;
  const [a,b,c]=marks.slice(-3);
  if(a.ink||b.ink||c.ink)return;
  if(a.x===b.x&&b.x===c.x)return 'stopped';
  if(b.x===a.x+1&&c.x===b.x+1)return 'moving';
}
export function validPias(v:PiasState){
  if(!v||!['reference','entered','shortcut','floatSeen','penDown','drive','haunted','reported'].every(k=>typeof v[k as keyof PiasState]==='boolean'))return false;
  if(!validMarks(v.marks)||v.marks.length&&v.marks[0].x>1||!int(v.level,0,2)||!int(v.lens,0,3)||!int(v.hauntCount,0,Number.MAX_SAFE_INTEGER)||!['','home','pias'].includes(v.route))return false;
  if(v.previousSheet!==null&&(!v.entered||!validMarks(v.previousSheet)||!v.previousSheet.length||v.previousSheet[0].x>1||v.marks.length))return false;
  for(const k of ['moving','stopped'] as const){if(!validMarks(v[k])||v[k].length&&(v[k].length!==3||pattern(v[k])!==k))return false;}
  if(!Array.isArray(v.inspected)||!v.inspected.every(n=>int(n,0,3))||new Set(v.inspected).size!==v.inspected.length)return false;
  return (!v.haunted||v.hauntCount>0&&!v.drive)&&(!v.reported||v.floatSeen&&v.moving.length===3&&v.stopped.length===3&&v.inspected.length===4)
    &&(v.entered||(!v.shortcut&&!v.floatSeen&&!v.marks.length&&!v.moving.length&&!v.stopped.length&&!v.inspected.length&&!v.hauntCount&&v.penDown&&v.drive&&v.level===1));
}
export function piasNext(v:PiasState):PiasStation{
  if(!v.entered)return 'gate';
  if(!v.floatSeen)return 'float';
  if(!v.moving.length||!v.stopped.length)return 'drum';
  return 'archive';
}
export function piasObjective(v:PiasState){
  const target=piasNext(v);
  if(v.reported)return {title:'Laporan 13.30 selesai',detail:'Di ujung rak pengering, pintu Sumur Sampel kini terbuka untuk diperiksa. Kait di samping rak kembali ke dermaga.'};
  return {title:piasStations[target].title,detail:{gate:'Buka pagar di belakang rumah jaga, lalu ikuti titian ke barat.',float:'Ikuti plang Rumah Pias ke bilik pelampung. Coba ubah tinggi air.',drum:'Angkat pena. Bandingkan tiga tusukan saat drum bergerak dan tiga saat lepas. Simpan kedua contoh.',archive:'Susuri tepi lembar shift dengan kaca pembesar, lalu simpulkan gerak kertas.',latch:''}[target]};
}
export function piasAction(s:HotelState,op:PiasAction,p?:{x:number;z:number}):HotelEffect{
  const v=s.pias, station=piasStations[op in controls?controls[op as keyof typeof controls]:op as PiasStation];
  const ok=(message='')=>({ok:true,message}), fail=(message:string)=>({ok:false,message});
  if(!piasAvailable(s)||!v.entered&&op!=='gate')return fail('Baca laporan dermaga 13.15 dan buka pagar titian servis.');
  if(!p||!station||s.dock.aboard||Math.hypot(station.x-p.x,station.z-p.z)>2.35)return fail('Dekati tempat pemeriksaan.');
  s.focus='pias';
  function haunt(){v.haunted=true;v.hauntCount++;return ok('Roda diam. Ujung kertas di rak tertarik ke bawah sekat.');}
  switch(op){
    case 'gate':v.entered=true;return ok('Titian terbuka. Lewati pos barat menuju atap bergaris putih.');
    case 'latch':if(p.x>346.67)return fail('Kait berada di sisi rak.');v.shortcut=true;return ok('Pintu rak terbuka ke dermaga barat.');
    case 'float':case 'drum':return ok();
    case 'raise':case 'lower':v.level=Math.max(0,Math.min(2,v.level+(op==='raise'?1:-1)));v.floatSeen=true;return ok();
    case 'pen':v.penDown=!v.penDown;return ok();
    case 'clutch':
      v.drive=!v.drive;v.haunted=false;
      if(!v.drive&&(pattern(v.marks)||v.moving.length||v.stopped.length))return haunt();
      return ok();
    case 'tick':{
      if(v.marks.length>=12)return fail('Lembar penuh. Simpan contoh atau pasang lembar baru.');
      v.previousSheet=null;const prev=v.marks[v.marks.length-1];v.marks.push({x:(prev?.x??0)+Number(v.drive),level:v.level,ink:v.penDown});return ok();
    }
    case 'sample':{
      const kind=pattern(v.marks);
      if(!kind)return fail('Angkat pena, pertahankan posisi kopling, lalu tarik tuas tiga kali.');
      if(!v[kind].length)v[kind]=v.marks.slice(-3).map(m=>({...m}));
      return ok(kind==='moving'?'Contoh lubang berderet tersimpan.':'Contoh lubang bertumpuk tersimpan.');
    }
    case 'undoSheet':
      if(!v.previousSheet)return fail('Belum ada lembar yang dapat dikembalikan.');
      v.marks=v.previousSheet;v.previousSheet=null;return ok('Lembar dan posisi drum kembali seperti tadi.');
    case 'refit':if(v.marks.length)v.previousSheet=v.marks;v.marks=[];if(!v.drive&&v.hauntCount)return haunt();v.haunted=false;return ok('Lembar latihan baru terpasang.');
    case 'archive':case 'minute0':case 'minute1':case 'minute2':case 'minute3':
      if(op!=='archive')v.lens=Number(op.slice(-1));if(!v.inspected.includes(v.lens))v.inspected.push(v.lens);return ok();
    case 'fileStill':case 'fileMoving':
      if(v.reported)return ok();
      if(!v.moving.length||!v.stopped.length||!v.floatSeen||v.inspected.length!==4)return fail('Periksa pelampung, simpan kedua contoh, dan baca keempat posisi menit pada lembar asli.');
      if(op==='fileStill')return fail('Bandingkan jarak lubang 23.22 dan 23.23 dengan contoh saat penggerak dilepas.');
      v.reported=true;return {ok:true,message:'Laporan 13.30 tersimpan di Tas.',evidence:{id:'pias63_report',title:'Laporan Rumah Pias · 13.30',note:piasReport}};
  }
}
