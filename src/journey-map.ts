import type {HotelState} from './hotel-case';
import {localFloorMap} from './local-map';
export type JourneyArea = 'office' | 'bus' | 'terminal' | 'baggage' | 'hotel';

export interface JourneyMapContext {
  area: JourneyArea;
  location?: string;
  terminalEra?: 'past' | 'present';
  terminalPeronOpen?: boolean;
  baggageStaffOpen?: boolean;
  hotelShortcutOpen?: boolean;
  hotel?:HotelState;
  mapRouteActive?:boolean;
  returnTo?: 'home' | 'terminal';
}

const AREA_LABELS: Record<JourneyArea, string> = {
  office: 'Gedung & Halte Jam Nol',
  bus: 'Bus Terakhir',
  terminal: 'Terminal Sebelum Subuh',
  baggage: 'Bagasi Tanpa Pemilik',
  hotel: 'Penginapan, Arsip & Bengkel Peron',
};

const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]!));

function areaNode(area: JourneyArea, current: JourneyArea): string {
  const selected = area === current;
  return `<span class="lt27-journey-area" data-journey-area="${area}"${selected ? ' aria-current="location"' : ''}>${escapeHtml(AREA_LABELS[area])}${selected ? '<small>Kamu di sini</small>' : ''}</span>`;
}

function currentRoute(context: JourneyMapContext): { route: string; back: string; next: string } {
  switch (context.area) {
    case 'baggage':
      return {
        route: 'Ruang tunggu ↔ Loket klaim ↔ Ruang sortir ↔ Gudang',
        back: context.baggageStaffOpen
          ? 'Kait staf sudah terbuka. Dari gudang, lewat lorong staf menuju peron, atau kembali melewati loket ke ruang tunggu.'
          : 'Kembali lewat loket klaim ke ruang tunggu. Pintu staf di gudang membuka jalan pintas ke peron.',
        next: context.returnTo === 'home'
          ? 'Pintu terminal membawamu ke Bus Terakhir. Selesaikan trayeknya untuk kembali ke penitipan melalui ruang tunggu.'
          : 'Gunakan pintu kembali bertanda Terminal. Dari peron terminal, cari pintu Penginapan Transit.',
      };
    case 'hotel':
      return {
        route: 'Penginapan → Bengkel Peron → Rumah Jam → Arsip → Gardu → Dermaga → Sumur → Laporan 14.00',
        back: context.hotelShortcutOpen
          ? 'Tangga servis sudah terbuka. Ikuti tanda PERON dari koridor untuk kembali melalui gang.'
          : 'Kembali lewat tangga tamu dan lobi ke gang. Buka kait tangga servis dari dalam untuk membuat jalan pintas.',
        next: context.returnTo === 'home'
          ? 'Di ujung gang, naik Bus Terakhir untuk membuka jalan kembali lewat peron.'
          : 'Di ujung gang, pintu TERMINAL kembali ke peron tempat kamu masuk.',
      };
    case 'terminal':
      return {
        route: 'Ruang tunggu ↔ Bukaan tengah ↔ Loket ↔ Teralis peron',
        back: 'Pintu penitipan di sisi ruang tunggu dan peron terhubung dengan Bagasi pada 04.55.',
        next: context.terminalPeronOpen
          ? 'Teralis peron sudah terbuka. Dari peron, cari pintu PENGINAPAN TRANSIT di ujung gang.'
          : context.terminalEra === 'past'
            ? 'Lepas kait teralis pada 23.55. Gunakan jam loket untuk kembali ke 04.55 dan masuk ke peron.'
            : 'Jika teralis masih tertutup, gunakan jam loket untuk mencari kait pada 23.55, lalu kembali ke 04.55.',
      };
    case 'bus':
      return {
        route: 'Bangku bus ↔ Pintu bus ↔ Warung ↔ Depo',
        back: 'Lampu warung menyediakan tempat berlindung. Jalan yang sama mengembalikanmu ke pintu bus.',
        next: 'Selesaikan trayek lalu pilih Turun di terminal. Petunjuk pertamamu di sana tergantung pada pilihanmu di bus.',
      };
    default:
      return {
        route: 'Kantor ↔ Atrium ↔ Resepsionis',
        back: 'Ikuti plang ATRIUM dan KANTOR untuk kembali ke ruang kerja. Denah gedung menyediakan tanda pintu per ruangan.',
        next: 'Resepsionis terhubung dengan operator. Kantin memiliki jembatan ke percetakan. Parkir terhubung dengan aula dan loading dock.',
      };
  }
}

/** A reading map inside notes. Chapter transitions and physical return doors share the current slot. */
export function renderJourneyMap(context: JourneyMapContext): string {
  installJourneyMapStyles();
  const route = currentRoute(context);
  const location = context.location?.trim();
  return `${localFloorMap.render(context.area,context.hotel,context.mapRouteActive)}<details class="lt27-journey-map" data-journey-map>
    <summary>Peta perjalanan</summary>
    <div class="lt27-journey-current">
      <p><b>${escapeHtml(AREA_LABELS[context.area])}${location ? ' · ' + escapeHtml(location) : ''}</b></p>
      <p class="lt27-journey-route">${escapeHtml(route.route)}</p>
      <p>${escapeHtml(route.back)}</p><p>${escapeHtml(route.next)}</p>
    </div>
    <div class="lt27-journey-overview" aria-label="Hubungan area dan pilihan bab">
      ${areaNode('office', context.area)}
      <span class="lt27-journey-home">⋮ Naik Bus Terakhir dari lobi pagi</span>
      ${areaNode('bus', context.area)}
      <span class="lt27-journey-home">⋮ Turun di terminal dengan membawa hasil perjalanan bus</span>
      ${areaNode('terminal', context.area)}
      <div class="lt27-journey-branches">
        <div><span class="lt27-journey-door">↕ Pintu PENITIPAN BAGASI · 04.55</span>${areaNode('baggage', context.area)}</div>
        <div><span class="lt27-journey-door">↕ Pintu PENGINAPAN TRANSIT · dari peron</span>${areaNode('hotel', context.area)}</div>
      </div>
    </div>
    <p class="lt27-journey-launch">Buka Jeda → Perjalanan saya untuk melihat kasus dan tujuan di slot ini.</p>
  </details>`;
}

function installJourneyMapStyles(): void {
  if (typeof document === 'undefined' || document.getElementById('lt27-journey-map-style')) return;
  const style = document.createElement('style');
  style.id = 'lt27-journey-map-style';
  style.textContent = `
    .lt27-journey-map{margin:12px 0;border:1px solid #83987b;border-radius:5px;color:#e3e2c9;font:inherit;line-height:1.6;background:#102c24}
    .lt27-journey-map summary{min-height:44px;box-sizing:border-box;padding:10px 12px;font-weight:bold;cursor:pointer;color:#ebd6a4}
    .lt27-journey-map summary:focus-visible{outline:2px solid #ebd6a4;outline-offset:2px}
    .lt27-journey-map .lt27-journey-current{padding:0 12px 10px}
    .lt27-journey-map p{margin:7px 0;white-space:normal!important}
    .lt27-journey-route{color:#cae0c3;font-weight:bold;overflow-wrap:anywhere}
    .lt27-journey-overview{padding:4px 12px 12px;display:grid;gap:0}
    .lt27-journey-area{display:block;border:1px solid #637e69;border-radius:4px;background:#203f32;padding:8px 10px;overflow-wrap:anywhere;font-weight:bold;text-align:center}
    .lt27-journey-area[aria-current=location]{border:2px solid #e6cd8d;background:#3b4b32;color:#fff0bc}
    .lt27-journey-area small{display:block;margin-top:2px;font-size:.85em;color:#eddea9;font-weight:normal}
    .lt27-journey-home{display:block;padding:7px 10px;margin-left:14px;border-left:2px dashed #80937b;font-size:.85em;color:#bdc8b2}
    .lt27-journey-door{display:block;padding:6px 3px;color:#d4d9b6;font-size:.85em;text-align:center}
    .lt27-journey-branches{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
    .lt27-journey-map .lt27-journey-launch{border-top:1px solid #526b58;margin:0;padding:9px 12px;color:#bdc8b2;font-size:.9em}
    @media(max-width:380px){.lt27-journey-branches{grid-template-columns:1fr}.lt27-journey-door{text-align:left}}
  `;
  document.head.append(style);
}
