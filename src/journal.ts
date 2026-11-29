import type { GameState } from './types';
import { CREW_MEMBERS, TEAM_STATIONS } from './crew';
import { CRISIS_DEFINITIONS, CRISIS_STATIONS } from './crisis';
import { CASE_FILES, type CaseFileId } from './investigation';
import { ROOM_ACTIVITIES, getRoomActivityCompletion, type RoomActivitiesState } from './room-activities';
import { getNightwatchCrew, type NightwatchState } from './nightwatch';
import { POWER_SECTORS, type PowerState } from './power';
import { ROOM_DEFINITIONS } from './rooms';
import type { StorySummary } from './story';
import type { FieldPuzzleSummary } from './field-puzzles';

export type JournalTab = 'summary' | 'notes' | 'crew';
export type JournalStorySummary = StorySummary;
export interface JournalSources {
  game: GameState; activities: RoomActivitiesState; nightwatch: NightwatchState; power: PowerState;
  story?: JournalStorySummary;
  fieldPuzzles?: FieldPuzzleSummary[];
  crewLocations?: Record<string,string>;
}
export interface JournalEntry {
  id: string; title: string; status?: string; text: string; location?: string;
  body?: string[]; locked?: boolean; tone?: 'normal' | 'urgent' | 'done';
}
export interface JournalSection { id: string; title: string; description?: string; entries: JournalEntry[] }
export interface JournalSnapshot {
  revision: string; floor: number; mode: string; walletRp: number;
  headline: string; tabs: Record<JournalTab, JournalSection[]>;
}
const modeName = { normal: 'Normal', sprint: 'Kilat', daily: 'Harian', endless: 'Abadi' };
const roomName = (id: string) => ROOM_DEFINITIONS.find((room) => room.id === id)?.name ?? id;
const crewStatus = { available: 'Belum diminta', active: 'Sedang dikerjakan', ready: 'Siap dilaporkan', completed: 'Selesai di lantai ini' };
const escortStatus = { waiting: 'Belum diajak', evacuating: 'Berjalan ke titik aman', holding: 'Menunggu perintah radio', safe: 'Sudah aman' };
const stationArea = { printer: 'Kantor utama · printer sisi barat', coffee: 'Kantor utama · baki pesanan pantry', power: 'Kantor utama · panel K3 dinding timur' };
const areaDirections = (room: string) => ['hrd', 'director', 'creative', 'meeting', 'pantry', 'lounge'].includes(room)
  ? `Lorong dekat Bayu → sayap timur → koridor divisi → ${roomName(room)}.`
  : room === 'nw_link' ? 'Sudut barat laut kantor utama → pintu Akses Sayap Barat.'
  : room === 'west_hall' ? 'Sudut barat laut kantor → lorong pengaman barat → Koridor Sayap Barat (tembus ke koridor divisi).'
  : ['mushola', 'clinic', 'studio', 'storage'].includes(room)
    ? `Sudut barat laut kantor → koridor sayap barat → ${roomName(room)}.`
  : room === 'genset' ? 'Sayap timur → Ruang Server → pintu selatan ke Ruang Genset & Tangga B2.'
  : room === 'server' ? 'Sayap timur → pintu Ruang Server, di sisi barat lorong.'
  : room === 'archive' || room === 'vault' ? 'Sayap timur → Ruang Arsip; brankas berada di belakangnya.' : 'Kantor utama, dekat lift dan meja kerja.';
const cache = new WeakMap<GameState, { revision: string; snapshot: JournalSnapshot }>();

/** Contains only player-facing progress. Current-floor anomaly truth never enters the journal model. */
export function getJournalSignature(source: JournalSources): string {
  const { game: g, activities: a, nightwatch: n, power: p, story: s } = source;
  return JSON.stringify([g.floor, g.gameMode, g.taskCompleted, g.walletRp, g.correctDecisions, g.wrongDecisions,
    g.team.requests, g.team.morale, g.team.completedCount, g.team.totalBonusRp, g.team.carriedItem,
    g.crisis.active && [g.crisis.active.id, g.crisis.active.stage, g.crisis.active.stationIndex, Math.ceil(g.crisis.active.remainingSec), g.crisis.active.practice],
    g.crisis.resolvedCount, g.crisis.failedCount, g.crisis.practiceCompleted,
    g.investigation.collected, g.investigation.vaultUnlocked, g.investigation.decision,
    a.floor, a.totalCompleted, a.totalBonusRp, a.records[String(a.floor)]?.completed,
    n.status, n.crew, n.threat.mode, Math.ceil(n.threat.graceSec), n.totalRescued, n.totalBonusRp, n.variant?.key,
    p.armed, p.tripped, p.restored, p.rewardClaimed, s?.chapter.id,
    s?.chapters.map((item) => [item.id, item.unlocked]), s?.clues.map((item) => [item.id, item.collected, item.floor]),
    s?.people.map((item) => [item.id, item.choiceLabel, item.assist]), s?.objective, source.fieldPuzzles, source.crewLocations]);
}
export function createJournalSnapshot(source: JournalSources): JournalSnapshot {
  const revision = getJournalSignature(source), previous = cache.get(source.game);
  if (previous?.revision === revision) return previous.snapshot;
  const { game: g, activities: a, nightwatch: n, power: p, story } = source;
  const main: JournalSection = { id: 'main', title: 'Tujuan utama', description: g.gameMode === 'endless' ? 'Shift Abadi tidak memiliki lantai terakhir. Keputusan benar membawamu ke lantai berikutnya; bertahan selama mungkin.' : 'Selesaikan shift dengan keputusanmu sendiri. Jurnal tidak menandai apakah ruangan saat ini memiliki anomali.', entries: [
    { id: 'laptop', title: '1 · Revisi laptop', status: g.taskCompleted ? 'Selesai' : 'Wajib untuk lift', text: g.taskCompleted ? 'Revisi lantai ini sudah terkirim.' : 'Dekati laptop meja kerja dan selesaikan mini-game revisi.', location: 'Kantor utama · meja kerja, dekat tengah ruangan', tone: g.taskCompleted ? 'done' : 'normal' },
    { id: 'observe', title: '2 · Amati ruangan', text: 'Bandingkan letak, bentuk, cahaya, dan perilaku objek dengan lantai normal. Gunakan senter, UV, EMF, dan foto sebagai alat bantu.' },
    { id: 'ambience', title: 'Suasana gedung', text: 'Ventilasi, pipa memuai, dan telepon internal juga terdengar di lantai normal. Nilai anomali dari perubahan objek terhadap lantai normal; suara gedung saja bukan bukti.' },
    { id: 'exit', title: g.gameMode === 'endless' ? '3 · Pilih jalur berikutnya' : '3 · Pilih jalan pulang', text: 'Ruangan aman → Lift. Ada kejanggalan → Pintu Darurat / Lapor HRD. Pilihan yang salah mengulang progres dan mengurangi kewarasan.', location: 'Lift: dinding utara kantor utama · Darurat: sisi selatan' },
  ] };
  const operations: JournalSection = { id: 'operations', title: 'Operasi opsional', description: 'Mulai, kerjakan, dan laporkan pada objek fisiknya. Membaca jurnal tidak menyelesaikan tugas.', entries: [] };
  const crisis = g.crisis.active;
  if (crisis) {
    const definition = CRISIS_DEFINITIONS[crisis.id], station = CRISIS_STATIONS[definition.stations[crisis.stationIndex]];
    operations.entries.push({ id: 'crisis', title: definition.title, status: crisis.practice ? 'Latihan tanpa batas waktu' : `${Math.max(0, Math.ceil(crisis.remainingSec))} detik tersisa`, text: crisis.stage === 'briefing' ? 'Buka Operasional untuk memilih penanganan. Krisis operasional terpisah dari keputusan anomali.' : `Langkah ${crisis.stationIndex + 1}/2: datangi ${station.label}.`, location: crisis.stage === 'fieldwork' ? station.area : 'Kantor utama · buka panduan Operasional', tone: crisis.practice ? 'normal' : 'urgent' });
  } else operations.entries.push({ id: 'crisis', title: 'Operasional shift', status: `${g.crisis.resolvedCount} teratasi · ${g.crisis.failedCount} terlewat`, text: 'Krisis dapat muncul selama shift. Latihan SOP tersedia dari Operasional pada lantai awal; latihan tidak memberi hadiah atau penalti.' });
  const safe = Object.values(n.crew).filter((value) => value === 'safe').length;
  operations.entries.push({ id: 'evacuation', title: 'Evakuasi Jam Nol', status: n.status === 'idle' ? 'Opsional · belum dimulai' : n.status === 'completed' ? 'Laporan diterima' : `${safe}/3 rekan aman`, text: n.status === 'idle' ? 'Interkom menawarkan evakuasi normal atau evakuasi saat blackout. Rencanakan jalur dan buka pintu sebelum mengajak rekan.' : n.status === 'ready' ? 'Kembali ke interkom fisik untuk menerima insentif.' : n.status === 'completed' ? 'Laporan lantai ini sudah dibayar; tidak bisa diklaim lagi.' : 'Ajak Mira, Anton, dan Tia secara langsung. Antar mereka ke kantor utama; pintu tertutup menghalangi pengikut dan pengawas.', location: 'Interkom: kantor utama, dekat lift dan Bayu', body: ['Patroli mendengar sprint dan pintu. Gunakan persembunyian saat diburu.', 'Pos Kendali CCTV di dekat Bayu menampilkan kamera langsung, radio tahan/lanjut, dan pengalih perhatian PA. Tubuhmu tetap di pos; waktu tetap berjalan.', 'Mulai dan klaim evakuasi hanya melalui interkom fisik.'], tone: n.status === 'ready' || n.status === 'completed' ? 'done' : 'normal' });
  if (p.armed) operations.entries.push({ id: 'power', title: 'Pemulihan daya blackout', status: `${p.restored.length}/${POWER_SECTORS.length} sektor pulih${p.rewardClaimed ? ' · bonus diterima' : ''}`, text: !p.tripped ? 'Listrik padam setelah masa persiapan. Panel fisik memakai pola sakelar A–D.' : 'Pulihkan seluruh panel sektor dan amankan ketiga rekan, lalu laporkan pemulihan di interkom. CCTV dan speaker sektor offline sampai panelnya pulih; radio tetap memakai baterai.', body: POWER_SECTORS.map((sector) => `${p.restored.includes(sector.id) ? '✓ Pulih' : '○ Belum pulih'} · ${sector.name}: ${sector.location}`), tone: p.restored.length === POWER_SECTORS.length ? 'done' : 'normal' });
  const roomTasks: JournalSection = { id: 'room-activities', title: 'Meja divisi', description: 'Empat aktivitas berbeda, masing-masing memberi insentif sekali per lantai. Dari lorong Bayu, lanjut ke koridor divisi utara.', entries: ROOM_ACTIVITIES.map((item) => {
    const completed = getRoomActivityCompletion(a, item.id);
    return { id: `activity-${item.id}`, title: item.title, status: completed ? 'Selesai di lantai ini' : 'Opsional', text: item.id === 'hrd' ? 'Pilih kebijakan jadwal dengan pertukaran insentif dan pemulihan.' : item.id === 'director' ? 'Verifikasi nomor agenda dari tiga catatan.' : item.id === 'creative' ? 'Susun alur pekerjaan dari petunjuk brief.' : 'Pilih keputusan rapat yang perlu diselesaikan dalam batas durasi.', location: roomName(item.room), tone: completed ? 'done' : 'normal' };
  }) };
  const fileIds: CaseFileId[] = ['memo', 'server_log', 'ledger', 'master_tape'];
  const files: JournalSection = { id: 'case-files', title: 'Arsip rahasia Jam Nol', description: `${g.investigation.collected.length}/4 berkas ditemukan · ${g.investigation.decision === 'undecided' ? 'keputusan belum dipilih' : g.investigation.decision === 'protect' ? 'pilihan: lindungi tim' : 'pilihan: ekspos bukti'}. Kode dan keputusan tetap dilakukan pada panel/berkas fisik.`, entries: fileIds.map((id) => {
    const file = CASE_FILES[id], collected = g.investigation.collected.includes(id);
    return { id: `case-${id}`, title: file.title, status: collected ? 'Tersimpan' : 'Belum ditemukan', text: collected ? file.subtitle : 'Isi berkas terbuka setelah kamu menemukannya secara langsung.', location: file.location, body: collected ? [...file.body] : [], locked: !collected, tone: collected ? 'done' : 'normal' };
  }) };
  const earnedNotes: JournalEntry[] = [];
  for (const definition of ROOM_ACTIVITIES) {
    const record = Object.entries(a.records).find(([, value]) => Boolean(value.completed[definition.id]));
    if (record) earnedNotes.push({ id: `activity-note-${definition.id}`, title: definition.title, status: `Ditemukan di lantai ${record[0]}`, text: record[1].completed[definition.id]!.clue, location: roomName(definition.room), tone: 'done' });
  }
  const notes: JournalSection[] = [];
  if (story) {
    notes.push({ id: 'chapters', title: `Cerita · ${story.chapter.title}`, description: story.objective, entries: story.chapters.map((chapter) => ({ id: `chapter-${chapter.id}`, title: chapter.title, status: chapter.unlocked ? `Bab ${chapter.index + 1} · terbuka` : 'Belum terbuka', text: chapter.unlocked ? chapter.summary : 'Lanjutkan shift untuk membuka bab ini.', locked: !chapter.unlocked })) });
    notes.push({ id: 'story-clues', title: 'Jejak cerita dari divisi', entries: story.clues.map((clue) => ({ id: `story-${clue.id}`, title: clue.title, status: clue.collected ? `Ditemukan${clue.floor !== undefined ? ` · lantai ${clue.floor}` : ''}` : 'Belum ditemukan', text: clue.collected ? 'Catatan yang kamu temukan terhubung dengan Proyek Jam Nol.' : 'Selesaikan aktivitas pada meja divisi untuk memperoleh catatan ini.', location: clue.location, body: clue.collected ? [...clue.body] : [], locked: !clue.collected, tone: clue.collected ? 'done' : 'normal' })) });
  }
  notes.push(files);
  if (earnedNotes.length) notes.push({ id: 'division-notes', title: 'Catatan praktis yang ditemukan', entries: earnedNotes });
  const crew: JournalSection = { id: 'coworkers', title: 'Rekan kantor utama', description: `Solidaritas ${Math.round(g.team.morale)}% · ${g.team.completedCount} permintaan selesai · insentif Rp ${g.team.totalBonusRp.toLocaleString('id-ID')}${g.team.carriedItem ? ` · Membawa ${g.team.carriedItem}` : ''}. Terima dan laporkan permintaan dengan bicara langsung.`, entries: CREW_MEMBERS.map((person) => {
    const stage = g.team.requests[person.id], storyPerson = story?.people.find((entry) => entry.id === person.id);
    const location = person.id === 'sari' ? 'Kantor utama · kubikel Finance, sisi barat' : person.id === 'raka' ? 'Kantor utama · meja Creative, dekat tengah' : 'Kantor utama · sisi timur, dekat lorong baru';
    const body = [stage === 'available' ? 'Datangi rekan ini untuk menerima permintaannya.' : stage === 'ready' ? `Pekerjaan sudah selesai. Kembali ke ${person.name} untuk menyerahkan hasil.` : stage === 'completed' ? person.thanks : person.objective, `Tempat kerja: ${TEAM_STATIONS[person.stationId].title} · ${stationArea[person.stationId]}`];
    if (storyPerson) body.push(storyPerson.choiceLabel ? `Pilihan percakapan: ${storyPerson.choiceLabel}.` : 'Pilihan percakapan cerita belum dibuat. Bicara langsung untuk menentukan sikap.', `${storyPerson.assistLabel}: ${storyPerson.assist === 'ready' ? 'siap diminta langsung' : storyPerson.assist === 'used' ? 'sudah dipakai dalam shift ini' : 'belum tersedia'}.`);
    return { id: `crew-${person.id}`, title: person.name, status: crewStatus[stage], text: person.requestTitle, location, body, tone: stage === 'ready' || stage === 'completed' ? 'done' : 'normal' };
  }) };
  const escorts: JournalSection = { id: 'escorts', title: 'Rekan evakuasi', description: 'Mereka harus diajak secara langsung setelah operasi dimulai. Radio hanya menahan atau melanjutkan rekan yang sudah diajak.', entries: getNightwatchCrew(n).map((person) => ({ id: `escort-${person.id}`, title: person.name, status: escortStatus[n.crew[person.id]], text: person.role, location: `${roomName(person.room)} · ${areaDirections(person.room)}`, tone: n.crew[person.id] === 'safe' ? 'done' : 'normal' })) };
  if(source.crewLocations) for(const entry of crew.entries) {
    const id=entry.id.replace('crew-','');if(source.crewLocations[id])entry.location=source.crewLocations[id];
  }
  const physical:JournalSection={id:'field-puzzles',title:'Benda yang berpindah tangan',description:'Dua rangkaian opsional sepanjang shift. Perpindahan benda karena tindakanmu merupakan progres puzzle. Penanda S/R/B di denah mengikuti posisi rekan.',entries:(source.fieldPuzzles||[]).map(item=>({id:`field-${item.id}`,title:item.title,status:item.completed?'Selesai dalam shift ini':item.carried?`Dibawa: ${item.carried}`:'Opsional',text:item.objective,body:item.completed&&item.outcome?[item.outcome]:item.steps,tone:item.completed?'done':'normal'}))};
  const snapshot: JournalSnapshot = { revision, floor: g.floor, mode: modeName[g.gameMode], walletRp: g.walletRp, headline: g.taskCompleted ? `Revisi selesai. Amati ruangan, lalu pilih ${g.gameMode === 'endless' ? 'jalur berikutnya' : 'jalan pulang'}.` : 'Mulai dari revisi laptop di kantor utama.', tabs: { summary: [main, ...(physical.entries.length?[physical]:[]), operations, roomTasks], notes, crew: [crew, escorts] } };
  cache.set(g, { revision, snapshot }); return snapshot;
}
