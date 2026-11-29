export type AulaAction = 'peek_g1325' | 'board_aula25' | 'demo_aula25' | 'lamp_025' | 'lamp_125' | 'lamp_225' | 'rotate_stage25' | 'sheet_aula25' | 'makeup_aula25' | 'curtain_aula25' | 'crew_spot25' | 'crew_list25' | 'hint_aula25' | 'aula_latch25';
export interface AulaCaseState {
  version: 1;
  elapsed: number;
  started: boolean;
  peeks: number;
  seen: boolean;
  apparition: 'seated' | 'folded';
  lamps: [boolean, boolean, boolean];
  demo: boolean;
  blockedSeen: boolean;
  taught: boolean;
  stageRotation: 0 | 1;
  shortcut: boolean;
  sheet: boolean;
  makeup: boolean;
  curtain: boolean;
  applause: boolean;
  finished: boolean;
  readCrew: boolean;
  caught: number;
  lastAction: string;
  ghost: { x: number; z: number; progress: number; recovery: number; blockedAge: number; bowAge: number; forward: boolean };
}
export interface AulaEffect { ok: boolean; message: string; openBoard?: boolean; unlockDoors?: ('aula_exit25' | 'service_loading23')[]; evidence?: { id: string; title: string; note: string } }
export const AULA_CREW_TEXT = 'PERTUNJUKAN TERAKHIR · G-13\nLaras — penata cahaya\nSari — perias\nPak Surya — penata panggung\nDanu — pemain pengganti\nDi akhir pertunjukan, cahaya kembali kepada mereka yang bekerja di balik tirai. Danu bangkit dari G-13 dan memberi hormat kepada kru.';
export const AULA_SHEET_TEXT = 'ABA-ABA LARAS\n1. Nyalakan lampu meja rias. Sari harus dapat melihat wajahnya.\n2. Buka tirai. Biarkan kru tetap berdiri di tempat mereka.\n3. Saat tepuk tangan terdengar, sorot KRU DI BALIK PANGGUNG. Penonton G-13 tahu kepada siapa ia harus memberi hormat.\nLampu lintasan boleh dipadamkan dari bilik untuk menutup jalan Pemain Pengganti.';
export function createAulaCase(): AulaCaseState {
  return { version: 1, elapsed: 0, started: false, peeks: 0, seen: false, apparition: 'folded', lamps: [false, false, false], demo: false, blockedSeen: false, taught: false, stageRotation: 0, shortcut: false, sheet: false, makeup: false, curtain: false, applause: false, finished: false, readCrew: false, caught: 0, lastAction: '', ghost: { x: -48, z: 37, progress: 0, recovery: 0, blockedAge: 0, bowAge: 0, forward: true } };
}
export function normalizeAulaCase(raw: unknown): AulaCaseState {
  if (!raw || typeof raw !== 'object') return createAulaCase();
  const s = raw as AulaCaseState;
  const flags = ['started', 'seen', 'demo', 'blockedSeen', 'taught', 'shortcut', 'sheet', 'makeup', 'curtain', 'applause', 'finished', 'readCrew'] as const;
  const g = s.ghost;
  if (s.version !== 1 || !flags.every(k => typeof s[k] === 'boolean')
    || !Number.isFinite(s.elapsed) || s.elapsed < 0 || s.elapsed > 1e8
    || !['seated', 'folded'].includes(s.apparition) || !Array.isArray(s.lamps) || s.lamps.length !== 3 || !s.lamps.every(n => typeof n === 'boolean')
    || ![0, 1].includes(s.stageRotation) || !Number.isSafeInteger(s.peeks) || s.peeks < 0 || !Number.isSafeInteger(s.caught) || s.caught < 0
    || typeof s.lastAction !== 'string' || s.lastAction.length > 240
    || !g || typeof g.forward !== 'boolean' || ![g.x, g.z, g.progress, g.recovery, g.blockedAge, g.bowAge].every(Number.isFinite)
    || g.x < -51 || g.x > -39 || g.z < 34 || g.z > 40 || g.progress < 0 || g.progress > 6 || g.recovery < 0 || g.recovery > 8 || g.blockedAge < 0 || g.blockedAge > 1e8 || g.bowAge < 0 || g.bowAge > 1e8
    || s.seen && !s.started || s.demo && !s.started || s.sheet && s.stageRotation !== 1
    || s.makeup && !s.sheet || s.curtain && !s.makeup || s.applause && !s.curtain || s.finished && (!s.applause || !s.sheet || !s.seen) || s.readCrew && !s.finished) return createAulaCase();
  return structuredClone(s);
}
const no = (message: string): AulaEffect => ({ ok: false, message });
function yes(s: AulaCaseState, message: string, evidence?: AulaEffect['evidence']): AulaEffect {
  s.lastAction = message.slice(0, 240);
  return { ok: true, message, evidence };
}
export function aulaAction(s: AulaCaseState, id: AulaAction): AulaEffect {
  if (id === 'peek_g1325') {
    s.started = true; s.peeks++; s.apparition = 'seated';
    if (!s.finished) s.demo = false;
    return yes(s, 'Lewat kaca loket, penonton pucat duduk di G-13. Pandang kursinya di deret tengah. Ia menunggu sampai kamu sempat melihatnya.');
  }
  if (id === 'board_aula25') return { ok: true, openBoard: true, message: 'Bilik lampu menghadap panggung. Tiga sakelar menghubungkan lingkaran cahaya. Balkon ini aman untuk mencoba aturan Pemain Pengganti.' };
  if (id === 'hint_aula25') return { ok: true, message: aulaObjective(s) };
  if (id === 'demo_aula25') {
    if (!s.seen) return no('Intip G-13 melalui kaca loket dan hadapi sosoknya dahulu.');
    s.started = true; s.demo = true; s.apparition = 'folded'; s.lamps = [true, true, true];
    s.ghost.x = -48; s.ghost.z = 37; s.ghost.progress = 0; s.ghost.blockedAge = 0; s.ghost.recovery = 0;
    return yes(s, 'Danu berdiri pada sorot 1 di panggung. Padamkan sorot 2, lalu tekan Kembali ke aula untuk menonton ia berhenti di tepi cahaya. Buka panel lagi dan nyalakan sorot 2. Tekan Kembali ke aula untuk melihatnya menyeberang.');
  }
  if (id.startsWith('lamp_')) {
    const index = Number(id.charAt(5));
    if (![0, 1, 2].includes(index)) return no('Sakelar belum dikenali.');
    s.lamps[index] = !s.lamps[index];
    return yes(s, `Sorot ${index + 1} ${s.lamps[index] ? 'menyala' : 'padam'}. ${index === 1 && !s.lamps[index] ? 'Celah gelap memutus jalan Pemain Pengganti.' : 'Perhatikan lingkaran pada lantai panggung.'}`);
  }
  if (id === 'aula_latch25') {
    s.shortcut = true;
    return { ...yes(s, 'Kait pintu bongkar terlepas. Selasar di luar menyambung ke loading dock. Kedua pintu dapat dipakai pulang pergi.'), unlockDoors: ['aula_exit25', 'service_loading23'] };
  }
  if (id === 'rotate_stage25') {
    if (s.sheet) return yes(s, 'Set sudah sejajar. Jalur ke ruang rias tetap terbuka.');
    s.stageRotation = s.stageRotation === 0 ? 1 : 0;
    return yes(s, s.stageRotation ? 'Bukaan pada set sejajar dengan pintu asli. Berjalanlah ke ruang rias di belakang panggung.' : 'Set kembali melintang. Tuas di sayap panggung masih dapat dijangkau.');
  }
  if (id === 'sheet_aula25') {
    if (s.stageRotation !== 1) return no('Sejajarkan bukaan set dengan pintu ruang rias memakai tuas samping.');
    s.sheet = true;
    return yes(s, AULA_SHEET_TEXT, { id: 'aula_sheet25', title: 'Lembar Aba-aba Laras', note: AULA_SHEET_TEXT });
  }
  if (id === 'makeup_aula25') {
    if (!s.sheet) return no('Ambil lembar aba-aba di ruang rias dahulu agar urutan pertunjukan terbaca.');
    s.makeup = true;
    return yes(s, 'Lampu meja rias menyala. Sari mengangkat wajahnya di cermin. Aba-aba berikutnya adalah membuka tirai.');
  }
  if (id === 'curtain_aula25') {
    if (!s.makeup) return no('Tirai menunggu aba-aba pertama. Nyalakan lampu meja rias dahulu.');
    s.curtain = true; s.applause = true;
    return yes(s, 'Tirai terbuka. [Tepuk tangan dari kursi G-13]. Sorot kru di balik panggung dari bilik lampu. Tepuk tangan menunggu aba-abamu.');
  }
  if (id === 'crew_spot25') {
    if (!s.applause || !s.curtain || !s.makeup) return no('Ikuti lembar Laras. Nyalakan meja rias, buka tirai, kemudian sorot kru ketika tepuk tangan terdengar.');
    if (!s.seen) return no('Penonton G-13 menunggu dikenali melalui kaca loket.');
    if (!s.finished) s.ghost.bowAge = 0;
    s.finished = true; s.lamps = [false, false, false]; s.apparition = 'seated';
    return yes(s, 'Cahaya jatuh pada kru. Danu bangkit dari G-13 dan membungkuk memberi hormat. Nama-nama pada daftar loket muncul kembali. Kamu bisa membacanya kapan saja.', { id: 'aula_finale25', title: 'Cahaya untuk Kru', note: AULA_CREW_TEXT });
  }
  if (id === 'crew_list25') {
    s.started = true;
    if (!s.finished) return yes(s, 'DAFTAR KRU · Nama-nama memudar. Hanya kode kursi G-13 dan tulisan “Cahaya untuk mereka di balik tirai” yang terbaca.');
    s.readCrew = true;
    return yes(s, AULA_CREW_TEXT, { id: 'aula_crew25', title: 'Daftar Kru yang Kembali', note: AULA_CREW_TEXT });
  }
  return no('Aba-aba belum dikenali.');
}
export function aulaObjective(s: AulaCaseState): string {
  if (!s.seen) return 'Intip kaca loket aula dari parkir. Pandang penonton pada kursi G-13 di tengah deretan kursi.';
  if (!s.taught) return 'Naik ke bilik lampu melalui ramp loket. Jalankan contoh tiga sorot, padamkan sorot 2 sampai Danu berhenti, lalu nyalakan lagi.';
  if (!s.sheet) return 'Padamkan jalur sorot agar aman menyeberang. Cocokkan denah ruang rias dan putar set dengan tuas di sayap panggung. Ambil lembar aba-aba di baliknya.';
  if (!s.makeup) return 'Kembali ke bilik lampu. Aba-aba pertama pada lembar Laras adalah lampu meja rias.';
  if (!s.curtain) return 'Lampu rias sudah menyala. Dari bilik, buka tirai panggung.';
  if (!s.finished) return '[Tepuk tangan dari G-13]. Dari bilik lampu, sorot kru di belakang panggung.';
  return 'Pertunjukan terakhir selesai. Baca nama-nama kru di loket. Pintu bongkar properti membuka jalan kembali ke loading dock.';
}

export function aulaWaypoint(s: AulaCaseState) {
  const detail = aulaObjective(s);
  if (!s.seen) return { room: 'aula_lobby25' as const, x: -25.8, z: 37.6, label: 'Kaca Loket · Kursi G-13', detail, stationId: 'peek_g1325' };
  if (!s.taught || s.sheet && !s.finished) return { room: 'aula_booth25' as const, x: -24.5, z: 31.5, label: 'Bilik Lampu · Aba-aba Laras', detail, stationId: 'board_aula25' };
  if (!s.sheet) return s.stageRotation === 1
    ? { room: 'aula_back25' as const, x: -46, z: 45, label: 'Ruang Rias · Lembar Laras', detail, stationId: 'sheet_aula25' }
    : { room: 'aula_stage25' as const, x: -49, z: 40.3, label: 'Tuas Set Putar', detail, stationId: 'rotate_stage25' };
  return { room: 'aula_lobby25' as const, x: -24.5, z: 40.8, label: 'Daftar Kru di Loket', detail, stationId: 'crew_list25' };
}
