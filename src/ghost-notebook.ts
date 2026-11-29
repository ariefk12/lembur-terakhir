import {line as potteryLine} from './pottery-script';
import {line as signLine} from './sign-script';
import {line as libraryLine} from './library-script';
import {line as iceLine} from './ice-script';
import {DEMO_STORAGE_PREFIX, IS_DEMO} from './demo-config';
import {gameStorage} from './game-storage';
import {displayText} from './language';
import type {InvestigationAlbumStore} from './investigation-album';
import {ROOM_DEFINITIONS,type RoomId} from './rooms';
import {SIDE_CHAPTERS,type SideChapter} from './side-chapters';
import {HOTEL_CASES} from './hotel-focus';
import './ghost-notebook.css';

interface GhostPage {id:string;name:string;chapter:string;place:string;cue?:string;response?:string;room?:RoomId;discovery?:boolean}
type Sighting={location:string;time:number;learned:boolean};
export const GHOST_NOTEBOOK_KEY='lembur_terakhir_ghost_notebook_v83';
const notebookLock = (IS_DEMO ? DEMO_STORAGE_PREFIX : '') + GHOST_NOTEBOOK_KEY;
const pages=new Map<string,GhostPage>();
function add(id:string,name:string,chapter:string,place:string,cue?:string,response?:string,room?:RoomId,discovery=false){
  pages.set(id,{id,name,chapter,place,cue,response,room,discovery});
}
add('hantu_kuntilanak_atrium','Kuntilanak Penunggu Atrium','Penunggu Jam Nol','Atrium','Tawa pelan di taman dan gaun putih di balik kaca.','Hadapi Laras dan sorot dengan senter untuk menahan pendekatannya.','atrium');
add('hantu_pocong_parkir','Pocong di Parkir Karyawan','Penunggu Jam Nol','Parkir Karyawan','Kain bergesekan, lalu tubuhnya merunduk sebelum melompat.','Jaga ia dalam pandangan atau mundur ke balik pintu saat ia merunduk.','parking');
add('hantu_satpam_resepsionis','Satpam yang Tak Pernah Absen','Penunggu Jam Nol','Resepsionis Malam','Bisikan dan kepala yang menoleh ke sumber suara.','Jalan pelan atau lempar baut menjauh dari jalurmu.','reception');
add('mimic_companion22','Penunggu Peniru Rekan','Penunggu Jam Nol','Basement B2','Kartu 03-T dan dua ketukan.','Uji balasan dari ambang pintu. Tia menjawab tiga kali lewat radio T-03.','basement_hall');
add('penunggu_halte','Petugas Halte Jam Nol','Jalan Pulang','Halte Jam Nol','Lampu penyeberangan berubah merah.','Berhenti dan matikan senter sampai lampu hijau.','night_stop');
add('bus_kondektur','Kondektur Bus Terakhir','Bus Terakhir','Bus dan depo','Perforator karcis terangkat.','Tunjukkan karcis yang diambil di warung.');
add('baggage_penunggu26','Penunggu Barang Titipan','Bagasi Tanpa Pemilik','Ruang sortir bagasi','Ia menoleh dan mengikuti koper berlabel kosong.','Ubah jalur ban agar koper membawanya menjauh.');
add('penunggu_jejak_basah23','Penunggu Jejak Basah','Sebelum Subuh','Percetakan Lama','Tapak yang basah bertambah di belakangmu.','Gunakan keset untuk mengeringkan sepatu sebelum melintas.','print_room23');
add('penunggu_saluran_nol24','Penunggu Saluran Nol','Sambungan Terakhir','Bilik Operator','Tiga lampu menyala saat saluran 000 terhubung.','Letakkan gagang atau cabut kabel sambungan.','operator24');
add('aula_pemain_pengganti25','Danu · Pemain Pengganti','Kursi G-13','Aula Serbaguna','Ia menunggu di tepi lingkaran sorot.','Padamkan lampu tengah untuk memutus jalurnya.','aula25');
add('studio68','Si Pemotret','Jepretan Keempat','Studio Foto Personalia','Pedal bergerak setelah kabel dicabut.','Periksa kaca rias, lalu lihat ke arah tripod.','personnel68');

add('ice84_maya',iceLine('maya'),iceLine('title'),iceLine('intake'),iceLine('mayaCue'),undefined,'loading');
add('ice84_foreman',iceLine('foreman'),iceLine('title'),iceLine('valve'),iceLine('foremanCue'),iceLine('foremanRule'),'loading',true);
add('ice84_clerk',iceLine('clerk'),iceLine('title'),iceLine('mold'),iceLine('clerkCue'),iceLine('accepted'),'loading');

add('library85_ratna',libraryLine('ratna'),libraryLine('title'),libraryLine('booth'),libraryLine('ratnaCue'),undefined,'clinic');
add('library85_fold',libraryLine('fold'),libraryLine('title'),libraryLine('covers'),libraryLine('foldCue'),libraryLine('foldRule'),'clinic',true);
add('library85_warden',libraryLine('warden'),libraryLine('title'),libraryLine('porch'),libraryLine('wardenWarn'),libraryLine('wardenRule'),'clinic');

add('sign86_lina',signLine('lina'),signLine('title'),signLine('plans'),signLine('linaCue'),undefined,'storage');
add('sign86_follower',signLine('follower'),signLine('title'),signLine('trialRoom'),signLine('followerCue'),signLine('followerRule'),'storage',true);
add('sign86_lifter',signLine('lifter'),signLine('title'),signLine('gallery'),signLine('lifterCue'),signLine('lifterRule'),'storage',true);

add('pottery87_lastri',potteryLine('lastri'),potteryLine('title'),potteryLine('marks'),potteryLine('lastriCue'),undefined,'pantry');
add('pottery87_gatherer',potteryLine('gatherer'),potteryLine('title'),potteryLine('dry'),potteryLine('gatherCue'),potteryLine('gatherRule'),'pantry',true);
add('pottery87_turner',potteryLine('turner'),potteryLine('title'),potteryLine('wheelRoom'),potteryLine('turnCue'),potteryLine('turnRule'),'pantry',true);
type LegacySideChapter=Exclude<SideChapter,'ice'|'library'|'sign'|'pottery'>;
const sidePages:Record<LegacySideChapter,[string,string,string,string?][]> = {
  fair:[['four','Si Empat','Pelataran Komidi Putar','Empat ketukan terdengar dari pelat lantai.'],['ripper','Penyobek Karcis','Loket di bengkel','Perhatikan dua sobekan. Sembunyikan nomor sebelum sobekan ketiga.'],['painter','Bu Narti, pelukis kuda','Bengkel Kuda Kayu','Gerakan tangan terlihat di mural yang mengelupas.']],
  kite:[['rini','Rini, penerbang teras','Teras Dapur Rini'],['collector','Si Pemungut Ekor','Atap Seng atau Selasar Kisi','Jika rumbainya berdiri, tahan kelosan atau putar gulungan umpan.'],['darma','Pak Darma, penjaga termos','Gardu Ronda Ujung Gang']],
  auction:[['ida','Bu Ida, juru lelang','Balai Lelang'],['samin','Pak Samin, pemilik papan','Meja Sortir Rendah'],['amat','Bang Amat, kuli troli','Gang Troli','Ia mengikuti bendera yang terangkat.']],
  batik:[['ningsih','Bu Ningsih, pembatik','Ruang Sambung'],['seep','Si Perembes','Lorong Jemuran Berel','Pisahkan kain basah sebelum ujungnya bersentuhan.'],['dul','Pak Dul, penjaga cap','Gudang Cap Tembaga']],
  planet:[['danu','Pak Danu, pengantar penonton','Teras Timur'],['operator','Bu Ratri, pemutar fajar','Bilik Engkol Fajar'],['walker','Penarik Garis','Lorong Rasi Putus','Padamkan satu sisi lintasan agar tangannya berhenti.']],
  flats:[['euis','Bu Euis','Kamar Jahit'],['mira','Mira dari 4B','Unit 4B'],['neighbor','Tetangga di Balik Seprai','Galeri Jemuran','Seprai menggembung. Tarik keranjang atau gunakan kaleng sebagai umpan.']],
  rally:[['ajeng','Ajeng, Kapten Regu Malam','Lapangan'],['judge','Hakim Garis Kapur','Lorong Kapur','Tutup garis putih dengan keset untuk memutus langkahnya.'],['rival','Lawan Tanpa Wajah','Lapangan']],
  daycare:[['child','Anak Berkaus Bintang','Ruang Penitipan'],['tatik','Bu Tatik','Ruang Pengasuh'],['coat','Jas Hujan Kosong','Selasar Jendela','Air menetes di bawah kusen. Pancing dengan bunyi mainan.']],
  exhibit:[['foreman74','Mandor Garis Lurus','Gudang Maket','Ujung meteran muncul lebih dulu. Putus pandangan dengan rak.'],['model_twin74','Si Kembar Maket','Studio Maket'],['ratih74','Bu Ratih, Perakit Malam','Ruang Istirahat']],
  training:[['instructor','Instruktur Tanpa Wajah','Kelas Pelatihan'],['trainee','Peserta yang Terlambat','Ruang Simulasi'],['voice','Suara dari Bilik','Bilik Operator']],
};
const tags:Record<LegacySideChapter,string>={fair:'fair82_',kite:'kite81_',auction:'auction80_',batik:'batik79_',planet:'planet78_',flats:'flats77_',rally:'rally76_',daycare:'daycare75_',exhibit:'',training:'training_'};
for(const key of Object.keys(sidePages) as LegacySideChapter[]){
  const chapter=SIDE_CHAPTERS[key];
  for(const [id,name,place,response] of sidePages[key]){
    add(tags[key]+id+(key==='training'?'73':''),name,chapter.title,place,undefined,response,chapter.entrance.room);
  }
}
for(const [chapter,room,entries] of [
  ['Seragam Tanpa Pemilik','wardrobe69',[['ibu_kelim69','Ibu Kelim','Depo Seragam'],['penyetrika69','Si Penyetrika','Ruang Setrika Uap'],['penjaga_nomor69','Penjaga Nomor','Loket Barang Temuan']]],
  ['Pemutaran Pukul 00.07','foyer70',[['pemeran_mundur70','Pemeran Mundur','Galeri Bayangan'],['si_peniru70','Si Peniru','Bilik Efek Suara'],['juru_putar70','Juru Putar','Ruang Proyeksi']]],
  ['Kebun yang Mengingat Hujan','veranda71',[['kebun_terbalik71','Tukang Kebun Terbalik','Rumah Tadah Hujan'],['perangkai_akar71','Perangkai Akar','Pergola Akar'],['anak_pot71','Anak Pot','Petak Persemaian']]],
] as const){
  for(const [id,name,place] of entries)add(id,name,chapter,place,undefined,undefined,room);
}

const hotel=[
 ['hotel_guest27','Tamu Kamar 307','Intip melalui kaca pintu kamar.'],
 ['hotel_mirror28','Penjaga Cermin','Periksa gerakan di pantulan.'],['hotel_vent29','Penunggu Kisi'],['hotel_platform30','Penumpang Tanpa Berat'],
 ['hotel_echo31','Pengulang Langkah'],['hotel_shutter32','Penjaga Ambang'],['hotel_water33','Penunggu Genangan'],['hotel_mail34','Penerima Kosong'],
 ['hotel_rope35','Penunggu Katrol'],['hotel_brake36','Penumpang Troli'],['hotel_shade37','Penunggu Bayangan'],['hotel_turn38','Penunggu Kompartemen Dua'],
 ['hotel_clock39','Penjaga Detik'],['hotel_magnet40','Penunggu Serpih Besi'],['hotel_trail41','Pemungut Jejak'],['hotel_witness42','Saksi Pucat'],
 ['hotel_meal43','Penunggu Meja Empat'],['hotel_collar44','Pemeriksa Kerah'],['hotel_loft45','Penunggu Balok'],['hotel_shred46','Penjaga Mesin Cacah'],['hotel_print47','Juru Cetak'],
];
const hotelNames:Record<string,string>={
  hotel_guest27:'guest',hotel_mirror28:'mirror',hotel_vent29:'vent',hotel_platform30:'platform',hotel_echo31:'echo',hotel_shutter32:'shutter',
  hotel_water33:'water',hotel_mail34:'mail',hotel_rope35:'rope',hotel_brake36:'brake',hotel_shade37:'shade',hotel_turn38:'turn',
  hotel_clock39:'clock',hotel_magnet40:'magnet',hotel_trail41:'trail',hotel_witness42:'witness',hotel_meal43:'meal',hotel_collar44:'collar',
  hotel_loft45:'loft',hotel_shred46:'shred',hotel_print47:'print',
};
for(const [id,name,cue] of hotel){
  const chapter=HOTEL_CASES.find(entry=>entry.id===hotelNames[id])?.title??'Penginapan Transit';
  add(id,name,chapter,id==='hotel_guest27'?'Koridor kamar 307':'Penginapan Transit',cue);
}
for(const [id,name,chapter,place,response] of [
  ['hotel_retour49','Petugas Retur','Tabung Tanpa Pengirim','Ruang Retur','Bunyikan bel di loket A untuk menjauhkannya dari laci.'],
  ['hotel_frame50','Pemeriksa Bingkai','Bingkai yang Kosong','Lorong Mikrofilm','Bandingkan posisi sosok dengan nomor bingkai pada pembaca.'],
  ['hotel_survey51','Juru Ukur','Dinding yang Tidak Tercatat','Sayap Renovasi','Tunggu di ceruk saat garis kapur mendekat.'],
  ['hotel_monitor52','Penjaga Monitor','Sudut yang Hilang','Pos Rekaman','Lihat pantauan di bilik sebelum melintasi lorong.'],
  ['hotel_cash54','Kasir Tengah Malam','Upah yang Tertahan','Kantor Kas Malam','Serahkan pita hitung melalui laci pelanggan.'],
  ['hotel_typist55','Juru Ketik','Tembusan yang Tertinggal','Biro Pengaduan Shift Malam','Tunggu kereta mesin tik tiba di akhir baris.'],
  ['hotel_queue56','Penjaga Giliran','Nomor yang Dilewati','Galeri Antrean Malam','Letakkan karcis pada penjepit di ujung antrean.'],
  ['hotel_operator57','Operator Tanpa Kursi','Satu Takik Tanpa Bunyi','Bengkel Pita Panggil','Perhatikan sepatu di bawah mesin sebelum memutus daya.'],
  ['hotel_key58','Juru Kunci di Balik Kaca','Kunci yang Pulang Dua Kali','Loket Kunci Malam','Ketuk kaca dari sisi pelanggan dan perhatikan tangannya.'],
  ['hotel_rain59','Penunggu Berseragam Hujan','Cap di Gardu Kosong','Halaman Ronda','Lihat lentera di gardu seberang sesudah mengecap.'],
  ['hotel_gauge60','Penjaga Mistar','Garis Air di Pintu Bawah','Ruang Ukur','Amati wajah di garis puncak saat air surut.'],
  ['hotel_net61','Penjala di Balik Kisi','Daun yang Kembali ke Hulu','Galeri Saringan','Ikuti tali saat air dihentikan.'],
  ['hotel_dock62','Juru Tambat','Ketukan di Bawah Dermaga','Dermaga Retensi','Tambatkan perahu di timur dan lihat ke bawah titian.'],
  ['hotel_light62','Penjaga Suar','Lampu di Balik Kabut','Pos Sinyal','Tutup lentera dan periksa pantulan di bawah pagar.'],
  ['hotel_pias63','Juru Pias','Tiga Menit Tanpa Tinta','Rumah Pias','Hentikan drum lalu lihat kertas tertarik di bawah sekat.'],
  ['hotel_bottle64','Pengantar Botol','Botol yang Naik Sendiri','Sumur Sampel','Kaitkan keranjang di atas dan periksa kaca bawah.'],
  ['hotel_transit65','Si Penyusun','Lorong yang Bergeser','Ruang Transit Sampel','Buka sisi timur rak 2 dan lihat dari ujung lorong.'],
])add(id,name,chapter,place,undefined,response);
export const ghostPage=(id:string)=>pages.get(id);
export const chapterGhostNames=(chapter:string)=>[...pages.values()].filter(page=>page.chapter===chapter).map(page=>page.name);

export class GhostNotebook {
  private records = new Map<string, Sighting>();
  private readonly pending = new Map<string, Sighting>();
  private saveRequest: (() => void) | null = null;
  private modal:HTMLDialogElement|null=null;
  constructor(private album:InvestigationAlbumStore,private onModal:(open:boolean)=>void,private mark:(room:RoomId)=>void){
    this.refreshRecords();
    window.addEventListener('pagehide', () => this.savePending());
  }
  private read() {
    const parsed: unknown = JSON.parse(gameStorage.getItem(GHOST_NOTEBOOK_KEY) ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('Unreadable ghost notebook');
    const raw = parsed as Record<string, unknown>;
    const records = new Map<string, Sighting>();
    for (const [id, value] of Object.entries(raw)) {
      const row = value as Sighting | null;
      if (pages.has(id) && row && typeof row.location === 'string' && Number.isFinite(row.time)) {
        records.set(id, { location: row.location.slice(0, 100), time: row.time, learned: row.learned === true });
      }
    }
    return { raw, records };
  }
  private mergePending(records: Map<string, Sighting>): Map<string, Sighting> {
    for (const [id, sighting] of this.pending) {
      const stored = records.get(id);
      const latest = stored && stored.time > sighting.time ? stored : sighting;
      records.set(id, { ...latest, learned: sighting.learned || stored?.learned === true });
    }
    return records;
  }
  private refreshRecords(): void {
    try {
      this.records = this.mergePending(this.read().records);
    } catch { /* Keep the discoveries already available in this window. */ }
  }
  private savePending(): void {
    this.saveRequest = null;
    if (!this.pending.size) return;
    try {
      const { raw, records } = this.read();
      this.mergePending(records);
      for (const id of this.pending.keys()) raw[id] = records.get(id);
      gameStorage.setItem(GHOST_NOTEBOOK_KEY, JSON.stringify(raw));
      this.records = records;
      this.pending.clear();
    } catch { /* Retry pending discoveries after access returns. */ }
  }
  private queueSave(): void {
    if (this.saveRequest || !this.pending.size) return;
    const save = () => { if (this.saveRequest === save) this.savePending(); };
    this.saveRequest = save;
    try {
      if (navigator.locks) {
        void navigator.locks.request(notebookLock, save).catch(save);
        return;
      }
    } catch { /* Use a synchronous merge when Web Locks are unavailable. */ }
    save();
  }
  see(id: string, location: string, learned = false): void {
    if (!pages.has(id)) return;
    const place = location.slice(0, 100);
    const prior = this.records.get(id);
    if (prior?.location !== place || (learned && !prior.learned)) {
      const sighting = { location: place, time: Date.now(), learned: learned || prior?.learned === true };
      this.records.set(id, sighting);
      this.pending.set(id, sighting);
    }
    this.queueSave();
  }
  close(){this.modal?.close();}
  open(allowMark:boolean){
    if(this.modal)return;
    this.refreshRecords();
    this.queueSave();
    const photos=new Map<string,ReturnType<InvestigationAlbumStore['list']>[number]>();
    for(const photo of this.album.list().sort((a,b)=>a.capturedAt-b.capturedAt)){
      if(photo.kind==='photo'&&photo.anomalyId&&(photo.imageAvailable||!photos.has(photo.anomalyId)))photos.set(photo.anomalyId,photo);
    }
    const dialog=document.createElement('dialog'),header=document.createElement('header'),title=document.createElement('h2');
    title.id='lt83-ghost-title';title.textContent=displayText('Buku Penunggu');
    dialog.id='lt83-ghost-book';dialog.setAttribute('aria-labelledby',title.id);dialog.translate=false;
    const button=(label:string,action:()=>void)=>{const control=document.createElement('button');control.type='button';control.textContent=displayText(label);control.onclick=action;return control;};
    header.append(title,button('Tutup',()=>dialog.close()));dialog.append(header);
    const tools=document.createElement('div'),search=document.createElement('input'),select=document.createElement('select'),list=document.createElement('div');
    const chapterPicker=document.querySelector<HTMLDetailsElement>('#lt22-expansion-home');
    search.type='search';search.placeholder=displayText('Cari nama, bab, atau tempat');search.setAttribute('aria-label',search.placeholder);
    select.setAttribute('aria-label',displayText('Filter penunggu'));
    for(const [id,label] of [['all','Semua penunggu'],['seen','Pernah dilihat'],['unknown','Belum terlihat']])select.add(new Option(displayText(label),id));
    tools.className='lt83-ghost-filter';tools.append(search,select);list.className='lt83-ghost-list';dialog.append(tools,list);
    const render=()=>{
      list.replaceChildren();
      for(const p of pages.values()){
        const photo=photos.get(p.id),sighting=this.records.get(p.id),seen=!!photo||!!sighting;
        if(select.value==='seen'&&!seen||select.value==='unknown'&&seen)continue;
        const title=displayText(seen?p.name:'Penampakan belum dikenal');
        const query=search.value.trim().toLocaleLowerCase();
        if(query&&![title,p.chapter,p.place,displayText(p.chapter),displayText(p.place)].join(' ').toLocaleLowerCase().includes(query))continue;
        const article=document.createElement('article'),name=document.createElement('h3'),where=document.createElement('p');
        name.textContent=title;where.textContent=displayText(p.chapter)+' · '+displayText(seen?(sighting?.location||photo?.room||p.place):p.place);
        article.append(name,where);
        if(photo?.imageAvailable){
          const img=new Image();img.src=photo.imageDataUrl;img.loading='lazy';img.alt=title;article.append(img);
        }
        if(seen)for(const text of [p.cue,!p.discovery||sighting?.learned?p.response:undefined])if(text){const para=document.createElement('p');para.textContent=displayText(text);article.append(para);}
        const last=sighting?.location||photo?.room;
        const room=(p.id.startsWith('ice84_')||p.id.startsWith('library85_')||p.id.startsWith('sign86_')||p.id.startsWith('pottery87_'))&&seen
          ? ROOM_DEFINITIONS.find(entry=>entry.name===last||entry.id===last)?.id??p.room
          : p.room;
        if(allowMark&&room){article.append(button('Tandai tempat di denah',()=>{dialog.close();this.mark(room);}));
        }
        if(chapterPicker&&chapterPicker.querySelector<HTMLElement>('[data-chapter-title="'+CSS.escape(p.chapter)+'"]')){
          article.append(button('Cari bab ini',()=>{
            dialog.close();
            chapterPicker.open=true;
            const filter=chapterPicker.querySelector<HTMLInputElement>('[data-chapter-search]');
            if(filter){filter.value=p.chapter;filter.dispatchEvent(new Event('input'));filter.focus();}
          }));
        }
        list.append(article);
      }
      if(!list.children.length){const p=document.createElement('p');p.textContent=displayText('Belum ada hasil.');list.append(p);}
    };
    search.oninput=render;select.onchange=render;
    dialog.addEventListener('close',()=>{if(this.modal===dialog)this.modal=null;dialog.remove();this.onModal(false);},{once:true});
    this.modal=dialog;document.body.append(dialog);this.onModal(true);render();dialog.showModal();
  }
}
