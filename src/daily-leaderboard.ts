import { COMMERCIAL } from './commercial-config';

export interface DailyLeaderboardEntry {
  name: string;
  company?: string;
  timeSec: number;
  bonusRp: number;
  won: boolean;
  at?: number;
}

export interface DailyLeaderboardResponse {
  date: string;
  entries: DailyLeaderboardEntry[];
}

function canCallHttpApi(): boolean {
  if (typeof window === 'undefined' || !/^https?:$/.test(window.location.protocol)) return false;
  const host = window.location.hostname;
  return Boolean(host && host !== '127.0.0.1' && host !== 'localhost');
}

export async function fetchDailyLeaderboard(dateWib?: string): Promise<DailyLeaderboardResponse | null> {
  if (!canCallHttpApi()) return null;
  try {
    const query = dateWib ? `?date=${encodeURIComponent(dateWib)}` : '';
    const res = await fetch(`${COMMERCIAL.dailyLeaderboardEndpoint}${query}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as DailyLeaderboardResponse;
    return Array.isArray(data?.entries) ? data : null;
  } catch {
    return null;
  }
}

export async function submitDailyLeaderboard(payload: {
  name: string;
  company?: string;
  timeSec: number;
  bonusRp: number;
  won: boolean;
}): Promise<{ ok: boolean; rank?: number; entries?: DailyLeaderboardEntry[] } | null> {
  if (!canCallHttpApi()) return null;
  try {
    const res = await fetch(COMMERCIAL.dailyLeaderboardEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return (await res.json()) as { ok: boolean; rank?: number; entries?: DailyLeaderboardEntry[] };
  } catch {
    return null;
  }
}

function esc(v: string): string {
  return v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.max(0, Math.floor(sec % 60));
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function renderDailyLeaderboardHtml(entries: DailyLeaderboardEntry[], lang: 'id' | 'en' = 'id'): string {
  if (!entries.length) {
    return `<p style="font-size:11px;opacity:.8;margin:6px 0">${
      lang === 'en'
        ? 'No online scores recorded yet today. Be the first on the board!'
        : 'Belum ada skor online hari ini. Jadilah yang pertama di papan peringkat!'
    }</p>`;
  }
  const rows = entries
    .slice(0, 10)
    .map(
      (e, idx) => `
      <tr>
        <td style="padding:4px 6px">#${idx + 1}</td>
        <td style="padding:4px 6px" translate="no">${esc(e.name)}${e.company ? ` <small style="opacity:.7">(${esc(e.company.slice(0, 18))})</small>` : ''}</td>
        <td style="padding:4px 6px">${e.won ? '✅' : '💀'} ${fmtTime(e.timeSec)}</td>
        <td style="padding:4px 6px;text-align:right">Rp ${e.bonusRp.toLocaleString('id-ID')}</td>
      </tr>`,
    )
    .join('');
  return `
    <table style="width:100%;border-collapse:collapse;font:11px/1.5 'JetBrains Mono',monospace;margin-top:6px">
      <thead>
        <tr style="border-bottom:1px solid rgba(148,163,184,0.3);opacity:.8">
          <th style="text-align:left;padding:4px 6px">#</th>
          <th style="text-align:left;padding:4px 6px">${lang === 'en' ? 'Player' : 'Karyawan'}</th>
          <th style="text-align:left;padding:4px 6px">${lang === 'en' ? 'Time' : 'Waktu'}</th>
          <th style="text-align:right;padding:4px 6px">Bonus</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}
