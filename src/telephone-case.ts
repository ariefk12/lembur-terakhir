export type TelephoneId = 'reception' | 'print' | 'operator';
export type TelephoneSource = 'reception' | 'print' | 'zero';
export type TelephoneDecision = 'family' | 'pos';
export type TelephoneAction =
  | 'phone_reception24' | 'phone_print24' | 'phone_operator24' | 'board24'
  | 'source_reception24' | 'source_print24' | 'source_zero24'
  | 'plug_reception24' | 'plug_print24' | 'plug_operator24' | 'unplug24'
  | 'send_family24' | 'send_pos24' | 'family_response24' | 'collect_receipt24' | 'phone_hint24';

export interface TelephonePoint { x: number; z: number }
export interface TelephoneCaseState {
  version: 1;
  elapsed: number;
  started: boolean;
  selected: TelephoneSource;
  route: { source: TelephoneSource; output: TelephoneId } | null;
  handsets: Record<TelephoneId, boolean>;
  witnessReception: boolean;
  witnessPrint: boolean;
  joined: boolean;
  taught: boolean;
  letterWitnessed: boolean;
  decision: TelephoneDecision | null;
  responsePlayed: boolean;
  receiptCollected: boolean;
  revision: number;
  hints: number;
  caught: number;
  lastAction: string;
  ghost: {
    phase: 'idle' | 'warning' | 'present' | 'recover';
    target: TelephoneId | null;
    age: number;
    armedRevision: number;
    x: number;
    z: number;
  };
}

export interface TelephoneEffect {
  ok: boolean;
  message: string;
  openBoard?: boolean;
  evidence?: { id: string; title: string; note: string };
}
export interface TelephoneTickEffect { warning?: boolean; appeared?: boolean; taught?: boolean }
export const TELEPHONE_LABELS: Record<TelephoneId, string> = {
  reception: '101 · Resepsionis', print: '203 · Percetakan', operator: 'Bilik uji · Operator',
};
export function createTelephoneCase(): TelephoneCaseState {
  return {
    version: 1, elapsed: 0, started: false, selected: 'reception', route: null,
    handsets: { reception: false, print: false, operator: false },
    witnessReception: false, witnessPrint: false, joined: false, taught: false,
    letterWitnessed: false, decision: null, responsePlayed: false, receiptCollected: false,
    revision: 0, hints: 0, caught: 0, lastAction: '',
    ghost: { phase: 'idle', target: null, age: 0, armedRevision: -1, x: 0, z: 0 },
  };
}
const phones: TelephoneId[] = ['reception', 'print', 'operator'];
const sources: TelephoneSource[] = ['reception', 'print', 'zero'];
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export function normalizeTelephoneCase(raw: unknown): TelephoneCaseState {
  if (!raw || typeof raw !== 'object') return createTelephoneCase();
  const s = raw as TelephoneCaseState;
  const flags = ['started', 'witnessReception', 'witnessPrint', 'joined', 'taught', 'letterWitnessed', 'responsePlayed', 'receiptCollected'] as const;
  if (s.version !== 1 || !finite(s.elapsed) || s.elapsed < 0 || s.elapsed > 1e8
    || !flags.every(key => typeof s[key] === 'boolean') || !sources.includes(s.selected)
    || !s.handsets || !phones.every(id => typeof s.handsets[id] === 'boolean')
    || !(s.route === null || s.route && sources.includes(s.route.source) && phones.includes(s.route.output) && s.route.source !== s.route.output)
    || !(s.decision === null || s.decision === 'family' || s.decision === 'pos')
    || ![s.revision, s.hints, s.caught].every(n => Number.isSafeInteger(n) && n >= 0)
    || s.hints > 3 || typeof s.lastAction !== 'string' || s.lastAction.length > 240
    || !s.ghost || !['idle', 'warning', 'present', 'recover'].includes(s.ghost.phase)
    || !(s.ghost.target === null || phones.includes(s.ghost.target))
    || ![s.ghost.age, s.ghost.x, s.ghost.z].every(finite) || s.ghost.age < 0
    || Math.abs(s.ghost.x) > 200 || Math.abs(s.ghost.z) > 200
    || !Number.isSafeInteger(s.ghost.armedRevision) || s.ghost.armedRevision < -1 || s.ghost.armedRevision > s.revision
    || s.joined && (!s.witnessReception || !s.witnessPrint)
    || s.witnessReception && !s.started || s.witnessPrint && !s.started
    || s.decision !== null && (!s.joined || !s.letterWitnessed)
    || s.responsePlayed && s.decision !== 'family' || s.receiptCollected && s.decision !== 'pos'
    || ['warning', 'present'].includes(s.ghost.phase) && s.ghost.target === null) return createTelephoneCase();
  return structuredClone(s);
}

function success(s: TelephoneCaseState, message: string, evidence?: TelephoneEffect['evidence']): TelephoneEffect {
  s.lastAction = message.slice(0, 240);
  return { ok: true, message, evidence };
}
const no = (message: string): TelephoneEffect => ({ ok: false, message });
export function telephoneJoined(s: TelephoneCaseState): boolean {
  const route = s.route;
  return !!route && route.source !== 'zero' && route.source !== route.output
    && [route.source, route.output].includes('reception') && [route.source, route.output].includes('print')
    && s.handsets.reception && s.handsets.print;
}
function checkWitnesses(s: TelephoneCaseState): TelephoneEffect['evidence'] | undefined {
  if (!telephoneJoined(s)) return;
  s.witnessReception = true; s.witnessPrint = true;
  if (s.joined) return;
  s.joined = true;
  return { id: 'telephone_witnesses24', title: 'Dua Saksi di Satu Sambungan', note: 'Ina menyimpan nomor keluarga Laras. Pak Marno menyimpan tujuan kesaksian pos. Mereka mencocokkan nomor antrean 24 dengan surat yang tercabik di meja sortir percetakan.' };
}
export function telephoneAction(s: TelephoneCaseState, id: TelephoneAction, letterReady = false): TelephoneEffect {
  if (id === 'board24') return { ok: true, message: 'Pilih panggilan masuk, lalu tekan lubang ekstensi untuk memasang kabel. Cabut kabel untuk mengganti sambungan.', openBoard: true };
  if (id === 'phone_hint24') {
    s.hints = Math.min(3, s.hints + 1);
    return { ok: true, message: s.hints === 1 ? telephoneObjective(s, letterReady).detail
      : s.hints === 2 ? 'Angkat 101 di resepsionis. Pada papan pilih Masuk 101 lalu pasang ke 203. Datangi percetakan dan angkat 203 agar kedua saksi saling mendengar.'
        : 'Biarkan gagang 101 dan 203 terangkat pada sambungan 101→203. Susun surat pada meja sortir, lalu kirim ke keluarga atau pos melalui papan. Ambil balasan di resepsionis. Untuk penunggu, tiga lampu mendahului kemunculan. Taruh gagang tujuan atau cabut kabel 000 untuk memutusnya.' };
  }
  if (id.startsWith('source_')) {
    const source = id.slice(7, -2) as TelephoneSource;
    if (!sources.includes(source)) return no('Jalur panggilan belum dikenali.');
    s.selected = source;
    return success(s, `Kabel masuk ${source === 'zero' ? '000 · Saluran Nol' : TELEPHONE_LABELS[source]} dipilih. Tekan satu lubang ekstensi tujuan.`);
  }
  if (id.startsWith('plug_')) {
    const output = id.slice(5, -2) as TelephoneId;
    if (!phones.includes(output)) return no('Ekstensi tujuan belum dikenali.');
    if (s.selected === output) return no('Panggilan memerlukan dua ujung berbeda. Pilih ekstensi lain.');
    if (s.selected === 'zero' && !s.taught && output !== 'operator') return no('Pelajari Saluran Nol di bilik uji di balik kaca dahulu. Pilih lubang Bilik Uji, lalu angkat gagangnya lewat tuas papan.');
    s.route = { source: s.selected, output }; s.revision++;
    const evidence = checkWitnesses(s);
    return success(s, evidence ? 'Kedua saksi saling mendengar. Ina membacakan nomor keluarga, Pak Marno mencocokkan surat di meja sortir.' : `Kabel terpasang ke ${TELEPHONE_LABELS[output]}. ${s.selected === 'zero' ? 'Saluran 000 hanya dapat masuk lewat gagang tujuan yang terangkat. Tiga lampu mendahului kemunculannya.' : 'Lampu pesawat tujuan menyala. Angkat gagang kedua ujung agar para saksi bisa bicara.'}`, evidence);
  }
  if (id === 'unplug24') {
    s.route = null; s.revision++;
    return success(s, 'Kabel dicabut. Semua pesawat berhenti menerima panggilan dari papan.');
  }
  if (id.startsWith('phone_')) {
    const phone = id.slice(6, -2) as TelephoneId;
    if (!phones.includes(phone)) return no('Pesawat belum dikenali.');
    s.handsets[phone] = !s.handsets[phone]; s.revision++;
    if (!s.handsets[phone]) return success(s, `${TELEPHONE_LABELS[phone]} diletakkan. Saluran di pesawat ini tertutup.`);
    if (phone === 'reception') {
      s.started = true; s.witnessReception = true;
      const evidence = checkWitnesses(s);
      return success(s, evidence ? 'Ina dan Pak Marno akhirnya saling mendengar. Cari lima sobekan surat pada meja sortir percetakan.'
        : 'Ina berbisik melalui 101. “Aku memegang nomor keluarga Laras. Pak Marno di 203 tahu siapa yang menerima suratnya. Hubungkan kami dari papan operator.” Nomor antrean 24 keluar di bawah pesawat.', evidence ?? { id: 'telephone_ina24', title: 'Nomor Antrean 24', note: 'Ina di 101 meminta dihubungkan ke Pak Marno pada ekstensi 203. Ruang operator terhubung dari resepsionis dan lorong kabel menuju percetakan.' });
    }
    if (phone === 'print') {
      if (!s.started || !s.route || !['reception', 'print'].includes(s.route.source) || !telephoneJoined(s)) return success(s, '203 terangkat. Pak Marno menunggu sambungan dari 101. Biarkan gagang ini terangkat, lalu periksa kabel pada papan operator.');
      const evidence = checkWitnesses(s);
      return success(s, 'Pak Marno menjawab Ina. “Surat itu tercabik di meja sortir. Cap dan lipatannya menyambung. Setelah disusun, balik lembar untuk melihat penerima.”', evidence);
    }
    return success(s, 'Tuas mengangkat gagang bilik uji di balik kaca. Jika kabel 000 terpasang ke bilik, amati tiga lampu sebelum operator datang. Taruh gagang atau cabut kabel untuk memutusnya.');
  }
  if (id === 'send_family24' || id === 'send_pos24') {
    if (!s.joined) return no('Hubungkan 101 dan 203 serta angkat kedua gagang untuk mendengar dua saksi dahulu.');
    if (!letterReady) return no('Susun lima sobekan dan balik surat di meja sortir percetakan untuk memastikan penerimanya.');
    if (s.decision) return no('Pesan sudah dikirim. Balasannya dapat dibaca kembali di resepsionis.');
    s.letterWitnessed = true; s.decision = id === 'send_family24' ? 'family' : 'pos';
    return success(s, s.decision === 'family' ? 'Pesan Laras disampaikan kepada keluarganya. Lampu balasan pada 101 menyala. Kembali ke resepsionis untuk memutar jawabannya.' : 'Pesan Laras dicatat sebagai kesaksian pos. Tanda terima keluar di resepsionis. Kembali untuk mengambil salinannya.');
  }
  if (id === 'family_response24') {
    if (s.decision !== 'family') return no('Belum ada balasan keluarga pada pesawat ini.');
    s.responsePlayed = true;
    return success(s, 'Balasan Ibu Laras — “Kami menunggu kabarnya, bukan absennya. Terima kasih sudah membawa suaranya pulang.” Rekaman ini bisa diputar kembali di sini.', { id: 'telephone_family24', title: 'Suara yang Sampai di Rumah', note: 'Keluarga Laras menerima pesan dan mengirim balasan melalui 101. Rekamannya tetap tersedia pada pesawat resepsionis.' });
  }
  if (id === 'collect_receipt24') {
    if (s.decision !== 'pos') return no('Pos belum mengirim tanda terima.');
    s.receiptCollected = true;
    return success(s, 'Tanda terima POS/24 — Kesaksian Laras diterima bersama nomor antrean dan salinan surat. Salinan disimpan di album dan tetap tersedia pada resepsionis.', { id: 'telephone_pos24', title: 'Tanda Terima POS/24', note: 'Petugas pos mengakui penerimaan kesaksian Laras. Nomor antrean 24 dan surat yang dipulihkan menjadi lampirannya. Salinan dapat diperiksa kembali di resepsionis.' });
  }
  return no('Tindakan telepon belum dikenali.');
}

export function telephoneObjective(s: TelephoneCaseState, letterReady: boolean): { title: string; detail: string } {
  if (!s.started) return { title: 'Telepon di Bawah Meja', detail: 'Angkat pesawat 101 di resepsionis untuk membaca nomor antrean Laras.' };
  if (!s.joined) return { title: 'Sambungkan Dua Saksi', detail: 'Pada papan operator pilih Masuk 101 lalu pasang ke 203. Biarkan gagang 101 terangkat, datangi 203 di percetakan, lalu angkat gagangnya.' };
  if (!letterReady) return { title: 'Surat yang Tercabik', detail: 'Pak Marno menunjuk meja sortir percetakan. Susun lima sobekan dan balik suratnya.' };
  if (!s.decision) return { title: 'Penerima Panggilan Terakhir', detail: 'Kembali ke papan operator. Kirim pesan kepada keluarga Laras atau sebagai kesaksian pos.' };
  if (s.decision === 'family') return { title: s.responsePlayed ? 'Suara Sampai di Rumah' : 'Balasan Keluarga', detail: 'Putar balasan keluarga pada pesawat 101 di resepsionis. Rekaman dapat didengarkan kembali.' };
  return { title: s.receiptCollected ? 'Kesaksian Diterima' : 'Tanda Terima Pos', detail: 'Ambil atau baca kembali tanda terima POS/24 di meja pesawat resepsionis.' };
}
export function telephoneHazardTarget(s: TelephoneCaseState): TelephoneId | null {
  return s.route?.source === 'zero' && s.handsets[s.route.output] ? s.route.output : null;
}
export function tickTelephoneCase(s: TelephoneCaseState, rawDt: number, active: boolean): TelephoneTickEffect {
  const effect: TelephoneTickEffect = {};
  if (!active || !Number.isFinite(rawDt) || rawDt <= 0) return effect;
  const dt = Math.min(.1, rawDt); s.elapsed += dt;
  const target = telephoneHazardTarget(s), g = s.ghost;
  if (!target) {
    if (g.phase !== 'idle') { g.phase = 'idle'; g.target = null; g.age = 0; }
    return effect;
  }
  if (g.phase === 'recover') { g.age += dt; if (g.age >= 8) { g.phase = 'idle'; g.age = 0; } return effect; }
  if (g.armedRevision !== s.revision) {
    g.armedRevision = s.revision; g.phase = 'warning'; g.target = target; g.age = 0; effect.warning = true;
  }
  if (g.phase === 'idle') return effect;
  g.age += dt;
  if (g.phase === 'warning' && g.age >= 3.6) { g.phase = 'present'; g.age = 0; effect.appeared = true; }
  if (g.phase === 'present' && !s.taught && g.age >= 6) {
    s.taught = true; g.phase = 'idle'; g.target = null; g.age = 0; effect.taught = true;
  }
  return effect;
}
