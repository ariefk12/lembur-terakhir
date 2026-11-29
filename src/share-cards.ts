/**
 * Zero-dependency viral share card generators + real scannable QR code encoder (ISO/IEC 18004, Byte mode, ECC-L).
 * Safe to import from both Public Demo and Full Game without pulling full-game modules.
 */
import { COMMERCIAL } from './commercial-config';

// --- Compact ISO/IEC 18004 QR Code Encoder (Versions 1..4, Byte Mode, Level L, Mask 0) ---
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree: number): Uint8Array {
  let poly: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGenerator(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

// Single-block Level-L capacities: [version, size, totalDataBytes, ecBytes, alignPos]
const QR_SPECS: ReadonlyArray<[number, number, number, number, number]> = [
  [1, 21, 19, 7, 0],
  [2, 25, 34, 10, 18],
  [3, 29, 55, 15, 22],
  [4, 33, 80, 20, 26],
];

// Precomputed 15-bit format string for ECC-L (01) + Mask 0 (000) => 0x77c4
const FORMAT_L_M0 = 0x77c4;

export function encodeQrMatrix(input: string): boolean[][] | null {
  const bytes = new TextEncoder().encode(input);
  const spec = QR_SPECS.find(([, , cap]) => bytes.length + 2 <= cap);
  if (!spec) return null;
  const [, size, dataCap, ecCount, alignPos] = spec;

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = dataCap * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  let padToggle = 0;
  while (bits.length < maxBits) {
    pushBits(padToggle % 2 === 0 ? 0xec : 0x11, 8);
    padToggle++;
  }

  const dataBytes = new Uint8Array(dataCap);
  for (let i = 0; i < dataCap; i++) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b];
    dataBytes[i] = v;
  }
  const ecBytes = rsEncode(dataBytes, ecCount);
  const allBytes = new Uint8Array(dataCap + ecCount);
  allBytes.set(dataBytes, 0);
  allBytes.set(ecBytes, dataCap);

  const grid: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = dark;
    reserved[r][c] = true;
  };

  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const dark =
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFn(top + dr, left + dc, dark);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  if (alignPos > 0) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
        setFn(alignPos + dr, alignPos + dc, dark);
      }
    }
  }

  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }
  setFn(size - 8, 8, true); // Dark module

  // Reserve & write format info (ECC-L, Mask 0)
  for (let i = 0; i <= 5; i++) setFn(8, i, Boolean((FORMAT_L_M0 >>> (14 - i)) & 1));
  setFn(8, 7, Boolean((FORMAT_L_M0 >>> 8) & 1));
  setFn(8, 8, Boolean((FORMAT_L_M0 >>> 7) & 1));
  setFn(7, 8, Boolean((FORMAT_L_M0 >>> 6) & 1));
  for (let i = 9; i < 15; i++) setFn(14 - i, 8, Boolean((FORMAT_L_M0 >>> (14 - i)) & 1));

  for (let i = 0; i < 7; i++) setFn(size - 1 - i, 8, Boolean((FORMAT_L_M0 >>> (14 - i)) & 1));
  for (let i = 7; i < 15; i++) setFn(8, size - 15 + i, Boolean((FORMAT_L_M0 >>> (14 - i)) & 1));

  // Place data bits (right-to-left 2-col zigzag, skipping col 6) with Mask 0: (r + c) % 2 === 0
  let bitIdx = 0;
  const totalBits = allBytes.length * 8;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (reserved[row][c]) continue;
        const bit = bitIdx < totalBits ? (allBytes[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1 : 0;
        bitIdx++;
        const masked = ((row + c) & 1) === 0 ? bit ^ 1 : bit;
        grid[row][c] = masked === 1;
      }
    }
    upward = !upward;
  }
  return grid;
}

export function drawQrCode(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  size: number,
  fg = '#0f172a',
  bg = '#ffffff',
): void {
  const shortUrl = url.length <= 76 ? url : COMMERCIAL.publicUrl;
  const matrix = encodeQrMatrix(shortUrl) ?? encodeQrMatrix(COMMERCIAL.publicUrl);
  if (!matrix) return;
  const n = matrix.length;
  const quiet = 2;
  const cell = size / (n + quiet * 2);
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = fg;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(
          x + (c + quiet) * cell,
          y + (r + quiet) * cell,
          Math.ceil(cell),
          Math.ceil(cell),
        );
      }
    }
  }
  ctx.restore();
}

export interface PolaroidShareInput {
  imageDataUrl: string;
  floorLabel: string;
  title: string;
  timestamp: string;
  hasAnomaly: boolean;
  companyName?: string;
  lang?: 'id' | 'en';
  shareUrl?: string;
}

/**
 * Renders a 1080x1350 (4:5 IG/TikTok-ready) framed Polaroid evidence card with stamp & scannable QR.
 */
export async function renderPolaroidShareBlob(input: PolaroidShareInput): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isEn = input.lang === 'en';
  const shareUrl = input.shareUrl || COMMERCIAL.publicUrl;

  // Dark atmospheric horror backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#071410');
  bg.addColorStop(1, '#0e1d18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(255,255,255,0.02)';
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);

  // Top header
  ctx.fillStyle = '#e8d7a5';
  ctx.font = '800 28px "JetBrains Mono", monospace';
  ctx.fillText(isEn ? 'LEMBUR TERAKHIR // OVERTIME EVIDENCE' : 'LEMBUR TERAKHIR // ARSIP BUKTI LEMBUR', 64, 78);
  ctx.fillStyle = '#9bb5a3';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText((input.companyName || 'PT MENCARI CINTA SEJATI').toUpperCase().slice(0, 46), 64, 114);

  // Polaroid card body
  const cardX = 64;
  const cardY = 148;
  const cardW = W - 128;
  const cardH = 970;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#f5f1e6';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.restore();

  // Photo frame
  const imgX = cardX + 36;
  const imgY = cardY + 36;
  const imgW = cardW - 72;
  const imgH = 680;
  ctx.fillStyle = '#07120e';
  ctx.fillRect(imgX, imgY, imgW, imgH);

  await new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.max(imgW / img.width, imgH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(imgX, imgY, imgW, imgH);
      ctx.clip();
      ctx.drawImage(img, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
      ctx.restore();
      resolve();
    };
    img.onerror = () => resolve();
    img.src = input.imageDataUrl;
  });

  // Red / emerald verification stamp on photo
  ctx.save();
  ctx.translate(imgX + imgW - 190, imgY + 86);
  ctx.rotate(-0.14);
  const stampColor = input.hasAnomaly ? 'rgba(185, 28, 28, 0.92)' : 'rgba(4, 120, 87, 0.9)';
  ctx.fillStyle = 'rgba(245, 241, 230, 0.88)';
  ctx.fillRect(-155, -36, 310, 72);
  ctx.strokeStyle = stampColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(-155, -36, 310, 72);
  ctx.fillStyle = stampColor;
  ctx.textAlign = 'center';
  ctx.font = '800 24px "JetBrains Mono", monospace';
  ctx.fillText(
    input.hasAnomaly
      ? (isEn ? 'ANOMALY CONFIRMED' : 'TERBUKTI ANOMALI')
      : (isEn ? 'SAFE / FALSE ALARM' : 'AMAN / HALU LEMBUR'),
    0,
    9,
  );
  ctx.restore();

  // Caption area under photo
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 32px "JetBrains Mono", monospace';
  const titleText = (input.title || (isEn ? 'Unexplained Office Sighting' : 'Penampakan Kantor Malam')).slice(0, 34);
  ctx.fillText(titleText, imgX, imgY + imgH + 68);

  ctx.fillStyle = '#475569';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(
    `${input.floorLabel}  •  ${input.timestamp} WIB`,
    imgX,
    imgY + imgH + 114,
  );

  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(
    isEn ? 'Scan QR to play free at:' : 'Scan QR / main gratis di:',
    imgX,
    imgY + imgH + 178,
  );
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 22px "JetBrains Mono", monospace';
  ctx.fillText(COMMERCIAL.publicHost, imgX, imgY + imgH + 210);

  // Real scannable QR code bottom-right of Polaroid
  drawQrCode(ctx, shareUrl, imgX + imgW - 156, imgY + imgH + 74, 156);

  // Footer CTA strip
  ctx.fillStyle = '#e8d7a5';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(
    isEn ? 'CAN YOU SURVIVE THE NIGHT SHIFT?' : 'BERANI LEMBUR DI KANTOR INI?',
    64,
    H - 122,
  );
  ctx.fillStyle = '#a8c2b0';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(
    `${COMMERCIAL.publicHost}  •  #LemburTerakhir #HororIndonesia`,
    64,
    H - 80,
  );

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

export interface DemoSlipInput {
  outcome: 'completed' | 'failed' | 'quit';
  activeSeconds: number;
  correct: number;
  wrong: number;
  lang: 'id' | 'en';
  shareUrl?: string;
}

/**
 * Compact 720x1100 thermal "Struk Slip Lembur Demo" share card with scannable QR.
 */
export async function renderDemoSlipBlob(input: DemoSlipInput): Promise<Blob | null> {
  const W = 720;
  const H = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isEn = input.lang === 'en';
  const won = input.outcome === 'completed';
  const mins = Math.floor(input.activeSeconds / 60);
  const secs = Math.floor(input.activeSeconds % 60);
  const shareUrl = input.shareUrl || COMMERCIAL.publicUrl;

  ctx.fillStyle = '#f8f5eb';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, W - 40, H - 40);

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = '800 30px "JetBrains Mono", monospace';
  ctx.fillText(isEn ? 'OVERTIME SHIFT RECEIPT' : 'STRUK SLIP LEMBUR (DEMO)', W / 2, 92);
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText('PT MENCARI CINTA SEJATI • JAKARTA', W / 2, 128);

  const divider = (y: number) => {
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(52, y);
    ctx.lineTo(W - 52, y);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  divider(158);

  ctx.textAlign = 'left';
  ctx.fillStyle = won ? '#047857' : '#b91c1c';
  ctx.font = '800 28px "JetBrains Mono", monospace';
  ctx.fillText(
    won
      ? (isEn ? 'STATUS: SURVIVED TO LOBBY' : 'STATUS: SELAMAT SAMPAI LOBI')
      : (isEn ? 'STATUS: CLAIMED BY OVERTIME' : 'STATUS: TUMBANG LEMBUR'),
    56,
    218,
  );

  ctx.fillStyle = '#1e293b';
  ctx.font = '700 21px "JetBrains Mono", monospace';
  const rows: Array<[string, string]> = [
    [isEn ? 'ACTIVE TIME' : 'WAKTU AKTIF', `${mins}m ${String(secs).padStart(2, '0')}s`],
    [isEn ? 'CORRECT EXITS' : 'KEPUTUSAN TEPAT', `${input.correct} / 4`],
    [isEn ? 'WRONG CALLS' : 'PILIHAN KELIRU', `${input.wrong}`],
    [isEn ? 'OVERTIME PAY' : 'UANG LEMBUR', won ? 'Rp 150.000' : 'Rp 0 (DIPOTONG HRD)'],
    [isEn ? 'HRD STAMP FEE' : 'POTONGAN MATERAI', '-Rp 150.000'],
    [isEn ? 'TAKE HOME PAY' : 'GAJI DITERIMA', 'Rp 0'],
  ];
  let y = 282;
  for (const [label, value] of rows) {
    ctx.fillStyle = '#475569';
    ctx.fillText(label, 56, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(value, W - 56, y);
    ctx.textAlign = 'left';
    y += 52;
  }

  divider(y + 12);
  y += 66;
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 20px "JetBrains Mono", monospace';
  ctx.fillText(isEn ? 'NOTE FROM MR. BAMBANG:' : 'CATATAN PAK BAMBANG:', 56, y);
  ctx.fillStyle = '#334155';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  const quote = won
    ? (isEn ? '"Great job surviving! 08:30 AM standup tomorrow, we are family!"' : '"Mantap selamat! Besok 08:30 meeting pagi ya, kita keluarga!"')
    : (isEn ? '"Collapsed already? Bring iced coffee to my office at 08:00."' : '"Baru segitu udah tumbang? Besok bawa kopi gula aren ke ruangan saya."');
  ctx.fillText(quote.slice(0, 48), 56, y + 36);
  ctx.fillText(quote.slice(48), 56, y + 66);

  // Stamp
  ctx.save();
  ctx.translate(W - 185, y + 172);
  ctx.rotate(-0.16);
  const stamp = won ? 'rgba(4, 120, 87, 0.85)' : 'rgba(185, 28, 28, 0.85)';
  ctx.strokeStyle = stamp;
  ctx.lineWidth = 5;
  ctx.strokeRect(-115, -38, 230, 76);
  ctx.fillStyle = stamp;
  ctx.textAlign = 'center';
  ctx.font = '800 22px "JetBrains Mono", monospace';
  ctx.fillText(won ? 'APPROVED HRD' : 'WAJIB LEMBUR', 0, -4);
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText('LEMBUR TERAKHIR', 0, 22);
  ctx.restore();

  // Scannable QR + URL footer
  const qrSize = 148;
  const qrY = H - qrSize - 56;
  drawQrCode(ctx, shareUrl, 56, qrY, qrSize);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 22px "JetBrains Mono", monospace';
  ctx.fillText(isEn ? 'PLAY FREE DEMO:' : 'COBA DEMO GRATIS:', 224, qrY + 46);
  ctx.fillStyle = '#047857';
  ctx.font = '800 24px "JetBrains Mono", monospace';
  ctx.fillText(COMMERCIAL.publicHost, 224, qrY + 84);
  ctx.fillStyle = '#64748b';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('#LemburTerakhir #HororKantor', 224, qrY + 122);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

export function buildDailyEmojiShareText(opts: {
  dateWib: string;
  timeLabel: string;
  history: Array<{ correct: boolean; hadAnomaly: boolean }>;
  won: boolean;
  bonusLabel: string;
  lang: 'id' | 'en';
  url?: string;
}): string {
  const squares = opts.history
    .map((h) => (h.correct ? (h.hadAnomaly ? '👻' : '🟩') : '🟥'))
    .join('') || (opts.won ? '🟩' : '🟥');
  const status = opts.won ? '✅' : '💀';
  const shareUrl = opts.url || COMMERCIAL.publicUrl;
  if (opts.lang === 'en') {
    return `🏢 LEMBUR TERAKHIR · DAILY SHIFT ${opts.dateWib}\n${squares}${status} | ${opts.timeLabel} | ${opts.bonusLabel}\nPlay today's shift: ${shareUrl}`;
  }
  return `🏢 LEMBUR HARIAN NASIONAL ${opts.dateWib}\n${squares}${status} | ${opts.timeLabel} | ${opts.bonusLabel}\nBerani adu cepat shift hari ini? ${shareUrl}`;
}
