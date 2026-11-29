import {objective as potteryObjective,ending as potteryEnding} from './pottery-case';
import {line as potteryLine} from './pottery-script';
import {objective as signObjective,ending as signEnding} from './sign-case';
import {line as signLine} from './sign-script';
import {objective as libraryObjective,ending as libraryEnding} from './library-case';
import {line as libraryLine} from './library-script';
import {objective as iceObjective,ending as iceEnding} from './ice-case';
import {line as iceLine} from './ice-script';
import {objective as fairObjective,ending as fairEnding} from './fair-case';
import {objective as kiteObjective,ending as kiteEnding} from './kite-case';
import {objective as auctionObjective,ending as auctionEnding} from './auction-case';
import {objective as batikObjective,ending as batikEnding} from './batik-case';
import {objective as planetObjective,ending as planetEnding} from './planet-case';
import {objective as flatsObjective,ending as flatsEnding} from './flats-case';
import {line as fairLine} from './fair-script';
import {line as kiteLine} from './kite-script';
import {line as auctionLine} from './auction-script';
import {line as batikLine} from './batik-script';
import {line as planetLine} from './planet-script';
import {line as flatsLine} from './flats-script';
import {objective as rallyObjective,ending as rallyEnding} from './rally-case';
import {line as rallyLine} from './rally-script';
import {objective as dayObjective,ending as dayEnding} from './daycare-case';
import {line as dayLine} from './daycare-script';
import {objective as exhibitObjective,exhibitEnding} from './exhibit-case';
import {line as exhibitLine} from './exhibit-script';
import {objective as trainingObjective,trainingEnding} from './training-case';
import {line as trainingLine} from './training-script';
import {gardenObjective,gardenEpilogue,gardenDone,gardenPlan,stoneNames,channels,GARDEN_TITLE,GARDEN_TOTAL} from './glasshouse-case';
import {cinemaObjective,cinemaEpilogue,cinemaDone,cinemaPattern,cueNames,CINEMA_TITLE,CINEMA_TOTAL} from './cinema-case';
import {uniformObjective,UNIFORM_STEPS,UNIFORM_TITLE} from './uniform-case';
import {photoNext} from './personnel-photo';
import type { EpisodeState } from './episode';
import type { TelephoneCaseState } from './telephone-case';
import { telephoneObjective } from './telephone-case';
import type { LetterPuzzleState } from './letter-puzzle';
import { LETTER_BACK_TEXT } from './letter-puzzle';
import type { PrintworksState } from './printworks';
import type { AulaCaseState } from './aula-case';
import { aulaObjective, aulaWaypoint, AULA_CREW_TEXT, AULA_SHEET_TEXT } from './aula-case';
import type { RoomId } from './rooms';

export interface CasebookEntry {
  id: string;
  title: string;
  complete: boolean;
  finding: string;
  next: string;
  destination: RoomId;
  notes: string[];
}
export interface CasebookContext {
  episode: EpisodeState;
  telephone: TelephoneCaseState;
  letter: LetterPuzzleState;
  printworks: PrintworksState;
  aula: AulaCaseState;
}

/** Case entries derive only from facts in the active slot. */
export function casebookEntries(context: CasebookContext, includeLeads = false): CasebookEntry[] {
  const { episode, telephone, letter, printworks, aula } = context;
  const result: CasebookEntry[] = [];
  if(episode.enabled){
    const pottery=episode.pottery,potteryGoal=potteryObjective(pottery);
    result.push({id:'pottery87',title:potteryLine('title'),complete:pottery.step===12,finding:potteryEnding(pottery)||pottery.step+' / 12',
      next:potteryGoal.title+'. '+potteryGoal.detail,destination:potteryGoal.room,notes:pottery.history.map(potteryLine)});
    const sign=episode.sign,signGoal=signObjective(sign);
    result.push({id:'sign86',title:signLine('title'),complete:sign.step===12,finding:signEnding(sign)||sign.step+' / 12',
      next:signGoal.title+'. '+signGoal.detail,destination:signGoal.room,notes:sign.history.map(signLine)});
    const library=episode.library,libraryGoal=libraryObjective(library);
    result.push({id:'library85',title:libraryLine('title'),complete:library.step===12,finding:libraryEnding(library)||library.step+' / 12',
      next:libraryGoal.title+'. '+libraryGoal.detail,destination:libraryGoal.room,notes:library.history.map(libraryLine)});
    const ice=episode.ice,iceGoal=iceObjective(ice);
    result.push({id:'ice84',title:iceLine('title'),complete:ice.step===12,finding:iceEnding(ice)||ice.step+' / 12',
      next:iceGoal.title+'. '+iceGoal.detail,destination:iceGoal.room,notes:ice.history.map(iceLine)});
    const fair=episode.fair,fairGoal=fairObjective(fair);
    result.push({id:'fair82',title:fairLine('title'),complete:fair.step===12,finding:fairEnding(fair)||fair.step+' / 12',
      next:fairEnding(fair)||fairGoal.title+'. '+fairGoal.detail,destination:fair.step===12?'parking':fairGoal.room,notes:fair.history.map(fairLine)});
    const bird=episode.kite,kg=kiteObjective(bird);
    result.push({id:'kite81',title:kiteLine('title'),complete:bird.step===12,finding:kiteEnding(bird)||bird.step+' / 12',
      next:kiteEnding(bird)||kg.title+'. '+kg.detail,destination:bird.step===12?'guard_post':kg.room,
      notes:[bird.turned?kiteLine('message'):'',bird.step>=7?kiteLine('firstView'):'',bird.identified?kiteLine('blocked'):'',bird.last?kiteLine(bird.last):''].filter(Boolean)});
    const market=episode.auction,ag=auctionObjective(market);
    result.push({id:'auction80',title:auctionLine('title'),complete:market.step===12,finding:auctionEnding(market)||market.step+' / 12',
      next:auctionEnding(market)||ag.title+'. '+ag.detail,destination:market.step===12?'loading':ag.room,
      notes:[market.step>=5?auctionLine('net'):'',market.step>=8?auctionLine('copyOk'):'',market.speech?auctionLine(market.speech):'',market.last&&market.last!==market.speech?auctionLine(market.last):''].filter(Boolean)});
    const cloth=episode.batik,bg=batikObjective(cloth);
    result.push({id:'batik79',title:batikLine('title'),complete:cloth.step===12,finding:batikEnding(cloth)||cloth.step+' / 12',
      next:batikEnding(cloth)||bg.title+'. '+bg.detail,destination:cloth.step===12?'hrd':bg.room,
      notes:[cloth.unfolded?batikLine('unfolded'):'',cloth.step>=6?batikLine('rubbing'):'',cloth.step>=7?batikLine('print'):'',cloth.last?batikLine(cloth.last):''].filter(Boolean)});
    const sky=episode.planet,pg=planetObjective(sky);
    result.push({id:'planet78',title:planetLine('title'),complete:sky.step===12,finding:planetEnding(sky)||sky.step+' / 12',
      next:planetEnding(sky)||pg.title+'. '+pg.detail,destination:sky.step===12?'terrace78':pg.room,
      notes:[sky.punched?planetLine('three'):'',sky.found?planetLine('oneLeft'):'',sky.seated?planetLine('view'):'',sky.step===12?planetLine('art'):''].filter(Boolean)});
    const f=episode.flats,fg=flatsObjective(f);
    result.push({id:'flats77',title:flatsLine('title'),complete:f.step===12,finding:flatsEnding(f)||f.step+' / 12',
      next:f.step===12?flatsEnding(f):fg.title+'. '+fg.detail,destination:f.step===12?'canteen':fg.room,
      notes:[f.sugarBack?flatsLine('intact'):'',f.sling?flatsLine('sling'):'',f.bird?flatsLine('bird'):'',f.story?flatsLine(f.story):''].filter(Boolean)});
    const r=episode.rally,rg=rallyObjective(r);
    result.push({id:'rally76',title:rallyLine('title'),complete:r.step===12,finding:rallyEnding(r)||r.step+' / 12',
      next:r.step===12?rallyEnding(r):rg.title+'. '+rg.detail,destination:r.step===12?'parking':rg.room,
      notes:[r.photo?rallyLine('f2'):'',r.seen&1?rallyLine('aboveFact'):'',r.seen&2?rallyLine('belowFact'):'',r.corrected?rallyLine('correctReport'):''].filter(Boolean)});
    const ds=episode.daycare,dg=dayObjective(ds);
    result.push({id:'daycare75',title:dayLine('title'),complete:ds.step===12,finding:dayEnding(ds)||ds.step+' / 12',
      next:ds.step===12?dayLine('clock'):dg.title+'. '+dg.detail,destination:ds.step===12?'canteen':dg.room,
      notes:[ds.sheets&1?dayLine('childFact'):'',ds.sheets&2?dayLine('staffFact'):'',ds.read?dayLine('carbonFact'):'',ds.coda?dayLine('coda'):''].filter(Boolean)});
    const e=episode.exhibit,ex=exhibitObjective(e);
    result.push({id:'exhibit74',title:exhibitLine('title'),complete:e.step===12,finding:exhibitEnding(e)||e.step+' / 12',
      next:e.step===12?exhibitLine('closed'):ex.title+'. '+ex.detail,destination:e.step===12?'atrium':ex.room,
      notes:[e.tiny?exhibitLine('opened'):'',e.step>=2?exhibitLine('aligned'):'',e.rub===4?exhibitLine('rubbing'):'',
        e.step>=8?exhibitLine('shortcut'):'',e.photo?exhibitLine('signed'):'',e.choice?exhibitLine(e.choice==='gallery'?'memorial':'staff'):''].filter(Boolean)});
    const t=episode.training,target=trainingObjective(t);
    result.push({id:'training73',title:trainingLine('title'),complete:t.step===10,finding:trainingEnding(t)||t.step+' / 10',
      next:t.step===10?trainingLine('cleared'):target.title+'. '+target.detail,destination:t.step===10?'office':target.room,
      notes:[t.classroomSheet?trainingLine('sheetA'):'',t.labSheet?trainingLine('sheetB'):'',t.step>=4?trainingLine('lastLog'):'',
        t.step>=5?trainingLine('real'):'',t.lockerNote?trainingLine('note'):''].filter(Boolean)});
    const g=episode.garden,taskGarden=gardenObjective(g,episode.seed),plan=gardenPlan(episode.seed);
    result.push({id:'garden71',title:GARDEN_TITLE,complete:!!g.ending,
      finding:g.ending?gardenEpilogue(g.ending):gardenDone(g)+' dari '+GARDEN_TOTAL+' tugas kebun selesai.',
      next:taskGarden.title+'. '+taskGarden.detail,destination:g.ending?'veranda71':taskGarden.room,
      notes:g.journal?['Saluran '+channels[plan.channel]+'. Jejak: '+plan.stones.map(id=>stoneNames[id]).join(' → ')+'.']:[]});
    const c=episode.cinema,cinema=cinemaObjective(c,episode.seed);
    result.push({id:'cinema70',title:CINEMA_TITLE,complete:!!c.ending,
      finding:c.ending?cinemaEpilogue(c.ending):cinemaDone(c)+' dari '+CINEMA_TOTAL+' tugas bioskop selesai.',
      next:cinema.title+'. '+cinema.detail,destination:c.ending?'gallery70':cinema.room,
      notes:c.heard?['Pita Wening · '+cinemaPattern(episode.seed).map(id=>cueNames[id]).join(' → ')]:[]});
    const step=episode.uniformStep,task=uniformObjective(step,episode.seed);
    result.push({id:'uniform69',title:UNIFORM_TITLE,complete:step===UNIFORM_STEPS,
      finding:step===UNIFORM_STEPS?'Diah menandatangani bon pengembalian.':step+' dari '+UNIFORM_STEPS+' tugas depo selesai.',
      next:task.title+'. '+task.detail,destination:task.room,notes:[]});
  }
  if(episode.report){
    const photo=episode.personnelPhoto;
    result.push({id:'personnel68',title:'Jepretan Keempat · Studio Foto Personalia',complete:!!photo.version,
      finding:photo.version?(photo.version==='original'?'Cetakan asli dibawa pulang.':'Nama pegawai ditutup pada salinan.'):photo.slip?'Tiga potret resmi dan satu cetakan berlatar kosong.':'Slip pemotretan terselip pada laporan kantor.',
      next:photoNext(photo),destination:'personnel68',notes:[...(photo.timer?['Timer meninggalkan tiga titik.']:[]),...(photo.pedal?['Pedal meninggalkan dua garis.']:[]),...(photo.haunt==='imprint'?['Si Pemotret menghilang dan meninggalkan cekungan sepatu.']:[])]});
  }
  if (telephone.started || letter.selected !== null || letter.slots.some(piece => piece !== null) || letter.read) {
    const complete = telephone.responsePlayed || telephone.receiptCollected;
    const objective = telephoneObjective(telephone, letter.read);
    let destination: RoomId = 'operator24';
    if (!telephone.started || telephone.decision) destination = 'reception';
    else if (telephone.joined && !letter.read) destination = 'print_room23';
    else if (!telephone.joined && telephone.route?.source === 'reception' && telephone.route.output === 'print') destination = telephone.handsets.reception ? 'print_room23' : 'reception';
    result.push({
      id: 'letter24', title: 'Sambungan Terakhir · Surat Laras', complete,
      finding: complete ? telephone.responsePlayed ? 'Balasan keluarga sudah diputar.' : 'Tanda terima kesaksian sudah dikumpulkan.'
        : letter.read ? 'Surat Laras sudah disusun dan dibaca.'
        : telephone.joined ? 'Kesaksian Ina dan Pak Marno sudah disambungkan.'
        : telephone.started ? 'Telepon 101 membuka petunjuk pesan Laras.' : 'Potongan surat mulai disusun.',
      next: complete ? 'Balasan atau tanda terima dapat dibaca kembali di resepsionis.' : objective.detail,
      destination: complete ? 'reception' : destination,
      notes: [
        ...(telephone.joined ? ['Ina menyimpan nomor keluarga, sedangkan Pak Marno mengetahui sambungan pos.'] : []),
        ...(letter.read ? [LETTER_BACK_TEXT] : []),
        ...(telephone.decision ? [telephone.decision === 'family' ? 'Pesan Laras diteruskan kepada keluarganya.' : 'Pesan Laras diteruskan ke pos sebagai kesaksian.'] : []),
        ...(complete ? [telephone.responsePlayed ? 'Keluarga Laras membalas panggilan. Balasan tersimpan pada pesawat 101.' : 'Laporan diterima pos. Tanda terimanya tersimpan di meja resepsionis.'] : []),
      ],
    });
  }
  if (printworks.photo || printworks.aligned || printworks.drawer || printworks.shortcut || printworks.tutorial) {
    result.push({
      id: 'print23', title: 'Foto Lama · Percetakan Laras', complete: printworks.drawer && printworks.shortcut,
      finding: printworks.shortcut ? 'Kait selasar pulang sudah dilepas.' : printworks.drawer ? 'Laci tersembunyi sudah diperiksa.' : printworks.aligned ? 'Foto lama sudah sejajar dengan mesin cetak.' : printworks.photo ? 'Foto lama Laras sudah diambil.' : 'Jejak basah di percetakan sudah ditemukan.',
      next: !printworks.photo ? 'Cari foto lama di kamar gelap.' : !printworks.aligned ? 'Sejajarkan foto lama dengan mesin cetak.' : !printworks.drawer ? 'Periksa laci mesin cetak yang ditunjukkan foto.' : !printworks.shortcut ? 'Buka kait dari dalam kamar gelap untuk membuat jalan kembali.' : 'Kunjungi kembali laci atau gunakan selasar pulang menuju loading dock.',
      destination: !printworks.photo || printworks.drawer ? 'darkroom23' : 'print_room23',
      notes: [
        ...(printworks.tutorial ? ['Jejak sepatu basah dapat diikuti penunggu. Keset mengeringkan sepatu.'] : []),
        ...(printworks.aligned ? ['Sudut foto lama sesuai dengan posisi mesin cetak dan menunjukkan laci tersembunyi.'] : []),
        ...(printworks.drawer ? ['Bukti pada laci mesin cetak sudah diperiksa dalam perjalanan ini.'] : []),
        ...(printworks.shortcut ? ['Selasar kembali terbuka dari kamar gelap sampai loading dock.'] : []),
      ],
    });
  }
  if (aula.started || aula.sheet) {
    result.push({
      id: 'g1325', title: 'Kursi G-13', complete: aula.finished && aula.readCrew,
      finding: aula.readCrew ? 'Nama-nama kru sudah dibaca kembali di loket.' : aula.finished ? 'Danu memberi hormat kepada kru.' : aula.sheet ? 'Lembar aba-aba Laras sudah ditemukan.' : aula.taught ? 'Aturan tiga sorot sudah dipelajari.' : aula.seen ? 'Penonton G-13 sudah terlihat melalui kaca.' : 'Kaca loket aula sudah ditemukan.',
      next: aulaObjective(aula), destination: aulaWaypoint(aula).room,
      notes: [
        ...(aula.taught ? ['Pemain Pengganti berjalan di bawah lingkaran cahaya yang tersambung. Celah gelap memutus jalurnya.'] : []),
        ...(aula.sheet ? [AULA_SHEET_TEXT] : []),
        ...(aula.finished ? [AULA_CREW_TEXT] : []),
      ],
    });
  }
  const { clinic, studio, pantry } = episode.casework;
  if (clinic.file || clinic.tag) {
    result.push({
      id: 'clinic22', title: 'Klinik · Nama Pasien Terhapus', complete: clinic.choice !== null, destination: 'clinic',
      finding: clinic.choice ? clinic.choice === 'restore' ? 'Nama pasien sudah dipulihkan.' : 'Berkas pasien sudah disegel.' : clinic.matched ? 'Gelang dan catatan pasien sudah cocok.' : clinic.file && clinic.tag ? 'Daftar pasien dan gelang sudah diperiksa.' : clinic.file ? 'Daftar pasien sudah diperiksa.' : 'Gelang pasien sudah diperiksa.',
      next: clinic.choice ? 'Catatan penyelesaian tersedia di bawah.' : !clinic.file || !clinic.tag ? 'Periksa daftar pasien dan baki gelang, lalu bandingkan tandanya.' : !clinic.matched ? 'Cocokkan tanda gelang dengan daftar pada penanda klinik.' : 'Pilih memulihkan nama atau menyegel berkas.',
      notes: clinic.choice ? [clinic.choice === 'restore' ? 'Nama pasien dipulihkan pada catatan klinik. Pilihan ini membantu menenangkan tim.' : 'Berkas disegel. Jejak penunggu menjadi lebih tenang.'] : [],
    });
  }
  if (studio.heard || studio.input.length > 0) {
    result.push({
      id: 'studio22', title: 'Studio · Suara Shift Sebelumnya', complete: studio.choice !== null, destination: 'studio',
      finding: studio.choice ? studio.choice === 'recover' ? 'Salinan suara sudah dipulihkan.' : 'Rekaman pancingan sudah dihapus.' : studio.solved ? 'Urutan suara sudah terverifikasi.' : 'Rekaman shift sebelumnya sudah didengar.',
      next: studio.choice ? 'Catatan penyelesaian tersedia di bawah.' : studio.solved ? 'Pilih memulihkan suara atau menghapus pancingan.' : 'Cocokkan urutan bunyi yang didengar melalui konsol studio.',
      notes: studio.choice ? [studio.choice === 'recover' ? 'Salinan suara dipulihkan dan menjadi cadangan untuk uplink.' : 'Panggilan pancingan dihapus. Jejak penunggu menjadi lebih tenang.'] : [],
    });
  }
  if (pantry.note || pantry.lamp || pantry.trace) {
    result.push({
      id: 'pantry22', title: 'Pantry · Pesan di Bawah Noda', complete: pantry.choice !== null, destination: 'pantry',
      finding: pantry.choice ? pantry.choice === 'share' ? 'Pesan sudah disampaikan kepada Tia.' : 'Pesan sudah diarsipkan.' : pantry.trace ? 'Nama penerima pesan terbaca sebagai Tia.' : pantry.lamp ? 'Lampu UV pantry sudah menyala.' : 'Catatan pada rak pantry sudah ditemukan.',
      next: pantry.choice ? 'Catatan penyelesaian tersedia di bawah.' : !pantry.trace ? 'Baca catatan, nyalakan UV, lalu periksa noda kembali.' : 'Pilih menyampaikan pesan kepada Tia atau mengarsipkannya.',
      notes: pantry.trace ? ['Tulisan di bawah noda ditujukan kepada Tia.', ...(pantry.choice ? [pantry.choice === 'share' ? 'Pesan disampaikan kepada Tia sebagai bantuan bagi tim.' : 'Pesan diarsipkan sebagai cadangan bukti uplink.'] : [])] : [],
    });
  }
  if (includeLeads) {
    const leads: Array<[string, string, RoomId, string]> = [
      ['personnel68','Jepretan Keempat · Studio Foto Personalia','personnel68','Baca laporan identitas untuk mendapatkan slip pemotretan.'],
      ['letter24','Sambungan Terakhir · Surat Laras','reception','Periksa pesawat 101 di resepsionis.'],
      ['print23','Foto Lama · Percetakan Laras','darkroom23','Dari kantin, seberangi jembatan menuju percetakan.'],
      ['g1325','Kursi G-13','aula_lobby25','Dari parkir, datangi loket aula.'],
      ['clinic22','Klinik · Nama Pasien Terhapus','clinic','Periksa daftar pasien dan baki gelang di klinik.'],
      ['studio22','Studio · Suara Shift Sebelumnya','studio','Dengarkan pita pada konsol studio.'],
      ['pantry22','Pantry · Pesan di Bawah Noda','pantry','Cari catatan di rak pantry.'],
    ];
    for (const [id,title,destination,next] of leads) {
      if (!result.some(entry => entry.id === id)) result.push({id,title,destination,next,complete:false,finding:'Belum dimulai',notes:[]});
    }
  }
  return result;
}
