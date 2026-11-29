import type { HotelEffect, HotelState } from './hotel-case';
import { ECHO_POINTS as P, ECHO_RECORD_BOUNDS, ECHO_RACKS, echoRackBounds, echoSegmentHits, echoInside, insideBounds, touchesBounds, type EchoPoint } from './hotel-echo-layout';
export type EchoSound = 'step' | 'knock' | 'rack';
export interface EchoEvent { t: number; kind: EchoSound }
export interface EchoSample { t: number; x: number; z: number; yaw: number }
export type EchoAction = 'briefing' | 'recorder' | 'demo' | 'record' | 'stop' | 'play' | 'rackA' | 'rackB' | 'archive' | 'console' | 'select0' | 'select1' | 'select2' | 'reverse' | 'swapLeft' | 'swapRight' | 'preview' | 'seekBack' | 'seekForward' | 'reconstruct' | 'shortcut' | 'broadcast' | 'report' | 'knock';
export interface EchoCommand { kind: 'echo'; action: EchoAction }
export interface EchoState {
  started: boolean;
  visited: boolean;
  recorder: boolean;
  demo: 'new' | 'watch' | 'done';
  demoClock: number;
  trace: {
    mode: 'idle' | 'recording' | 'playing'; clock: number; duration: number;
    samples: EchoSample[]; events: EchoEvent[]; cursor: number; delay: number;
    blocked: boolean; blockedBy: 'a' | 'b' | null; heldA: boolean;
    stepCarry: number; sampleCarry: number; loop: number;
  };
  racks: { a: 0 | 1; b: 0 | 1; positionA: number; positionB: number };
  original: boolean;
  reconstructed: boolean;
  broadcast: boolean;
  broadcastClock: number;
  reportRead: boolean;
  shortcut: boolean;
  grace: number;
  deck: {
    order: [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2]; reversed: [boolean, boolean, boolean]; selected: 0 | 1 | 2;
    playing: boolean; position: number; attempts: number; heard: [boolean, boolean, boolean]; heardProgress: number;
  };
}
export interface EchoClip { id: 0 | 1 | 2; title: string; duration: number; events: readonly EchoEvent[]; text: string }
export const ECHO_CLIPS: readonly EchoClip[] = [
  { id: 0, title: 'Pintu sebelum langkah', duration: 2.4, events: [{ t: .3, kind: 'knock' }, { t: .85, kind: 'knock' }, { t: 1.6, kind: 'step' }], text: 'Dua ketukan pada pintu. Gerendel terbuka, lalu langkah pertama masuk. Catatan dinding menempatkan pintu sebelum lorong.' },
  { id: 1, title: 'Langkah melewati lorong', duration: 2.4, events: [{ t: .25, kind: 'step' }, { t: .8, kind: 'step' }, { t: 1.35, kind: 'step' }, { t: 1.9, kind: 'step' }], text: 'Empat langkah menyusuri lorong. Rak belum digeser. Jejak sepatu berakhir di depan engkol, bukan di lemari arsip.' },
  { id: 2, title: 'Rak setelah langkah', duration: 2.4, events: [{ t: .4, kind: 'rack' }, { t: 1.1, kind: 'rack' }, { t: 1.8, kind: 'rack' }], text: 'Engkol memutar roda rak. Pita asli terlepas setelah langkah berhenti. Pintu, lalu langkah, lalu gesekan rak adalah urutan kejadian sebenarnya.' },
];
export const ECHO_BRIEFING = 'RUANG GEMA · ARSIP PERON\nAmbil perekam di bilik kaca. Amati contoh pengulangan sebelum merekam langkah sendiri di lorong. Rak A dapat menahan jalur rekaman; rak B membuka lemari utara. Di dinding tertulis: PINTU → LANGKAH → RAK. Rekaman asli perlu didengar dan disusun kembali sebelum diputar melalui pengeras suara peron.';
export const ECHO_REPORT = 'LAPORAN ARSIP PERON · 05.45\nRekaman asli sudah direkonstruksi: pintu dibuka, petugas melangkah masuk, lalu rak digeser. Pengumuman asli kembali terdengar di peron. Pengulang Langkah berhenti mengulangi jejak; lemari arsip terbuka dan nama petugas tercatat kembali.';
export const echoReport = (v: EchoState) => v.broadcast ? ECHO_REPORT : 'ARSIP PERON · Rekonstruksi belum diputar melalui pengeras suara. Bawa rekaman asli kembali ke peron untuk mengakhiri pengulangan.';
export function echoSoundLabel(kind: EchoSound): string { return { step: 'Langkah', knock: 'Ketukan pintu', rack: 'Gesekan rak' }[kind]; }
const newTrace = (): EchoState['trace'] => ({ mode: 'idle', clock: 0, duration: 0, samples: [], events: [], cursor: 0, delay: 0, blocked: false, blockedBy: null, heldA: false, stepCarry: 0, sampleCarry: 0, loop: 0 });
export function newEcho(): EchoState {
  return { started: false, visited: false, recorder: false, demo: 'new', demoClock: 0, trace: newTrace(),
    racks: { a: 0, b: 0, positionA: 0, positionB: 0 }, original: false, reconstructed: false, broadcast: false, broadcastClock: 0,
    reportRead: false, shortcut: false, grace: 0,
    deck: { order: [2, 0, 1], reversed: [true, false, false], selected: 0, playing: false, position: 0, attempts: 0, heard: [false, false, false], heardProgress: 0 } };
}
const finite = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const integer = (n: unknown, max: number): n is number => finite(n, max) && Number.isInteger(n);
const validPoint = (p: EchoPoint): boolean => !!p && insideBounds(p, ECHO_RECORD_BOUNDS) && (p.yaw === undefined || typeof p.yaw === 'number' && Number.isFinite(p.yaw));
export function echoTraceLength(v: EchoState): number { return v.trace.samples.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - v.trace.samples[i].x, p.z - v.trace.samples[i].z), 0); }
export function validEcho(v: EchoState): boolean {
  if (!v || !v.trace || !v.racks || !v.deck) return false;
  const t = v.trace, d = v.deck;
  if (![v.started, v.visited, v.recorder, v.original, v.reconstructed, v.broadcast, v.reportRead, v.shortcut, t.blocked, t.heldA, d.playing].every(n => typeof n === 'boolean')
    || !['new', 'watch', 'done'].includes(v.demo) || !finite(v.demoClock, 6)
    || (v.demo === 'new' ? v.demoClock !== 0 : v.demo === 'done' ? v.demoClock !== 6 : v.demoClock >= 6)
    || !['idle', 'recording', 'playing'].includes(t.mode) || !finite(t.clock, 6) || !finite(t.duration, 6) || t.clock !== t.duration
    || !finite(t.cursor, t.duration) || !finite(t.delay, 1.2) || !['a', 'b', null].includes(t.blockedBy)
    || t.blocked !== (t.blockedBy !== null) || !finite(t.stepCarry, .65) || !finite(t.sampleCarry, .2) || !integer(t.loop, 1e8)
    || !Array.isArray(t.samples) || t.samples.length > 33 || !Array.isArray(t.events) || t.events.length > 40
    || ![0, 1].includes(v.racks.a) || ![0, 1].includes(v.racks.b) || !finite(v.racks.positionA, 1) || !finite(v.racks.positionB, 1)
    || !finite(v.broadcastClock, 7.2) || !finite(v.grace, 4) || !Array.isArray(d.order) || d.order.length !== 3 || new Set(d.order).size !== 3 || !d.order.every(n => [0, 1, 2].includes(n))
    || !Array.isArray(d.reversed) || d.reversed.length !== 3 || !d.reversed.every(n => typeof n === 'boolean')
    || !Array.isArray(d.heard) || d.heard.length !== 3 || !d.heard.every(n => typeof n === 'boolean')
    || ![0, 1, 2].includes(d.selected) || !finite(d.position, 2.4) || !finite(d.heardProgress, 2.4) || !integer(d.attempts, 1e8)) return false;
  if (t.samples.some((p, i) => !p || !finite(p.t, t.duration) || !validPoint(p) || !Number.isFinite(p.yaw) || Math.abs(p.yaw) > Math.PI + 1e-8 || (i === 0 ? p.t !== 0 : p.t <= t.samples[i - 1].t || Math.hypot(p.x - t.samples[i - 1].x, p.z - t.samples[i - 1].z) > (p.t - t.samples[i - 1].t) * 18 + .05))) return false;
  if (t.events.some((e, i) => !e || !finite(e.t, t.duration) || !['step', 'knock', 'rack'].includes(e.kind) || i > 0 && e.t <= t.events[i - 1].t)) return false;
  if (t.samples.length === 0 && (t.duration !== 0 || t.events.length || t.mode !== 'idle' || t.cursor !== 0 || t.delay !== 0 || t.blocked || t.heldA)
    || t.samples.length > 0 && (!v.recorder || v.demo !== 'done')
    || t.mode === 'recording' && (t.duration >= 6 || t.cursor !== 0 || t.delay !== 0 || t.blocked)
    || t.mode === 'playing' && (t.duration < 1 || echoTraceLength(v) < 4)
    || t.mode !== 'playing' && (t.cursor !== 0 || t.delay !== 0 || t.blocked)
    || t.blocked && t.delay !== 0
    || t.heldA && (v.demo !== 'done' || echoTraceLength(v) < 4)
    || !v.started && (v.recorder || v.demo !== 'new' || v.original || v.shortcut)
    || v.demo !== 'new' && !v.recorder
    || v.demo !== 'done' && (v.racks.a !== 0 || v.racks.b !== 0 || v.racks.positionA !== 0 || v.racks.positionB !== 0 || v.original)
    || v.original && !t.heldA
    || !v.original && (d.playing || d.heard.some(Boolean) || d.heardProgress !== 0 || d.position !== 0 || v.reconstructed)
    || v.reconstructed && (!v.original || !d.heard.every(Boolean) || !d.order.every((id, i) => id === i) || d.reversed.some(Boolean))
    || v.broadcast && (!v.reconstructed || t.mode !== 'idle' || d.playing)
    || !v.broadcast && v.broadcastClock !== 0
    || v.reportRead && (!v.broadcast || v.broadcastClock !== 7.2)) return false;
  return true;
}
const yes = (message: string, evidence?: HotelEffect['evidence'], cue?: HotelEffect['cue']): HotelEffect => ({ ok: true, message, evidence, cue });
const no = (message: string): HotelEffect => ({ ok: false, message });
const yaw = (p: EchoPoint) => Math.atan2(Math.sin(p.yaw ?? 0), Math.cos(p.yaw ?? 0));
const move = (from: number, to: number, step: number) => from + Math.sign(to - from) * Math.min(Math.abs(to - from), step);
function event(v: EchoState, kind: EchoSound): void {
  const t = v.trace;
  if (t.mode !== 'recording') return;
  const last = t.events[t.events.length - 1];
  if (last && t.clock - last.t < .18) { if (kind !== 'step') { last.kind = kind; last.t = t.clock; } return; }
  if (t.events.length < 40) t.events.push({ t: t.clock, kind });
}
function closeTrace(v: EchoState, p?: EchoPoint): void {
  const t = v.trace;
  const last = t.samples[t.samples.length - 1];
  if (p && validPoint(p) && last && t.duration > last.t + 1e-7 && t.samples.length < 33) t.samples.push({ t: t.duration, x: p.x, z: p.z, yaw: yaw(p) });
  t.mode = 'idle'; t.cursor = 0; t.delay = 0; t.blocked = false; t.blockedBy = null;
  if (t.duration < .001) v.trace = newTrace();
}
function resetDeck(v: EchoState): void { v.deck.playing = false; v.deck.position = 0; v.deck.heardProgress = 0; }
export function echoDeckEvents(v: EchoState): EchoEvent[] {
  const d = v.deck, clip = ECHO_CLIPS[d.order[d.selected]];
  return clip.events.map(e => ({ t: d.reversed[d.selected] ? clip.duration - e.t : e.t, kind: e.kind })).sort((a, b) => a.t - b.t);
}
export function echoAction(state: HotelState, a: EchoAction, player?: EchoPoint): HotelEffect {
  if (!state.active) return no('Lanjutkan perjalanan sebelum memakai alat arsip.');
  const v = state.echo, t = v.trace, d = v.deck;
  switch (a) {
    case 'briefing': v.started = true; v.visited = true; return yes(ECHO_BRIEFING, { id: 'echo_brief31', title: 'Petunjuk Ruang Gema', note: ECHO_BRIEFING });
    case 'recorder':
      if (!v.started) return no('Baca tugas di ruang rekaman dahulu.');
      v.recorder = true; return yes('Perekam lapangan siap. Amati contoh di kaca, lalu rekam langkah sendiri di lorong. Suara permainan dan penanda gerak ikut tercatat.');
    case 'demo':
      if (!v.recorder) return no('Ambil perekam dari rak bilik kaca dahulu.');
      if (v.demo === 'new') { v.demo = 'watch'; v.demoClock = 0; }
      return yes(v.demo === 'done' ? 'Sosok mengulang jalur rekaman. Rak yang melintang menghentikan langkahnya.' : 'Amati di balik kaca. Sosok mengulang lima meter jejak contoh dengan jeda; ia mengikuti rekaman, bukan arah pandanganmu.');
    case 'record':
      if (!v.recorder || v.demo !== 'done' || v.broadcast) return no('Ambil perekam dan selesaikan contoh di kaca sebelum membuat rekaman.');
      if (!player || !validPoint(player)) return no('Mulai merekam di garis kuningan lorong rak. Perekam hanya menangkap jejak di dalam lorong.');
      if (t.mode === 'recording') return no('Perekam masih merekam. Berjalanlah sampai enam detik atau tekan Hentikan.');
      if (v.original) return no('Pita asli sudah dibawa. Susun di bilik pemutaran lalu putar melalui peron.');
      v.trace = newTrace(); v.trace.mode = 'recording'; v.trace.samples.push({ t: 0, x: player.x, z: player.z, yaw: yaw(player) });
      return yes('Merekam enam detik. Berjalan dari garis kuningan melewati Rak A ke sisi utara. Ketukan dan gesekan rak ikut tercatat.');
    case 'stop':
      if (t.mode === 'recording') { closeTrace(v, player); return yes('Rekaman langkah dihentikan. Tutup jalur dengan Rak A, kemudian putar rekaman dari sisi aman.'); }
      if (t.mode === 'playing') { t.mode = 'idle'; t.cursor = 0; t.delay = 0; t.blocked = false; t.blockedBy = null; return yes('Perekam berhenti. Sosok menghilang sampai jejak diputar lagi.'); }
      return no('Perekam sedang berhenti.');
    case 'play':
      if (v.broadcast) return no('Pengumuman asli sudah mengakhiri pengulangan.');
      if (t.mode === 'recording') return no('Hentikan rekaman dahulu.');
      if (t.duration < 1 || t.samples.length < 2 || echoTraceLength(v) < 4) return no('Jejak terlalu pendek. Rekam sedikitnya empat meter langkah di lorong, bukan berdiri di tempat.');
      t.mode = 'playing'; t.cursor = 0; t.delay = 1.2; t.blocked = false; t.blockedBy = null; t.loop = 0; v.grace = 3;
      return yes('Pita diputar. Sosok muncul setelah jeda dan meniru jalur yang benar-benar kamu rekam. Rak dapat menghalangi jalur itu.');
    case 'rackA': case 'rackB': {
      if (v.demo !== 'done') return no('Amati contoh pengulangan sebelum menggeser rak.');
      if (v.broadcast) return no('Rel terkunci setelah arsip diamankan.');
      const key = a === 'rackA' ? 'a' : 'b'; v.racks[key] = v.racks[key] === 0 ? 1 : 0; event(v, 'rack');
      return { ...yes(key === 'a' ? 'Engkol A bergerak. Rak bergeser melintasi jalur barat; jalur timur dapat dipakai untuk memutar.' : 'Engkol B bergerak. Celah lemari utara terbuka ketika rak mencapai takik kanan.', undefined, 'door'), cuePosition: { x: key === 'a' ? P.rackA.x : P.rackB.x, y: 1.1, z: key === 'a' ? P.rackA.z : P.rackB.z } };
    }
    case 'archive':
      if (v.original) return yes('Pita asli sudah ada di tas. Meja pemutaran berada di bilik sebelah barat.');
      if (!t.heldA || !t.blocked || t.blockedBy !== 'a' || t.mode !== 'playing' || v.racks.positionA !== 1 || v.racks.positionB !== 1) return no('Pengulang harus tertahan oleh Rak A dari jejak rekamanmu, lalu Rak B digeser sampai celah lemari utara terbuka.');
      v.original = true;
      return yes('Tiga potongan pita asli ditemukan. Masuk bilik pemutaran di sebelah barat dan cocokkan urutan pintu, langkah, serta gesekan rak.', { id: 'echo_original31', title: 'Tiga Potongan Pita Asli', note: 'Pita asli berasal dari lemari utara. Rak A menahan jalur rekaman, Rak B membuka lemari. Dinding menyebut urutan PINTU → LANGKAH → RAK.' });
    case 'console': return v.original ? yes('Dengarkan ketiga potongan, pilih arah maju/mundur, lalu susun sesuai kejadian yang tertulis di dinding.') : no('Pita asli masih di lemari utara. Tahan jalur rekaman dengan Rak A lalu buka celah menggunakan Rak B.');
    case 'select0': case 'select1': case 'select2':
      if (!v.original) return no('Bawa pita asli ke meja pemutaran.');
      d.selected = Number(a.slice(-1)) as 0 | 1 | 2; resetDeck(v); return yes('Potongan ' + (d.selected + 1) + ' dipilih.');
    case 'reverse':
      if (!v.original || v.reconstructed) return no('Arah pita asli sudah dikunci setelah rekonstruksi.');
      d.reversed[d.selected] = !d.reversed[d.selected]; resetDeck(v); return yes(d.reversed[d.selected] ? 'Potongan akan diputar mundur.' : 'Potongan akan diputar maju.');
    case 'swapLeft': case 'swapRight': {
      if (!v.original || v.reconstructed) return no('Urutan pita asli sudah dikunci setelah rekonstruksi.');
      const to = d.selected + (a === 'swapLeft' ? -1 : 1); if (to < 0 || to > 2) return no('Potongan sudah berada di ujung susunan.');
      [d.order[to], d.order[d.selected]] = [d.order[d.selected], d.order[to]]; [d.reversed[to], d.reversed[d.selected]] = [d.reversed[d.selected], d.reversed[to]];
      d.selected = to as 0 | 1 | 2; resetDeck(v); return yes('Potongan dan arah pitanya berpindah satu tempat.');
    }
    case 'preview':
      if (!v.original) return no('Bawa pita asli ke meja pemutaran.');
      if (d.playing) { d.playing = false; return yes('Pemutaran potongan dijeda.'); }
      if (d.position >= 2.4) { d.position = 0; d.heardProgress = 0; }
      d.playing = true; return yes('Potongan diputar. Penanda visual mengikuti ketukan, langkah dan gesekan.');
    case 'seekBack': case 'seekForward':
      if (!v.original) return no('Bawa pita asli ke meja pemutaran.');
      d.position = Math.max(0, Math.min(2.4, d.position + (a === 'seekBack' ? -.4 : .4))); d.heardProgress = 0; return yes('Posisi pita ' + d.position.toFixed(1) + ' detik.');
    case 'reconstruct':
      if (!v.original) return no('Pita asli masih di lemari utara.');
      if (!d.heard.every(Boolean)) return no('Dengarkan masing-masing potongan sampai akhir sebelum menyatukannya. Penanda visual juga mencatat bunyinya.');
      if (!d.order.every((id, i) => id === i) || d.reversed.some(Boolean)) { d.attempts = Math.min(1e8, d.attempts + 1); return no('Sambungan belum cocok. Pintu dibuka sebelum langkah, dan rak digeser setelah langkah berhenti. Pastikan semua potongan maju.'); }
      v.reconstructed = true; d.playing = false;
      return yes('Rekaman asli tersusun: pintu, langkah, lalu rak. Bawa ke pengeras suara di peron untuk mengakhiri pengulangan.', { id: 'echo_reconstruction31', title: 'Urutan Rekaman Asli', note: 'Tiga potongan sudah didengar dan disusun maju sesuai kejadian sebenarnya. Rekaman siap diputar melalui pengeras suara peron.' });
    case 'shortcut': v.started = true; v.shortcut = true; return { ...yes('Kait pintu jalur timur dibuka. Lorong kembali ke penyeberangan peron.', undefined, 'door'), cuePosition: {x:P.shortcut.x,y:1.25,z:P.shortcut.z} };
    case 'broadcast':
      if (!v.reconstructed) return no('Dengarkan dan rekonstruksi pita asli di bilik sebelum menghubungkan pengeras suara.');
      if (v.broadcast) return yes(v.broadcastClock === 7.2 ? ECHO_REPORT : 'Pengumuman asli sedang diputar. Tunggu seluruh tiga potongan selesai.');
      v.broadcast = true; v.broadcastClock = 0; closeTrace(v); d.playing = false;
      return yes('Pengumuman asli mulai diputar di peron. Dengarkan pintu, langkah dan rak dalam urutan yang sudah dipulihkan.');
    case 'report':
      if (!v.broadcast || v.broadcastClock !== 7.2) return no('Laporan akhir dicatat setelah pengumuman asli diputar di peron.');
      v.reportRead = true; return yes(ECHO_REPORT, { id: 'echo_report31', title: 'Laporan Ruang Gema · 05.45', note: ECHO_REPORT });
    case 'knock': event(v, 'knock'); return { ...yes('Ketukan pada pintu arsip. Tekan lagi untuk ketukan berikutnya; perekam yang berjalan ikut mencatat bunyinya.', undefined, 'knock'), cuePosition:{x:P.knock.x,y:1.3,z:P.knock.z} };
  }
}

function tracePoint(v: EchoState, cursor: number): EchoPoint | null {
  const samples = v.trace.samples; if (!samples.length) return null;
  if (cursor <= samples[0].t) return { ...samples[0] };
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    if (cursor <= b.t) {
      const fraction = (cursor - a.t) / (b.t - a.t), turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
      return { x: a.x + (b.x - a.x) * fraction, z: a.z + (b.z - a.z) * fraction, yaw: a.yaw + turn * fraction };
    }
  }
  return { ...samples[samples.length - 1] };
}
export function echoGhostPoint(v: EchoState): EchoPoint | null {
  if (v.broadcast) return null;
  if (v.demo === 'watch') return { x: 38, z: -8 - Math.max(0, Math.min(1, (v.demoClock - 1) / 5)) * 5, yaw: 0 };
  return v.trace.mode === 'playing' && v.trace.delay === 0 ? tracePoint(v, v.trace.cursor) : null;
}
function soundEffect(kind: EchoSound, point: EchoPoint): HotelEffect {
  return { ok: true, message: '', cue: kind === 'step' ? 'step' : kind === 'knock' ? 'knock' : 'door', cuePosition: { x: point.x, y: 1.25, z: point.z } };
}
function tickTape(v: EchoState, dt: number): HotelEffect | null {
  const d = v.deck; if (!v.original || !d.playing) return null;
  const before = d.position;
  d.position = Math.min(2.4, d.position + dt);
  d.heardProgress = Math.min(2.4, d.heardProgress + dt);
  let result: HotelEffect | null = null;
  const crossed = echoDeckEvents(v).find(e => e.t > before && e.t <= d.position);
  if (crossed) result = soundEffect(crossed.kind, P.console);
  if (d.position >= 2.4) {
    d.playing = false;
    if (d.heardProgress >= 2.4 - 1e-7) d.heard[d.order[d.selected]] = true;
  }
  return result;
}
export interface EchoTickOptions { tapeOnly?: boolean }
export function tickEcho(state: HotelState, delta: number, player: EchoPoint, options: EchoTickOptions = {}): HotelEffect | null {
  if (!state.active || !Number.isFinite(delta) || delta <= 0 || !Number.isFinite(player.x) || !Number.isFinite(player.z)) return null;
  const dt = Math.min(.1, delta), v = state.echo, t = v.trace;
  if (options.tapeOnly) return tickTape(v, dt);
  if (Object.keys({ hall: 1, booth: 1, playback: 1, archive: 1, east: 1 }).some(key => echoInside(player, key as 'hall'))) v.visited = true;
  v.grace = Math.max(0, v.grace - dt);
  if (v.broadcast) {
    if (v.broadcastClock === 7.2) return null;
    const before = v.broadcastClock; v.broadcastClock = Math.min(7.2, v.broadcastClock + dt);
    if (v.broadcastClock >= 7.2 - 1e-7) v.broadcastClock = 7.2;
    if (v.broadcastClock === 7.2) return yes(ECHO_REPORT, { id: 'echo_broadcast31', title: 'Pengumuman Asli · Peron 05.45', note: ECHO_REPORT });
    const crossed = ECHO_CLIPS.flatMap((clip, i) => clip.events.map(e => ({ ...e, t: e.t + i * 2.4 }))).find(e => e.t > before && e.t <= v.broadcastClock);
    return crossed ? soundEffect(crossed.kind, P.broadcast) : null;
  }
  if (v.demo === 'watch') {
    v.demoClock = Math.min(6, v.demoClock + dt);
    if (v.demoClock >= 6 - 1e-7) v.demoClock = 6;
    if (v.demoClock === 6) {
      v.demo = 'done';
      return yes('Sosok mengulang jejak contoh lalu menghilang. Rekam langkah di garis kuningan lorong barat, geser Rak A setelah kamu melewatinya, lalu putar jejakmu.', { id: 'echo_demo31', title: 'Pengulang Meniru Jejak', note: 'Pengulang Langkah mengikuti rekaman gerak dengan jeda tetap. Rekam jalur sendiri di lorong. Rak yang melintang akan menghentikan jalur rekaman tersebut.' });
    }
    return null;
  }
  const ghost = echoGhostPoint(v);
  for (const key of ['a', 'b'] as const) {
    const position = key === 'a' ? 'positionA' : 'positionB';
    const proposed = move(v.racks[position], v.racks[key], dt * .7), box = echoRackBounds(proposed, key);
    if (!touchesBounds(player, box, .42) && (!ghost || !touchesBounds(ghost, box, .29))) v.racks[position] = proposed;
  }
  if (t.mode === 'recording') {
    if (!validPoint(player)) { closeTrace(v); return yes('Perekam berhenti di batas lorong. Jejak yang sudah direkam tetap tersimpan; buat jejak baru jika panjangnya belum cukup.'); }
    const previous = t.samples[t.samples.length - 1];
    // A real control frame stays continuous; never record a chapter teleport or invalid discontinuity.
    if (Math.hypot(player.x - previous.x, player.z - previous.z) > (t.clock - previous.t + dt) * 18 + .05) { closeTrace(v); return yes('Perekam berhenti saat posisi berubah terlalu jauh. Rekam lagi dari garis lorong.'); }
    t.clock = Math.min(6, t.clock + dt); if (t.clock >= 6 - 1e-7) t.clock = 6;
    t.duration = t.clock; t.sampleCarry += dt;
    if (t.sampleCarry >= .2 - 1e-7 || t.clock === 6) {
      t.stepCarry += Math.hypot(player.x - previous.x, player.z - previous.z);
      if (t.samples.length < 33 && t.clock > previous.t) t.samples.push({ t: t.clock, x: player.x, z: player.z, yaw: yaw(player) });
      t.sampleCarry = 0;
      if (t.stepCarry >= .65) { t.stepCarry %= .65; event(v, 'step'); }
    }
    if (t.clock === 6) { closeTrace(v, player); return yes(echoTraceLength(v) >= 4 ? 'Enam detik jejak tersimpan. Geser Rak A dari sisi utara, lalu putar rekaman untuk menahan Pengulang.' : 'Rekaman tersimpan, tetapi jejak belum mencapai empat meter. Rekam kembali sambil berjalan melewati Rak A.'); }
    return null;
  }
  if (t.mode !== 'playing') return null;
  if (t.delay > 0) { t.delay = Math.max(0, t.delay - dt); if (t.delay < 1e-7) t.delay = 0; return null; }
  const from = tracePoint(v, t.cursor), nextCursor = Math.min(t.duration, t.cursor + dt), next = tracePoint(v, nextCursor);
  if (!from || !next) return null;
  const block = (['a', 'b'] as const).find(key => echoSegmentHits(from, next, echoRackBounds(key === 'a' ? v.racks.positionA : v.racks.positionB, key)));
  const firstBlock = block && t.blockedBy !== block;
  t.blocked = !!block; t.blockedBy = block ?? null;
  if (block) {
    if (block === 'a' && v.racks.positionA === 1 && t.cursor > .3 && echoTraceLength(v) >= 4 && !t.heldA) {
      t.heldA = true;
      return yes('Rak A menghentikan jejak Pengulang. Ia menunggu di sisi rekaman yang terhalang. Lewat jalur timur dan putar engkol B untuk membuka lemari utara.', { id: 'echo_block31', title: 'Rak Menahan Pengulang', note: 'Jejak rekaman nyata bertabrakan dengan Rak A yang sudah bergeser. Sosok berhenti pada batas rak. Rak B membuka celah lemari utara.' });
    }
    return firstBlock ? yes('Jalur rekaman tertahan oleh Rak ' + block.toUpperCase() + '. Geser rak atau putar ulang pita untuk mengubah pertemuannya.') : null;
  }
  const before = t.cursor; t.cursor = nextCursor;
  const safe = player.x < 35.2 && (echoInside(player, 'hall') || echoInside(player, 'booth') || echoInside(player, 'playback'));
  if (!safe && v.grace === 0 && state.difficulty !== 'explore' && Math.hypot(next.x - player.x, next.z - player.z) < .85) {
    state.caught++; v.grace = 4; t.cursor = 0; t.delay = 1.2; t.blocked = false; t.blockedBy = null;
    return { ...yes('Pengulang menyusul jejakmu. Kamu kembali ke bilik kaca; rekaman dan posisi rak tetap tersimpan. Putar ulang dari sisi aman.'), caught: true, recovery: { ...P.recovery }, sanityPenalty: state.difficulty === 'hard' ? 8 : 4 };
  }
  if (t.cursor >= t.duration) { t.cursor = 0; t.delay = 1.2; t.blocked = false; t.blockedBy = null; t.loop = Math.min(1e8, t.loop + 1); return null; }
  const crossed = t.events.find(e => (e.t > before || before === 0 && e.t === 0) && e.t <= t.cursor);
  return crossed ? soundEffect(crossed.kind, next) : null;
}
export function echoObjective(v: EchoState): { title: string; detail: string } {
  if (v.broadcast) return { title: v.broadcastClock < 7.2 ? 'Dengarkan pengumuman asli' : v.reportRead ? 'Ruang Gema sudah tenang' : 'Baca laporan arsip 05.45', detail: v.broadcastClock < 7.2 ? 'Pintu, langkah dan rak diputar melalui pengeras suara peron. Pengulang sudah berhenti; tunggu ketiga potongan selesai.' : 'Pengumuman asli terdengar di peron. Lemari arsip tetap terbuka. Laporan akhir dapat dibaca di meja bilik pemutaran.' };
  if (v.reconstructed) return { title: 'Putar pengumuman di peron', detail: 'Rekaman asli siap. Gunakan pengeras suara bertanda RUANG GEMA di penyeberangan peron; jalur timur kembali ke pintu pintas.' };
  if (v.original) return { title: 'Rekonstruksi tiga potongan pita', detail: 'Masuk bilik pemutaran sebelah barat lemari. Dengarkan ketiga potongan sampai selesai, lalu susun maju sesuai PINTU → LANGKAH → RAK.' };
  if (!v.recorder) return { title: 'Ambil perekam lapangan', detail: 'Dari bangku peron, masuk sayap RUANG GEMA. Perekam ada di rak bilik kaca sebelah barat lorong arsip.' };
  if (v.demo !== 'done') return { title: 'Amati Pengulang dari kaca aman', detail: 'Gunakan tanda pengamatan di bilik kaca. Sosok mengulang jejak contoh dengan jeda sebelum kamu merekam jalur sendiri.' };
  if (v.trace.mode === 'recording') return { title: 'Rekam langkah melewati Rak A', detail: 'Berjalan di lorong kuningan barat dari sisi peron melewati Rak A. Perekam berhenti setelah enam detik; diperlukan sedikitnya empat meter jejak.' };
  if (v.trace.blockedBy === 'a' && v.trace.heldA) return { title: 'Buka celah lemari dengan Rak B', detail: 'Pengulang tertahan Rak A. Lewat jalur timur, putar engkol B sampai celah barat terbuka, lalu ambil pita di lemari utara.' };
  if (v.trace.duration >= 1 && echoTraceLength(v) >= 4) return { title: 'Tahan jalur rekaman dengan Rak A', detail: 'Dari sisi utara, geser Rak A melintasi jejak barat lalu putar perekam. Sosok akan berhenti ketika jalur rekamannya mencapai rak. Rak B membuka lemari utara.' };
  return { title: 'Rekam jejak sendiri di lorong', detail: 'Mulai di garis kuningan barat lorong rak. Tekan Rekam dan berjalan melewati Rak A selama paling lama enam detik. Rekaman harus menangkap sedikitnya empat meter langkah.' };
}
