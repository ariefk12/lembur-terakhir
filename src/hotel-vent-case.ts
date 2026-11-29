import {
  ESCORT_END,
  ESCORT_PATH,
  VENT_POINTS,
  airflowPoint,
  escortLead,
  pathAt,
  ventLocation,
  ventInside,
  type VentPoint,
} from './hotel-vent-layout';
import type { HotelEffect, HotelState } from './hotel-case';
export type VentAction =
  | 'cabinet'
  | 'demo'
  | 'panelA'
  | 'panelB'
  | 'scope'
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'extend'
  | 'inspect'
  | 'release'
  | 'tech'
  | 'note';
export interface VentCommand {
  kind: 'vent';
  action: VentAction;
}
export interface VentState {
  visited: { fan: boolean; corridor: boolean; post: boolean };
  rod: boolean;
  demo: 'new' | 'watch' | 'done';
  panels: { a: boolean; b: boolean };
  flow: { a: boolean; b: boolean; clock: number };
  probe: { yaw: number; pitch: number; extended: boolean };
  latchSeen: boolean;
  postOpen: boolean;
  technician: 'trapped' | 'following' | 'safe';
  escortDistance: number;
  restored: boolean;
}
export const VENT_NOTE =
  'LAPORAN TEKNISI · 05.20\nDua sekat mengalihkan tarikan kisi ke saluran samping. Teknisi kembali melalui peron dan menyalakan penerangan lobi dari panel penerima. Jalur evakuasi kini terbuka.';
export function newVent(): VentState {
  return {
    visited: { fan: false, corridor: false, post: false },
    rod: false,
    demo: 'new',
    panels: { a: false, b: false },
    flow: { a: false, b: false, clock: 0 },
    probe: { yaw: 0, pitch: 0, extended: false },
    latchSeen: false,
    postOpen: false,
    technician: 'trapped',
    escortDistance: 0,
    restored: false,
  };
}
export function validVent(v: VentState): boolean {
  if (!v?.visited || !v.panels || !v.flow || !v.probe) return false;
  const bool = [
    ...Object.values(v.visited),
    v.visited.fan,
    v.visited.corridor,
    v.visited.post,
    v.rod,
    v.panels.a,
    v.panels.b,
    v.flow.a,
    v.flow.b,
    v.probe.extended,
    v.latchSeen,
    v.postOpen,
    v.restored,
  ];
  return (
    bool.every((x) => typeof x === 'boolean') &&
    ['new', 'watch', 'done'].includes(v.demo) &&
    ['trapped', 'following', 'safe'].includes(v.technician) &&
    Number.isFinite(v.flow.clock) &&
    v.flow.clock >= 0 &&
    v.flow.clock < 10 &&
    Number.isInteger(v.probe.yaw) &&
    Math.abs(v.probe.yaw) <= 8 &&
    Number.isInteger(v.probe.pitch) &&
    Math.abs(v.probe.pitch) <= 3 &&
    Number.isFinite(v.escortDistance) &&
    v.escortDistance >= 0 &&
    v.escortDistance <= ESCORT_END &&
    (v.demo === 'done' || (!v.panels.a && !v.panels.b && !v.flow.a && !v.flow.b)) &&
    (!v.latchSeen || v.rod) &&
    (!v.postOpen || (v.latchSeen && v.panels.a && v.panels.b && v.flow.a && v.flow.b && v.demo === 'done')) &&
    (v.technician === 'trapped' ? v.escortDistance === 0 : v.postOpen) &&
    (v.technician === 'safe') === v.restored &&
    (!v.restored || v.escortDistance === ESCORT_END)
  );
}
const yes = (message: string, evidence?: HotelEffect['evidence']): HotelEffect => ({
  ok: true,
  message,
  evidence,
});
const no = (message: string): HotelEffect => ({ ok: false, message });
export function ventAction(state: HotelState, a: VentAction, framed = false): HotelEffect {
  const v = state.vent;
  switch (a) {
    case 'cabinet':
      v.rod = true;
      return yes('Kamera tongkat siap. Masukkan kepalanya melalui lubang inspeksi di samping pintu pos.');
    case 'demo':
      if (v.demo === 'new') {
        v.demo = 'watch';
        v.flow.clock = 0;
      }
      return yes(
        v.demo === 'done'
          ? 'Pita condong lebih dulu ke arah tarikan. Ikuti jalur yang ditinggalkan sosok.'
          : 'Amati dari pagar. Pita kuning terangkat sebelum sarung tangan terseret ke kisi.',
      );
    case 'panelA':
    case 'panelB': {
      if (v.demo !== 'done') return no('Amati satu hembusan dari tanda aman di balik pagar.');
      if (v.postOpen) return no('Rem roda terkunci selama evakuasi teknisi.');
      const key = a === 'panelA' ? 'a' : 'b';
      v.panels[key] = !v.panels[key];
      if (v.flow.clock < 2.5) {
        v.flow.a = v.panels.a;
        v.flow.b = v.panels.b;
        v.flow.clock = 0;
      }
      return yes(
        'Sekat ' +
          key.toUpperCase() +
          ' bergeser. Pada hembusan berikut, ' +
          (v.panels[key] ? 'debu dan sosok menyusuri saluran biru.' : 'tarikan kembali ke garis kuning.'),
      );
    }
    case 'scope':
      return v.rod
        ? yes('Kamera masuk ke lubang inspeksi pos. Telusuri sisi dalam pintu.')
        : no('Ambil kamera tongkat di lemari ruang kipas.');
    case 'left':
    case 'right':
    case 'up':
    case 'down':
    case 'extend': {
      if (!v.rod) return no('Ambil kamera terlebih dahulu.');
      if (a === 'extend') v.probe.extended = !v.probe.extended;
      else if (a === 'left' || a === 'right')
        v.probe.yaw = Math.max(-8, Math.min(8, v.probe.yaw + (a === 'left' ? 1 : -1)));
      else v.probe.pitch = Math.max(-3, Math.min(3, v.probe.pitch + (a === 'up' ? 1 : -1)));
      return yes('');
    }
    case 'inspect':
      if (!v.probe.extended) return no('Panjangkan tongkat agar lensa melewati mulut saluran.');
      if (!framed) return no('Arahkan lingkar bidik ke gerendel kuning di balik pintu pos.');
      v.latchSeen = true;
      return yes('Terlihat: tali kuning di sebelah pintu tersambung ke gerendel dalam. Tarik dari lorong.', {
        id: 'vent_latch29',
        title: 'Gerendel dalam pos',
        note: 'Kamera inspeksi menemukan gerendel kuning terhubung ke tali pelepas pintu.',
      });
    case 'release':
      if (!v.latchSeen) return no('Periksa gerendel dari lubang kisi pos dengan kamera tongkat.');
      if (!v.flow.a || !v.flow.b || !v.panels.a || !v.panels.b)
        return no(
          'Tarikan masih melewati jalur evakuasi. Arahkan kedua sekat ke saluran biru lalu tunggu pita berubah arah.',
        );
      v.postOpen = true;
      return yes('Gerendel terangkat dan pintu pos terbuka. Panggil teknisinya.');
    case 'tech':
      if (!v.postOpen) return no('Lepaskan gerendel pos dulu.');
      if (v.restored) return yes(VENT_NOTE);
      v.technician = 'following';
      return yes(
        '“Tunggu saya di garis kuning.” Kembali melewati kisi yang aman ke panah KELUAR PERON. Berjalanlah bersama ke panel lobi.',
      );
    case 'note':
      return yes(
        v.restored
          ? VENT_NOTE
          : 'Panel lobi memakai lampu darurat. Teknisi terakhir bertugas di pos ventilasi bawah laundry.',
      );
  }
}
export function ventObjective(v: VentState): { title: string; detail: string } {
  if (v.restored)
    return {
      title: 'Penerangan lobi pulih',
      detail: 'Baca laporan teknisi 05.20 pada panel lampu lobi. Pintu evakuasi menuju peron tetap terbuka.',
    };
  if (v.technician === 'following') {
    const position = pathAt(ESCORT_PATH, v.escortDistance);
    const location = ventLocation(position) ?? (position.x > 20 ? 'peron' : 'lobi');
    return {
      title: 'Antar teknisi ke lobi',
      detail:
        'Teknisi berada di ' +
        location +
        '. Ikuti garis kuning melewati pintu KELUAR PERON. Ia menunggu jika tertinggal. Tujuan akhir: panel lobi.',
    };
  }
  if (v.postOpen)
    return {
      title: 'Temui teknisi di pos',
      detail: 'Masuk ke pintu pos dan bicara dengan teknisi berbaju jingga.',
    };
  if (!v.rod)
    return {
      title: 'Ambil kamera tongkat',
      detail: 'Cari lemari inspeksi di ruang kipas, di kaki tangga belakang laundry.',
    };
  if (v.demo !== 'done')
    return {
      title: 'Amati kisi dari balik pagar',
      detail: 'Di ruang kipas, lihat pita kuning dan sarung tangan saat hembusan pertama datang.',
    };
  if (!v.panels.a || !v.panels.b)
    return {
      title: 'Amankan jalur kisi',
      detail:
        'Geser sekat A dekat pagar dan sekat B di ceruk tengah. Pita dan debu menunjukkan jalur Penunggu Kisi.',
    };
  if (!v.latchSeen)
    return {
      title: 'Intip gerendel pos teknisi',
      detail:
        'Pasang kamera di lubang inspeksi sebelah pintu. Panjangkan, arahkan ke gerendel kuning, lalu catat.',
    };
  return {
    title: 'Tarik tali pintu pos',
    detail: 'Gunakan tali di sisi luar pintu pos setelah kedua pita mengarah ke saluran biru.',
  };
}
export function tickVent(state: HotelState, dt: number, p: VentPoint): HotelEffect | null {
  const v = state.vent;
  if (ventInside(p, 'fan')) v.visited.fan = true;
  if (ventInside(p, 'corridor')) v.visited.corridor = true;
  if (ventInside(p, 'post')) v.visited.post = true;
  if (v.demo !== 'new' && (ventInside(p, 'fan') || ventInside(p, 'corridor') || ventInside(p, 'post'))) {
    const old = v.flow.clock;
    v.flow.clock = (old + dt) % 10;
    if (v.flow.clock < old) {
      v.flow.a = v.panels.a;
      v.flow.b = v.panels.b;
    }
    if (v.demo === 'watch' && old < 5.5 && v.flow.clock >= 5.5) {
      v.demo = 'done';
      return yes('Sarung tangan dan sosok mengikuti pita. Pagar aman. Geser sekat A di sebelah kanan pintu.', {
        id: 'vent_guard29',
        title: 'Arus Penunggu Kisi',
        note: 'Sebelum Penunggu Kisi menyusuri suatu saluran, pita terangkat dan debu mengalir ke sana.',
      });
    }
    if (
      v.demo === 'done' &&
      !v.postOpen &&
      v.flow.clock > 2.5 &&
      v.flow.clock < 7.8 &&
      state.difficulty !== 'explore' &&
      ventInside(p, 'corridor')
    ) {
      const ghost = airflowPoint((v.flow.clock - 2.5) / 5.3, v.flow.a, v.flow.b);
      if (Math.hypot(ghost.x - p.x, ghost.z - p.z) < 0.95) {
        state.caught++;
        v.flow.clock = 0;
        return {
          ...yes('Hembusan mendorongmu kembali ke pagar aman. Kamera dan posisi sekat tetap tersimpan.'),
          caught: true,
          recovery: { ...VENT_POINTS.demo, yaw: -Math.PI / 2 },
          sanityPenalty: state.difficulty === 'hard' ? 8 : 4,
        };
      }
    }
  }
  if (v.technician === 'following') {
    const lead = escortLead(p);
    const tech = pathAt(ESCORT_PATH, v.escortDistance);
    if (lead !== null && Math.hypot(tech.x - p.x, tech.z - p.z) <= 8) {
      const catchUp = Math.min(ESCORT_END, lead + (ESCORT_END - lead < 2 ? 2 : 0));
      const gap = catchUp - v.escortDistance;
      if (gap > 0) v.escortDistance += Math.min(gap, dt * (gap > 2.2 ? 3.85 : 2.4));
    }
    if (
      v.escortDistance >= ESCORT_END - 0.01 &&
      Math.hypot(p.x - VENT_POINTS.note.x, p.z - VENT_POINTS.note.z) < 2.3
    ) {
      v.escortDistance = ESCORT_END;
      v.technician = 'safe';
      v.restored = true;
      return yes(VENT_NOTE, { id: 'vent_technician29', title: 'Laporan teknisi · 05.20', note: VENT_NOTE });
    }
  }
  return null;
}
