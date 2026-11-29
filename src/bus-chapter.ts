import type { EpisodeDifficulty } from './episode';
export type BusAction='manifest'|'receipt'|'rescue'|'depot_entry'|'switch_a'|'switch_b'|'switch_c'|'power'|'route_map'|'dial_a'|'dial_b'|'dial_c'|'verify'|'depart'|'report'|'show_ticket'|'hint';
export type BusEnding='pagi_pertama'|'kursi_kosong'|'laporan_depo';
export interface BusPoint{x:number;z:number}
export interface BusState{
 version:1;active:boolean;seed:string;difficulty:EpisodeDifficulty;elapsed:number;manifest:boolean;receipt:boolean;depotDoorOpen:boolean;
 switches:[boolean,boolean,boolean];powered:boolean;map:boolean;dials:[number,number,number];verified:boolean;
 passenger:'waiting'|'walking'|'aboard';passengerPosition:BusPoint;leaveWarning:boolean;ending:BusEnding|null;finished:boolean;hints:number;caught:number;
 guardian:BusPoint&{mode:'idle'|'warning'|'chase'|'return';age:number;warningLeft:number;nextCheck:number;taught:boolean};
}
export const BUS_BOUNDS={minX:-9.2,maxX:9.2,minZ:-9.2,maxZ:9.2};
export const BUS_SPAWN={x:0,z:6.5,yaw:0};
export const BUS_RECOVERY={x:6.2,z:6.6,yaw:Math.PI};
export const BUS_STATIONS:Array<{id:BusAction;label:string;x:number;z:number;radius:number}>=[
 {id:'manifest',label:'Daftar Penumpang · Baca Manifest',x:-.72,z:5.9,radius:1.6},
 {id:'receipt',label:'Warung · Ambil Karcis Persinggahan',x:7.15,z:5.0,radius:1.7},
 {id:'rescue',label:'Ibu Rini · Ajak Naik Bus',x:6.3,z:1.4,radius:1.8},
 {id:'depot_entry',label:'Pintu Depo · Tunjukkan Karcis',x:-2.3,z:.3,radius:1.7},
 {id:'switch_a',label:'Depo · Tuas Rem Parkir',x:-7.5,z:4.9,radius:1.5},
 {id:'switch_b',label:'Depo · Tuas Pengisian Aki',x:-5.7,z:4.9,radius:1.5},
 {id:'switch_c',label:'Depo · Tuas Kontak Mesin',x:-3.9,z:4.9,radius:1.5},
 {id:'power',label:'Depo · Uji Rangkaian Starter',x:-5.7,z:2.5,radius:1.6},
 {id:'route_map',label:'Depo · Baca Papan Nomor Trayek',x:-7.65,z:-3.4,radius:1.7},
 {id:'dial_a',label:'Bus · Pemilih Tujuan A',x:-.72,z:-7.1,radius:1.5},
 {id:'dial_b',label:'Bus · Pemilih Tujuan B',x:0,z:-7.1,radius:1.5},
 {id:'dial_c',label:'Bus · Pemilih Tujuan C',x:.72,z:-7.1,radius:1.5},
 {id:'verify',label:'Bus · Cocokkan Urutan Persinggahan',x:.9,z:-5.7,radius:1.6},
 {id:'depart',label:'Bus · Jalankan Trayek Pagi',x:0,z:-7.85,radius:1.6},
 {id:'report',label:'Telepon Depo · Laporkan Manifest',x:-6.8,z:-7.3,radius:1.7},
];
export const BUS_COLOR_NAMES=['Biru','Kuning','Hijau'] as const;
const hash=(s:string)=>{let n=2166136261;for(const c of s.slice(0,80))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
function permute(n:number):[number,number,number]{const values=[0,1,2];for(let i=2;i>0;i--){const j=n%(i+1);[values[i],values[j]]=[values[j],values[i]];n=Math.floor(n/3)+7;}return values as [number,number,number];}
export function busVariant(seed:string){const n=hash(seed),order=permute(n),numbers=permute(n>>>4).map(x=>x+1) as [number,number,number],code=order.map(color=>numbers[color]) as [number,number,number];
 return {order,numbers,code,route:`BM-${10+n%80}`,receipt:order.map(i=>BUS_COLOR_NAMES[i]).join(' → '),map:BUS_COLOR_NAMES.map((c,i)=>`${c} = ${numbers[i]}`).join(' · '),switchTarget:[true,true,false] as const};}
export function createBusState(seed:string,difficulty:EpisodeDifficulty='story'):BusState{return {version:1,active:true,seed:seed.slice(0,80),difficulty,elapsed:0,manifest:false,receipt:false,depotDoorOpen:false,switches:[false,false,false],powered:false,map:false,dials:[1,1,1],verified:false,passenger:'waiting',passengerPosition:{x:6.3,z:1.4},leaveWarning:false,ending:null,finished:false,hints:0,caught:0,guardian:{x:0,z:-4.3,mode:'idle',age:0,warningLeft:0,nextCheck:18,taught:false}};}
export function normalizeBusState(raw:unknown):BusState|null{
 if(!raw||typeof raw!=='object')return null;const s=raw as BusState;
 if(s.version!==1||typeof s.seed!=='string'||s.seed.length>80||!['explore','story','hard'].includes(s.difficulty)||!Number.isFinite(s.elapsed)||s.elapsed<0||s.elapsed>1e8
 ||!['active','manifest','receipt','depotDoorOpen','powered','map','verified','leaveWarning','finished'].every(k=>typeof(s as any)[k]==='boolean')
 ||!Array.isArray(s.switches)||s.switches.length!==3||!s.switches.every(x=>typeof x==='boolean')||!Array.isArray(s.dials)||s.dials.length!==3||!s.dials.every(n=>Number.isInteger(n)&&n>=1&&n<=3)
 ||!['waiting','walking','aboard'].includes(s.passenger)||!s.passengerPosition||![s.passengerPosition.x,s.passengerPosition.z].every(Number.isFinite)||Math.abs(s.passengerPosition.x)>8.9||Math.abs(s.passengerPosition.z)>8.9
 ||!(s.ending===null||['pagi_pertama','kursi_kosong','laporan_depo'].includes(s.ending))||!Number.isInteger(s.hints)||s.hints<0||s.hints>3||!Number.isInteger(s.caught)||s.caught<0
 ||!s.guardian||![s.guardian.x,s.guardian.z,s.guardian.age,s.guardian.warningLeft,s.guardian.nextCheck].every(Number.isFinite)||Math.abs(s.guardian.x)>8.9||Math.abs(s.guardian.z)>8.9||s.guardian.age<0||s.guardian.warningLeft<0||s.guardian.nextCheck<0||typeof s.guardian.taught!=='boolean'||!['idle','warning','chase','return'].includes(s.guardian.mode))return null;
 if(s.receipt&&!s.manifest||s.depotDoorOpen&&!s.receipt||s.powered&&(!s.depotDoorOpen||!s.switches[0]||!s.switches[1]||s.switches[2])||s.map&&!s.powered||s.verified&&(!s.map||!s.receipt||!s.dials.every((n,i)=>n===busVariant(s.seed).code[i]))||s.passenger!=='waiting'&&!s.receipt||s.finished&&(!s.verified||!s.ending||s.active)||s.ending&&!s.finished)return null;
 return structuredClone(s);
}
export function busLocation(p:BusPoint):'bus'|'warung'|'depo'{return p.x>2.3?'warung':p.x< -2.3?'depo':'bus';}
export function busObjective(s:BusState){
 const id:BusAction=!s.manifest?'manifest':!s.receipt?'receipt':!s.depotDoorOpen?'depot_entry':!s.powered?'power':!s.map?'route_map':!s.verified?'verify':s.passenger==='walking'?'rescue':'depart';
 return {title:s.finished?busEndingTitle(s.ending!):id==='power'?'Susun rangkaian starter di depo':id==='verify'?'Gabungkan karcis dan papan trayek':id==='rescue'?'Tunggu Ibu Rini masuk bus':BUS_STATIONS.find(t=>t.id===id)!.label,
 detail:id==='manifest'?'Kamu terbangun di bangku belakang. Baca daftar penumpang sebelum turun.':id==='receipt'?'Pintu kanan bus menuju warung. Karcis persinggahan memuat urutan warna.':id==='depot_entry'?'Pintu kiri bus menuju depo. Karcis memberi akses, dan selalu bisa dipakai kembali.':id==='power'?'Tiga tuas: REM AKTIF, AKI MENGISI, KONTAK MATI. Atur tuas lalu tekan Uji.':id==='route_map'?'Rangkaian sudah aman. Baca nomor trayek pada papan depo.':id==='verify'?'Urutan warna ada pada karcis, nomor tiap warna ada di papan depo. Putar pemilih A/B/C lalu cocokkan.':id==='rescue'?'Rini sedang berjalan lewat pintu kanan. Tunggu ia tiba sebelum menjalankan bus.':'Pilih jalankan trayek melalui kabin pengemudi atau laporkan manifest lewat telepon depo. Rini menunggu di warung jika belum diajak.',stationId:'bus_'+id,step:!s.manifest?1:!s.receipt?2:!s.depotDoorOpen?3:!s.powered?4:!s.map?5:!s.verified?6:7,total:7};
}
export function busEndingTitle(e:BusEnding){return e==='pagi_pertama'?'Trayek Pagi Pertama':e==='laporan_depo'?'Manifest yang Tidak Dihapus':'Satu Kursi Masih Menunggu';}
export function busEpilogue(s:BusState){return s.ending==='pagi_pertama'?'Ibu Rini duduk di belakang pengemudi ketika papan tujuan berubah menjadi PAGI. Kondektur berhenti meminta karcis yang sama. Untuk sekali ini, daftar penumpang dan orang yang pulang benar-benar cocok.':s.ending==='laporan_depo'?'Petugas pos menerima nomor trayek, karcis, dan manifest yang tidak pernah ditutup. Mesin dimatikan untuk pemeriksaan. Rini menunggu di warung bersama penjaganya; tidak ada penumpang yang dicoret agar jadwal tampak selesai.':'Bus bergerak tanpa menunggu Rini mencapai bangkunya. Lampu warung semakin kecil pada kaca belakang, tetapi satu nama di manifest belum dapat diberi tanda pulang.';}
export interface BusEffect{ok:boolean;message:string;finish?:boolean;cue?:'bell'|'ticket'|'calm';}
export function busAction(s:BusState,id:BusAction):BusEffect{
 const no=(message:string):BusEffect=>({ok:false,message}),yes=(message:string):BusEffect=>({ok:true,message}),v=busVariant(s.seed);if(!s.active||s.finished)return no('Perjalanan bus sudah selesai.');
 if(id==='hint'){s.hints=Math.min(3,s.hints+1);return yes(s.hints===1?'Tiga lokasi menyimpan bagian yang berbeda: manifest bus, karcis warung, dan nomor trayek depo.':s.hints===2?'Untuk starter, aktifkan rem dan pengisian aki lalu matikan kontak. Untuk tujuan, baca warna karcis dari kiri ke kanan dan ganti dengan nomornya di depo.':`Bantuan lengkap: rem ON, aki ON, kontak OFF. Pemilih A–B–C = ${v.code.join('–')}.`);}
 if(id==='manifest'){s.manifest=true;return yes(`Manifest ${v.route}: satu kursi belum ditandai pulang. Karcis di warung memuat urutan persinggahan; depo menyimpan arti nomor tujuan. Saat kondektur mengangkat perforator, tunjukkan karcis dengan T.`);}
 if(id==='receipt'){if(!s.manifest)return no('Baca manifest di bangku belakang bus lebih dahulu.');s.receipt=true;return yes(`Karcis ${v.route}: ${v.receipt}. Cocokkan urutan itu dengan nomor warna pada papan depo. Karcis ini juga diperlihatkan saat pemeriksaan kondektur.`);}
 if(id==='rescue'){if(!s.receipt)return no('Baca karcis agar Rini mengenali trayekmu.');if(s.passenger==='aboard')return yes('Rini sudah duduk di dalam bus.');s.passenger='walking';return yes('Ibu Rini berjalan menuju bus. Pintu kanan tetap terbuka; tunggu ia benar-benar tiba.');}
 if(id==='depot_entry'){if(!s.receipt)return no('Akses depo memerlukan karcis persinggahan dari warung.');s.depotDoorOpen=true;return yes('Pintu depo dibuka. Ikuti panel starter dan papan trayek. Jalur kembali ke bus tetap tersedia.');}
 if(id.startsWith('switch_')){if(!s.depotDoorOpen)return no('Buka pintu depo dengan karcis dahulu.');if(s.powered)return yes('Rangkaian sudah dikunci pada keadaan aman.');const i=id==='switch_a'?0:id==='switch_b'?1:2;s.switches[i]=!s.switches[i];return yes(`${['Rem parkir','Pengisian aki','Kontak mesin'][i]}: ${s.switches[i]?'ON':'OFF'}. Uji rangkaian setelah ketiganya sesuai petunjuk.`);}
 if(id==='power'){if(!s.depotDoorOpen)return no('Karcis membuka akses depo.');if(!s.switches[0]||!s.switches[1]||s.switches[2])return no('Starter belum aman: rem harus aktif, aki mengisi, dan kontak mesin dimatikan saat pengujian. Tuas dapat diatur kembali.');s.powered=true;return yes('Rangkaian starter aman. Lampu depo dan papan trayek kini menyala.');}
 if(id==='route_map'){if(!s.powered)return no('Papan belum menyala. Susun dan uji rangkaian starter terlebih dahulu.');s.map=true;return yes(`Peta trayek ${v.route}: ${v.map}. Baca karcis untuk menentukan urutan pemilih A, B, C pada kabin bus.`);}
 if(id.startsWith('dial_')){if(!s.map)return no('Baca karcis dan papan trayek agar pemilih tujuan dapat digunakan.');if(s.verified)return yes('Tujuan sudah cocok dan terkunci.');const i=id==='dial_a'?0:id==='dial_b'?1:2;s.dials[i]=s.dials[i]%3+1;return yes(`Pemilih ${['A','B','C'][i]} → ${s.dials[i]}. Susunan ${s.dials.join('–')}.`);}
 if(id==='verify'){if(!s.map||!s.receipt)return no('Pemilih memerlukan karcis warung dan papan nomor depo.');if(!s.dials.every((n,i)=>n===v.code[i]))return no('Urutan belum cocok. Ganti setiap warna pada karcis dengan nomor yang tertulis di papan depo.');s.verified=true;return yes('Trayek cocok. Mesin siap berangkat. Kamu bisa menjemput Rini, menjalankan bus, atau menelepon pos dari depo.');}
 if(id==='show_ticket'){if(!s.receipt)return no('Karcis belum diambil dari warung.');if(s.guardian.mode!=='warning'&&s.guardian.mode!=='chase')return no('Belum ada pemeriksaan. Simpan karcis sampai perforator diangkat.');s.guardian.taught=true;s.guardian.mode='return';s.guardian.age=0;s.guardian.warningLeft=0;s.guardian.nextCheck=20;return {...yes('Karcis diperlihatkan. Kondektur menurunkan perforator dan kembali ke depan. Kamu punya waktu melanjutkan pemeriksaan.'),cue:'ticket'};}
 if(id==='depart'||id==='report'){if(!s.verified)return no('Selesaikan rangkaian starter dan susunan trayek sebelum menentukan penutup perjalanan.');if(id==='depart'&&s.passenger!=='aboard'&&!s.leaveWarning){s.leaveWarning=true;return no('Rini belum duduk di bus. Tunggu atau ajak ia dari warung. Tekan Jalankan sekali lagi jika memilih berangkat meninggalkannya.');}s.finished=true;s.active=false;s.ending=id==='report'?'laporan_depo':s.passenger==='aboard'?'pagi_pertama':'kursi_kosong';return {...yes(busEpilogue(s)),finish:true};}
 return no('Perangkat bus belum dikenali.');
}
export interface BusSenses{active:boolean;player:BusPoint;moving?:boolean;flashlight?:boolean;reduced?:boolean;}
export interface BusTickEffect{cue?:'bell'|'warning'|'calm';caught?:boolean;sanityPenalty?:number;recovery?:typeof BUS_RECOVERY;}
export function tickBus(s:BusState,rawDt:number,senses:BusSenses):BusTickEffect{
 if(!s.active||s.finished||!senses.active||!Number.isFinite(rawDt)||rawDt<=0)return {};const dt=Math.min(.1,rawDt);s.elapsed+=dt;s.guardian.age+=dt;
 if(!s.receipt)return {};
 const g=s.guardian;if(g.mode==='idle'){g.nextCheck=Math.max(0,g.nextCheck-dt);if(g.nextCheck===0){g.mode='warning';g.age=0;g.warningLeft=s.difficulty==='hard'?6:8;return {cue:'bell'};}}
 else if(g.mode==='warning'){g.warningLeft=Math.max(0,g.warningLeft-dt);if(g.warningLeft===0){g.mode='chase';g.age=0;return {cue:'warning'};}}
 else if(g.mode==='chase'&&g.age>16){g.mode='return';g.age=0;g.nextCheck=18;return {cue:'calm'};}
 else if(g.mode==='return'&&Math.hypot(g.x,g.z+4.3)<.25){g.mode='idle';g.age=0;g.nextCheck=Math.max(g.nextCheck,18);}
 return {};
}
export function busCatch(s:BusState):BusTickEffect{
 if(s.finished||s.guardian.mode!=='chase'||!s.guardian.taught||s.difficulty==='explore')return {};
 s.caught++;s.guardian.mode='return';s.guardian.age=0;s.guardian.nextCheck=22;return {caught:true,sanityPenalty:s.difficulty==='hard'?15:8,recovery:BUS_RECOVERY};
}
