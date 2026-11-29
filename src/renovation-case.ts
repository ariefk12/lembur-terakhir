import type { HotelEffect, HotelState } from './hotel-case';

export const RENOVATION_AREA = { minX: 304, maxX: 340, minZ: 572, maxZ: 602 };
export const RENOVATION_ENTRY = { x: 311.5, z: 605.8, yaw: 0 };
export const RENOVATION_CERUK = { x: 319.5, z: 595.7, yaw: 0 };
export const RENOVATION_DATUM = { x: 309, z: 590 };
export const RENOVATION_DOOR = { x: 312.2, z: 602 };
export const RENOVATION_SHORTCUT = { x: 306, z: 602 };
export const renovationStations = {
  note: { x: 311.5, z: 603.5, title: 'Baca catatan Ratri' },
  plans: { x: 316, z: 597.5, title: 'Bandingkan dua denah' },
  observe: { x: 319.5, z: 594.4, title: 'Baca tanda kapur di ceruk' },
  bayA: { x: 309.15, z: 586, title: 'Ukur panel A' },
  bayB: { x: 309.15, z: 582, title: 'Ukur panel B' },
  bayC: { x: 309.15, z: 578, title: 'Ukur panel C' },
  copy: { x: 305.5, z: 580, title: 'Ambil salinan kiriman' },
  ledger: { x: 307.4, z: 585, title: 'Baca buku ruang simpan' },
  latch: { x: 306.2, z: 600.2, title: 'Buka pintas ke Loket B' },
} as const;
export type RenovationStation = keyof typeof renovationStations;
export type Bay = 'A'|'B'|'C';
export const bays: readonly Bay[] = ['A', 'B', 'C'];
export const bayStations = { A: 'bayA', B: 'bayB', C: 'bayC' } as const;
export function bayDistance(bay: Bay) {
  return RENOVATION_DATUM.z - renovationStations[bayStations[bay]].z;
}
export const targetBay: Bay = 'B';
export const planActions = ['left', 'right', 'up', 'down', 'rotateLeft', 'rotateRight', 'undo', 'align'] as const;
export type PlanAction = typeof planActions[number];
export type RenovationAction = RenovationStation | PlanAction | `mark${Bay}` | 'openBay' | 'answer016' | 'answer061' | 'answer062' | 'report';
export type RenovationCommand = {kind: 'renovation'; action: RenovationAction};

export interface RenovationPlanPose {x:number;z:number;turn:number}
export interface RenovationState {
  undo: RenovationPlanPose[];
  started: boolean;
  note: boolean;
  x: number;
  z: number;
  turn: number;
  aligned: boolean;
  measured: Bay[];
  marked: Bay | null;
  opened: boolean;
  copy: boolean;
  ledger: boolean;
  shortcut: boolean;
  matched: boolean;
  reported: boolean;
}
export function newRenovation(): RenovationState {
  return {
    undo: [], started: false, note: false, x: 2, z: -1, turn: 1, aligned: false,
    measured: [], marked: null, opened: false, copy: false, ledger: false,
    shortcut: false, matched: false, reported: false,
  };
}
function validPlanPose(p:RenovationPlanPose):boolean {
  return !!p && Number.isInteger(p.x)&&Math.abs(p.x)<=3 && Number.isInteger(p.z)&&Math.abs(p.z)<=3 && [0,1,2,3].includes(p.turn);
}
export function validRenovation(raw: unknown): raw is RenovationState {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as RenovationState;
  return (['started','note','aligned','opened','copy','ledger','shortcut','matched','reported'] as const)
    .every(key => typeof r[key] === 'boolean')
    && validPlanPose(r) && Array.isArray(r.undo) && r.undo.length<=24 && r.undo.every(validPlanPose)
    && Array.isArray(r.measured) && r.measured.length <= bays.length
    && r.measured.every(bay => bays.includes(bay)) && new Set(r.measured).size === r.measured.length
    && (r.marked === null || r.measured.includes(r.marked))
    && (!r.note || r.started)
    && (!r.aligned || r.note && r.x === 0 && r.z === 0 && r.turn === 0)
    && (!r.measured.length || r.aligned)
    && (!r.opened || r.marked === targetBay)
    && (!(r.copy || r.ledger || r.shortcut) || r.opened)
    && (!r.matched || r.copy && r.ledger)
    && (!r.reported || r.matched);
}

export const ratriNote = 'Salinan 061 atas nama Darman kutitipkan di ruang S-4. Cari denah lama di ruang gambar. Pintu servis masih bisa dipakai. — Ratri Utami';
export const surveyNote = 'Ceruk ini aman. Dua garis kapur muncul sebelum Juru Ukur lewat. Tunggu sampai bayangannya melewati jalur di depanmu, lalu menyeberang. Ukur panel dari pilar P-1.';
export const planNote = 'Pada denah lama, ambang ruang S-4 berada '+bayDistance(targetBay)+' m ke utara dari pilar P-1.';
export const copyNote = 'Salinan masuk · kiriman 061 · Darman. Titipan R. Utami. Cari nomor ini di catatan pembukaan ruang simpan.';
export const ledgerRows = [
  { no: '016', room: 'S-3', time: '10.04' },
  { no: '061', room: 'S-4', time: '10.08' },
  { no: '062', room: 'S-2', time: '10.12' },
] as const;
const ledgerNote = 'Buku ruang simpan · '+ledgerRows.map(row=>row.no+' · '+row.room+' · '+row.time).join(' / ');
export const renovationReport = '10.30 · Salinan kiriman 061 tersimpan di ruang S-4, di balik panel '+targetBay+'. Buku ruang simpan mencatat pembukaan terakhir S-4 pukul 10.08 untuk titipan Ratri Utami. Jalur lama menuju ruang simpan ditemukan pada denah sebelum renovasi.';
export const renovationAvailable = (state:HotelState) => state.renovation.started || state.film.reported;

export function nextRenovation(r: RenovationState): RenovationStation {
  if (!r.note) return 'note';
  if (!r.aligned) return 'plans';
  if (!r.opened) return r.marked ? bayStations[r.marked] : 'observe';
  return r.copy ? 'ledger' : 'copy';
}
export function renovationObjective(r: RenovationState) {
  if (r.reported) return {title: 'Dinding yang Tidak Tercatat selesai · 10.30', detail: 'Baca kembali laporan 10.30 dan rujukan 10.15 di Tas. Grendel di ujung ruang simpan membuka pintas ke Loket B.'};
  if (r.matched) return {title: 'Catat laporan 10.30', detail: 'Catat kesimpulan di meja buku ruang simpan.'};
  const title = renovationStations[nextRenovation(r)].title;
  if (!r.note) return {title, detail: 'Periksa catatan Ratri di meja dekat pintu servis Loket B.'};
  if (!r.aligned) return {title, detail: 'Lewati pintu servis dan tumpuk denah lama dengan denah baru di ruang gambar.'};
  if (!r.opened) return {title: 'Cari ambang ruang S-4', detail: 'Amati Juru Ukur dari ceruk. Cocokkan jarak panel dari pilar dengan denah lama.'};
  return {title, detail: r.copy ? 'Bandingkan salinan 061 dan buku ruang simpan.' : 'Periksa rak di dalam ruang simpan lama.'};
}

export function renovationAction(state: HotelState, action: RenovationAction, player?: {x: number; z: number; y?: number}): HotelEffect {
  const r = state.renovation;
  const plan = (planActions as readonly string[]).includes(action);
  const mark = action.startsWith('mark') ? action.slice(-1) as Bay : null;
  const checkLedger = action.startsWith('answer') || action === 'report';
  const station = plan ? 'plans' : mark ? bayStations[mark] : checkLedger ? 'ledger' :
    action === 'openBay' ? (r.marked ? bayStations[r.marked] : 'observe') : action as RenovationStation;
  const target = renovationStations[station];
  const fail = (message: string) => ({ok: false, message});
  const ok = (message: string) => ({ok: true, message});
  const evidence = (id: string, title: string, note: string) => ({ok: true, message: note, evidence: {id: 'renovation51_'+id, title, note}});
  if (!player || !target || Math.abs(player.y ?? 0) > .85 || Math.hypot(player.x-target.x, player.z-target.z) > 2.45)
    return fail('Dekati '+(target?.title.toLowerCase() ?? 'meja renovasi')+'.');
  if (!renovationAvailable(state)) return fail('Baca laporan 10.15 di buku serah-terima Loket B dahulu.');
  if (action === 'note') {
    r.started = r.note = true;
    state.focus = 'renovation';
    return evidence('note', 'Catatan Ratri · S-4', ratriNote);
  }
  if (!r.note) return fail('Baca catatan Ratri di Loket B dahulu.');
  if ((checkLedger || action === 'copy' || action === 'ledger' || action === 'latch') && player.x >= 309)
    return fail('Masuk melalui bukaan ruang S-4.');
  if (plan) {
    if (r.aligned) return ok(planNote);
    const before={x:r.x,z:r.z,turn:r.turn};
    switch (action) {
      case 'undo': {
        const previous=r.undo.pop();
        if(!previous)return fail('Belum ada perpindahan yang bisa diurungkan.');
        Object.assign(r,previous);
        return ok('Posisi denah sebelumnya dipulihkan.');
      }
      case 'left': r.x = Math.max(-3, r.x-1); break;
      case 'right': r.x = Math.min(3, r.x+1); break;
      case 'up': r.z = Math.max(-3, r.z-1); break;
      case 'down': r.z = Math.min(3, r.z+1); break;
      case 'rotateLeft': r.turn = (r.turn+3)%4; break;
      case 'rotateRight': r.turn = (r.turn+1)%4; break;
      case 'align':
        if (r.x || r.z || r.turn) return fail('Kedua tanda belum bertumpuk. Periksa pilar P-1 dan bak kontrol.');
        r.aligned = true;
        r.undo=[];
        return evidence('plan', 'Denah asli S-4', planNote);
    }
    if(before.x!==r.x||before.z!==r.z||before.turn!==r.turn){
      r.undo.push(before);
      if(r.undo.length>24)r.undo.shift();
    }
    return ok('Posisi denah diperbarui.');
  }
  const bay = action.startsWith('bay') ? action.slice(-1) as Bay : mark;
  if (bay) {
    if (player.x <= 309.2) return fail('Ukur dari sisi koridor renovasi.');
    if (!r.aligned) return fail('Pasang denah lama di ruang gambar untuk mengetahui jarak yang dicari.');
    if (mark) {
      if (!r.measured.includes(bay)) return fail('Ukur panel ini dahulu.');
      if (r.opened) return fail('Bukaan S-4 sudah ditemukan.');
      r.marked = bay;
      return ok('Panel '+bay+' ditandai pada denah.');
    }
    if (!r.measured.includes(bay)) r.measured.push(bay);
    return ok('Panel '+bay+' berjarak '+bayDistance(bay)+' m dari pilar P-1.');
  }
  switch (action) {
    case 'plans': return ok('Gunakan dua penanda untuk menyelaraskan denah.');
    case 'observe': return ok(surveyNote);
    case 'openBay':
      if (player.x <= 309.2) return fail('Periksa panel dari sisi koridor renovasi.');
      if (r.marked !== targetBay) return fail('Panel ini tidak menunjukkan sambungan pintu. Cocokkan jarak ukur dengan denah lama.');
      r.opened = true;
      return ok('Panel B terbuka. Ruang simpan S-4 ada di baliknya.');
    case 'copy':
      if (!r.opened) return fail('Temukan bukaan ruang S-4 dahulu.');
      r.copy = true;
      return evidence('copy', 'Salinan kiriman 061 · S-4', copyNote);
    case 'ledger':
      if (!r.opened) return fail('Masuk melalui bukaan ruang S-4.');
      r.ledger = true;
      return evidence('ledger', 'Buku ruang simpan', ledgerNote);
    case 'latch':
      if (!r.opened || player.z >= 601.5) return fail('Grendel hanya bisa dibuka dari sisi ruang simpan.');
      r.shortcut = true;
      return ok('Jalan pintas ke Loket B terbuka.');
    case 'answer016': case 'answer061': case 'answer062':
      if (!r.copy || !r.ledger) return fail('Bawa salinan dan baca buku ruang simpan.');
      if (action !== 'answer061') return fail('Nomor pada entri itu berbeda dari salinan. Periksa kedua sumber lagi.');
      r.matched = true;
      return ok('Kiriman 061 tercatat di S-4. Laporan 10.30 siap dicatat.');
    case 'report':
      if (!r.matched) return fail('Cocokkan salinan dengan buku ruang simpan dahulu.');
      r.reported = true;
      return evidence('report', 'Laporan 10.30 · Dinding yang Tidak Tercatat', renovationReport);
  }
  return fail('Pilih tindakan yang tersedia.');
}

export const SURVEY_Z = 589.2;
export const SURVEY_PERIOD = 15;
export function surveyPosition(seconds: number) {
  const t = seconds % SURVEY_PERIOD;
  return { warning: t >= 5 && t < 7, crossing: t >= 7 && t < 12,
    x: 307 + Math.min(1, Math.max(0, (t-7)/5))*35 };
}
