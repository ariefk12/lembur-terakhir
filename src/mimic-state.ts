export type MimicAction='mimic_manual22'|'mimic_radio22'|'mimic_badge22'|'mimic_pattern22'|'mimic_door_test83'|'mimic_follow22'|'mimic_reject22';
export type MimicMode='idle'|'demonstration'|'lure'|'warning'|'chase'|'recover'|'banished';
export interface MimicState{version:1;elapsed:number;tutorialRead:boolean;realHeard:boolean;badgeChecked:boolean;patternChecked:boolean;safeDemoSeen:boolean;resolved:boolean;mode:MimicMode;age:number;actor:{x:number;z:number};lastKnown:{x:number;z:number};caughtAt:number;pulseAt:number;mistakes:number;}
export const MIMIC_STATIONS:Array<{id:MimicAction;label:string;x:number;z:number;actor?:boolean}>=[
 {id:'mimic_manual22',label:'Protokol Radio Tia · Pelajari Tanda Asli',x:44.5,z:15},
 {id:'mimic_radio22',label:'Radio Tia Asli · T-03 / Tiga Ketukan',x:46.3,z:15},
 {id:'mimic_door_test83',label:'Ketuk dari balik pintu kontrol',x:42.65,z:19.4},
 {id:'mimic_badge22',label:'Periksa Kartu Sosok',x:59,z:16,actor:true},
 {id:'mimic_pattern22',label:'Uji Balasan Ketukan',x:59,z:16,actor:true},
 {id:'mimic_follow22',label:'Ikuti Panggilan Sosok',x:59,z:16,actor:true},
 {id:'mimic_reject22',label:'Tolak Sosok Setelah Memeriksa',x:59,z:16,actor:true},
];
export const createMimic=():MimicState=>({version:1,elapsed:0,tutorialRead:false,realHeard:false,badgeChecked:false,patternChecked:false,safeDemoSeen:false,resolved:false,mode:'idle',age:0,actor:{x:59,z:16},lastKnown:{x:59,z:16},caughtAt:-100,pulseAt:-100,mistakes:0});
export function normalizeMimic(raw:unknown):MimicState{
 if(!raw||typeof raw!=='object')return createMimic();const s=raw as MimicState;
 if(s.version!==1||!['idle','demonstration','lure','warning','chase','recover','banished'].includes(s.mode)||![s.tutorialRead,s.realHeard,s.badgeChecked,s.patternChecked,s.safeDemoSeen,s.resolved].every(x=>typeof x==='boolean')
 ||![s.elapsed,s.age,s.caughtAt,s.pulseAt,s.actor?.x,s.actor?.z,s.lastKnown?.x,s.lastKnown?.z].every(Number.isFinite)||s.elapsed<0||s.elapsed>1e8||s.age<0||s.age>s.elapsed+.1||s.caughtAt< -100||s.caughtAt>s.elapsed||s.pulseAt< -100||s.pulseAt>s.elapsed
 ||s.actor.x<38.4||s.actor.x>61.4||s.actor.z<14||s.actor.z>18.2||s.lastKnown.x<38||s.lastKnown.x>62||s.lastKnown.z<13.6||s.lastKnown.z>18.6||!Number.isSafeInteger(s.mistakes)||s.mistakes<0||s.resolved!==(s.mode==='banished'))return createMimic();
 return structuredClone(s);
}
export interface MimicEffect{ok:boolean;message:string;calm?:number;pulses?:2|3;}
export function interactMimic(s:MimicState,id:MimicAction):MimicEffect{
 const settle=(message:string):MimicEffect=>{s.resolved=true;s.mode='banished';s.age=0;return {ok:true,message,calm:8,pulses:3};};
 if(id==='mimic_manual22'){s.tutorialRead=true;return {ok:true,message:'Protokol Tia asli: kartu T-03, lalu TIGA ketukan berjarak sama. Peniru membalik kartu menjadi 03-T dan hanya menjawab DUA ketukan. Pertemuan pertama aman untuk belajar. Uji kartu atau balas ketukan, lalu TOLAK. Radio asli di sebelah panel selalu dapat menghentikan panggilan palsu.',calm:6};}
 if(id==='mimic_radio22'){s.realHeard=true;s.tutorialRead=true;s.pulseAt=s.elapsed;if(['lure','warning','chase'].includes(s.mode))return settle('Tia asli menjawab TIGA ketukan dari radio T-03. Panggilan palsu diputus. Tia tetap berada di jalur evakuasi aslinya.');return {ok:true,message:'Tia asli: “Kartu saya T-03. Dengar dan lihat: ● ● ● — tiga ketukan. Kalau kartu terbalik atau balasannya dua, itu bukan saya. Radio ini selalu bisa memutus panggilan palsu.”',pulses:3,calm:5};}
 if(s.resolved)return {ok:false,message:'Panggilan palsu sudah diputus. Radio T-03 tetap terhubung dengan Tia asli.'};
 if(id==='mimic_door_test83'){
  s.patternChecked=true;s.pulseAt=s.elapsed;
  if(s.mode==='lure'||s.mode==='warning'||s.mode==='chase'){s.mode='recover';s.age=0;}
  return {ok:true,message:'Dari lorong terdengar dua ketukan. Dua lampu pada panel ikut menyala. Tia asli menjawab tiga kali lewat radio T-03.',pulses:2,calm:5};
 }
 if(id==='mimic_badge22'){s.badgeChecked=true;return {ok:true,message:'Kartu sosok terbaca 03-T. Pada protokol Tia asli kartunya T-03. Tanda terbalik ini selalu muncul pada peniru. Kamu dapat memilih TOLAK.',calm:3};}
 if(id==='mimic_pattern22'){s.patternChecked=true;s.pulseAt=s.elapsed;if(s.mode==='chase'){s.mode='recover';s.age=0;}return {ok:true,message:'Sosok menjawab ● ● — DUA ketukan. Tia asli menjawab ● ● ● — TIGA. Pola ini selalu berbeda. Pilih TOLAK atau kembali ke radio T-03.',pulses:2,calm:4};}
 if(id==='mimic_reject22'){if(!s.badgeChecked&&!s.patternChecked)return {ok:false,message:'Periksa kartunya atau uji balasan ketukan dahulu. Tia asli: T-03 dan tiga ketukan.'};return settle('Kamu menyebut ketidakcocokan kartu dan pola radio. Sosok mengakui: “Aku hanya mengulang panggilan.” Peniru mundur; jalur dan Tia asli tetap aman.');}
 if(id==='mimic_follow22'){
  if(!s.safeDemoSeen||(!s.tutorialRead&&!s.realHeard)){s.safeDemoSeen=true;s.mode='demonstration';s.age=0;s.pulseAt=s.elapsed;return {ok:true,message:'LATIHAN AMAN: sosok berhenti tanpa menyerang. Kartunya 03-T dan jawabannya ● ●. Tia asli memakai T-03 dan ● ● ●. Periksa lalu tolak, atau pelajari radio di dekat lift. Mengikuti panggilan ini lagi setelah mempelajari aturan akan memancing peniru.',pulses:2,calm:8};}
  if(s.mode==='lure'||s.mode==='warning'||s.mode==='chase')return {ok:false,message:'Panggilan palsu sedang aktif. Uji ketukan lalu tolak, kembali ke radio asli, atau tinggalkan lorong.'};
  s.mode='lure';s.age=0;s.mistakes++;return {ok:true,message:'Sosok memanggilmu menjauh dari radio. Setelah ia berhenti dan mengangkat tangan, kamu punya tiga detik sebelum pengejaran. Uji ketukan, tolak, atau kembali ke radio T-03.',pulses:2};
 }
 return {ok:false,message:'Dekati radio atau sosok untuk memeriksa identitasnya.'};
}
export interface MimicSenses{inHall:boolean;hidden:boolean;clear:boolean;heard:boolean;harmless?:boolean;player:{x:number;z:number};distance:number;}
export function tickMimic(s:MimicState,dt:number,senses:MimicSenses):{goal?:{x:number;z:number};speed?:number;warning?:boolean;caught?:boolean;ended?:boolean}{
 if(!Number.isFinite(dt)||dt<=0)return {};const step=Math.min(.1,dt);s.elapsed+=step;s.age+=step;
 const change=(m:MimicMode)=>{s.mode=m;s.age=0;};
 if(s.mode==='demonstration'&&s.age>5)change('idle');
 if(s.mode==='recover'){if(s.age>8)change('idle');return {};}
 if(!['lure','warning','chase'].includes(s.mode))return {};
 if(!senses.inHall||senses.hidden||s.age>20){change('recover');return {ended:true};}
 if(s.mode==='lure'){const goal={x:54.5,z:16};if(Math.hypot(s.actor.x-goal.x,s.actor.z-goal.z)<.5||s.age>=5){change('warning');return {warning:true};}return {goal,speed:1};}
 if(s.mode==='warning'){if(s.age>=3)change('chase');else return {};}
 if(s.mode==='chase'){
  if(senses.clear||senses.heard)s.lastKnown={...senses.player};
  if(senses.clear&&senses.distance<1.2&&s.elapsed-s.caughtAt>12&&!senses.harmless){s.caughtAt=s.elapsed;change('recover');return {caught:true};}
  if(senses.harmless&&senses.distance<2.25)return {};
  if(!senses.clear&&!senses.heard&&Math.hypot(s.actor.x-s.lastKnown.x,s.actor.z-s.lastKnown.z)<.7){change('recover');return {ended:true};}
  return {goal:{...s.lastKnown},speed:1.75};
 }
 return {};
}
