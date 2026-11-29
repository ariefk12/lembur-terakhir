import {objective as potteryObjective,ending as potteryEnding} from './pottery-case';
import {line as potteryLine} from './pottery-script';
import {inPottery} from './pottery-layout';
import {objective as signObjective,ending as signEnding} from './sign-case';
import {line as signLine} from './sign-script';
import {inSign} from './sign-layout';
import {objective as libraryObjective,ending as libraryEnding} from './library-case';
import {line as libraryLine} from './library-script';
import {inLibrary} from './library-layout';
import {objective as iceObjective,ending as iceEnding} from './ice-case';
import {line as iceLine} from './ice-script';
import {inIce} from './ice-layout';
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
import {inFair} from './fair-layout';
import {inKite} from './kite-layout';
import {inAuction} from './auction-layout';
import {inBatik} from './batik-layout';
import {inPlanet} from './planet-layout';
import {inFlats} from './flats-layout';
import {objective as rallyObjective,ending as rallyEnding} from './rally-case';
import {line as rallyLine} from './rally-script';
import {inRally} from './rally-layout';
import {objective as dayObjective,ending as dayEnding} from './daycare-case';
import {line as dayLine} from './daycare-script';
import {inDaycare} from './daycare-layout';
import {inExhibit} from './exhibit-layout';
import {objective as exhibitObjective,exhibitEnding} from './exhibit-case';
import {line as exhibitLine} from './exhibit-script';
import {inTraining} from './training-layout';
import {trainingEnding,objective as trainingObjective} from './training-case';
import {line as trainingLine} from './training-script';
import {inGarden,gardenObjective,gardenDone,gardenEpilogue,GARDEN_TOTAL,GARDEN_TITLE} from './glasshouse-case';
import {inCinema,cinemaObjective,cinemaDone,cinemaEpilogue,CINEMA_TOTAL,CINEMA_TITLE} from './cinema-case';
import {inUniformWing,uniformObjective,UNIFORM_STEPS,UNIFORM_TITLE} from './uniform-case';
import {pendingStop, readJourney} from './journey-progress';
import {hotelCaseTitle} from './hotel-focus';
import { normalizeHotelCase, hotelObjective, hotelLocation } from './hotel-case';
import {normalizeBaggageCase,baggageObjective,baggageLocation} from './baggage-case';
import {normalizeAulaCase,aulaObjective} from './aula-case';
import type { RunCheckpoint } from './checkpoint';
import { lobbyObjective, lobbyReady, normalizeFinale } from './finale';
import { storyMissions } from './story-missions';
import { episodeInventory,normalizeEpisode } from './episode';
import { normalizeBusState, busLocation, busObjective } from './bus-chapter';
import { normalizeTerminalState, terminalLocation, terminalObjective } from './terminal-chapter';
import { normalizeOutdoor } from './outdoor-chapter';
import { getRoomAt, ROOM_DEFINITIONS } from './rooms';
import { normalizeTelephoneCase, telephoneObjective } from './telephone-case';

export type SummaryChapter = 'episode' | 'bus' | 'terminal' | 'baggage' | 'hotel' | 'classic' | 'finale';
export interface LastCheckpointEvent { chapter: SummaryChapter; title: string }
export interface CheckpointSummary {
  chapterTitle: string;
  roomName: string;
  lastChange: string;
  nextAction: string;
  evidence:string;
}
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
export function normalizeLastCheckpointEvent(raw: unknown): LastCheckpointEvent | null {
  const event = record(raw);
  if (!['episode', 'bus', 'terminal', 'baggage', 'hotel', 'classic', 'finale'].includes(String(event.chapter))
    || typeof event.title !== 'string' || !event.title.trim()) return null;
  return { chapter: event.chapter as SummaryChapter, title: event.title.trim().slice(0, 240) };
}
function savedFact(facts: Array<[boolean, string]>, fallback: string): string {
  return facts.find(([present]) => present)?.[1] ?? fallback;
}

/** Older snapshots contain facts and objectives, but no chronological action ledger. */
export function checkpointSummary(checkpoint: RunCheckpoint): CheckpointSummary {
  const extra = checkpoint.extras;
  const hotel = normalizeHotelCase(extra.hotel);
  const baggage=normalizeBaggageCase(extra.baggage);
  const terminal = normalizeTerminalState(extra.terminal);
  const bus = normalizeBusState(extra.bus);
  const episode = normalizeEpisode(extra.episode,!extra.replay);
  const outdoor = normalizeOutdoor(extra.outdoor);
  const finale = normalizeFinale(extra.finale);
  const room = ROOM_DEFINITIONS.find(value => value.id === getRoomAt(checkpoint.game.playerPos.x, checkpoint.game.playerPos.z));
  let chapter: SummaryChapter = 'classic';
  let chapterTitle = 'Shift Klasik';
  let roomName = room?.name ?? 'Kantor Utama';
  let fact = checkpoint.game.taskCompleted ? 'Revisi laptop sudah selesai.' : 'Shift masih berjalan.';
  let nextAction = checkpoint.game.hasAnomaly ? 'Tinjau bukti penampakan dan gunakan pintu darurat untuk melapor.'
    : checkpoint.game.taskCompleted ? 'Periksa keadaan ruangan lalu tentukan jalur pulang.' : 'Periksa kantor dan selesaikan revisi pada laptop.';
  const journey = readJourney(extra.journey);
  const stop = pendingStop(journey,bus,terminal);
  if (stop) {
    chapter = stop === 'bus' ? 'bus' : 'terminal';
    chapterTitle = stop === 'bus' ? 'Bus Terakhir' : 'Terminal Sebelum Subuh';
    roomName = stop === 'bus' ? 'Lobi Pagi' : stop === 'terminal' ? 'Bus Terakhir' : 'Peron Fajar';
    fact = stop === 'bus' ? 'Kamu sudah keluar dari lobi.' : stop === 'terminal' ? 'Trayek bus sudah selesai.' : 'Nama Rini sudah kembali.';
    nextAction = stop === 'bus' ? 'Naik Bus Terakhir' : stop === 'terminal' ? 'Turun di terminal' : 'Jelajahi peron';
  } else if (hotel?.active) {
    chapter = 'hotel';
    chapterTitle = hotelCaseTitle(hotel);
    if(hotel.focus==='auto'&&chapterTitle==='Tamu Kamar 307'){
      if(hotel.vent.rod||hotel.vent.restored)chapterTitle='Lorong yang Bernapas';
      else if(hotel.service.visited.laundry)chapterTitle='Penjaga Cermin';
    }
    roomName = hotelLocation(checkpoint.game.playerPos);
    fact = hotel.lastAction || 'Peron penginapan sudah dicapai.';
    nextAction = hotelObjective(hotel).detail;
  } else if (baggage?.active) {
    chapter='baggage';chapterTitle='Bagasi Tanpa Pemilik';roomName=baggageLocation(checkpoint.game.playerPos);
    fact=baggage.lastAction||'Loket penitipan sudah dicapai.';
    nextAction=baggageObjective(baggage).detail;
  } else if (terminal?.active) {
    chapter = 'terminal'; chapterTitle = 'Terminal Sebelum Subuh';
    roomName = `${terminalLocation(checkpoint.game.playerPos)} · ${terminal.era === 'past' ? '23.55' : '04.55'}`;
    fact = savedFact([
      [terminal.verified, 'Nama Rini sudah dipulihkan pada daftar kedatangan.'],
      [terminal.ledger, 'Lembar asli dari peron sudah dibawa.'],
      [terminal.latch, 'Kait peron sudah dilepas pada 23.55.'],
      [terminal.clerk, 'Keterangan petugas loket lama sudah didengar.'],
      [terminal.instructions, 'Cara memakai jam loket sudah dibaca.'],
      [terminal.waiting, 'Buku kedatangan sudah diperiksa.'],
      [terminal.opening, 'Petunjuk pembuka perjalanan sudah diperiksa.'],
    ], 'Petunjuk pembuka masih menunggu di ruang tunggu.');
    nextAction = terminalObjective(terminal).detail;
  } else if (bus?.active) {
    chapter = 'bus'; chapterTitle = 'Bus Terakhir';
    roomName = { bus: 'Interior Bus Malam', warung: 'Warung Persinggahan', depo: 'Depo Trayek' }[busLocation(checkpoint.game.playerPos)];
    fact = savedFact([
      [bus.verified, 'Rangkaian dan nomor trayek sudah cocok.'],
      [bus.map, 'Papan nomor trayek sudah dibaca.'],
      [bus.powered, 'Rangkaian starter sudah menyala.'],
      [bus.receipt, 'Karcis persinggahan sudah dibawa.'],
      [bus.manifest, 'Manifest penumpang sudah dibaca.'],
    ], 'Manifest menunggu di bangku belakang.');
    if (bus.passenger === 'aboard') fact += ' Rini sudah duduk di bus.';
    nextAction = busObjective(bus).detail;
  } else if (finale) {
    chapter = 'finale'; chapterTitle = 'Serah Terima Pagi'; roomName = 'Lobi Pagi';
    fact = finale.handedOver === true ? 'Berkas sudah diserahkan kepada penerima.' : 'Perjalanan gedung telah mencapai lobi.';
    nextAction = lobbyObjective(finale, episode?.choice === 'expose');
    if (episode?.enabled) {
      const mission = storyMissions(episode, outdoor, 'finale', nextAction,lobbyReady(finale));
      nextAction = `Misi ${mission.step}/${mission.total} · ${mission.detail}`;
    }
  } else if (episode?.enabled) {
    chapter = 'episode'; chapterTitle = journey.officeCleared ? 'Kantor setelah fajar' : outdoor.active ? 'Jalan Pulang' : 'Penunggu Jam Nol';
    const mission = storyMissions(episode, outdoor, journey.officeCleared ? 'victory' : 'playing');
    nextAction = `Misi ${mission.step}/${mission.total} · ${mission.title}. ${mission.detail}`;
    if (journey.officeCleared) {
      nextAction = 'Buka Jeda → Perjalanan saya untuk memilih kasus gedung atau kembali ke peron.';
      fact = 'Kamu sudah keluar dari lobi.';
    } else if (outdoor.active) {
      fact = savedFact([
        [outdoor.signal, 'Aturan lampu halte sudah dibaca.'],
        [outdoor.gate, 'Gerbang jalan pulang sudah dinyalakan.'],
        [outdoor.cell, 'Surat jalan dan baterai gerbang sudah dibawa.'],
        [outdoor.pass, 'Surat jalan sudah ditemukan.'],
      ], 'Jalur luar gedung sudah dicapai.');
    } else {
      fact = savedFact([
        [episode.choice !== null, 'Keputusan radio sudah ditetapkan.'],
        [episode.antenna, 'Antena sudah diselaraskan.'],
        [episode.report, 'Laporan identitas sudah dikirim.'],
        [episode.tape, 'Rekaman B2 sudah ditemukan.'],
        [episode.card, 'Kartu akses servis sudah dibawa.'],
        [episode.powered, 'Daya misi sudah dipulihkan.'],
        [episode.register, 'Catatan absen Jam Nol sudah dibaca.'],
      ], 'Catatan absen menunggu di resepsionis.');
      const telephone = normalizeTelephoneCase(extra.telephone);
      const letter = record(extra.letter);
      if (telephone.receiptCollected) fact = 'Tanda terima laporan pesan Laras sudah diambil.';
      else if (telephone.responsePlayed) fact = 'Balasan keluarga Laras sudah didengarkan.';
      else if (telephone.decision === 'family') fact = 'Pesan terakhir telah diteruskan kepada keluarga Laras.';
      else if (telephone.decision === 'pos') fact = 'Pesan terakhir telah diteruskan ke pos sebagai kesaksian.';
      else if (letter.read === true) fact = 'Surat Laras sudah dirangkai dan dibaca.';
      else if (telephone.joined) fact = 'Kedua kesaksian telah disambungkan melalui papan operator.';
      if (telephone.started && !telephone.receiptCollected && !telephone.responsePlayed) nextAction = telephoneObjective(telephone, letter.read === true).detail;
    }
  }
  if(chapter==='episode'&&episode&&room&&inPottery(room.id)){
    const s=episode.pottery,g=potteryObjective(s,room.id);chapterTitle=potteryLine('title');fact=potteryEnding(s)||s.step+' / 12';nextAction=g.detail;
  }
  if(chapter==='episode'&&episode&&room&&inSign(room.id)){
    const s=episode.sign,g=signObjective(s,room.id);chapterTitle=signLine('title');fact=signEnding(s)||s.step+' / 12';nextAction=g.detail;
  }
  if(chapter==='episode'&&episode&&room&&inLibrary(room.id)){
    const s=episode.library,g=libraryObjective(s,room.id);chapterTitle=libraryLine('title');fact=libraryEnding(s)||s.step+' / 12';nextAction=g.detail;
  }
  if(chapter==='episode'&&episode&&room&&inIce(room.id)){
    const s=episode.ice,g=iceObjective(s,room.id);chapterTitle=iceLine('title');fact=iceEnding(s)||s.step+' / 12';nextAction=g.detail;
  }
  if(chapter==='episode'&&episode&&room&&inFair(room.id)){
    const s=episode.fair,g=fairObjective(s,room.id);chapterTitle=fairLine('title');fact=fairEnding(s)||s.step+' / 12';nextAction=fairEnding(s)||g.detail;
  }
  if(chapter==='episode'&&episode&&room&&inKite(room.id)){
    const s=episode.kite,g=kiteObjective(s,room.id);chapterTitle=kiteLine('title');fact=kiteEnding(s)||s.step+' / 12';nextAction=kiteEnding(s)||g.detail;
  }
  if(chapter==='episode'&&episode&&room&&inAuction(room.id)){
    const s=episode.auction,g=auctionObjective(s,room.id);chapterTitle=auctionLine('title');fact=auctionEnding(s)||s.step+' / 12';nextAction=auctionEnding(s)||g.detail;
  }
  if(chapter==='episode'&&episode&&room&&inBatik(room.id)){
    const s=episode.batik,goal=batikObjective(s,room.id);chapterTitle=batikLine('title');fact=batikEnding(s)||s.step+' / 12';nextAction=batikEnding(s)||goal.title+'. '+goal.detail;
  }
  if(chapter==='episode'&&episode&&room&&inPlanet(room.id)){
    const s=episode.planet,goal=planetObjective(s,room.id);chapterTitle=planetLine('title');fact=planetEnding(s)||s.step+' / 12';nextAction=planetEnding(s)||goal.title+'. '+goal.detail;
  }
  if(chapter==='episode'&&episode&&room&&inFlats(room.id)){
    const f=episode.flats,goal=flatsObjective(f,room.id);chapterTitle=flatsLine('title');fact=flatsEnding(f)||f.step+' / 12';nextAction=f.step===12?flatsEnding(f):goal.title+'. '+goal.detail;
  }
  if(chapter==='episode'&&episode&&room&&inRally(room.id)){
    const r=episode.rally,goal=rallyObjective(r,room.id);chapterTitle=rallyLine('title');fact=rallyEnding(r)||r.step+' / 12';nextAction=r.step===12?rallyEnding(r):goal.title+'. '+goal.detail;
  }
  if(chapter==='episode'&&episode&&room&&inDaycare(room.id)){
    const d=episode.daycare,goal=dayObjective(d);chapterTitle=dayLine('title');fact=dayEnding(d)||d.step+' / 12';nextAction=d.step===12?dayLine('clock'):goal.title+'. '+goal.detail;
  }
  if(chapter==='episode'&&episode&&room&&inExhibit(room.id)){
    const e=episode.exhibit,goal=exhibitObjective(e);
    chapterTitle=exhibitLine('title');fact=exhibitEnding(e)||e.step+' / 12';nextAction=e.step===12?exhibitLine('closed'):goal.title+'. '+goal.detail;
  }
  if(chapter==='episode'&&episode&&room&&inTraining(room.id)){
    const t=episode.training,target=trainingObjective(t);
    chapterTitle=trainingLine('title');fact=trainingEnding(t)||t.step+' / 10';nextAction=t.step===10?trainingLine('cleared'):target.title+'. '+target.detail;
  }
  if(chapter==='episode'&&episode&&room&&inGarden(room.id)){
    const g=episode.garden,task=gardenObjective(g,episode.seed,room.id);
    chapterTitle=GARDEN_TITLE;fact=g.ending?gardenEpilogue(g.ending):gardenDone(g)+' dari '+GARDEN_TOTAL+' tugas kebun selesai.';
    nextAction=task.title+'. '+task.detail;
  }
  if(chapter==='episode'&&episode&&room&&inCinema(room.id)){
    const c=episode.cinema,task=cinemaObjective(c,episode.seed,room.id);
    chapterTitle=CINEMA_TITLE;fact=c.ending?cinemaEpilogue(c.ending):cinemaDone(c)+' dari '+CINEMA_TOTAL+' tugas bioskop selesai.';
    nextAction=task.title+'. '+task.detail;
  }
  if(chapter==='episode'&&episode&&room&&inUniformWing(room.id)&&episode.uniformStep<UNIFORM_STEPS) {
    const task=uniformObjective(episode.uniformStep,episode.seed);
    chapterTitle=UNIFORM_TITLE;
    fact=episode.uniformStep+' dari '+UNIFORM_STEPS+' tugas depo selesai.';
    nextAction=`Tugas ${episode.uniformStep+1}/${UNIFORM_STEPS} · ${task.title}. ${task.detail}`;
  }
  if (chapter === 'episode' && room?.id.startsWith('aula')) {
    const aula=normalizeAulaCase(extra.aula);
    chapterTitle='Kursi G-13';
    fact=aula.finished?'Pertunjukan terakhir selesai. Nama-nama kru kembali di loket.':aula.sheet?'Lembar aba-aba Laras sudah dibawa.':aula.taught?'Aturan tiga sorot sudah dipelajari.':aula.seen?'Penonton G-13 sudah terlihat.':'Loket aula sudah dicapai.';
    nextAction=aulaObjective(aula);
  }
  if (chapter === 'classic') {
    roomName += ` · Lantai ${checkpoint.game.floor}`;
    if (checkpoint.telemetry.bossRestart) {
      chapterTitle = 'Audit Terakhir';
      fact = 'Audit terakhir menunggu dilanjutkan.';
      nextAction = 'Ikuti kembali tahapan audit setelah melanjutkan perjalanan.';
    }
  }
  const event = normalizeLastCheckpointEvent(extra.lastEvent24);
  const lastChange = event?.chapter === chapter ? `Aksi terakhir · ${event.title}` : `Perkembangan tersimpan · ${fact}`;
  const evidence=chapter==='episode'&&episode
    ? episodeInventory(episode).filter(item=>item.id!=='bolts').slice(-3).map(item=>item.name).join(' · ')
    : '';
  return { chapterTitle, roomName, lastChange, nextAction, evidence:evidence||'Belum ada bukti tercatat.' };
}
