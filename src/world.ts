import {buildOutdoorWorld} from './outdoor-world';
import { buildEpisodeWorld } from './episode-world';
import * as THREE from 'three';
import { createOfficeAtmosphere } from './atmosphere';
import { buildCoworkers } from './coworker-world';
import { buildCrisisWorld } from './crisis-world';
import { buildAnnexWorld } from './annex-world';
import { buildOfficeRooms } from './office-rooms-world';
import { buildRoomDoors } from './room-doors';
import { buildWestGensetWorld } from './west-genset-world';
import { buildCampusWorld } from './campus-world';
import { OFFICE_BOUNDS, getRoomAt } from './rooms';
import {
  CustomConfig,
  GraphicsQuality,
  Interactable,
  OfficeWorldInstance,
  RADIO_STATIONS,
  WorldCallbacks,
} from './types';

interface SavedTransform {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: THREE.Vector3;
  visible: boolean;
}

interface SavedMaterialState {
  colorHex?: number;
  emissiveHex?: number;
  emissiveIntensity?: number;
  map?: THREE.Texture | null;
  opacity: number;
  transparent: boolean;
}

interface SavedLightState {
  colorHex: number;
  intensity: number;
  distance?: number;
  position: THREE.Vector3;
  visible: boolean;
}

// ============================================================================
// PROCEDURAL CANVAS TEXTURE GENERATORS
// ============================================================================

// Canvas colors are authored in sRGB. Lighting still runs in linear space.
function createColorTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createFloorTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Worn gray-green carpet, with readable seams under the desk light islands.
  ctx.fillStyle = '#59625f';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle grid pattern
  ctx.strokeStyle = '#444e4a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 2, 124, 124);
  ctx.strokeRect(2, 130, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);

  // Deterministic fibers keep the normal office consistent between shifts.
  for (let i = 0; i < 850; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(225,230,213,0.08)' : 'rgba(7,16,13,0.12)';
    ctx.fillRect(
      (i * 73 + Math.floor(i / 17) * 19) % 256,
      (i * 113 + Math.floor(i / 11) * 7) % 256,
      1,
      2
    );
  }

  const tex = createColorTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

function createCeilingTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b7bcae';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#747e70';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  // Acoustic pinholes
  ctx.fillStyle = '#838d7d';
  for (let i = 0; i < 220; i++) {
    ctx.fillRect(
      ((i * 71 + Math.floor(i / 7) * 13) % 250) + 3,
      ((i * 109 + Math.floor(i / 13) * 17) % 250) + 3,
      2,
      2
    );
  }

  const tex = createColorTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createOfficeWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const paint = ctx.createLinearGradient(0, 0, 0, 512);
  paint.addColorStop(0, '#949d8c');
  paint.addColorStop(0.13, '#b9bfaf');
  paint.addColorStop(0.7, '#b4baab');
  paint.addColorStop(1, '#8f9989');
  ctx.fillStyle = paint;
  ctx.fillRect(0, 0, 256, 512);

  // Old paint and small damp streaks, rather than conspicuous anomaly marks.
  for (let i = 0; i < 1000; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(35,48,37,0.025)' : 'rgba(238,238,213,0.035)';
    ctx.fillRect((i * 79) % 256, (i * 137 + Math.floor(i / 19) * 23) % 512, 3, 5);
  }
  for (let i = 0; i < 11; i++) {
    const x = (i * 47 + 19) % 256;
    const height = 22 + ((i * 29) % 90);
    const stain = ctx.createLinearGradient(0, 0, 0, height);
    stain.addColorStop(0, 'rgba(43,57,39,0.12)');
    stain.addColorStop(1, 'rgba(43,57,39,0)');
    ctx.fillStyle = stain;
    ctx.fillRect(x, 0, 2 + (i % 3), height);
  }

  const texture = createColorTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(6, 1);
  return texture;
}

function createDustSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.28, 'rgba(255,255,255,0.65)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 32, 32);
  const texture = createColorTexture(canvas);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

export function drawJakartaWindowNormal(tex: THREE.CanvasTexture): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Deep night sky gradient over Jakarta / SCBD
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#040612');
  grad.addColorStop(0.55, '#0b132b');
  grad.addColorStop(1, '#1d1a36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Glowing Full Moon (Bulan Purnama Malam Lembur Jakarta)
  const moonX = 396;
  const moonY = 54;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 58);
  moonGlow.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
  moonGlow.addColorStop(0.35, 'rgba(253, 224, 71, 0.35)');
  moonGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 20, 0, Math.PI * 2);
  ctx.fill();

  // Subtle moon craters
  ctx.fillStyle = 'rgba(202, 138, 4, 0.22)';
  ctx.beginPath();
  ctx.arc(moonX - 6, moonY - 4, 5, 0, Math.PI * 2);
  ctx.arc(moonX + 7, moonY + 5, 4, 0, Math.PI * 2);
  ctx.fill();

  // Stars in Jakarta night sky
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 42; i++) {
    ctx.fillRect((i * 73) % w, (i * 29) % 105, 2, 2);
  }

  // Distant Sudirman-SCBD Skyscrapers silhouette
  const buildings = [
    { x: 8, w: 58, h: 188, spire: false },
    { x: 72, w: 48, h: 148, spire: false },
    { x: 126, w: 74, h: 216, spire: true },
    { x: 206, w: 54, h: 172, spire: false },
    { x: 266, w: 82, h: 226, spire: true },
    { x: 354, w: 62, h: 162, spire: false },
    { x: 422, w: 78, h: 198, spire: true },
  ];

  buildings.forEach((b, idx) => {
    const topY = h - b.h;
    ctx.fillStyle = '#070b17';
    ctx.fillRect(b.x, topY, b.w, b.h);

    // Optional iconic skyscraper spire / crown
    if (b.spire) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x + b.w / 2, topY);
      ctx.lineTo(b.x + b.w / 2, topY - 18);
      ctx.stroke();
    }

    // Red aircraft warning beacon on rooftop
    const beaconY = b.spire ? topY - 18 : topY - 3;
    ctx.fillStyle = '#ff2a2a';
    ctx.beginPath();
    ctx.arc(b.x + b.w / 2, beaconY, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Lit office windows of other corporate slaves working overtime
    for (let wy = topY + 12; wy < h - 8; wy += 11) {
      for (let wx = b.x + 6; wx < b.x + b.w - 8; wx += 10) {
        const seed = (wx * 13 + wy * 7 + idx) % 11;
        if (seed < 5) {
          ctx.fillStyle =
            seed === 0 ? '#fde047' : seed === 1 ? '#38bdf8' : '#93c5fd';
          ctx.fillRect(wx, wy, 6, 6);
        }
      }
    }
  });

  // Window mullions / blinds overlay
  ctx.strokeStyle = '#151922';
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, w, h);
  for (let x = 128; x < w; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  tex.needsUpdate = true;
}

function createNightWindowSCBDTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const tex = createColorTexture(canvas);
  drawJakartaWindowNormal(tex);
  return tex;
}

export function drawRadioDisplayNormal(
  tex: THREE.CanvasTexture,
  stationIndex = 1,
  customLabel?: string
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  const st =
    RADIO_STATIONS[stationIndex % RADIO_STATIONS.length] || RADIO_STATIONS[1];
  const isOff = st.index === 0;

  // Retro digital LED tuner screen background
  ctx.fillStyle = isOff ? '#090b10' : '#051e14';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = isOff ? '#334155' : '#10b981';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  // Top status bar
  ctx.fillStyle = isOff ? '#64748b' : '#34d399';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('POLYTRON-RETRO FM STEREO', 12, 22);

  // Main frequency readout (`98.8 FM LO-FI`, `104.2 KOPLO`, `66.6 MISTIS`, `OFF`)
  const freqDisplay =
    customLabel ||
    (st.index === 1
      ? '98.8 FM LO-FI'
      : st.index === 2
        ? '104.2 KOPLO'
        : st.index === 3
          ? '66.6 MISTIS'
          : 'RADIO OFF');

  ctx.fillStyle =
    st.index === 3 ? '#f87171' : st.index === 2 ? '#facc15' : isOff ? '#475569' : '#4ade80';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(freqDisplay, w / 2, 58);

  // Equalizer bars & subtitle
  const barColors =
    st.index === 3 ? '#ef4444' : st.index === 2 ? '#f59e0b' : '#10b981';
  for (let i = 0; i < 16; i++) {
    const bh = isOff ? 3 : 6 + ((i * 7 + stationIndex * 5) % 16);
    ctx.fillStyle = isOff ? '#1e293b' : barColors;
    ctx.fillRect(20 + i * 15, 92 - bh, 10, bh);
  }

  ctx.fillStyle = isOff ? '#64748b' : '#a7f3d0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(
    isOff ? 'TEKAN [E / R] UNTUK NYALAKAN' : `♪ ${st.name.toUpperCase()} ♪`,
    w / 2,
    112
  );

  tex.needsUpdate = true;
}

export function drawDirectorPaintingNormal(
  tex: THREE.CanvasTexture,
  config: CustomConfig
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Classic formal Indonesian corporate portrait background
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#2a1c15');
  grad.addColorStop(1, '#4a3222');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Gold inner frame border
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Suit & Batik accents
  ctx.fillStyle = '#1a2436';
  ctx.beginPath();
  ctx.ellipse(w / 2, h - 55, 85, 70, 0, Math.PI, 0, false);
  ctx.fill();

  // White shirt & red corporate tie
  ctx.fillStyle = '#f5f5f5';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 22, h - 115);
  ctx.lineTo(w / 2 + 22, h - 115);
  ctx.lineTo(w / 2, h - 55);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#b81d1d';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 6, h - 105);
  ctx.lineTo(w / 2 + 6, h - 105);
  ctx.lineTo(w / 2 + 9, h - 55);
  ctx.lineTo(w / 2 - 9, h - 55);
  ctx.closePath();
  ctx.fill();

  // Head & ears
  ctx.fillStyle = '#d69e72';
  ctx.beginPath();
  ctx.arc(w / 2, 130, 52, 0, Math.PI * 2);
  ctx.fill();

  // Hair (belah samping rapi)
  ctx.fillStyle = '#1c1b1a';
  ctx.beginPath();
  ctx.arc(w / 2, 116, 54, Math.PI, 0, false);
  ctx.fill();

  // Glasses & normal polite eyes
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 3;
  ctx.strokeRect(w / 2 - 36, 114, 28, 18);
  ctx.strokeRect(w / 2 + 8, 114, 28, 18);
  ctx.beginPath();
  ctx.moveTo(w / 2 - 8, 122);
  ctx.lineTo(w / 2 + 8, 122);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(w / 2 - 31, 118, 18, 10);
  ctx.fillRect(w / 2 + 13, 118, 18, 10);
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(w / 2 - 22, 123, 4, 0, Math.PI * 2);
  ctx.arc(w / 2 + 22, 123, 4, 0, Math.PI * 2);
  ctx.fill();

  // Mustache (kumis bapak-bapak direktur) & polite smile
  ctx.fillStyle = '#222222';
  ctx.fillRect(w / 2 - 22, 147, 44, 7);
  ctx.strokeStyle = '#5c2c1d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w / 2, 154, 16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Plaque at bottom
  ctx.fillStyle = '#16120e';
  ctx.fillRect(22, h - 58, w - 44, 38);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, h - 58, w - 44, 38);

  ctx.fillStyle = '#f5d76e';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  const bossTitle = (config.bossName || 'Pak Bambang').slice(0, 26);
  ctx.fillText(bossTitle.toUpperCase(), w / 2, h - 41);
  ctx.fillStyle = '#dfd8c8';
  ctx.font = '11px sans-serif';
  ctx.fillText('"KERJA IKHLAS, BONUS menyusul"', w / 2, h - 26);

  tex.needsUpdate = true;
}

export function drawWallClockNormal(tex: THREE.CanvasTexture): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = w / 2 - 12;

  ctx.clearRect(0, 0, w, h);

  // Clock face
  ctx.fillStyle = '#f4f4ef';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#22262e';
  ctx.lineWidth = 10;
  ctx.stroke();

  // Hour numbers
  ctx.fillStyle = '#1b1e24';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const angle = (n * Math.PI) / 6 - Math.PI / 2;
    const nx = cx + Math.cos(angle) * (r - 26);
    const ny = cy + Math.sin(angle) * (r - 26);
    ctx.fillText(String(n), nx, ny);
  }

  // Brand label
  ctx.fillStyle = '#555';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('SEIKO-LEMBUR', cx, cy - 32);
  ctx.fillText('23:15 WIB', cx, cy + 36);

  tex.needsUpdate = true;
}

export function drawMotivationBannerNormal(
  tex: THREE.CanvasTexture,
  config: CustomConfig
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Corporate banner gradient
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#0f2942');
  grad.addColorStop(0.5, '#174066');
  grad.addColorStop(1, '#0f2942');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#f5b041';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#f5b041';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    (config.companyName || 'PT MENCARI CINTA SEJATI TBK').toUpperCase(),
    w / 2,
    36
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('"KERJA KERAS BAGAI KUDA, GAJI UMR"', w / 2, 78);

  ctx.fillStyle = '#9be3ff';
  ctx.font = 'italic 16px sans-serif';
  ctx.fillText(
    'Budaya Kerja: Loyalitas Tanpa Batas • Lembur Adalah Ibadah • Kita Adalah Keluarga',
    w / 2,
    110
  );

  tex.needsUpdate = true;
}

export function drawWhiteboardNormal(
  tex: THREE.CanvasTexture,
  config: CustomConfig
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#f7f9fa';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#7f8c8d';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Header
  ctx.fillStyle = '#1a5276';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('TARGET Q4: REVISI TANPA HENTI', 24, 38);

  // Marker bar chart
  ctx.strokeStyle = '#2c3e50';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 190);
  ctx.lineTo(240, 190);
  ctx.moveTo(40, 65);
  ctx.lineTo(40, 190);
  ctx.stroke();

  const bars = [
    { label: 'Q1', h: 45, col: '#2980b9' },
    { label: 'Q2', h: 70, col: '#27ae60' },
    { label: 'Q3', h: 95, col: '#f39c12' },
    { label: 'LEMBUR', h: 115, col: '#c0392b' },
  ];
  bars.forEach((b, i) => {
    const bx = 58 + i * 44;
    ctx.fillStyle = b.col;
    ctx.fillRect(bx, 190 - b.h, 28, b.h);
    ctx.fillStyle = '#222';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(b.label, bx - 2, 206);
  });

  // Sticky notes & checklist on right side
  ctx.fillStyle = '#fff59d';
  ctx.fillRect(270, 56, 215, 78);
  ctx.strokeStyle = '#fbc02d';
  ctx.lineWidth = 2;
  ctx.strokeRect(270, 56, 215, 78);

  ctx.fillStyle = '#b71c1c';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('CATATAN MEETING:', 282, 78);
  ctx.fillStyle = '#222';
  ctx.font = '13px sans-serif';
  ctx.fillText('1. Deck Final_Fix_v12.pptx', 282, 98);
  ctx.fillText('2. Jangan pulang sebelum ACC', 282, 118);

  ctx.fillStyle = '#1b4f72';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`PIC: ${(config.playerName || 'Agus').slice(0, 18)}`, 270, 165);
  ctx.fillStyle = '#2e7d32';
  ctx.fillText('STATUS: NORMAL (AMAN)', 270, 190);

  tex.needsUpdate = true;
}

export function drawMonitorScreenNormal(tex: THREE.CanvasTexture): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#0d2b22';
  ctx.fillRect(0, 0, w, h);

  // Excel spreadsheet top bar
  ctx.fillStyle = '#1e7145';
  ctx.fillRect(0, 0, w, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('XLS - Laporan_Lembur_2026_FINAL.xlsx', 8, 17);

  // Grid cells
  ctx.strokeStyle = '#2a5942';
  ctx.lineWidth = 1;
  for (let y = 32; y < h; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = 40; x < w; x += 54) {
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  ctx.fillStyle = '#7dffb3';
  ctx.font = '11px monospace';
  ctx.fillText('KPI   TARGET   REALISASI', 12, 46);
  ctx.fillText('Q1    100%     98.4%', 12, 64);
  ctx.fillText('Q2    120%     102.1%', 12, 82);
  ctx.fillText('GAJI  UMR      TETAP', 12, 100);

  tex.needsUpdate = true;
}

export function drawFloorLedNormal(
  tex: THREE.CanvasTexture,
  floor = 13,
  timeStr = '23:15'
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#08080a';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#333842';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.fillStyle = '#ff2a2a';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  const floorText = floor === 1 ? 'LANTAI 1 (LOBI)' : `LANTAI ${floor} ▼`;
  ctx.fillText(floorText, w / 2, 46);

  ctx.fillStyle = '#00e676';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`${timeStr} WIB • LIFT NORMAL`, w / 2, 78);

  tex.needsUpdate = true;
}

export function drawElevatorSignNormal(tex: THREE.CanvasTexture): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#102a43';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SOP LEMBUR KANTOR', w / 2, 32);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('1. Cek Kerjaan di Laptop Meja', w / 2, 62);
  ctx.fillText('2. Amati Ruangan Kantor:', w / 2, 86);

  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('• AMAN -> Masuk LIFT TURUN', w / 2, 114);

  ctx.fillStyle = '#f87171';
  ctx.fillText('• ADA ANOMALI -> PINTU DARURAT', w / 2, 138);

  tex.needsUpdate = true;
}

export function drawHrdStandeeNormal(tex: THREE.CanvasTexture): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  // Friendly corporate HRD figure
  ctx.fillStyle = '#eab676';
  ctx.beginPath();
  ctx.arc(w / 2, 85, 36, 0, Math.PI * 2);
  ctx.fill();

  // Hijab / hair neat corporate style
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(w / 2, 80, 39, Math.PI * 0.85, Math.PI * 0.15, false);
  ctx.fill();

  // Smiling eyes & grin
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(w / 2 - 12, 82, 4, 0, Math.PI * 2);
  ctx.arc(w / 2 + 12, 82, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w / 2, 92, 12, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  // Blazer & Lanyard ID card
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(w / 2 - 48, 125, 96, 110);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(w / 2 - 14, 125, 28, 80);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(w / 2 - 12, 165, 24, 32);

  // Speech banner on standee
  ctx.fillStyle = '#facc15';
  ctx.fillRect(16, 245, w - 32, 86);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MBAK SINTA - HRD', w / 2, 270);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('"Jangan Lupa Absen', w / 2, 294);
  ctx.fillText('& Lapor Anomali Ya!"', w / 2, 314);

  tex.needsUpdate = true;
}

export function drawVendingMachineNormal(tex: THREE.CanvasTexture): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Dark vending interior + neon border
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Header sign
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(10, 10, w - 20, 48);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KANTIN KEJUJURAN 24 JAM', w / 2, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('KRATINGDAENG • TOLAK ANGIN • KOPI', w / 2, 49);

  // Glass display window with shelves
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(18, 68, w - 36, 210);

  // Draw 3 shelves of Indonesian overtime survival items
  const shelfColors = ['#facc15', '#10b981', '#38bdf8'];
  const shelfLabels = [
    'KRATINGDAENG (SPRINT +35%)',
    'TOLAK ANGIN (ANTI-STRES)',
    'EXTRAJOSS ANGGUR SACHET',
  ];

  for (let row = 0; row < 3; row++) {
    const sy = 122 + row * 64;
    ctx.fillStyle = '#475569';
    ctx.fillRect(24, sy, w - 48, 6);

    for (let col = 0; col < 5; col++) {
      const ix = 34 + col * 38;
      ctx.fillStyle = shelfColors[row];
      ctx.fillRect(ix, sy - 38, 24, 36);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(ix, sy - 38, 24, 36);
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(shelfLabels[row], w / 2, sy + 16);
  }

  // QRIS & Pickup Box at bottom
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(22, 290, 86, 68);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('QRIS', 65, 310);
  ctx.fillRect(42, 316, 46, 34);

  ctx.fillStyle = '#020617';
  ctx.fillRect(118, 290, 116, 68);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(118, 290, 116, 68);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('AMBIL GRATIS', 176, 322);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px sans-serif';
  ctx.fillText('(Jatah Lembur)', 176, 340);

  tex.needsUpdate = true;
}

export function drawFingerprintNormal(tex: THREE.CanvasTexture): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // LCD screen
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(16, 16, w - 32, 72);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ABSENSI LEMBUR HRD', w / 2, 42);
  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('KLAIM +Rp 25.000', w / 2, 68);

  // Glowing fingerprint icon
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 3;
  for (let r = 10; r <= 34; r += 6) {
    ctx.beginPath();
    ctx.arc(w / 2, 142, r, Math.PI * 0.15, Math.PI * 1.85);
    ctx.stroke();
  }

  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('TEMPEL JARI [E / TAP]', w / 2, 198);

  tex.needsUpdate = true;
}

export function drawPlayerLaptopTexture(
  tex: THREE.CanvasTexture,
  done: boolean
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  if (done) {
    // Green completed status screen
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#052e16');
    grad.addColorStop(1, '#064e3b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Checkmark badge
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(w / 2, 58, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 12, 58);
    ctx.lineTo(w / 2 - 3, 68);
    ctx.lineTo(w / 2 + 14, 48);
    ctx.stroke();

    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('REVISI SELESAI ✅', w / 2, 114);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('SILAKAN CEK RUANGAN', w / 2, 144);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '12px monospace';
    ctx.fillText('LIFT: AMAN | DARURAT: ANOMALI', w / 2, 174);
  } else {
    // Pending urgent task screen
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    // Top bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(6, 6, w - 12, 30);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('LAPTOP KERJA // REVISI_FINAL.xlsx', 14, 26);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠️ TUGAS REVISI TERAKHIR', w / 2, 74);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13px sans-serif';
    ctx.fillText('Status: MENUNGGU DIKERJAKAN', w / 2, 106);

    // Action pill
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(42, 128, w - 84, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('[E / TAP] KERJAKAN REVISI', w / 2, 152);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText('DEADLINE: 23:59 WIB', w / 2, 184);
  }

  tex.needsUpdate = true;
}

export function drawBestEmployeeBoardNormal(
  tex: THREE.CanvasTexture,
  config: CustomConfig
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Cream/gold corporate award plaque background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Header ribbon
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(14, 14, w - 28, 56);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏆 KARYAWAN TERBAIK 🏆', w / 2, 38);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText((config.companyName || 'PT MENCARI CINTA SEJATI').slice(0, 28), w / 2, 58);

  // Portrait frame
  ctx.fillStyle = '#dbeafe';
  ctx.fillRect(68, 86, w - 136, 174);
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 4;
  ctx.strokeRect(68, 86, w - 136, 174);

  // Smiling tired Indonesian corporate employee avatar
  const cx = w / 2;
  // Shirt + Batik/Collar + Lanyard
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(cx - 50, 200, 100, 58);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(cx - 8, 200, 16, 58); // Lanyard strap

  // Head
  ctx.fillStyle = '#d69e6e';
  ctx.beginPath();
  ctx.arc(cx, 152, 34, 0, Math.PI * 2);
  ctx.fill();

  // Neat side-part hair
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(cx, 140, 35, Math.PI, 0);
  ctx.fill();

  // Eyes + tired dark eyebags + polite smile
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx - 12, 150, 3.5, 0, Math.PI * 2);
  ctx.arc(cx + 12, 150, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx - 12, 154, 6, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 12, 154, 6, 0.1, Math.PI - 0.1);
  ctx.stroke();

  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, 162, 11, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Gold star badge
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('⭐', cx + 42, 114);

  // Name & stats
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('BUDI SANTOSO', w / 2, 290);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('Divisi Revisi & Lembur Abadi', w / 2, 312);

  ctx.fillStyle = '#047857';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('Rekor: 320 Jam Lembur / Bln', w / 2, 342);

  ctx.fillStyle = '#64748b';
  ctx.font = '11px sans-serif';
  ctx.fillText('Hadiah: Voucher Makan Rp 25rb', w / 2, 368);

  tex.needsUpdate = true;
}

function createIndomieBoxTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  // Classic cardboard box color
  ctx.fillStyle = '#d4a36a';
  ctx.fillRect(0, 0, 256, 160);

  // Red & white Indonesian instant noodle banner
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(14, 18, 228, 62);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 22, 220, 54);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('INDOMIE', 128, 56);

  ctx.fillStyle = '#15803d';
  ctx.fillRect(14, 88, 228, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('GORENG SPECIAL - ISI 40', 128, 108);

  ctx.fillStyle = '#451a03';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('LOGISTIK LEMBUR DIVISI IT', 128, 142);

  return createColorTexture(canvas);
}

function createEmergencyDoorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 488);

  // Green/Red exit sign box on door
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(28, 45, 200, 130);
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 45, 200, 130);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PINTU DARURAT', 128, 82);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('PUTAR BALIK /', 128, 115);
  ctx.fillText('LAPOR ANOMALI HRD', 128, 140);

  // Hazard stripes
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#111827';
    ctx.fillRect(28 + i * 25, 210, 25, 28);
  }

  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('GUNAKAN HANYA JIKA', 128, 285);
  ctx.fillText('ADA KEJANGGALAN!', 128, 308);

  return createColorTexture(canvas);
}

function createSajadahTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 14, 108, 228);

  // Mihrab arch pattern
  ctx.fillStyle = '#047857';
  ctx.beginPath();
  ctx.moveTo(22, 220);
  ctx.lineTo(22, 80);
  ctx.arc(64, 80, 42, Math.PI, 0, false);
  ctx.lineTo(106, 220);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  return createColorTexture(canvas);
}

function createCatLanyardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // White corporate PVC ID card
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 306);

  // Header strip
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(14, 14, 228, 74);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STAFF', 128, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('KEAMANAN', 128, 76);

  // Cute paw print badge icon
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(128, 162, 28, 0, Math.PI * 2);
  ctx.fill();
  [
    { x: 92, y: 128 },
    { x: 116, y: 114 },
    { x: 140, y: 114 },
    { x: 164, y: 128 },
  ].forEach((toe) => {
    ctx.beginPath();
    ctx.arc(toe.x, toe.y, 11, 0, Math.PI * 2);
    ctx.fill();
  });

  // Name & role footer
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('MPUS OREN', 128, 232);

  ctx.fillStyle = '#ea580c';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('DIVISI PANTRY & TIKUS', 128, 266);

  ctx.fillStyle = '#16a34a';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('GAJI: 3x WHISKAS', 128, 296);

  return createColorTexture(canvas);
}

function createServerPosterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Bright hazard yellow taped paper
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 256, 192);

  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 244, 180);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(14, 14, 228, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠️ PERINGATAN IT ⚠️', 128, 42);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('JANGAN CABUT', 128, 88);
  ctx.fillText('KABEL INI! - IT', 128, 118);

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('SERVER PROD & GAJI KARYAWAN', 128, 148);
  ctx.fillStyle = '#374151';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('(TTD: MAS DIKA)', 128, 170);

  return createColorTexture(canvas);
}

export function drawPantryPosterNormal(tex: THREE.CanvasTexture): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  // Header bar
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(12, 12, w - 24, 48);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('📢 ATURAN KERAS PANTRY KANTOR', w / 2, 43);

  // Main punchy message
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('CUCI GELAS SENDIRI,', w / 2, 102);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 25px sans-serif';
  ctx.fillText('ANDA BUKAN ANAK RAJA!', w / 2, 138);

  // Divider & footer note
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(24, 158, w - 48, 58);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 158, w - 48, 58);

  ctx.fillStyle = '#78350f';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('☕ Ampas kopi dibiarkan mengeras =', w / 2, 182);
  ctx.fillText('denda traktir gorengan 1 divisi! - OB & HRD', w / 2, 203);

  tex.needsUpdate = true;
}

function createFloorArrowTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 192, 256);

  // Dark translucent K3 sticker backing
  ctx.fillStyle = 'rgba(6, 44, 24, 0.88)';
  ctx.fillRect(14, 14, 164, 228);

  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 156, 220);

  // Double chevron arrow pointing UP (corresponds to forward direction)
  ctx.fillStyle = '#86efac';
  [0, 56].forEach((offsetY) => {
    ctx.beginPath();
    ctx.moveTo(96, 36 + offsetY);
    ctx.lineTo(148, 84 + offsetY);
    ctx.lineTo(126, 84 + offsetY);
    ctx.lineTo(96, 56 + offsetY);
    ctx.lineTo(66, 84 + offsetY);
    ctx.lineTo(44, 84 + offsetY);
    ctx.closePath();
    ctx.fill();
  });

  // Label at bottom of sticker
  ctx.fillStyle = '#dcfce7';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 96, 204);

  return createColorTexture(canvas);
}

export function drawLockerStickyNotesTexture(tex: THREE.CanvasTexture): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Corkboard / magnetic memo backing on locker door
  ctx.fillStyle = '#78553a';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  const drawNote = (
    x: number,
    y: number,
    nw: number,
    nh: number,
    bg: string,
    title: string,
    line1: string,
    line2: string,
    tilt = 0
  ) => {
    ctx.save();
    ctx.translate(x + nw / 2, y + nh / 2);
    ctx.rotate(tilt);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-nw / 2 + 4, -nh / 2 + 4, nw, nh);
    ctx.fillStyle = bg;
    ctx.fillRect(-nw / 2, -nh / 2, nw, nh);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -nh / 2 + 9, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 0, -nh / 2 + 28);
    ctx.font = '12px monospace';
    ctx.fillText(line1, 0, -nh / 2 + 49);
    ctx.fillText(line2, 0, -nh / 2 + 67);
    ctx.restore();
  };

  drawNote(18, 20, 162, 92, '#fef08a', 'WIFI KANTOR:', 'LemburTerakhir123', '(Jgn share ke bos)', -0.04);
  drawNote(200, 22, 164, 92, '#f9a8d4', 'PERHATIAN!', 'LOKER 09 JANGAN', 'DIBUKA JAM 03:00!', 0.05);
  drawNote(22, 134, 162, 96, '#67e8f9', 'KASBON PANTRY', 'Utang Gorengan', 'Mas Dika: Rp 5.000', 0.03);
  drawNote(198, 136, 164, 96, '#86efac', 'SURVIVAL KIT', 'Senter UV [U] buat', 'cek jejak rahasia!', -0.03);

  tex.needsUpdate = true;
}

function createUvFootprintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 256);

  ctx.save();
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffffff';

  // Forefoot / sole print
  ctx.beginPath();
  ctx.ellipse(64, 92, 30, 56, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Heel print
  ctx.beginPath();
  ctx.ellipse(68, 198, 24, 30, 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Eerie fluorescent splatter dots
  const specks = [
    [28, 62, 4],
    [98, 126, 3.5],
    [34, 178, 3],
    [94, 212, 4.5],
    [52, 32, 3],
  ];
  specks.forEach(([sx, sy, sr]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  return createColorTexture(canvas);
}

function createUvHandprintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 128);
  ctx.save();
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffffff';

  // Palm
  ctx.beginPath();
  ctx.ellipse(64, 80, 22, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // 5 fingers
  const fingers = [
    { x: 34, y: 74, w: 9, h: 24, rot: -0.55 },
    { x: 46, y: 44, w: 9, h: 30, rot: -0.18 },
    { x: 62, y: 38, w: 9, h: 34, rot: 0.0 },
    { x: 78, y: 45, w: 9, h: 30, rot: 0.16 },
    { x: 91, y: 58, w: 8, h: 22, rot: 0.35 },
  ];
  fingers.forEach((f) => {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.beginPath();
    ctx.roundRect(-f.w / 2, -f.h / 2, f.w, f.h, 4);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();

  return createColorTexture(canvas);
}

export function drawUvWallMessageTexture(
  tex: THREE.CanvasTexture,
  variant: 'south' | 'east'
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.textAlign = 'center';

  if (variant === 'south') {
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fdf2f8';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('JANGAN PERCAYA', w / 2, 74);
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('PAK BOS !!', w / 2, 124);

    ctx.shadowColor = '#e879f9';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#fae8ff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('BONUS LEMBUR = DUSTA KORPORAT', w / 2, 174);
    ctx.font = 'bold 17px monospace';
    ctx.fillText('CEK LANTAI & FOTO BUKTI HRD ->', w / 2, 212);

    // Tally scratch marks
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const lx = 44 + i * 11;
      ctx.beginPath();
      ctx.moveTo(lx, 186);
      ctx.lineTo(lx - 4, 224);
      ctx.stroke();
    }
  } else {
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ecfeff';
    ctx.font = 'bold 33px sans-serif';
    ctx.fillText('JANGAN PERCAYA PAK BOS', w / 2, 80);

    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#cffafe';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('DIA MENGAWASI DARI CCTV', w / 2, 134);
    ctx.font = 'bold 18px monospace';
    ctx.fillText('ADA ANOMALI -> PINTU DARURAT!', w / 2, 178);

    // Creepy eye doodle
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w / 2, 218, 34, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, 218, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#22d3ee';
    ctx.fill();
  }

  ctx.restore();
  tex.needsUpdate = true;
}

// ============================================================================
// REUSABLE SUB-PROP BUILDERS
// ============================================================================

function createOfficeChairMesh(): THREE.Group {
  const group = new THREE.Group();

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e2229,
    roughness: 0.7,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0x1f3a60,
    roughness: 0.8,
  });

  // Base star & post
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.28, 0.05, 6),
    darkMat
  );
  base.position.y = 0.05;
  group.add(base);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8),
    darkMat
  );
  stem.position.y = 0.25;
  group.add(stem);

  // Seat
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.07, 0.5),
    cushionMat
  );
  seat.position.y = 0.46;
  group.add(seat);

  // Backrest
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.54, 0.06),
    cushionMat
  );
  back.position.set(0, 0.76, -0.22);
  group.add(back);

  return group;
}

function createMonitorMesh(screenTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x22252a,
    roughness: 0.5,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: screenTex,
    emissive: 0x1a4731,
    emissiveMap: screenTex,
    emissiveIntensity: 0.65,
  });

  const standBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.02, 0.16),
    bodyMat
  );
  standBase.position.y = 0.01;
  group.add(standBase);

  const neck = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.14, 0.04),
    bodyMat
  );
  neck.position.set(0, 0.08, -0.02);
  group.add(neck);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.34, 0.04),
    bodyMat
  );
  frame.position.set(0, 0.28, 0);
  group.add(frame);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.29), screenMat);
  screen.position.set(0, 0.28, 0.022);
  group.add(screen);

  return group;
}

function createPaperStackMesh(): THREE.Group {
  const group = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.9,
  });
  for (let i = 0; i < 4; i++) {
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.03, 0.3),
      paperMat
    );
    sheet.position.y = 0.015 + i * 0.032;
    sheet.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.08 * i;
    group.add(sheet);
  }
  return group;
}

function createPottedPlantMesh(): THREE.Group {
  const group = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({
    color: 0x8d4925,
    roughness: 0.8,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x1e6b3a,
    roughness: 0.6,
  });

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.42, 8),
    potMat
  );
  pot.position.y = 0.21;
  group.add(pot);

  // Monstera / Sansiviera leaves
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI * 2) / 6;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.65, 5),
      leafMat
    );
    leaf.position.set(
      Math.cos(angle) * 0.08,
      0.58,
      Math.sin(angle) * 0.08
    );
    leaf.rotation.z = Math.cos(angle) * 0.28;
    leaf.rotation.x = Math.sin(angle) * 0.28;
    group.add(leaf);
  }

  return group;
}

// ============================================================================
// MAIN WORLD BUILDER
// ============================================================================

export function buildOfficeWorld(
  scene: THREE.Scene,
  _camera: THREE.PerspectiveCamera,
  config: CustomConfig,
  callbacks: WorldCallbacks
): OfficeWorldInstance & {
  setBossConfrontationStage: (
    passedRounds: number,
    roundIndex: number,
    glitchPulse?: number
  ) => void;
} {
  const props: Record<string, THREE.Object3D> = {};
  const lights: Record<string, THREE.Light> = {};
  const textures: Record<string, THREE.CanvasTexture> = {};
  const interactables: Interactable[] = [];
  const colliders: THREE.Box3[] = [];

  // Default scene atmosphere
  const defaultBgColor = new THREE.Color(0x090c12);
  const defaultFogColor = new THREE.Color(0x0c1018);
  scene.background = defaultBgColor.clone();
  scene.fog = new THREE.FogExp2(defaultFogColor.getHex(), 0.045);

  const worldRoot = new THREE.Group();
  worldRoot.name = 'officeWorldRoot';
  scene.add(worldRoot);

  // Dedicated container for dynamic anomaly meshes
  const anomalyContainer = new THREE.Group();
  anomalyContainer.name = 'anomalyContainer';
  scene.add(anomalyContainer);
  props['anomalyContainer'] = anomalyContainer;

  // --------------------------------------------------------------------------
  // 1. INITIALIZE DYNAMIC PROCEDURAL TEXTURES
  // --------------------------------------------------------------------------
  const makeTex = (w: number, h: number): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return createColorTexture(c);
  };

  const scbdWindowTex = createNightWindowSCBDTexture();

  textures['directorPaintingTex'] = makeTex(256, 320);
  textures['wallClockTex'] = makeTex(256, 256);
  textures['motivationBannerTex'] = makeTex(768, 140);
  textures['meetingWhiteboardTex'] = makeTex(512, 240);
  textures['monitorScreenTex'] = makeTex(256, 140);
  textures['floorLedTex'] = makeTex(384, 96);
  textures['elevatorSignTex'] = makeTex(256, 160);
  textures['hrdStandeeTex'] = makeTex(256, 350);
  textures['vendingMachineTex'] = makeTex(256, 380);
  textures['fingerprintTex'] = makeTex(220, 220);
  textures['radioDisplayTex'] = makeTex(280, 128);
  textures['jakartaWindowTex'] = scbdWindowTex;
  textures['playerLaptopTex'] = makeTex(320, 200);
  textures['bestEmployeeTex'] = makeTex(320, 400);
  textures['pantryPosterTex'] = makeTex(384, 240);
  textures['lockerStickyTex'] = makeTex(384, 256);
  textures['uvWallSouthTex'] = makeTex(512, 256);
  textures['uvWallEastTex'] = makeTex(512, 256);

  let currentRadioStation = config.radioStation ?? 1;

  const drawAllDefaultTextures = (cfg: CustomConfig, fl = 13, tm = '23:15') => {
    drawDirectorPaintingNormal(textures['directorPaintingTex'], cfg);
    drawWallClockNormal(textures['wallClockTex']);
    drawMotivationBannerNormal(textures['motivationBannerTex'], cfg);
    drawWhiteboardNormal(textures['meetingWhiteboardTex'], cfg);
    drawMonitorScreenNormal(textures['monitorScreenTex']);
    drawFloorLedNormal(textures['floorLedTex'], fl, tm);
    drawElevatorSignNormal(textures['elevatorSignTex']);
    drawHrdStandeeNormal(textures['hrdStandeeTex']);
    drawVendingMachineNormal(textures['vendingMachineTex']);
    drawFingerprintNormal(textures['fingerprintTex']);
    drawRadioDisplayNormal(textures['radioDisplayTex'], currentRadioStation);
    drawJakartaWindowNormal(textures['jakartaWindowTex']);
    drawPlayerLaptopTexture(textures['playerLaptopTex'], false);
    drawBestEmployeeBoardNormal(textures['bestEmployeeTex'], cfg);
    drawPantryPosterNormal(textures['pantryPosterTex']);
    drawLockerStickyNotesTexture(textures['lockerStickyTex']);
    drawUvWallMessageTexture(textures['uvWallSouthTex'], 'south');
    drawUvWallMessageTexture(textures['uvWallEastTex'], 'east');
  };

  drawAllDefaultTextures(config, 13, '23:15');

  // --------------------------------------------------------------------------
  // 2. ROOM ARCHITECTURE (Floor, Ceiling, Walls, SCBD Night Windows)
  // --------------------------------------------------------------------------
  const roomW = 19.2; // X: -9.6 to +9.6 (matches controls bounds -9.2 to +9.2)
  const roomD = 19.2; // Z: -9.6 to +9.6
  const roomH = 3.6;

  const floorTex = createFloorTileTexture();
  const ceilingTex = createCeilingTileTexture();

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.78,
    metalness: 0.04,
  });
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    floorMat
  );
  floorMesh.rotation.x = -Math.PI / 2;
  worldRoot.add(floorMesh);

  const ceilingMat = new THREE.MeshStandardMaterial({
    map: ceilingTex,
    roughness: 0.9,
  });
  const ceilingMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    ceilingMat
  );
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.y = roomH;
  worldRoot.add(ceilingMesh);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf0f2e9,
    map: createOfficeWallTexture(),
    roughness: 0.94,
  });
  const baseboardMat = new THREE.MeshStandardMaterial({
    color: 0x354139,
    roughness: 0.72,
  });

  // North Wall (Z = -9.6) -> Lift, Fingerprint Scanner, Motivation Banner & West Wing Doorway (x = -8.45, w = 1.6)
  const northWall = new THREE.Group();
  for (const [minX, maxX] of [[-9.6, -9.25], [-7.65, 9.6]]) {
    const segment = new THREE.Mesh(
      new THREE.BoxGeometry(maxX - minX, roomH, 0.3),
      wallMat
    );
    segment.position.set((minX + maxX) / 2, roomH / 2, -9.6);
    northWall.add(segment);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(minX, 0, -9.75),
        new THREE.Vector3(maxX, roomH, -9.45)
      )
    );
  }
  const northDoorHeader = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.95, 0.3),
    wallMat
  );
  northDoorHeader.position.set(-8.45, 3.125, -9.6);
  northWall.add(northDoorHeader);
  worldRoot.add(northWall);

  // South facade now has a continuous opening to the atrium (separate from the decision exit).
  const southWall = new THREE.Group();
  for (const [minX,maxX] of [[-9.6,2.2],[4.4,9.6]]) {
    const segment=new THREE.Mesh(new THREE.BoxGeometry(maxX-minX,roomH,.3),wallMat);
    segment.position.set((minX+maxX)/2,roomH/2,9.6);southWall.add(segment);
    colliders.push(new THREE.Box3(new THREE.Vector3(minX,0,9.45),new THREE.Vector3(maxX,roomH,9.75)));
  }
  const southHeader=new THREE.Mesh(new THREE.BoxGeometry(2.2,.95,.3),wallMat);
  southHeader.position.set(3.3,3.125,9.6);southWall.add(southHeader);worldRoot.add(southWall);

  // The greenhouse occupies the middle window bay next to the IT desk.
  const westWall=new THREE.Group();
  for(const [a,b] of [[-9.6,-2.8],[-.6,9.6]]){
    const segment=new THREE.Mesh(new THREE.BoxGeometry(.3,roomH,b-a),wallMat);
    segment.position.set(-9.6,roomH/2,(a+b)/2);westWall.add(segment);
    colliders.push(new THREE.Box3(new THREE.Vector3(-9.75,0,a),new THREE.Vector3(-9.45,roomH,b)));
  }
  const gardenHeader=new THREE.Mesh(new THREE.BoxGeometry(.3,.95,2.2),wallMat);
  gardenHeader.position.set(-9.6,3.125,-1.7);westWall.add(gardenHeader);worldRoot.add(westWall);

  // East Wall (X = +9.6) -> Glass Meeting Room & Mushola Corner
  const eastWall = new THREE.Group();
  // Physical access to the east annex: a continuous 2.1m doorway at z=-6.5.
  for (const [minZ, maxZ] of [[-9.6, -7.55], [-5.45, 9.6]]) {
    const segment = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, roomH, maxZ - minZ), wallMat
    );
    segment.position.set(9.6, roomH / 2, (minZ + maxZ) / 2);
    eastWall.add(segment);
  }
  worldRoot.add(eastWall);

  // Baseboards along walls
  const northBase = new THREE.Group();
  for (const [minX, maxX] of [[-9.6, -9.25], [-7.65, 9.6]]) {
    const baseSeg = new THREE.Mesh(
      new THREE.BoxGeometry(maxX - minX, 0.14, 0.34),
      baseboardMat
    );
    baseSeg.position.set((minX + maxX) / 2, 0.07, -9.58);
    northBase.add(baseSeg);
  }
  worldRoot.add(northBase);

  // Large Jakarta SCBD Night Windows along West Wall ('jakartaWindow')
  const jakartaWindow = new THREE.Group();
  jakartaWindow.position.set(-9.42, 1.95, 0);
  const windowBeacons: THREE.Mesh[] = [];
  const windowTwinkles: THREE.Mesh[] = [];
  const winFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.5,
    metalness: 0.4,
  });

  for (let i = -1; i <= 1; i++) {
    const bayZ = i === 0 ? 1.5 : i * 5.4;
    const bayGroup = new THREE.Group();
    bayGroup.position.set(0, 0, bayZ);
    bayGroup.rotation.y = Math.PI / 2;
    if(i===0)bayGroup.scale.x=.50;

    const winPane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 1.95),
      new THREE.MeshBasicMaterial({ map: scbdWindowTex })
    );
    bayGroup.add(winPane);

    // Subtle glass reflection sheen
    const glassSheen = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 1.95),
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.08,
        roughness: 0.1,
        metalness: 0.8,
      })
    );
    glassSheen.position.z = 0.01;
    bayGroup.add(glassSheen);

    // Aluminum window frame borders
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.74, 0.09, 0.08), winFrameMat);
    topBar.position.y = 0.99;
    bayGroup.add(topBar);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(4.74, 0.09, 0.08), winFrameMat);
    botBar.position.y = -0.99;
    bayGroup.add(botBar);

    // Blinking red skyscraper rooftop beacons & shimmering building lights
    for (let b = 0; b < 3; b++) {
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xff2a2a })
      );
      beacon.position.set(-1.3 + b * 1.25, 0.62 - (b % 2) * 0.12, 0.018);
      bayGroup.add(beacon);
      windowBeacons.push(beacon);

      const twinkle = new THREE.Mesh(
        new THREE.PlaneGeometry(0.08, 0.07),
        new THREE.MeshBasicMaterial({ color: b === 1 ? 0xfef08a : 0x7dd3fc })
      );
      twinkle.position.set(-1.5 + b * 1.35, -0.15 + (b % 2) * 0.25, 0.015);
      bayGroup.add(twinkle);
      windowTwinkles.push(twinkle);
    }

    jakartaWindow.add(bayGroup);
  }
  worldRoot.add(jakartaWindow);
  props['jakartaWindow'] = jakartaWindow;

  // --------------------------------------------------------------------------
  // 3. NORTH AREA: ELEVATOR (SAFE EXIT), LED FLOOR DISPLAY, FINGERPRINT & BANNER
  // --------------------------------------------------------------------------
  const elevatorFrame = new THREE.Group();
  elevatorFrame.position.set(0, 0, -9.42);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x3a414d,
    metalness: 0.6,
    roughness: 0.35,
  });

  const leftPillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 2.55, 0.25),
    frameMat
  );
  leftPillar.position.set(-1.05, 1.275, 0);
  elevatorFrame.add(leftPillar);

  const rightPillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 2.55, 0.25),
    frameMat
  );
  rightPillar.position.set(1.05, 1.275, 0);
  elevatorFrame.add(rightPillar);

  const topHeader = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.3, 0.28),
    frameMat
  );
  topHeader.position.set(0, 2.5, 0);
  elevatorFrame.add(topHeader);

  // Elevator call button with glowing green LED
  const callBtnPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.26, 0.05),
    frameMat
  );
  callBtnPlate.position.set(1.32, 1.25, 0.02);
  elevatorFrame.add(callBtnPlate);

  const callBtnGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.06, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x4ade80 })
  );
  callBtnGlow.position.set(1.32, 1.28, 0.04);
  elevatorFrame.add(callBtnGlow);

  worldRoot.add(elevatorFrame);
  props['elevatorFrame'] = elevatorFrame;

  // Elevator cabin interior backdrop (visible when doors slide open)
  const elevatorCabinBackdrop = new THREE.Group();
  elevatorCabinBackdrop.position.set(0, 0, -9.44);
  const cabinWall = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 2.4),
    new THREE.MeshStandardMaterial({
      color: 0x1e2530,
      metalness: 0.45,
      roughness: 0.4,
    })
  );
  cabinWall.position.y = 1.2;
  elevatorCabinBackdrop.add(cabinWall);

  const cabinMirrorStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.85),
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.85,
      roughness: 0.15,
    })
  );
  cabinMirrorStrip.position.set(0, 1.55, 0.005);
  elevatorCabinBackdrop.add(cabinMirrorStrip);

  const cabinHandrail = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.04, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.8,
      roughness: 0.25,
    })
  );
  cabinHandrail.position.set(0, 0.95, 0.02);
  elevatorCabinBackdrop.add(cabinHandrail);

  const cabinLightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  cabinLightStrip.position.set(0, 2.28, 0.005);
  elevatorCabinBackdrop.add(cabinLightStrip);
  worldRoot.add(elevatorCabinBackdrop);

  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x8d95a5,
    metalness: 0.7,
    roughness: 0.3,
  });
  const elevatorDoorLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 2.38, 0.12),
    doorMat.clone()
  );
  elevatorDoorLeft.position.set(-0.47, 1.19, -9.38);
  worldRoot.add(elevatorDoorLeft);
  props['elevatorDoorLeft'] = elevatorDoorLeft;

  const elevatorDoorRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 2.38, 0.12),
    doorMat.clone()
  );
  elevatorDoorRight.position.set(0.47, 1.19, -9.38);
  worldRoot.add(elevatorDoorRight);
  props['elevatorDoorRight'] = elevatorDoorRight;

  // Floor LED Display above Lift
  const floorLedDisplay = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.44),
    new THREE.MeshBasicMaterial({ map: textures['floorLedTex'] })
  );
  floorLedDisplay.position.set(0, 2.92, -9.4);
  worldRoot.add(floorLedDisplay);
  props['floorLedDisplay'] = floorLedDisplay;

  // SOP Sign next to Lift
  const sopSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 0.85),
    new THREE.MeshBasicMaterial({ map: textures['elevatorSignTex'] })
  );
  sopSign.position.set(2.2, 1.65, -9.42);
  worldRoot.add(sopSign);

  // Mesin Absen Fingerprint LED (Left of Lift on North Wall: X = -1.65, Y = 1.4, Z = -9.4)
  const fingerprintScanner = new THREE.Group();
  fingerprintScanner.position.set(-1.65, 1.4, -9.4);

  const fpBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.48, 0.1),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.5,
      roughness: 0.4,
    })
  );
  fingerprintScanner.add(fpBody);

  const fpScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.36),
    new THREE.MeshStandardMaterial({
      map: textures['fingerprintTex'],
      emissive: 0x10b981,
      emissiveMap: textures['fingerprintTex'],
      emissiveIntensity: 0.75,
    })
  );
  fpScreen.position.set(0, 0.03, 0.052);
  fingerprintScanner.add(fpScreen);

  const fpSensorGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.08, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x00ff88 })
  );
  fpSensorGlow.position.set(0, -0.16, 0.06);
  fingerprintScanner.add(fpSensorGlow);

  worldRoot.add(fingerprintScanner);
  props['fingerprintScanner'] = fingerprintScanner;

  // Corporate Motivation Banner on North-West Wall
  const motivationBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.85),
    new THREE.MeshStandardMaterial({
      map: textures['motivationBannerTex'],
      roughness: 0.5,
    })
  );
  motivationBanner.position.set(-5.2, 2.55, -9.42);
  worldRoot.add(motivationBanner);
  props['motivationBanner'] = motivationBanner;

  // Best Employee of the Month Board on North-East Wall (X = 5.4, Y = 1.9, Z = -9.42)
  const bestEmployeeBoard = new THREE.Group();
  bestEmployeeBoard.position.set(5.4, 1.9, -9.42);

  const bestEmpFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 1.56, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 })
  );
  bestEmployeeBoard.add(bestEmpFrame);

  const bestEmpCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(1.14, 1.44),
    new THREE.MeshStandardMaterial({
      map: textures['bestEmployeeTex'],
      roughness: 0.35,
    })
  );
  bestEmpCanvas.position.z = 0.034;
  bestEmployeeBoard.add(bestEmpCanvas);

  worldRoot.add(bestEmployeeBoard);
  props['bestEmployeeBoard'] = bestEmployeeBoard;

  // --------------------------------------------------------------------------
  // 4. SOUTH-EAST AREA: EMERGENCY EXIT DOOR, STANDEE & MUSHOLA / PRAYER CORNER
  // --------------------------------------------------------------------------
  const emergencyTex = createEmergencyDoorTexture();
  const emergencyDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 2.45, 0.16),
    new THREE.MeshStandardMaterial({
      map: emergencyTex,
      roughness: 0.45,
    })
  );
  emergencyDoor.position.set(6.5, 1.225, 9.42);
  worldRoot.add(emergencyDoor);
  props['emergencyDoor'] = emergencyDoor;

  // Glowing EXIT sign above emergency door
  const exitBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.28, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xff2a2a })
  );
  exitBox.position.set(6.5, 2.72, 9.4);
  worldRoot.add(exitBox);

  // HRD Standee near Emergency Door / Hallway
  const hrdStandee = new THREE.Group();
  hrdStandee.position.set(4.5, 0, 8.5);
  hrdStandee.rotation.y = Math.PI;

  const standeeBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 1.75, 0.06),
    new THREE.MeshStandardMaterial({
      map: textures['hrdStandeeTex'],
      roughness: 0.5,
    })
  );
  standeeBoard.position.y = 0.92;
  hrdStandee.add(standeeBoard);

  const standeeBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.08, 0.4),
    frameMat
  );
  standeeBase.position.y = 0.04;
  hrdStandee.add(standeeBase);

  worldRoot.add(hrdStandee);
  props['hrdStandee'] = hrdStandee;

  // Mushola / Pojok Istirahat Kecil ('prayerCorner') at East-South Corner (X = 8.2, Z = 6.2)
  const prayerCorner = new THREE.Group();
  prayerCorner.position.set(8.2, 0, 6.2);

  const sajadahTex = createSajadahTexture();
  const sajadahMat = new THREE.MeshStandardMaterial({
    map: sajadahTex,
    roughness: 0.9,
  });

  const sajadah1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.02, 1.35),
    sajadahMat
  );
  sajadah1.position.set(-0.35, 0.01, 0);
  sajadah1.rotation.y = -0.35; // Oriented toward Qibla (West-North-West)
  prayerCorner.add(sajadah1);

  const sajadah2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.02, 1.35),
    sajadahMat
  );
  sajadah2.position.set(0.45, 0.01, 0.25);
  sajadah2.rotation.y = -0.35;
  prayerCorner.add(sajadah2);

  // Wooden mushola divider screen & sarung/mukena rack
  const dividerScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 1.65, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 })
  );
  dividerScreen.position.set(-1.1, 0.825, 0);
  prayerCorner.add(dividerScreen);

  worldRoot.add(prayerCorner);
  props['prayerCorner'] = prayerCorner;

  // --------------------------------------------------------------------------
  // 5. SOUTHWALL & PANTRY AREA: DIRECTOR PAINTING, CLOCK, DISPENSER, COFFEE,
  //    FRIDGE, VENDING MACHINE, PRINTER & STANDING FAN
  // --------------------------------------------------------------------------
  // Director Painting prominently on South Center Wall
  const directorPainting = new THREE.Group();
  directorPainting.position.set(0, 2.0, 9.42);
  directorPainting.rotation.y = Math.PI;

  const paintingFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 1.82, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.6 })
  );
  directorPainting.add(paintingFrame);

  const paintingCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(1.34, 1.68),
    new THREE.MeshStandardMaterial({
      map: textures['directorPaintingTex'],
      roughness: 0.4,
    })
  );
  paintingCanvas.position.z = 0.045;
  directorPainting.add(paintingCanvas);

  worldRoot.add(directorPainting);
  props['directorPainting'] = directorPainting;

  // Wall Clock above Director Painting / South Wall
  const wallClock = new THREE.Group();
  wallClock.position.set(2.3, 2.55, 9.42);
  wallClock.rotation.y = Math.PI;

  const clockDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  clockDisc.rotation.x = Math.PI / 2;
  wallClock.add(clockDisc);

  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.76),
    new THREE.MeshBasicMaterial({
      map: textures['wallClockTex'],
      transparent: true,
    })
  );
  clockFace.position.z = 0.036;
  wallClock.add(clockFace);

  const handMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const clockHourHand = new THREE.Group();
  clockHourHand.position.set(0, 0, 0.042);
  const hourBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.01), handMat);
  hourBar.position.y = 0.08;
  clockHourHand.add(hourBar);
  clockHourHand.rotation.z = Math.PI / 6;
  wallClock.add(clockHourHand);
  props['clockHourHand'] = clockHourHand;

  const clockMinuteHand = new THREE.Group();
  clockMinuteHand.position.set(0, 0, 0.046);
  const minBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.29, 0.01),
    new THREE.MeshBasicMaterial({ color: 0xb91c1c })
  );
  minBar.position.y = 0.12;
  clockMinuteHand.add(minBar);
  clockMinuteHand.rotation.z = -Math.PI / 2;
  wallClock.add(clockMinuteHand);
  props['clockMinuteHand'] = clockMinuteHand;

  worldRoot.add(wallClock);
  props['wallClock'] = wallClock;

  // Pantry Counter (South-West Corner: X = -6.0, Z = 8.6)
  const pantryCounter = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.9, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
  );
  pantryCounter.position.set(-6.0, 0.45, 8.6);
  worldRoot.add(pantryCounter);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(-7.7, 0, 8.0),
      new THREE.Vector3(-4.3, 2.0, 9.5)
    )
  );

  // Es Kopi Susu Gula Aren Mug on Pantry Counter
  const coffeeMug = new THREE.Group();
  coffeeMug.position.set(-5.4, 0.92, 8.45);

  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.07, 0.22, 12),
    new THREE.MeshStandardMaterial({
      color: 0xd9a066,
      roughness: 0.3,
    })
  );
  cupBody.position.y = 0.11;
  coffeeMug.add(cupBody);

  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0x10b981 })
  );
  straw.position.set(0.02, 0.16, 0);
  straw.rotation.z = -0.15;
  coffeeMug.add(straw);

  worldRoot.add(coffeeMug);
  props['coffeeMug'] = coffeeMug;

  // Retro Office Radio Tape on Pantry Counter (X = -6.75, Y = 0.90, Z = 8.45, facing North)
  const officeRadio = new THREE.Group();
  officeRadio.position.set(-6.75, 0.9, 8.45);
  officeRadio.rotation.y = Math.PI;

  const radioBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e242d,
    roughness: 0.45,
    metalness: 0.35,
  });
  const radioTrimMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.75,
  });

  const radioChassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.28, 0.2),
    radioBodyMat
  );
  radioChassis.position.y = 0.14;
  officeRadio.add(radioChassis);

  // Top handle
  const handleLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.08, 0.03),
    radioTrimMat
  );
  handleLeft.position.set(-0.2, 0.31, 0);
  officeRadio.add(handleLeft);
  const handleRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.08, 0.03),
    radioTrimMat
  );
  handleRight.position.set(0.2, 0.31, 0);
  officeRadio.add(handleRight);
  const handleBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.03, 0.04),
    radioTrimMat
  );
  handleBar.position.set(0, 0.35, 0);
  officeRadio.add(handleBar);

  // Telescopic chrome antenna
  const radioAntenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.012, 0.56, 8),
    radioTrimMat
  );
  radioAntenna.position.set(-0.24, 0.5, -0.05);
  radioAntenna.rotation.z = 0.28;
  officeRadio.add(radioAntenna);

  const antennaTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 8, 8),
    radioTrimMat
  );
  antennaTip.position.set(-0.32, 0.76, -0.05);
  officeRadio.add(antennaTip);

  // Left & Right speakers
  const speakerConeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
  });
  [-0.2, 0.2].forEach((sx) => {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.02, 16),
      radioTrimMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sx, 0.14, 0.098);
    officeRadio.add(ring);

    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.024, 14),
      speakerConeMat
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.set(sx, 0.14, 0.1);
    officeRadio.add(cone);
  });

  // Center LED Frequency Display & Cassette Deck
  const radioScreenMat = new THREE.MeshStandardMaterial({
    map: textures['radioDisplayTex'],
    emissive: 0xffffff,
    emissiveMap: textures['radioDisplayTex'],
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  const radioScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.115),
    radioScreenMat
  );
  radioScreen.position.set(0, 0.2, 0.104);
  officeRadio.add(radioScreen);

  const cassetteDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.09, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
  );
  cassetteDoor.position.set(0, 0.08, 0.102);
  officeRadio.add(cassetteDoor);

  // Glowing power/tuning indicator LED
  const radioIndicatorMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  const radioIndicatorLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.015, 8, 8),
    radioIndicatorMat
  );
  radioIndicatorLed.position.set(0.1, 0.26, 0.105);
  officeRadio.add(radioIndicatorLed);

  // Floating glowing musical notes above radio when playing
  const radioNotesGroup = new THREE.Group();
  radioNotesGroup.position.set(0, 0.44, 0.02);
  const radioNoteMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  [-0.12, 0.04, 0.18].forEach((nx, idx) => {
    const note = new THREE.Group();
    note.position.set(nx, idx * 0.06, 0);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      radioNoteMat
    );
    note.add(head);
    const stem = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.065, 0.01),
      radioNoteMat
    );
    stem.position.set(0.018, 0.032, 0);
    note.add(stem);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.014, 0.01),
      radioNoteMat
    );
    flag.position.set(0.03, 0.06, 0);
    note.add(flag);
    radioNotesGroup.add(note);
  });
  officeRadio.add(radioNotesGroup);

  worldRoot.add(officeRadio);
  props['officeRadio'] = officeRadio;

  // Water Dispenser & Aqua Gallon (South-West Pantry: X = -3.7, Z = 8.65)
  const waterDispenser = new THREE.Group();
  waterDispenser.position.set(-3.7, 0, 8.65);

  const dispBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 1.05, 0.46),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 })
  );
  dispBody.position.y = 0.525;
  waterDispenser.add(dispBody);

  const tapPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.26, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x1e293b })
  );
  tapPanel.position.set(0, 0.72, -0.23);
  waterDispenser.add(tapPanel);

  worldRoot.add(waterDispenser);
  props['waterDispenser'] = waterDispenser;

  const waterGallon = new THREE.Group();
  waterGallon.position.set(-3.7, 1.06, 8.65);
  const gallonMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
    roughness: 0.2,
  });
  const gallonCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.46, 14),
    gallonMat
  );
  gallonCylinder.position.y = 0.23;
  waterGallon.add(gallonCylinder);
  worldRoot.add(waterGallon);
  props['waterGallon'] = waterGallon;

  // Spare Water Gallons & Indomie Cardboard Stack near Pantry ('extraGallons': X = -2.55, Z = 8.65)
  const extraGallons = new THREE.Group();
  extraGallons.position.set(-2.55, 0, 8.65);

  const spareCapMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
  const spareGallonOffsets = [
    { x: -0.25, y: 0, z: 0.12 },
    { x: 0.25, y: 0, z: 0.12 },
    { x: 0.0, y: 0.46, z: 0.12 },
  ];
  spareGallonOffsets.forEach((off) => {
    const gBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.44, 12),
      gallonMat.clone()
    );
    gBody.position.set(off.x, off.y + 0.22, off.z);
    extraGallons.add(gBody);

    const gCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.06, 0.07, 10),
      spareCapMat
    );
    gCap.position.set(off.x, off.y + 0.47, off.z);
    extraGallons.add(gCap);
  });

  // Kardus Indomie Goreng stacked beside the spare gallons
  const indomieTex = createIndomieBoxTexture();
  const indomieBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.34, 0.4),
    new THREE.MeshStandardMaterial({ map: indomieTex, roughness: 0.85 })
  );
  indomieBox.position.set(0.02, 0.17, -0.36);
  indomieBox.rotation.y = 0.08;
  extraGallons.add(indomieBox);

  worldRoot.add(extraGallons);
  props['extraGallons'] = extraGallons;
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(-3.05, 0, 8.05),
      new THREE.Vector3(-2.05, 1.2, 9.15)
    )
  );

  // Microwave on Pantry Counter (X = -4.78, Y = 0.9, Z = 8.58, facing North)
  const pantryMicrowave = new THREE.Group();
  pantryMicrowave.position.set(-4.78, 0.9, 8.58);
  pantryMicrowave.rotation.y = Math.PI;

  const mwBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.34, 0.38),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.35 })
  );
  mwBody.position.y = 0.17;
  pantryMicrowave.add(mwBody);

  const mwWindow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.22),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    })
  );
  mwWindow.position.set(-0.08, 0.18, 0.193);
  pantryMicrowave.add(mwWindow);

  const mwHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.18, 0.025),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 })
  );
  mwHandle.position.set(0.05, 0.18, 0.205);
  pantryMicrowave.add(mwHandle);

  const mwPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.28, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  mwPanel.position.set(0.19, 0.17, 0.19);
  pantryMicrowave.add(mwPanel);

  const mwTimerLed = new THREE.Mesh(
    new THREE.PlaneGeometry(0.09, 0.045),
    new THREE.MeshBasicMaterial({ color: 0x4ade80 })
  );
  mwTimerLed.position.set(0.19, 0.24, 0.198);
  pantryMicrowave.add(mwTimerLed);

  worldRoot.add(pantryMicrowave);
  props['pantryMicrowave'] = pantryMicrowave;

  // Pantry Rules Poster on South Wall ("CUCI GELAS SENDIRI, ANDA BUKAN ANAK RAJA")
  const pantryPoster = new THREE.Group();
  pantryPoster.position.set(-5.95, 1.98, 9.42);
  pantryPoster.rotation.y = Math.PI;

  const posterBacking = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 1.02, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.55 })
  );
  pantryPoster.add(posterBacking);

  const posterFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 0.94),
    new THREE.MeshStandardMaterial({
      map: textures['pantryPosterTex'],
      roughness: 0.35,
    })
  );
  posterFace.position.z = 0.022;
  pantryPoster.add(posterFace);

  worldRoot.add(pantryPoster);
  props['pantryPoster'] = pantryPoster;

  // NPC Kucing Kantor "Mpus Oren (Penunggu Pantry)" sitting on Indomie box ('officeCat' & 'officeCatHead')
  const officeCat = new THREE.Group();
  officeCat.position.set(-2.53, 0.34, 8.29);
  officeCat.rotation.y = Math.PI * 0.9;

  const catOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.78 });
  const catStripeMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.82 });
  const catCreamMat = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.85 });
  const catNoseMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45 });
  const catEyeIrisMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });
  const catPupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const catWhiskerMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

  // Plump loaf cat torso
  const catBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.32), catOrangeMat);
  catBody.position.set(0, 0.1, -0.02);
  officeCat.add(catBody);

  // Cream chest bib
  const catChest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.07), catCreamMat);
  catChest.position.set(0, 0.1, 0.125);
  officeCat.add(catChest);

  // Orange tabby stripes on back
  [-0.1, -0.01, 0.07].forEach((sz) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.252, 0.055, 0.042), catStripeMat);
    stripe.position.set(0, 0.168, sz);
    officeCat.add(stripe);
  });

  // 4 cute cream paws & haunches
  [-0.075, 0.075].forEach((px) => {
    const frontPaw = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, 0.09), catCreamMat);
    frontPaw.position.set(px, 0.028, 0.155);
    officeCat.add(frontPaw);

    const backHaunch = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.13), catOrangeMat);
    backHaunch.position.set(px * 1.45, 0.05, -0.09);
    officeCat.add(backHaunch);
  });

  // Mini Lanyard "STAFF KEAMANAN" around neck
  const catCollar = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.032, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 })
  );
  catCollar.position.set(0, 0.175, 0.1);
  officeCat.add(catCollar);

  const catLanyardTex = createCatLanyardTexture();
  const catBadgeGroup = new THREE.Group();
  catBadgeGroup.position.set(0, 0.115, 0.178);
  catBadgeGroup.rotation.x = -0.22;

  const catBadgeCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.105, 0.132, 0.014),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  catBadgeGroup.add(catBadgeCard);

  const catBadgeFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.098, 0.124),
    new THREE.MeshBasicMaterial({ map: catLanyardTex })
  );
  catBadgeFront.position.z = 0.008;
  catBadgeGroup.add(catBadgeFront);
  officeCat.add(catBadgeGroup);

  // Cute Cat Head ('officeCatHead')
  const officeCatHead = new THREE.Group();
  officeCatHead.position.set(0, 0.25, 0.13);

  const catSkull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.2), catOrangeMat);
  officeCatHead.add(catSkull);

  // Tabby forehead stripes
  [-0.045, 0, 0.045].forEach((fx) => {
    const fStripe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.025, 0.12), catStripeMat);
    fStripe.position.set(fx, 0.088, 0.02);
    officeCatHead.add(fStripe);
  });

  // Cream muzzle & pink nose
  const catMuzzle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.058, 0.045), catCreamMat);
  catMuzzle.position.set(0, -0.038, 0.1);
  officeCatHead.add(catMuzzle);

  const catNose = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.022), catNoseMat);
  catNose.position.set(0, -0.018, 0.122);
  officeCatHead.add(catNose);

  // Triangular ears with pink inner ear triangles
  [-1, 1].forEach((side) => {
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 4), catOrangeMat);
    earOuter.scale.set(1, 1, 0.5);
    earOuter.position.set(side * 0.072, 0.125, -0.005);
    earOuter.rotation.y = Math.PI / 4;
    earOuter.rotation.z = -side * 0.18;
    officeCatHead.add(earOuter);

    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 4), catNoseMat);
    earInner.scale.set(1, 1, 0.4);
    earInner.position.set(side * 0.072, 0.118, 0.012);
    earInner.rotation.y = Math.PI / 4;
    earInner.rotation.z = -side * 0.18;
    officeCatHead.add(earInner);

    // Expressive eyes + slit pupils + catchlight
    const eyeBg = new THREE.Mesh(new THREE.PlaneGeometry(0.042, 0.038), catEyeIrisMat);
    eyeBg.position.set(side * 0.054, 0.014, 0.102);
    officeCatHead.add(eyeBg);

    const pupil = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.03), catPupilMat);
    pupil.position.set(side * 0.054, 0.014, 0.103);
    officeCatHead.add(pupil);

    const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.009, 0.009), catCreamMat);
    glint.position.set(side * 0.054 + 0.01, 0.023, 0.104);
    officeCatHead.add(glint);

    // Cute whiskers (2 per side)
    [-0.015, -0.038].forEach((wy, wi) => {
      const whisker = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.006, 0.006), catWhiskerMat);
      whisker.position.set(side * 0.11, wy, 0.105);
      whisker.rotation.z = side * (0.08 - wi * 0.2);
      officeCatHead.add(whisker);
    });
  });

  officeCat.add(officeCatHead);
  props['officeCatHead'] = officeCatHead;

  // Gently wagging tail group (animated in updateWorld without interfering with head/body)
  const catTailGroup = new THREE.Group();
  catTailGroup.position.set(0, 0.11, -0.17);

  const tailBase = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.17, 0.048), catOrangeMat);
  tailBase.position.set(0, 0.075, -0.03);
  tailBase.rotation.x = -0.35;
  catTailGroup.add(tailBase);

  const tailStripe = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.045, 0.052), catStripeMat);
  tailStripe.position.set(0, 0.11, -0.045);
  tailStripe.rotation.x = -0.35;
  catTailGroup.add(tailStripe);

  const tailTip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.1, 0.044), catCreamMat);
  tailTip.position.set(0, 0.185, -0.045);
  tailTip.rotation.x = 0.25;
  catTailGroup.add(tailTip);

  officeCat.add(catTailGroup);
  worldRoot.add(officeCat);
  props['officeCat'] = officeCat;

  // Pantry Fridge (X = -8.3, Z = 8.5)
  const pantryFridge = new THREE.Group();
  pantryFridge.position.set(-8.3, 0, 8.5);
  const fridgeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.88, 0.85),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.4,
      roughness: 0.35,
    })
  );
  fridgeMesh.position.y = 0.94;
  pantryFridge.add(fridgeMesh);
  worldRoot.add(pantryFridge);
  props['pantryFridge'] = pantryFridge;

  // Vending Machine "Kantin Kejujuran 24 Jam" (West Corridor near Pantry: X = -8.65, Z = 6.2, facing East +X)
  const vendingMachine = new THREE.Group();
  vendingMachine.position.set(-8.65, 0, 6.2);
  vendingMachine.rotation.y = Math.PI / 2;

  const vmCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.05, 0.82),
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.4,
      metalness: 0.3,
    })
  );
  vmCabinet.position.y = 1.025;
  vendingMachine.add(vmCabinet);

  const vmFrontPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 1.92),
    new THREE.MeshStandardMaterial({
      map: textures['vendingMachineTex'],
      emissive: 0xffffff,
      emissiveMap: textures['vendingMachineTex'],
      emissiveIntensity: 0.65,
      roughness: 0.2,
    })
  );
  vmFrontPanel.position.set(0, 1.04, 0.415);
  vendingMachine.add(vmFrontPanel);

  worldRoot.add(vendingMachine);
  props['vendingMachine'] = vendingMachine;
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(-9.2, 0, 5.55),
      new THREE.Vector3(-8.1, 2.1, 6.85)
    )
  );

  // Office Printer / Photocopier (X = -8.4, Z = 3.8)
  const officePrinter = new THREE.Group();
  officePrinter.position.set(-8.4, 0, 3.8);
  const printerBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.05, 0.75),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
  );
  printerBody.position.y = 0.525;
  officePrinter.add(printerBody);

  const scannerLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.08, 0.76),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
  );
  scannerLid.position.y = 1.08;
  officePrinter.add(scannerLid);

  worldRoot.add(officePrinter);
  props['officePrinter'] = officePrinter;
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(-9.0, 0, 3.3),
      new THREE.Vector3(-7.8, 1.5, 4.3)
    )
  );

  // --------------------------------------------------------------------------
  // 5B. CORNER IT SUPPORT CUBICLE & NPC "MAS DIKA" (X = -7.75, Z = 1.45)
  // --------------------------------------------------------------------------
  const serverRack = new THREE.Group();
  serverRack.position.set(-8.55, 0, 2.55);

  const rackChassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 1.84, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.5 })
  );
  rackChassis.position.y = 0.92;
  serverRack.add(rackChassis);

  // Dark metallic server blade front bays
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.6,
    roughness: 0.35,
  });
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.56), bladeMat);
    blade.position.set(0.355, 0.35 + b * 0.22, 0);
    serverRack.add(blade);
  }

  // Tangled IT patch cables on side/front corner
  [0x2563eb, 0xfacc15, 0xef4444].forEach((cHex, idx) => {
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.72, 6),
      new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.6 })
    );
    cable.position.set(0.37, 0.72, -0.24 + idx * 0.04);
    cable.rotation.x = 0.14 * (idx - 1);
    serverRack.add(cable);
  });

  // Rhythmic blinking server LEDs (4 shared phase materials for crisp 60 FPS performance)
  const serverLedGroups: Array<{
    mat: THREE.MeshBasicMaterial;
    onHex: number;
    offHex: number;
    speed: number;
    phase: number;
  }> = [
    { mat: new THREE.MeshBasicMaterial({ color: 0x22c55e }), onHex: 0x22c55e, offHex: 0x052e16, speed: 4.2, phase: 0.0 },
    { mat: new THREE.MeshBasicMaterial({ color: 0x4ade80 }), onHex: 0x4ade80, offHex: 0x064e3b, speed: 6.5, phase: 1.4 },
    { mat: new THREE.MeshBasicMaterial({ color: 0xf59e0b }), onHex: 0xf59e0b, offHex: 0x451a03, speed: 3.1, phase: 2.3 },
    { mat: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), onHex: 0x38bdf8, offHex: 0x082f49, speed: 5.4, phase: 3.7 },
  ];

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const grp = serverLedGroups[(row + col) % serverLedGroups.length];
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.035), grp.mat);
      led.position.set(0.378, 0.35 + row * 0.22, -0.14 + col * 0.12);
      serverRack.add(led);
    }
  }

  // Warning poster "JANGAN CABUT KABEL INI! - IT" taped onto upper front door
  const serverPosterTex = createServerPosterTexture();
  const serverPosterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.34),
    new THREE.MeshBasicMaterial({ map: serverPosterTex })
  );
  serverPosterMesh.rotation.y = Math.PI / 2;
  serverPosterMesh.position.set(0.366, 1.46, 0);
  serverRack.add(serverPosterMesh);

  worldRoot.add(serverRack);
  props['serverRack'] = serverRack;
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(-9.0, 0, 2.15),
      new THREE.Vector3(-8.1, 1.9, 2.95)
    )
  );

  // Corner IT Desk for Mas Dika
  const itDeskGroup = new THREE.Group();
  itDeskGroup.position.set(-7.95, 0, 1.05);
  const itDeskTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.08, 1.65),
    new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.75 })
  );
  itDeskTop.position.y = 0.76;
  itDeskGroup.add(itDeskTop);

  [-0.72, 0.72].forEach((lz) => {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.76, 0.08),
      baseboardMat
    );
    leg.position.set(0, 0.38, lz);
    itDeskGroup.add(leg);
  });

  // IT Monitor facing East (+X) towards Mas Dika's chair
  const itMonitor = createMonitorMesh(textures['monitorScreenTex']);
  itMonitor.position.set(-0.22, 0.8, -0.15);
  itMonitor.rotation.y = Math.PI / 2;
  itDeskGroup.add(itMonitor);

  // Keyboard in front of monitor
  const itKeyboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.025, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  itKeyboard.position.set(0.08, 0.81, -0.15);
  itDeskGroup.add(itKeyboard);

  // Kaleng minuman (soda / energy drink cans) on Mas Dika's desk
  [
    { x: 0.16, z: 0.32, col: 0xef4444 },
    { x: 0.28, z: 0.44, col: 0xfacc15 },
  ].forEach((can) => {
    const canMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.13, 10),
      new THREE.MeshStandardMaterial({ color: can.col, metalness: 0.6, roughness: 0.3 })
    );
    canMesh.position.set(can.x, 0.865, can.z);
    itDeskGroup.add(canMesh);
  });

  // Kardus Mie Instan beside / under Mas Dika's desk
  const mieBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.28, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 })
  );
  mieBox.position.set(0.15, 0.14, 0.62);
  itDeskGroup.add(mieBox);

  const mieLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  mieLabel.rotation.y = Math.PI / 2;
  mieLabel.position.set(0.365, 0.16, 0.62);
  itDeskGroup.add(mieLabel);

  // Cup Noodle on desk
  const cupMie = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.048, 0.12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })
  );
  cupMie.position.set(-0.18, 0.86, 0.52);
  itDeskGroup.add(cupMie);

  worldRoot.add(itDeskGroup);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(-8.6, 0, 0.15),
      new THREE.Vector3(-7.3, 1.5, 1.95)
    )
  );

  // Mas Dika's office chair
  const dikaChair = createOfficeChairMesh();
  dikaChair.position.set(-7.15, 0, 0.95);
  dikaChair.rotation.y = -Math.PI / 2;
  worldRoot.add(dikaChair);

  // NPC Senior Colleague: "Mas Dika (Senior IT Support)" ('seniorColleague' & 'colleagueHead')
  const seniorColleague = new THREE.Group();
  seniorColleague.position.set(-7.18, 0, 0.95);
  seniorColleague.rotation.y = -Math.PI / 2; // Facing West towards his IT monitor

  const hoodieMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.9,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc68b59,
    roughness: 0.75,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
  });
  const glassesMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.5,
    roughness: 0.3,
  });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd });

  // Seated legs
  [-0.12, 0.12].forEach((lx) => {
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.42), pantsMat);
    thigh.position.set(lx, 0.52, 0.16);
    seniorColleague.add(thigh);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.44, 0.14), pantsMat);
    shin.position.set(lx, 0.25, 0.34);
    seniorColleague.add(shin);
  });

  // Slumped torso in hoodie
  const dikaTorso = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.56, 0.26),
    hoodieMat
  );
  dikaTorso.name = 'dikaHoodieTorso';
  dikaTorso.position.set(0, 0.84, 0.04);
  dikaTorso.rotation.x = 0.16; // Slightly hunched forward typing
  seniorColleague.add(dikaTorso);

  // Lanyard IT Support on chest
  const dikaLanyard = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.24, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x0284c7 })
  );
  dikaLanyard.position.set(0, 0.88, 0.18);
  seniorColleague.add(dikaLanyard);

  // Typing arms
  const dikaLeftArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.12, 0.44),
    hoodieMat
  );
  dikaLeftArm.position.set(-0.24, 0.85, 0.25);
  dikaLeftArm.rotation.x = 0.12;
  seniorColleague.add(dikaLeftArm);

  const dikaRightArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.12, 0.44),
    hoodieMat
  );
  dikaRightArm.position.set(0.24, 0.85, 0.25);
  dikaRightArm.rotation.x = 0.12;
  seniorColleague.add(dikaRightArm);

  // Neck & Head Group ('colleagueHead')
  const colleagueHead = new THREE.Group();
  colleagueHead.position.set(0, 1.24, 0.12);

  const headSkin = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.3, 0.28),
    skinMat
  );
  headSkin.name = 'dikaHeadSkin';
  colleagueHead.add(headSkin);

  // Messy hair & hoodie hood collar
  const headHair = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.12, 0.3),
    hairMat
  );
  headHair.position.y = 0.13;
  colleagueHead.add(headHair);

  const hoodieCollar = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.14, 0.22),
    hoodieMat
  );
  hoodieCollar.position.set(0, -0.1, -0.06);
  colleagueHead.add(hoodieCollar);

  // Glasses (Kacamata IT)
  const glassesFrameL = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.075, 0.03),
    glassesMat
  );
  glassesFrameL.position.set(-0.07, 0.02, 0.145);
  colleagueHead.add(glassesFrameL);

  const glassesFrameR = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.075, 0.03),
    glassesMat
  );
  glassesFrameR.position.set(0.07, 0.02, 0.145);
  colleagueHead.add(glassesFrameR);

  const glassesBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.02, 0.025),
    glassesMat
  );
  glassesBridge.position.set(0, 0.03, 0.145);
  colleagueHead.add(glassesBridge);

  const lensL = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.05), lensMat);
  lensL.position.set(-0.07, 0.02, 0.162);
  colleagueHead.add(lensL);

  const lensR = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.05), lensMat);
  lensR.position.set(0.07, 0.02, 0.162);
  colleagueHead.add(lensR);

  // Tired eyes behind glasses
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const eyeL = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.022), eyeMat);
  eyeL.position.set(-0.07, 0.02, 0.164);
  colleagueHead.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.022), eyeMat);
  eyeR.position.set(0.07, 0.02, 0.164);
  colleagueHead.add(eyeR);

  seniorColleague.add(colleagueHead);
  props['colleagueHead'] = colleagueHead;

  worldRoot.add(seniorColleague);
  props['seniorColleague'] = seniorColleague;
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(-7.6, 0, 0.55),
      new THREE.Vector3(-6.7, 1.5, 1.35)
    )
  );

  // Standing Fan ("Kipas Angin Cosmos Kantor": X = -2.2, Z = 4.6)
  const standingFan = new THREE.Group();
  standingFan.position.set(-2.2, 0, 4.6);

  const fanMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.4,
  });
  const fanAccentMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.4,
  });

  const fanBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.06, 14),
    fanMat
  );
  fanBase.position.y = 0.03;
  standingFan.add(fanBase);

  const fanPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.035, 1.15, 10),
    fanMat
  );
  fanPole.position.y = 0.6;
  standingFan.add(fanPole);

  const fanMotor = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.16, 0.22),
    fanMat
  );
  fanMotor.position.set(0, 1.2, -0.04);
  standingFan.add(fanMotor);

  const fanCage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.08, 16),
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      wireframe: true,
    })
  );
  fanCage.rotation.x = Math.PI / 2;
  fanCage.position.set(0, 1.2, 0.1);
  standingFan.add(fanCage);

  const standingFanBlades = new THREE.Group();
  standingFanBlades.position.set(0, 1.2, 0.1);
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.22, 0.015),
      fanAccentMat
    );
    const angle = (b * Math.PI * 2) / 3;
    blade.position.set(Math.cos(angle) * 0.1, Math.sin(angle) * 0.1, 0);
    blade.rotation.z = angle - Math.PI / 2;
    standingFanBlades.add(blade);
  }
  standingFan.add(standingFanBlades);
  props['standingFanBlades'] = standingFanBlades;

  worldRoot.add(standingFan);
  props['standingFan'] = standingFan;

  // --------------------------------------------------------------------------
  // 6. CENTER AREA: CUBICLES, MONITORS, CHAIRS, PAPER STACKS & PLAYER DESK
  // --------------------------------------------------------------------------
  const deskMat = new THREE.MeshStandardMaterial({
    color: 0x827459,
    roughness: 0.72,
  });
  const partitionMat = new THREE.MeshStandardMaterial({
    color: 0x4a5b53,
    roughness: 0.9,
  });

  // 4 Coworker Cubicles (cubicleGroup0..3, monitor0..3, chair0..3)
  const cubicleCoords = [
    { x: -3.6, z: -2.2 },
    { x: -1.2, z: -2.2 },
    { x: -3.6, z: 1.4 },
    { x: -1.2, z: 1.4 },
  ];

  cubicleCoords.forEach((pos, idx) => {
    const cubGroup = new THREE.Group();
    cubGroup.position.set(pos.x, 0, pos.z);

    // Desk top & legs
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.08, 1.1),
      deskMat
    );
    top.position.y = 0.76;
    cubGroup.add(top);

    const legL = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.76, 1.0),
      baseboardMat
    );
    legL.position.set(-0.84, 0.38, 0);
    cubGroup.add(legL);

    const legR = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.76, 1.0),
      baseboardMat
    );
    legR.position.set(0.84, 0.38, 0);
    cubGroup.add(legR);

    // Partition wall
    const partBack = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, 1.25, 0.08),
      partitionMat
    );
    partBack.position.set(0, 0.625, -0.55);
    cubGroup.add(partBack);

    worldRoot.add(cubGroup);
    props[`cubicleGroup${idx}`] = cubGroup;

    // Monitor on cubicle desk
    const mon = createMonitorMesh(textures['monitorScreenTex']);
    mon.position.set(pos.x, 0.8, pos.z - 0.25);
    worldRoot.add(mon);
    props[`monitor${idx}`] = mon;

    // Office chair in front of cubicle
    const chair = createOfficeChairMesh();
    chair.position.set(pos.x, 0, pos.z + 0.75);
    chair.rotation.y = Math.PI;
    worldRoot.add(chair);
    props[`chair${idx}`] = chair;

    // Collider for cubicle desk
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(pos.x - 1.0, 0, pos.z - 0.65),
        new THREE.Vector3(pos.x + 1.0, 1.5, pos.z + 0.65)
      )
    );
  });

  // Paper stacks on desks
  const paperPositions = [
    new THREE.Vector3(-4.1, 0.8, -2.0),
    new THREE.Vector3(-0.7, 0.8, -2.0),
    new THREE.Vector3(-4.1, 0.8, 1.6),
  ];
  paperPositions.forEach((p, idx) => {
    const stack = createPaperStackMesh();
    stack.position.copy(p);
    worldRoot.add(stack);
    props[`paperStack${idx}`] = stack;
  });

  // PLAYER DESK & LAPTOP (Center-North-East easy to spot right after exiting lift: X = 2.0, Z = -2.2)
  const playerDesk = new THREE.Group();
  playerDesk.position.set(2.0, 0, -2.2);

  const pTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.08, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.7 })
  );
  pTop.position.y = 0.76;
  playerDesk.add(pTop);

  const pFrontPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.72, 0.08),
    partitionMat
  );
  pFrontPanel.position.set(0, 0.38, -0.52);
  playerDesk.add(pFrontPanel);

  // Desk lamp on player's desk so player immediately spots their workstation
  const lampCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.2, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfef08a,
      emissiveIntensity: 0.6,
    })
  );
  lampCone.position.set(-0.65, 1.18, -0.25);
  playerDesk.add(lampCone);

  worldRoot.add(playerDesk);
  props['playerDesk'] = playerDesk;
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(0.95, 0, -2.85),
      new THREE.Vector3(3.05, 1.5, -1.55)
    )
  );

  // Player Laptop on Player Desk
  const playerLaptop = new THREE.Group();
  playerLaptop.position.set(2.0, 0.8, -2.15);

  const laptopBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.025, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
  );
  playerLaptop.add(laptopBase);

  const laptopScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.28, 0.02),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.45,
      roughness: 0.35,
    })
  );
  laptopScreen.position.set(0, 0.14, -0.14);
  laptopScreen.rotation.x = 0.2;

  const laptopScreenDisplay = new THREE.Mesh(
    new THREE.PlaneGeometry(0.39, 0.25),
    new THREE.MeshStandardMaterial({
      map: textures['playerLaptopTex'],
      emissive: 0xffffff,
      emissiveMap: textures['playerLaptopTex'],
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  laptopScreenDisplay.position.set(0, 0, 0.011);
  laptopScreen.add(laptopScreenDisplay);
  playerLaptop.add(laptopScreen);

  worldRoot.add(playerLaptop);
  props['playerLaptop'] = playerLaptop;

  // Subtle Guiding Beacon Ring above Player Laptop so new players immediately spot their workstation
  const laptopBeacon = new THREE.Group();
  laptopBeacon.position.set(2.0, 1.48, -2.15);

  const beaconRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.62,
  });
  const beaconOuterRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.013, 8, 28),
    beaconRingMat
  );
  beaconOuterRing.rotation.x = Math.PI / 2;
  laptopBeacon.add(beaconOuterRing);

  const beaconDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.058, 0),
    beaconRingMat
  );
  beaconDiamond.scale.set(0.85, 1.35, 0.85);
  beaconDiamond.position.y = 0.14;
  laptopBeacon.add(beaconDiamond);

  const beaconBeamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.05, 0.36, 16, 1, true),
    beaconBeamMat
  );
  beaconBeam.position.y = -0.18;
  laptopBeacon.add(beaconBeam);

  worldRoot.add(laptopBeacon);
  props['laptopBeacon'] = laptopBeacon;

  // Office Trash Bin beside Player Desk ('officeTrashBin': X = 3.22, Z = -2.25)
  const officeTrashBin = new THREE.Group();
  officeTrashBin.position.set(3.22, 0, -2.25);

  const binBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.14, 0.42, 12),
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.5,
      roughness: 0.45,
    })
  );
  binBody.position.y = 0.21;
  officeTrashBin.add(binBody);

  const binBagRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.185, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
  );
  binBagRim.position.y = 0.41;
  officeTrashBin.add(binBagRim);

  // Crumpled paper balls inside trash bin
  const crumpledMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 });
  [
    { x: -0.05, y: 0.43, z: 0.03 },
    { x: 0.06, y: 0.44, z: -0.04 },
  ].forEach((cp) => {
    const paperBall = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), crumpledMat);
    paperBall.position.set(cp.x, cp.y, cp.z);
    officeTrashBin.add(paperBall);
  });

  worldRoot.add(officeTrashBin);
  props['officeTrashBin'] = officeTrashBin;

  // Document Trolley / Kereta Berkas Kantor in East Hallway ('documentTrolley': X = 5.3, Z = -5.8)
  const documentTrolley = new THREE.Group();
  documentTrolley.position.set(5.3, 0, -5.8);
  documentTrolley.rotation.y = -0.22;

  const trolleyMetalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.7,
    roughness: 0.3,
  });
  const trolleyShelfMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.6,
  });

  // 4 caster wheels
  [
    { x: -0.34, z: -0.2 },
    { x: 0.34, z: -0.2 },
    { x: -0.34, z: 0.2 },
    { x: 0.34, z: 0.2 },
  ].forEach((wPos) => {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 })
    );
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wPos.x, 0.045, wPos.z);
    documentTrolley.add(wheel);

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.82, 8),
      trolleyMetalMat
    );
    post.position.set(wPos.x, 0.49, wPos.z);
    documentTrolley.add(post);
  });

  // Lower & Upper trolley trays
  [0.2, 0.74].forEach((ty) => {
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.04, 0.48),
      trolleyShelfMat
    );
    tray.position.y = ty;
    documentTrolley.add(tray);
  });

  // Push handle
  const pushHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.03, 0.46),
    trolleyMetalMat
  );
  pushHandle.position.set(0.38, 0.96, 0);
  documentTrolley.add(pushHandle);

  // Stacked colorful HRD document folders on upper & lower trays
  const folderSpecs = [
    { x: -0.16, y: 0.82, z: 0.05, col: 0x2563eb },
    { x: 0.14, y: 0.81, z: -0.04, col: 0xdc2626 },
    { x: -0.05, y: 0.88, z: 0.02, col: 0xeab308 },
    { x: 0.0, y: 0.28, z: 0.0, col: 0x059669 },
  ];
  folderSpecs.forEach((fs) => {
    const folder = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.09, 0.22),
      new THREE.MeshStandardMaterial({ color: fs.col, roughness: 0.75 })
    );
    folder.position.set(fs.x, fs.y, fs.z);
    folder.rotation.y = (fs.x * 1.3) % 0.3;
    documentTrolley.add(folder);
  });

  worldRoot.add(documentTrolley);
  props['documentTrolley'] = documentTrolley;
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(4.8, 0, -6.2),
      new THREE.Vector3(5.8, 1.3, -5.4)
    )
  );

  // --------------------------------------------------------------------------
  // 7. EAST AREA: MEETING ROOM (WHITEBOARD, MEETING TABLE, CHAIRS 4 & 5)
  // --------------------------------------------------------------------------
  // Glass partition divider for meeting area
  const glassPartition = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.7, 5.2),
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
    })
  );
  glassPartition.position.set(4.6, 1.35, 0.5);
  worldRoot.add(glassPartition);

  // Meeting Table (X = 7.0, Z = 0.5)
  const meetingTable = new THREE.Group();
  meetingTable.position.set(7.0, 0, 0.5);

  const mTableTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.09, 3.8),
    new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.5 })
  );
  mTableTop.position.y = 0.76;
  meetingTable.add(mTableTop);

  const mPillar1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.74, 10),
    baseboardMat
  );
  mPillar1.position.set(0, 0.37, -1.2);
  meetingTable.add(mPillar1);

  const mPillar2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.74, 10),
    baseboardMat
  );
  mPillar2.position.set(0, 0.37, 1.2);
  meetingTable.add(mPillar2);

  worldRoot.add(meetingTable);
  props['meetingTable'] = meetingTable;
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(6.1, 0, -1.5),
      new THREE.Vector3(7.9, 1.5, 2.5)
    )
  );

  // Chairs 4 & 5 at Meeting Table
  const chair4 = createOfficeChairMesh();
  chair4.position.set(5.85, 0, -0.4);
  chair4.rotation.y = Math.PI / 2;
  worldRoot.add(chair4);
  props['chair4'] = chair4;

  const chair5 = createOfficeChairMesh();
  chair5.position.set(5.85, 0, 1.4);
  chair5.rotation.y = Math.PI / 2;
  worldRoot.add(chair5);
  props['chair5'] = chair5;

  // Meeting Whiteboard on East Wall (X = 9.42, Z = 0.5)
  const meetingWhiteboard = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.5),
    new THREE.MeshStandardMaterial({
      map: textures['meetingWhiteboardTex'],
      roughness: 0.3,
    })
  );
  meetingWhiteboard.rotation.y = -Math.PI / 2;
  meetingWhiteboard.position.set(9.42, 1.85, 0.5);
  worldRoot.add(meetingWhiteboard);
  props['meetingWhiteboard'] = meetingWhiteboard;

  // Potted Plants
  const pottedPlant0 = createPottedPlantMesh();
  pottedPlant0.position.set(-2.2, 0, -8.8);
  worldRoot.add(pottedPlant0);
  props['pottedPlant0'] = pottedPlant0;

  const pottedPlant1 = createPottedPlantMesh();
  pottedPlant1.position.set(8.6, 0, -4.8);
  worldRoot.add(pottedPlant1);
  props['pottedPlant1'] = pottedPlant1;

  // Glow-in-the-Dark Floor Evacuation Arrows ('emergencyFloorArrows') leading to Lift & Emergency Door
  const emergencyFloorArrows = new THREE.Group();
  emergencyFloorArrows.name = 'emergencyFloorArrows';

  const liftArrowTex = createFloorArrowTexture('LIFT');
  const exitArrowTex = createFloorArrowTexture('DARURAT');

  const emergencyLiftArrowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: liftArrowTex,
    emissive: 0x22c55e,
    emissiveMap: liftArrowTex,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.72,
    roughness: 0.4,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const emergencyExitArrowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: exitArrowTex,
    emissive: 0x22c55e,
    emissiveMap: exitArrowTex,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.72,
    roughness: 0.4,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const arrowSpecs: Array<{
    x: number;
    z: number;
    tx: number;
    tz: number;
    mat: THREE.MeshStandardMaterial;
  }> = [
    // Path to Lift (North: 0, -9.2)
    { x: 0.25, z: -4.3, tx: 0, tz: -9.2, mat: emergencyLiftArrowMat },
    { x: 0.25, z: -5.9, tx: 0, tz: -9.2, mat: emergencyLiftArrowMat },
    { x: 0.25, z: -7.5, tx: 0, tz: -9.2, mat: emergencyLiftArrowMat },
    // Path to Emergency Door (South-East: 6.5, 9.2)
    { x: 1.4, z: 4.1, tx: 6.5, tz: 9.2, mat: emergencyExitArrowMat },
    { x: 3.0, z: 5.4, tx: 6.5, tz: 9.2, mat: emergencyExitArrowMat },
    { x: 4.6, z: 6.7, tx: 6.5, tz: 9.2, mat: emergencyExitArrowMat },
    { x: 6.0, z: 7.9, tx: 6.5, tz: 9.2, mat: emergencyExitArrowMat },
  ];

  const arrowPlaneGeo = new THREE.PlaneGeometry(0.62, 0.84);
  arrowSpecs.forEach((spec) => {
    const holder = new THREE.Group();
    holder.position.set(spec.x, 0.012, spec.z);
    holder.rotation.y = Math.atan2(-(spec.tx - spec.x), -(spec.tz - spec.z));
    const sticker = new THREE.Mesh(arrowPlaneGeo, spec.mat);
    sticker.rotation.x = -Math.PI / 2;
    holder.add(sticker);
    emergencyFloorArrows.add(holder);
  });

  worldRoot.add(emergencyFloorArrows);
  props['emergencyFloorArrows'] = emergencyFloorArrows;

  // Intimidating Final Boss Hologram Silhouettes (hidden until setFinalBossMode(true))
  const finalBossSilhouette = new THREE.Group();
  finalBossSilhouette.name = 'finalBossSilhouette';
  finalBossSilhouette.visible = false;

  const bossHoloBodyMat = new THREE.MeshStandardMaterial({
    color: 0x7e22ce,
    emissive: 0xdc2626,
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.74,
    roughness: 0.25,
  });
  const bossHoloWireMat = new THREE.MeshBasicMaterial({
    color: 0xc084fc,
    wireframe: true,
    transparent: true,
    opacity: 0.32,
  });
  const bossHoloTieMat = new THREE.MeshBasicMaterial({
    color: 0xff1e38,
    transparent: true,
    opacity: 0.92,
  });
  const bossEyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const bossHoloRings: THREE.Mesh[] = [];
  const bossFigures: THREE.Group[] = [];
  const bossBaseScales: number[] = [];
  let bossPassedRounds = 0;
  let bossRoundIndex = 0;
  let bossGlitchPulseRemaining = 0;
  let bossRecoilSpring = 0;

  const createBossHologramFigure = (scaleFactor: number): THREE.Group => {
    const fig = new THREE.Group();
    fig.scale.setScalar(scaleFactor);

    // Pedestal hologram disc
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.68, 0.06, 16),
      bossHoloBodyMat
    );
    baseDisc.position.y = 0.03;
    fig.add(baseDisc);

    // Lower coat / legs silhouette
    const lowerCoat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 0.98, 10),
      bossHoloBodyMat
    );
    lowerCoat.position.y = 0.54;
    fig.add(lowerCoat);

    // Broad suited torso
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.72, 0.34),
      bossHoloBodyMat
    );
    torso.position.y = 1.36;
    fig.add(torso);

    const torsoWire = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.75, 0.38),
      bossHoloWireMat
    );
    torsoWire.position.y = 1.36;
    fig.add(torsoWire);

    // Glowing red corporate tie
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.04), bossHoloTieMat);
    tie.position.set(0, 1.38, 0.18);
    fig.add(tie);

    // Crossed/menacing arms silhouette
    [-0.46, 0.46].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.22), bossHoloBodyMat);
      arm.position.set(ax, 1.34, 0.05);
      arm.rotation.z = ax < 0 ? 0.12 : -0.12;
      fig.add(arm);
    });

    // Head + menacing hair crown + glowing laser eyes
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.32), bossHoloBodyMat);
    head.position.set(0, 1.94, 0);
    fig.add(head);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, 0.34), bossHoloWireMat);
    crown.position.set(0, 2.15, 0);
    fig.add(crown);

    [-0.075, 0.075].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.032, 0.03), bossEyeMat);
      eye.position.set(ex, 1.97, 0.165);
      fig.add(eye);
    });

    // Rotating orbital audit rings
    const ringLow = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.024, 8, 28), bossHoloTieMat);
    ringLow.rotation.x = Math.PI / 2;
    ringLow.position.y = 0.18;
    fig.add(ringLow);
    bossHoloRings.push(ringLow);

    const ringHalo = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.018, 8, 24), bossHoloWireMat);
    ringHalo.position.set(0, 1.95, -0.22);
    fig.add(ringHalo);
    bossHoloRings.push(ringHalo);

    return fig;
  };

  // Main towering Boss Hologram blocking the central corridor in front of Lift / Spawn
  const mainBossHolo = createBossHologramFigure(1.18);
  mainBossHolo.position.set(0, 0, -4.8);
  mainBossHolo.rotation.y = Math.PI;
  finalBossSilhouette.add(mainBossHolo);
  bossFigures.push(mainBossHolo);
  bossBaseScales.push(1.18);

  // Exit Door Sentinels (Lift & Emergency Door)
  const liftBossHolo = createBossHologramFigure(0.95);
  liftBossHolo.position.set(0, 0, -9.02);
  liftBossHolo.rotation.y = 0;
  finalBossSilhouette.add(liftBossHolo);
  bossFigures.push(liftBossHolo);
  bossBaseScales.push(0.95);

  const emergencyBossHolo = createBossHologramFigure(1.0);
  emergencyBossHolo.position.set(6.5, 0, 8.2);
  emergencyBossHolo.rotation.y = Math.PI;
  finalBossSilhouette.add(emergencyBossHolo);
  bossFigures.push(emergencyBossHolo);
  bossBaseScales.push(1.0);

  const applyBossConfrontationVisuals = (dt: number, elapsed: number) => {
    bossGlitchPulseRemaining = Math.max(0, bossGlitchPulseRemaining - dt);
    bossRecoilSpring = Math.max(0, bossRecoilSpring - dt * 1.9);

    const passed = Math.max(0, Math.min(4, bossPassedRounds));
    const unstable = passed >= 3;
    const isGlitching = bossGlitchPulseRemaining > 0;
    const shrinkFactor = Math.max(0.66, 1 - passed * 0.075 - bossRecoilSpring * 0.05);
    const hoverDrop = passed * 0.085 + (unstable ? 0.16 : 0) + bossRecoilSpring * 0.07;
    const leanBack = -(passed * 0.09 + bossRecoilSpring * 0.34 + (unstable ? 0.14 : 0));

    if (isGlitching) {
      const flickerOn = Math.floor(elapsed * 28 + bossGlitchPulseRemaining * 20) % 2 === 0;
      bossHoloWireMat.color.setHex(flickerOn ? 0x38bdf8 : 0xfacc15);
      bossHoloWireMat.opacity = flickerOn ? 0.88 : 0.48;
      bossHoloBodyMat.color.setHex(flickerOn ? 0x1d4ed8 : 0x7e22ce);
      bossHoloBodyMat.emissive.setHex(flickerOn ? 0x38bdf8 : 0xec4899);
      bossHoloBodyMat.emissiveIntensity = flickerOn ? 1.55 : 0.75;
      bossHoloBodyMat.opacity = flickerOn ? 0.42 : 0.68;
      bossEyeMat.color.setHex(flickerOn ? 0xfef08a : 0xff2a2a);
    } else if (unstable) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 16);
      bossHoloWireMat.color.setHex(pulse > 0.55 ? 0xf472b6 : 0x67e8f9);
      bossHoloWireMat.opacity = 0.44 + pulse * 0.24;
      bossHoloBodyMat.color.setHex(0x581c87);
      bossHoloBodyMat.emissive.setHex(pulse > 0.6 ? 0xe11d48 : 0x9333ea);
      bossHoloBodyMat.emissiveIntensity = 0.55 + pulse * 0.45;
      bossHoloBodyMat.opacity = 0.42 + pulse * 0.16;
      bossEyeMat.color.setHex(0xfb7185);
    } else {
      bossHoloWireMat.color.setHex(0xc084fc);
      bossHoloWireMat.opacity = 0.32 + passed * 0.06;
      bossHoloBodyMat.color.setHex(0x7e22ce);
      bossHoloBodyMat.emissive.setHex(0xdc2626);
      bossHoloBodyMat.emissiveIntensity = Math.max(0.55, 0.95 - passed * 0.12);
      bossHoloBodyMat.opacity = Math.max(0.52, 0.74 - passed * 0.06);
      bossEyeMat.color.setHex(0xff2a2a);
    }

    bossFigures.forEach((fig, idx) => {
      const baseScale = bossBaseScales[idx] ?? 1.0;
      const slumpShift = unstable ? Math.sin(elapsed * 9.5 + idx * 1.4) * 0.045 : 0;
      const glitchJitterX = isGlitching ? Math.sin(elapsed * 47 + idx) * 0.04 : 0;
      fig.scale.setScalar(baseScale * shrinkFactor);
      fig.position.y = Math.sin(elapsed * 2.4 + idx) * (unstable ? 0.025 : 0.04) - hoverDrop;
      fig.rotation.x = leanBack + (unstable ? Math.sin(elapsed * 5.2 + idx) * 0.05 : 0);
      fig.rotation.z =
        (unstable ? (idx % 2 === 0 ? 0.12 : -0.11) + slumpShift : 0) + glitchJitterX;
    });
  };

  worldRoot.add(finalBossSilhouette);
  props['finalBossSilhouette'] = finalBossSilhouette;

  // --------------------------------------------------------------------------
  // 7B. v6.0 INTERACTIVE PROPS & UV SECRETS (Phone, Locker, CCTV, UV Layer)
  // --------------------------------------------------------------------------

  // 1. Classic Corded Office Desk Phone on Player Desk ('officePhone': X = 2.72, Y = 0.80, Z = -2.12)
  const officePhone = new THREE.Group();
  officePhone.position.set(2.72, 0.8, -2.12);
  officePhone.rotation.y = -0.32;

  const phoneBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.25,
  });
  const phoneKeyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.4,
  });
  const phoneDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
  });

  // Base chassis & sloped keypad console
  const phoneBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.055, 0.23),
    phoneBodyMat
  );
  phoneBase.position.y = 0.028;
  officePhone.add(phoneBase);

  const phoneSlope = new THREE.Mesh(
    new THREE.BoxGeometry(0.145, 0.032, 0.19),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 })
  );
  phoneSlope.position.set(0.036, 0.062, 0.01);
  phoneSlope.rotation.x = 0.16;
  officePhone.add(phoneSlope);

  // Mini caller-ID LCD strip
  const phoneLcd = new THREE.Mesh(
    new THREE.PlaneGeometry(0.11, 0.032),
    new THREE.MeshBasicMaterial({ color: 0x14532d })
  );
  phoneLcd.position.set(0.036, 0.088, -0.052);
  phoneLcd.rotation.x = -Math.PI / 2 + 0.16;
  officePhone.add(phoneLcd);

  // 3x4 keypad grid + red hangup key
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const keyMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.014, 0.018),
        phoneKeyMat
      );
      keyMesh.position.set(
        0.002 + col * 0.032,
        0.08 - row * 0.003,
        -0.01 + row * 0.025
      );
      keyMesh.rotation.x = 0.16;
      officePhone.add(keyMesh);
    }
  }
  const hangupKey = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.015, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  hangupKey.position.set(0.088, 0.082, -0.048);
  officePhone.add(hangupKey);

  // Cradle rests on left side
  [-0.065, 0.065].forEach((cz) => {
    const rest = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.028, 0.036),
      phoneDarkMat
    );
    rest.position.set(-0.072, 0.068, cz);
    officePhone.add(rest);
  });

  // Coiled cord loops along left side of phone
  for (let c = 0; c < 6; c++) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(0.014, 0.0045, 6, 10),
      phoneDarkMat
    );
    loop.position.set(-0.125, 0.022, -0.07 + c * 0.028);
    loop.rotation.y = Math.PI / 2;
    officePhone.add(loop);
  }

  // Classic handset ('phoneHandset': vibrates/rattles when phone rings)
  const phoneHandset = new THREE.Group();
  phoneHandset.position.set(-0.072, 0.095, 0);

  const handsetHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.028, 0.175),
    phoneDarkMat
  );
  phoneHandset.add(handsetHandle);

  [-0.075, 0.075].forEach((hz) => {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.028, 0.034, 10),
      phoneDarkMat
    );
    cup.position.set(0, -0.015, hz);
    phoneHandset.add(cup);
  });
  officePhone.add(phoneHandset);

  // Red ringing indicator LED on top-right corner of phone
  const phoneRingLedMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
  const phoneRingLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 10, 8),
    phoneRingLedMat
  );
  phoneRingLed.position.set(0.088, 0.092, -0.078);
  officePhone.add(phoneRingLed);

  const phoneRingHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff2a2a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const phoneRingHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.024, 0.048, 16),
    phoneRingHaloMat
  );
  phoneRingHalo.rotation.x = -Math.PI / 2;
  phoneRingHalo.position.set(0.088, 0.09, -0.078);
  officePhone.add(phoneRingHalo);

  worldRoot.add(officePhone);
  props['officePhone'] = officePhone;

  // 2. Employee Steel Locker & Sticky Notes Board ('officeLocker': North-East corridor X = 7.8, Z = -9.05)
  const officeLocker = new THREE.Group();
  officeLocker.position.set(7.8, 0, -9.05);

  const lockerSteelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.55,
    roughness: 0.42,
  });
  const lockerDoorMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.5,
    roughness: 0.38,
  });
  const lockerDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
  });
  const lockerBrassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.75,
    roughness: 0.28,
  });

  // Plinth base & outer steel shell
  const lockerPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.08, 0.52),
    lockerDarkMat
  );
  lockerPlinth.position.y = 0.04;
  officeLocker.add(lockerPlinth);

  const lockerBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 1.86, 0.5),
    lockerSteelMat
  );
  lockerBody.position.set(0, 1.01, -0.02);
  officeLocker.add(lockerBody);

  // Two vertical steel doors with center seam, ventilation louvers & key locks
  [-0.305, 0.305].forEach((dx, dIdx) => {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 1.8, 0.03),
      lockerDoorMat
    );
    door.position.set(dx, 1.01, 0.24);
    officeLocker.add(door);

    // Top & bottom ventilation louver slits
    [1.64, 1.7, 1.76, 0.24, 0.3, 0.36].forEach((vy) => {
      const vent = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.022, 0.012),
        lockerDarkMat
      );
      vent.position.set(dx, vy, 0.256);
      officeLocker.add(vent);
    });

    // Door handle & brass cylinder lock near center seam
    const lockX = dIdx === 0 ? dx + 0.21 : dx - 0.21;
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.14, 0.025),
      lockerDarkMat
    );
    handle.position.set(lockX, 1.02, 0.264);
    officeLocker.add(handle);

    const lockCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10),
      lockerBrassMat
    );
    lockCylinder.rotation.x = Math.PI / 2;
    lockCylinder.position.set(lockX, 1.13, 0.262);
    officeLocker.add(lockCylinder);
  });

  // Colorful Sticky Notes Memo Corkboard mounted on right locker door
  const stickyBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.4, 0.018),
    new THREE.MeshStandardMaterial({
      map: textures['lockerStickyTex'],
      roughness: 0.6,
    })
  );
  stickyBoard.position.set(0.305, 1.38, 0.264);
  officeLocker.add(stickyBoard);

  // Extra colorful 3D sticky notes stuck across left locker door
  const stickyNoteSpecs = [
    { x: -0.38, y: 1.44, rot: 0.08, col: 0xfef08a },
    { x: -0.22, y: 1.4, rot: -0.1, col: 0xf9a8d4 },
    { x: -0.4, y: 1.26, rot: -0.06, col: 0x67e8f9 },
    { x: -0.23, y: 1.24, rot: 0.12, col: 0x86efac },
    { x: -0.31, y: 1.1, rot: -0.04, col: 0xfdba74 },
  ];
  stickyNoteSpecs.forEach((sn) => {
    const note = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.11),
      new THREE.MeshStandardMaterial({ color: sn.col, roughness: 0.75 })
    );
    note.position.set(sn.x, sn.y, 0.258);
    note.rotation.z = sn.rot;
    officeLocker.add(note);
  });

  worldRoot.add(officeLocker);
  props['officeLocker'] = officeLocker;
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(7.1, 0, -9.45),
      new THREE.Vector3(8.5, 2.0, -8.7)
    )
  );

  // 3. Ceiling Dome CCTV Camera ('officeCctv' & 'cctvLed': North-East ceiling near Lift X = 2.6, Y = 3.56, Z = -8.2)
  const officeCctv = new THREE.Group();
  officeCctv.position.set(2.6, 3.56, -8.2);

  const cctvMount = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.21, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
  );
  cctvMount.position.y = -0.03;
  officeCctv.add(cctvMount);

  // Smoked translucent dome housing
  const cctvDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.68,
      roughness: 0.15,
      metalness: 0.6,
    })
  );
  cctvDome.position.y = -0.05;
  officeCctv.add(cctvDome);

  // Rotating gimbal pivot inside/below dome (free to swivel in updateWorld without touching officeCctv root!)
  const cctvBaseYaw = -0.38;
  const cctvSwivelGroup = new THREE.Group();
  cctvSwivelGroup.position.set(0, -0.14, 0);
  cctvSwivelGroup.rotation.y = cctvBaseYaw;

  // Camera lens barrel tilted downward ~43.5 deg toward center corridor
  const cctvTiltAngle = 0.76;
  const cctvBeamLength = 3.4 / Math.cos(cctvTiltAngle);

  const cctvLensGroup = new THREE.Group();
  cctvLensGroup.rotation.x = Math.PI / 2 - cctvTiltAngle;

  const lensBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.082, 0.17, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 })
  );
  lensBody.rotation.x = Math.PI / 2;
  lensBody.position.z = 0.05;
  cctvLensGroup.add(lensBody);

  const lensGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.052, 12),
    new THREE.MeshBasicMaterial({ color: 0x020617 })
  );
  lensGlass.position.z = 0.138;
  cctvLensGroup.add(lensGlass);

  // CCTV status LED ('cctvLed' in props)
  const cctvLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const cctvLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 8, 8),
    cctvLedMat
  );
  cctvLed.position.set(0.052, 0.048, 0.128);
  cctvLensGroup.add(cctvLed);
  props['cctvLed'] = cctvLed;

  cctvSwivelGroup.add(cctvLensGroup);

  // Red Alert Volumetric FOV Scan Cone & Floor Spot (visible ONLY during setCctvAlert(true))
  const cctvBeamPivot = new THREE.Group();
  cctvBeamPivot.rotation.x = -cctvTiltAngle;

  const cctvConeMat = new THREE.MeshBasicMaterial({
    color: 0xff1e2a,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const cctvAlertCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.42, cctvBeamLength, 20, 1, true),
    cctvConeMat
  );
  cctvAlertCone.position.y = -cctvBeamLength / 2;
  cctvAlertCone.visible = false;
  cctvBeamPivot.add(cctvAlertCone);
  cctvSwivelGroup.add(cctvBeamPivot);

  const cctvFloorSpotMat = new THREE.MeshBasicMaterial({
    color: 0xff2a36,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const cctvAlertFloorSpot = new THREE.Mesh(
    new THREE.CircleGeometry(1.36, 22),
    cctvFloorSpotMat
  );
  cctvAlertFloorSpot.rotation.x = -Math.PI / 2;
  cctvAlertFloorSpot.position.set(
    0,
    -3.4,
    cctvBeamLength * Math.sin(cctvTiltAngle)
  );
  cctvAlertFloorSpot.visible = false;
  cctvSwivelGroup.add(cctvAlertFloorSpot);

  const cctvAlertLight = new THREE.PointLight(0xff1e2a, 0, 7.5, 1.5);
  cctvAlertLight.position.set(
    0,
    -2.5,
    cctvBeamLength * Math.sin(cctvTiltAngle) * 0.85
  );
  cctvAlertLight.visible = false;
  cctvSwivelGroup.add(cctvAlertLight);

  officeCctv.add(cctvSwivelGroup);
  worldRoot.add(officeCctv);
  props['officeCctv'] = officeCctv;

  // 4. UV Flashlight Secret Layer ('uvSecretLayer': opacity 0 when off, fluorescent cyan/magenta under UV)
  const uvSecretLayer = new THREE.Group();
  uvSecretLayer.name = 'uvSecretLayer';

  const uvLayerMaterials: Array<{
    mat: THREE.MeshBasicMaterial;
    maxOpacity: number;
  }> = [];

  const registerUvMaterial = (
    mat: THREE.MeshBasicMaterial,
    maxOpacity: number
  ): THREE.MeshBasicMaterial => {
    uvLayerMaterials.push({ mat, maxOpacity });
    return mat;
  };

  const uvFootprintTex = createUvFootprintTexture();
  const uvHandprintTex = createUvHandprintTexture();

  const uvCyanFootMat = registerUvMaterial(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      map: uvFootprintTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    0.88
  );

  const uvMagentaFootMat = registerUvMaterial(
    new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      map: uvFootprintTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    0.86
  );

  const footPlaneGeo = new THREE.PlaneGeometry(0.22, 0.38);

  const addFootprintTrail = (
    waypoints: Array<[number, number]>,
    mat: THREE.MeshBasicMaterial
  ) => {
    for (let i = 0; i < waypoints.length; i++) {
      const [wx, wz] = waypoints[i];
      const next = waypoints[Math.min(i + 1, waypoints.length - 1)];
      const prev = waypoints[Math.max(i - 1, 0)];
      const dx = next[0] - prev[0];
      const dz = next[1] - prev[1];
      const yaw = Math.atan2(dx, dz);

      const sideOffset = i % 2 === 0 ? -0.11 : 0.11;
      const perpX = Math.cos(yaw) * sideOffset;
      const perpZ = -Math.sin(yaw) * sideOffset;

      const stepHolder = new THREE.Group();
      stepHolder.position.set(wx + perpX, 0.016, wz + perpZ);
      stepHolder.rotation.y = yaw;

      const footMesh = new THREE.Mesh(footPlaneGeo, mat);
      footMesh.rotation.x = -Math.PI / 2;
      if (i % 2 === 1) {
        footMesh.scale.x = -1;
      }
      stepHolder.add(footMesh);
      uvSecretLayer.add(stepHolder);
    }
  };

  // Trail 1: Cyan footprints leading toward the Meeting Room (North glass entrance -> Whiteboard)
  addFootprintTrail(
    [
      [-0.35, -4.7],
      [0.85, -3.95],
      [2.25, -3.45],
      [3.75, -3.15],
      [5.05, -2.55],
      [5.85, -1.55],
      [6.45, -0.55],
      [7.85, 0.05],
      [8.65, 0.35],
    ],
    uvCyanFootMat
  );

  // Trail 2: Magenta footprints leading toward the Pantry Counter
  addFootprintTrail(
    [
      [-0.55, 2.25],
      [-1.55, 3.55],
      [-2.65, 4.85],
      [-3.65, 6.05],
      [-4.65, 7.05],
      [-5.35, 7.75],
    ],
    uvMagentaFootMat
  );

  // Hidden UV Wall Writing 1 (South Wall next to Director Painting: "JANGAN PERCAYA PAK BOS")
  const uvWallSouthMat = registerUvMaterial(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: textures['uvWallSouthTex'],
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    0.94
  );
  const uvWallSouthPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.95),
    uvWallSouthMat
  );
  uvWallSouthPlane.position.set(-1.95, 1.85, 9.43);
  uvWallSouthPlane.rotation.y = Math.PI;
  uvSecretLayer.add(uvWallSouthPlane);

  // Hidden UV Wall Writing 2 (East Wall inside Meeting Room: "JANGAN PERCAYA PAK BOS")
  const uvWallEastMat = registerUvMaterial(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: textures['uvWallEastTex'],
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    0.92
  );
  const uvWallEastPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 0.98),
    uvWallEastMat
  );
  uvWallEastPlane.position.set(9.43, 1.78, -2.45);
  uvWallEastPlane.rotation.y = -Math.PI / 2;
  uvSecretLayer.add(uvWallEastPlane);

  // UV Handprint on Meeting Table surface
  const uvHandMat = registerUvMaterial(
    new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      map: uvHandprintTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    0.82
  );
  const uvHandPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.32),
    uvHandMat
  );
  uvHandPlane.rotation.x = -Math.PI / 2;
  uvHandPlane.rotation.z = 0.4;
  uvHandPlane.position.set(7.0, 0.812, 0.25);
  uvSecretLayer.add(uvHandPlane);

  worldRoot.add(uvSecretLayer);
  props['uvSecretLayer'] = uvSecretLayer;

  // --------------------------------------------------------------------------
  // 8. OFFICE LIGHTING SYSTEM
  // --------------------------------------------------------------------------
  const ambient = new THREE.AmbientLight(0xc7d6c9, 0.34);
  scene.add(ambient);
  lights['ambient'] = ambient;

  const ceilingLightCoords = [
    { key: 'mainCeiling0', x: -3.5, z: -3.5 },
    { key: 'mainCeiling1', x: 2.5, z: -3.5 },
    { key: 'mainCeiling2', x: -3.5, z: 3.0 },
    { key: 'mainCeiling3', x: 2.5, z: 3.0 },
  ];

  const ceilingLightColor = 0xd7e8e2;
  const ceilingFixtures: Array<{
    light: THREE.PointLight;
    material: THREE.MeshBasicMaterial;
  }> = [];
  const fixtureBackMat = new THREE.MeshStandardMaterial({
    color: 0x48564c,
    metalness: 0.55,
    roughness: 0.52,
  });
  const fixtureBackGeo = new THREE.BoxGeometry(1.62, 0.075, 0.46);
  const fixtureTubeGeo = new THREE.BoxGeometry(1.38, 0.03, 0.075);

  ceilingLightCoords.forEach((c) => {
    const pl = new THREE.PointLight(ceilingLightColor, 1.45, 13, 1.5);
    pl.position.set(c.x, 3.35, c.z);
    scene.add(pl);
    lights[c.key] = pl;

    // Metal reflector and twin fluorescent tubes. Their glow follows the light,
    // including anomaly colors, failing-ballast flicker, and power cuts.
    const backplate = new THREE.Mesh(fixtureBackGeo, fixtureBackMat);
    backplate.position.set(c.x, 3.55, c.z);
    worldRoot.add(backplate);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: ceilingLightColor,
      toneMapped: false,
    });
    for (const zOffset of [-0.12, 0.12]) {
      const tube = new THREE.Mesh(fixtureTubeGeo, tubeMat);
      tube.position.set(c.x, 3.495, c.z + zOffset);
      worldRoot.add(tube);
    }
    ceilingFixtures.push({ light: pl, material: tubeMat });
  });

  const syncCeilingFixtures = () => {
    for (const fixture of ceilingFixtures) {
      fixture.material.color.copy(fixture.light.color).multiplyScalar(
        fixture.light.visible ? Math.min(1.8, Math.max(0, fixture.light.intensity / 1.25)) : 0
      );
    }
  };
  syncCeilingFixtures();

  const pantryLight = new THREE.PointLight(0xffcc8c, 1.45, 10, 1.5);
  pantryLight.position.set(-5.5, 3.25, 7.8);
  scene.add(pantryLight);
  lights['pantryLight'] = pantryLight;

  const meetingLight = new THREE.PointLight(0xaccfd2, 1.2, 11, 1.5);
  meetingLight.position.set(7.0, 3.25, 0.5);
  scene.add(meetingLight);
  lights['meetingLight'] = meetingLight;

  const elevatorLight = new THREE.PointLight(0xbcdad5, 1.3, 8, 1.5);
  elevatorLight.position.set(0, 3.1, -8.2);
  scene.add(elevatorLight);
  lights['elevatorLight'] = elevatorLight;

  const emergencyLight = new THREE.PointLight(0xff5550, 1.25, 7, 1.5);
  emergencyLight.position.set(6.5, 3.1, 8.3);
  scene.add(emergencyLight);
  lights['emergencyLight'] = emergencyLight;

  // Atmospheric Office Dust Particles ('ambientDust': ~120 soft floating motes)
  const dustCount = 120;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustBasePositions = new Float32Array(dustCount * 3);
  const dustPhases = new Float32Array(dustCount);

  for (let i = 0; i < dustCount; i++) {
    const px = ((i * 73) % 170) / 10 - 8.5;
    const py = 0.35 + ((i * 41) % 290) / 100;
    const pz = ((i * 97) % 170) / 10 - 8.5;
    dustPositions[i * 3] = px;
    dustPositions[i * 3 + 1] = py;
    dustPositions[i * 3 + 2] = pz;
    dustBasePositions[i * 3] = px;
    dustBasePositions[i * 3 + 1] = py;
    dustBasePositions[i * 3 + 2] = pz;
    dustPhases[i] = i * 0.71;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xcbd8c4,
    map: createDustSpriteTexture(),
    size: 0.055,
    transparent: true,
    opacity: 0.3,
    alphaTest: 0.01,
    depthWrite: false,
  });
  const ambientDust = new THREE.Points(dustGeo, dustMat);
  ambientDust.name = 'ambientDust';
  scene.add(ambientDust);
  props['ambientDust'] = ambientDust;

  // --------------------------------------------------------------------------
  // 9. INTERACTABLES REGISTRATION
  // --------------------------------------------------------------------------
  interactables.push(
    {
      id: 'lift_safe',
      label: 'Masuk Lift Turun (Lobi)',
      hint: 'Pilih ini JIKA KANTOR AMAN (Tidak Ada Anomali)',
      position: new THREE.Vector3(0, 1.3, -9.1),
      radius: 2.5,
      onInteract: () => callbacks.onSelectSafeLift(),
    },
    {
      id: 'emergency_exit',
      label: 'Pintu Darurat / Lapor HRD',
      hint: 'Pilih ini JIKA ADA ANOMALI / Kejanggalan di lantai ini!',
      position: new THREE.Vector3(6.5, 1.3, 9.1),
      radius: 2.6,
      onInteract: () => callbacks.onSelectAnomalyExit(),
    },
    {
      id: 'player_laptop',
      label: 'Kerjakan Revisi Laptop',
      hint: 'Selesaikan micro-task revisi dari Pak Bos',
      position: new THREE.Vector3(2.0, 1.0, -2.15),
      radius: 2.3,
      onInteract: () => callbacks.onOpenLaptopTask(),
    },
    {
      id: 'pantry_coffee',
      label: 'Minum Es Kopi Susu Gula Aren',
      hint: 'Pulihkan Kafein & Kewarasan Mental (+35%)',
      position: new THREE.Vector3(-5.4, 1.0, 8.45),
      radius: 2.3,
      onInteract: () => callbacks.onDrinkCoffee(),
    },
    {
      id: 'vending_machine',
      label: 'Vending Machine Kantin 24 Jam',
      hint: 'Ambil Kratingdaeng (Buff Lari) / Tolak Angin (Perisai Stres)',
      position: new THREE.Vector3(-8.1, 1.1, 6.2),
      radius: 2.4,
      onInteract: () => callbacks.onUseVendingMachine?.(),
    },
    {
      id: 'fingerprint_scanner',
      label: 'Absen Fingerprint Lembur',
      hint: 'Scan Jari untuk Klaim Uang Lembur Tunai (+Rp 25.000)',
      position: new THREE.Vector3(-1.65, 1.35, -9.1),
      radius: 2.2,
      onInteract: () => callbacks.onScanFingerprint?.(),
    },
    {
      id: 'inspect_director',
      label: 'Periksa Lukisan Direksi',
      hint: 'Amati foto Pak Direktur dengan saksama',
      position: new THREE.Vector3(0, 1.6, 9.1),
      radius: 2.3,
      onInteract: () =>
        callbacks.onInspectProp?.(
          'directorPainting',
          'Foto Pak Direktur: "Kerja Ikhlas, Bonus Menyusul (Tahun Depan)".'
        ),
    },
    {
      id: 'office_radio',
      label: 'Ganti Saluran Radio Kantor FM',
      hint: 'Putar Lo-Fi, Koplo Pantura, 66.6 Mistis, atau Matikan [R]',
      position: new THREE.Vector3(-6.75, 1.05, 8.2),
      radius: 2.2,
      onInteract: () => callbacks.onSwitchRadio?.(),
    },
    {
      id: 'senior_colleague',
      label: 'Ngobrol dengan Mas Dika (Senior IT)',
      hint: 'Minta bocoran kondisi lantai & gosip lembur malam ini',
      position: new THREE.Vector3(-7.0, 1.15, 0.95),
      radius: 2.6,
      onInteract: () => callbacks.onTalkColleague?.(),
    },
    {
      id: 'inspect_whiteboard',
      label: 'Periksa Papan Tulis Meeting',
      hint: 'Cek catatan target Q4 & status PIC ruang meeting',
      position: new THREE.Vector3(8.85, 1.55, 0.5),
      radius: 2.7,
      onInteract: () => callbacks.onInspectWhiteboard?.(),
    },
    {
      id: 'office_cat',
      label: 'Elus Mpus Oren (Penunggu Pantry)',
      hint: 'Sapa kucing satpam berkalung "STAFF KEAMANAN" (+8% Kewarasan)',
      position: new THREE.Vector3(-2.53, 0.65, 8.15),
      radius: 2.4,
      onInteract: () => callbacks.onPetOfficeCat?.(),
    },
    {
      id: 'office_phone',
      label: 'Angkat Telepon Meja Kantor',
      hint: 'Jawab telepon kantor yang berdering atau cek saluran internal',
      position: new THREE.Vector3(2.72, 0.92, -2.12),
      radius: 1.95,
      onInteract: () => callbacks.onAnswerPhone?.(),
    },
    {
      id: 'office_locker',
      label: 'Buka Loker Besi Karyawan',
      hint: 'Periksa isi loker & baca sticky notes karyawan (1x/lantai)',
      position: new THREE.Vector3(7.8, 1.15, -8.72),
      radius: 2.5,
      onInteract: () => callbacks.onOpenLocker?.(),
    }
  );

  // --------------------------------------------------------------------------
  // 10. SNAPSHOT INITIAL STATE FOR CLEAN FLOOR RESET
  // --------------------------------------------------------------------------
  const coworkers = buildCoworkers(worldRoot, _camera, callbacks, { colliders });
  Object.assign(props, coworkers.props);
  interactables.push(...coworkers.interactables);
  colliders.push(...coworkers.colliders);
  const crisisWorld = buildCrisisWorld(worldRoot, _camera, callbacks);
  Object.assign(props, crisisWorld.props);
  interactables.push(...crisisWorld.interactables);
  colliders.push(...crisisWorld.colliders);
  const annex = buildAnnexWorld(worldRoot, _camera, callbacks, lights);
  Object.assign(props, annex.props);
  interactables.push(...annex.interactables);
  colliders.push(...annex.colliders);
  const officeRooms = buildOfficeRooms(worldRoot, _camera, callbacks, lights);
  Object.assign(props, officeRooms.props);
  interactables.push(...officeRooms.interactables);
  colliders.push(...officeRooms.colliders);
  const roomDoors = buildRoomDoors(worldRoot, _camera, callbacks);
  Object.assign(props, roomDoors.props);
  interactables.push(...roomDoors.interactables);
  colliders.push(...roomDoors.colliders);
  const westGenset = buildWestGensetWorld(worldRoot, _camera, callbacks, lights);
  Object.assign(props, westGenset.props);
  interactables.push(...westGenset.interactables);
  colliders.push(...westGenset.colliders);
  const campus = buildCampusWorld(worldRoot, callbacks, lights);
  Object.assign(props, campus.props);
  interactables.push(...campus.interactables);
  colliders.push(...campus.colliders);
  const episode = buildEpisodeWorld(worldRoot, callbacks, lights, colliders);
  Object.assign(props, episode.props);
  interactables.push(...episode.interactables);
  colliders.push(...episode.colliders);
  const outdoor=buildOutdoorWorld(worldRoot,callbacks,lights,colliders);
  Object.assign(props,outdoor.props);interactables.push(...outdoor.interactables);colliders.push(...outdoor.colliders);
  const atmosphere = createOfficeAtmosphere(worldRoot, lights, props);

  // Only opaque furniture casts the player's High-quality flashlight shadow.
  // Window glass, ceiling, signs, UV layers and decorative glow never occlude it.
  const shadowFurnitureKeys = [
    'playerDesk', 'pantryFridge', 'waterDispenser', 'officePrinter',
    'officeLocker', 'vendingMachine', 'serverRack', 'meetingTable',
    'seniorColleague', 'officeCat', 'hrdStandee',
    'pottedPlant0', 'pottedPlant1',
    ...Array.from({ length: 4 }, (_, i) => `cubicleGroup${i}`),
    ...Array.from({ length: 6 }, (_, i) => `chair${i}`),
  ];
  const shadowFurniture = new Set<THREE.Mesh>();
  for (const key of shadowFurnitureKeys) {
    props[key]?.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (materials.every((mat) =>
        mat instanceof THREE.MeshStandardMaterial && !mat.transparent && mat.opacity === 1
      )) {
        shadowFurniture.add(mesh);
      }
    });
  }

  const savedPropTransforms = new Map<THREE.Object3D, SavedTransform>();
  const savedMaterials = new Map<THREE.Material, SavedMaterialState>();
  const savedLights = new Map<string, SavedLightState>();

  const recordObjectTree = (root: THREE.Object3D) => {
    root.traverse((obj) => {
      savedPropTransforms.set(obj, {
        position: obj.position.clone(),
        rotation: obj.rotation.clone(),
        scale: obj.scale.clone(),
        visible: obj.visible,
      });

      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        mats.forEach((m) => {
          if (!savedMaterials.has(m)) {
            const std = m as THREE.MeshStandardMaterial;
            savedMaterials.set(m, {
              colorHex: std.color ? std.color.getHex() : undefined,
              emissiveHex: std.emissive ? std.emissive.getHex() : undefined,
              emissiveIntensity: std.emissiveIntensity,
              map: std.map ?? null,
              opacity: m.opacity,
              transparent: m.transparent,
            });
          }
        });
      }
    });
  };

  Object.entries(props).forEach(([key, obj]) => {
    if (key !== 'anomalyContainer' && key !== 'ambientDust') {
      recordObjectTree(obj);
    }
  });

  const sharedGeometries = new Set<THREE.BufferGeometry>();
  const sharedMaterials = new Set<THREE.Material>();
  const sharedTextures = new Set<THREE.Texture>();
  const TEXTURE_MAP_KEYS = [
    'map',
    'emissiveMap',
    'alphaMap',
    'bumpMap',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'aoMap',
    'lightMap',
    'specularMap',
    'envMap',
    'gradientMap',
  ] as const;

  const collectMaterialTextures = (mat: THREE.Material) => {
    const record = mat as unknown as Record<string, unknown>;
    for (const key of TEXTURE_MAP_KEYS) {
      const value = record[key];
      if (value && typeof value === 'object' && 'isTexture' in value) {
        sharedTextures.add(value as THREE.Texture);
      }
    }
  };

  for (const val of Object.values(textures as Record<string, unknown>)) {
    if (val && typeof val === 'object' && 'isTexture' in val) {
      sharedTextures.add(val as THREE.Texture);
    }
  }

  const collectSharedResources = (obj: THREE.Object3D) => {
    if (obj === anomalyContainer) return;
    const renderable = obj as unknown as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (renderable.geometry && 'dispose' in renderable.geometry) {
      sharedGeometries.add(renderable.geometry);
    }
    if (renderable.material) {
      const mats = Array.isArray(renderable.material)
        ? renderable.material
        : [renderable.material];
      for (const m of mats) {
        if (!m) continue;
        sharedMaterials.add(m);
        collectMaterialTextures(m);
      }
    }
    for (const child of obj.children) {
      collectSharedResources(child);
    }
  };
  collectSharedResources(scene);

  const disposeAnomalyObjectTree = (root: THREE.Object3D) => {
    const disposed = new Set<object>();
    root.traverse((obj) => {
      const renderable = obj as unknown as {
        geometry?: THREE.BufferGeometry;
        material?: THREE.Material | THREE.Material[];
      };
      if (
        renderable.geometry &&
        typeof renderable.geometry.dispose === 'function' &&
        !sharedGeometries.has(renderable.geometry) &&
        !disposed.has(renderable.geometry)
      ) {
        disposed.add(renderable.geometry);
        renderable.geometry.dispose();
      }
      if (renderable.material) {
        const mats = Array.isArray(renderable.material)
          ? renderable.material
          : [renderable.material];
        for (const m of mats) {
          if (!m || sharedMaterials.has(m) || savedMaterials.has(m)) continue;
          const record = m as unknown as Record<string, unknown>;
          for (const key of TEXTURE_MAP_KEYS) {
            const value = record[key];
            if (
              value &&
              typeof value === 'object' &&
              'isTexture' in value &&
              typeof (value as THREE.Texture).dispose === 'function' &&
              !sharedTextures.has(value as THREE.Texture) &&
              !disposed.has(value as object)
            ) {
              disposed.add(value as object);
              (value as THREE.Texture).dispose();
            }
          }
          if (typeof m.dispose === 'function' && !disposed.has(m)) {
            disposed.add(m);
            m.dispose();
          }
        }
      }
    });
  };

  Object.entries(lights).forEach(([key, light]) => {
    const pt = light as THREE.PointLight;
    savedLights.set(key, {
      colorHex: light.color.getHex(),
      intensity: light.intensity,
      distance: pt.distance,
      position: light.position.clone(),
      visible: light.visible,
    });
  });

  let currentFloor = 13;
  let currentTimeStr = '23:15';
  let currentConfig: CustomConfig = { ...config };
  let currentGraphicsQuality: GraphicsQuality = config.graphicsQuality ?? 'medium';

  // Elevator door animation state
  let doorOpenAmount = 0;
  let targetDoorOpen = 0;
  let isDoorAnimating = false;

  // Subtle fluorescent flicker state for 1 ceiling lamp ('mainCeiling2')
  let wasCeilingFlickering = false;
  let preFlickerIntensity = 1.45;

  // v5.0 Emergency Floor Glow & Final Boss Mode states
  let isEmergencyGlowActive = false;
  let isFinalBossModeActive = false;
  let wasEmergencyGlowing = false;

  // v6.0 UV Mode, Ringing Phone & CCTV Alert states
  let isUvModeActive = false;
  let isPhoneRinging = false;
  let isCctvAlertActive = false;
  let reducedEffects = false;

  const syncUvLayerAppearance = (active: boolean, pulse = 1.0) => {
    for (let i = 0; i < uvLayerMaterials.length; i++) {
      const entry = uvLayerMaterials[i];
      entry.mat.opacity = active ? Math.min(1, entry.maxOpacity * pulse) : 0;
    }
  };

  const syncPhoneRingingVisuals = (ringing: boolean) => {
    if (!ringing) {
      phoneHandset.position.set(-0.072, 0.095, 0);
      phoneHandset.rotation.set(0, 0, 0);
      phoneRingLedMat.color.setHex(0x450a0a);
      phoneRingLed.scale.setScalar(1);
      phoneRingHaloMat.opacity = 0;
    }
  };

  const syncCctvAlertVisuals = (active: boolean) => {
    cctvAlertCone.visible = active;
    cctvAlertFloorSpot.visible = active;
    cctvAlertLight.visible = active;
    if (active) {
      cctvLedMat.color.setHex(0xff1e2a);
      cctvAlertLight.intensity = 2.1;
    } else {
      cctvLedMat.color.setHex(0x22c55e);
      cctvLed.scale.setScalar(1);
      cctvConeMat.opacity = 0.16;
      cctvFloorSpotMat.opacity = 0.28;
      cctvAlertLight.intensity = 0;
    }
  };

  const syncEmergencyArrowsAppearance = (glowing: boolean, pulseIntensity = 1.85) => {
    const mats = [emergencyLiftArrowMat, emergencyExitArrowMat];
    mats.forEach((mat) => {
      if (glowing) {
        mat.emissive.setHex(0x4ade80);
        mat.emissiveIntensity = pulseIntensity;
        mat.opacity = 1.0;
      } else {
        mat.emissive.setHex(0x22c55e);
        mat.emissiveIntensity = 0.22;
        mat.opacity = 0.72;
      }
    });
  };

  const restoreAtmosphereAndLights = () => {
    scene.background = defaultBgColor.clone();
    scene.fog = new THREE.FogExp2(defaultFogColor.getHex(), 0.045);

    Object.entries(lights).forEach(([key, light]) => {
      const saved = savedLights.get(key);
      if (saved) {
        light.color.setHex(saved.colorHex);
        light.intensity = saved.intensity;
        light.position.copy(saved.position);
        light.visible = saved.visible;
        const pt = light as THREE.PointLight;
        if (saved.distance !== undefined && 'distance' in pt) {
          pt.distance = saved.distance;
        }
      }
    });
  };

  const applyGraphicsQualitySettings = (q: GraphicsQuality) => {
    currentGraphicsQuality = q;
    const isLow = q === 'low';
    const isHigh = q === 'high';

    ambientDust.visible = !isLow;
    dustMat.size = isHigh ? 0.065 : 0.055;
    dustMat.opacity = isHigh ? 0.34 : 0.26;
    atmosphere.setQuality(q);
    coworkers.setQuality(q);
    crisisWorld.setQuality(q);
    annex.setQuality(q);
    officeRooms.setQuality(q);
    roomDoors.setQuality(q);
    westGenset.setQuality(q);
    campus.setQuality(q);
    episode.setQuality(q);outdoor.setQuality(q);

    // Quality changes affect rendering cost, preserving any active anomaly,
    // blackout or boss lighting and the same readable clues on every preset.
    ceilingLightCoords.forEach((c) => {
      const pl = lights[c.key] as THREE.PointLight | undefined;
      if (!pl) return;
      pl.castShadow = false;
    });

    shadowFurniture.forEach((mesh) => {
      mesh.castShadow = isHigh;
      mesh.receiveShadow = isHigh;
    });
    floorMesh.receiveShadow = isHigh;
    northWall.traverse((object) => { object.receiveShadow = isHigh; });
    southWall.receiveShadow = isHigh;
    westWall.traverse(object=>{object.receiveShadow=isHigh;});
    eastWall.traverse((object) => { object.receiveShadow = isHigh; });
    syncCeilingFixtures();
  };

  applyGraphicsQualitySettings(currentGraphicsQuality);

  const syncRadioVisuals = (stationIndex: number) => {
    const idx = ((stationIndex % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    const isOff = idx === 0;
    const colHex =
      idx === 3 ? 0xef4444 : idx === 2 ? 0xfacc15 : isOff ? 0x334155 : 0x4ade80;
    radioIndicatorMat.color.setHex(colHex);
    radioNoteMat.color.setHex(colHex);
    radioNotesGroup.visible = !isOff;
  };

  syncRadioVisuals(currentRadioStation);

  const resetOfficeWorld = () => {
    // 1. Clear all dynamic meshes inside anomalyContainer and dispose non-shared GPU resources
    while (anomalyContainer.children.length > 0) {
      const child = anomalyContainer.children[0];
      anomalyContainer.remove(child);
      disposeAnomalyObjectTree(child);
    }
    anomalyContainer.position.set(0, 0, 0);
    anomalyContainer.rotation.set(0, 0, 0);
    anomalyContainer.scale.set(1, 1, 1);
    anomalyContainer.visible = true;

    // 2. Restore scene atmosphere & lights
    restoreAtmosphereAndLights();

    // 3. Restore all prop transforms
    savedPropTransforms.forEach((saved, obj) => {
      obj.position.copy(saved.position);
      obj.rotation.copy(saved.rotation);
      obj.scale.copy(saved.scale);
      obj.visible = saved.visible;
    });

    // 4. Restore all materials
    savedMaterials.forEach((saved, mat) => {
      const std = mat as THREE.MeshStandardMaterial;
      if (saved.colorHex !== undefined && std.color) {
        std.color.setHex(saved.colorHex);
      }
      if (saved.emissiveHex !== undefined && std.emissive) {
        std.emissive.setHex(saved.emissiveHex);
      }
      if (saved.emissiveIntensity !== undefined) {
        std.emissiveIntensity = saved.emissiveIntensity;
      }
      if ('map' in std) {
        std.map = saved.map ?? null;
      }
      mat.opacity = saved.opacity;
      mat.transparent = saved.transparent;
      mat.needsUpdate = true;
    });

    // 5. Reset door, flicker, boss mode, emergency glow, v6.0 UV/phone/CCTV & graphics quality states cleanly
    doorOpenAmount = 0;
    targetDoorOpen = 0;
    isDoorAnimating = false;
    wasCeilingFlickering = false;
    isEmergencyGlowActive = false;
    isFinalBossModeActive = false;
    wasEmergencyGlowing = false;
    isUvModeActive = false;
    isPhoneRinging = false;
    isCctvAlertActive = false;
    finalBossSilhouette.visible = false;
    bossPassedRounds = 0;
    bossRoundIndex = 0;
    bossGlitchPulseRemaining = 0;
    bossRecoilSpring = 0;
    applyBossConfrontationVisuals(0, 0);
    laptopBeacon.visible = true;
    cctvSwivelGroup.rotation.y = cctvBaseYaw;
    syncEmergencyArrowsAppearance(false);
    syncUvLayerAppearance(false);
    syncPhoneRingingVisuals(false);
    syncCctvAlertVisuals(false);
    applyGraphicsQualitySettings(currentGraphicsQuality);
    coworkers.reset();
    crisisWorld.reset();
    annex.reset();
    officeRooms.reset();
    roomDoors.reset();
    westGenset.reset();
    campus.reset();
    episode.reset();outdoor.reset();

    // 6. Redraw all dynamic textures to normal state & sync radio visuals
    drawAllDefaultTextures(currentConfig, currentFloor, currentTimeStr);
    syncRadioVisuals(currentRadioStation);
  };

  const updateFloorDisplay = (floor: number, timeStr: string) => {
    currentFloor = floor;
    currentTimeStr = timeStr;
    drawFloorLedNormal(textures['floorLedTex'], floor, timeStr);
  };

  const updateConfigTexts = (newConfig: CustomConfig) => {
    currentConfig = { ...newConfig };
    drawDirectorPaintingNormal(textures['directorPaintingTex'], currentConfig);
    drawMotivationBannerNormal(textures['motivationBannerTex'], currentConfig);
    drawWhiteboardNormal(textures['meetingWhiteboardTex'], currentConfig);
    drawBestEmployeeBoardNormal(textures['bestEmployeeTex'], currentConfig);
  };

  const updateRadioDisplay = (stationIndex: number, stationName?: string) => {
    currentRadioStation = stationIndex;
    drawRadioDisplayNormal(textures['radioDisplayTex'], stationIndex, stationName);
    syncRadioVisuals(stationIndex);
  };

  const animateElevatorDoors = (open: boolean) => {
    targetDoorOpen = open ? 1 : 0;
    isDoorAnimating = true;
  };

  const setGraphicsQuality = (q: GraphicsQuality) => {
    applyGraphicsQualitySettings(q);
  };

  const setPlayerLaptopDone = (done: boolean) => {
    drawPlayerLaptopTexture(textures['playerLaptopTex'], done);
    laptopBeacon.visible = !done;
  };

  const setEmergencyGlow = (active: boolean) => {
    isEmergencyGlowActive = active;
    syncEmergencyArrowsAppearance(active || isFinalBossModeActive);
  };

  const setUvMode = (active: boolean) => {
    isUvModeActive = active;
    syncUvLayerAppearance(active, active ? 1.0 : 0);
  };

  const setPhoneRinging = (ringing: boolean) => {
    isPhoneRinging = ringing;
    syncPhoneRingingVisuals(ringing);
  };

  const setCctvAlert = (active: boolean) => {
    isCctvAlertActive = active;
    syncCctvAlertVisuals(active);
  };

  const getAnomalyFocusPoint = (): THREE.Vector3 | null => {
    const camPos = _camera.position;
    let bestPoint: THREE.Vector3 | null = null;
    let bestDistSq = Infinity;

    const considerCandidate = (pt: THREE.Vector3) => {
      const dSq =
        (pt.x - camPos.x) * (pt.x - camPos.x) +
        (pt.z - camPos.z) * (pt.z - camPos.z);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestPoint = pt;
      }
    };

    // 1. Check localized meshes spawned inside anomalyContainer
    if (anomalyContainer.children.length > 0) {
      const box = new THREE.Box3();
      const size = new THREE.Vector3();
      let foundLocalized = false;

      for (let i = 0; i < anomalyContainer.children.length; i++) {
        const child = anomalyContainer.children[i];
        if (!child.visible) continue;
        try {
          box.setFromObject(child);
          if (!box.isEmpty()) {
            box.getSize(size);
            if (size.x < 14 && size.z < 14) {
              foundLocalized = true;
              considerCandidate(box.getCenter(new THREE.Vector3()));
            }
          }
        } catch {
          // Skip non-measurable objects
        }
      }

      if (foundLocalized && bestPoint) {
        return bestPoint;
      }
    }

    // 2. Check standard office props whose root transform or visibility changed from baseline
    const skipKeys = new Set([
      'anomalyContainer',
      'ambientDust',
      'elevatorDoorLeft',
      'elevatorDoorRight',
      'standingFanBlades',
      'laptopBeacon',
      'uvSecretLayer',
      'cctvLed',
      'finalBossSilhouette',
      'crew_sari',
      'crew_raka',
      'crew_bayu',
      'crisis_archive',
      'crisis_backup',
      'crisis_marker',
      'annex_architecture',
      'annex_files',
      'annex_vault_gate',
      ...Object.keys(officeRooms.props),
      ...Object.keys(roomDoors.props),
      ...Object.keys(westGenset.props),
      ...Object.keys(campus.props),
      ...Object.keys(episode.props),...Object.keys(outdoor.props),
    ]);

    for (const [key, obj] of Object.entries(props)) {
      if (skipKeys.has(key)) continue;
      const saved = savedPropTransforms.get(obj);
      if (!saved) continue;

      const posChanged = obj.position.distanceToSquared(saved.position) > 0.002;
      const scaleChanged = obj.scale.distanceToSquared(saved.scale) > 0.002;
      const rotChanged =
        Math.abs(obj.rotation.x - saved.rotation.x) > 0.03 ||
        Math.abs(obj.rotation.y - saved.rotation.y) > 0.03 ||
        Math.abs(obj.rotation.z - saved.rotation.z) > 0.03;
      const visChanged = obj.visible !== saved.visible;

      if (posChanged || scaleChanged || rotChanged || visChanged) {
        considerCandidate(obj.getWorldPosition(new THREE.Vector3()));
      }
    }

    return bestPoint;
  };

  const setBossConfrontationStage = (
    passedRounds: number,
    roundIndex: number,
    glitchPulse = 0
  ) => {
    bossPassedRounds = Math.max(0, Math.min(4, Math.floor(passedRounds)));
    bossRoundIndex = Math.max(0, Math.floor(roundIndex));
    if (glitchPulse > 0) {
      bossGlitchPulseRemaining = Math.max(bossGlitchPulseRemaining, glitchPulse);
      bossRecoilSpring = Math.min(1, bossRecoilSpring + 0.72);
    }
    applyBossConfrontationVisuals(0, bossRoundIndex * 0.7);
  };

  const setFinalBossMode = (active: boolean) => {
    isFinalBossModeActive = active;
    finalBossSilhouette.visible = active;
    if (active) {
      bossPassedRounds = 0;
      bossRoundIndex = 0;
      bossGlitchPulseRemaining = 0;
      bossRecoilSpring = 0;
      applyBossConfrontationVisuals(0, 0);
      coworkers.reset();
    }
    crisisWorld.setBossActive(active);
    annex.setBossActive(active);

    if (active) {
      scene.background = new THREE.Color(0x1a041a);
      scene.fog = new THREE.FogExp2(0x220624, 0.048);
      ambient.color.setHex(0x6b1048);
      ambient.intensity = 0.65;
      Object.entries(lights).forEach(([key, light], idx) => {
        if (key === 'ambient') return;
        light.visible = true;
        light.color.setHex(idx % 2 === 0 ? 0xff1e38 : 0xa855f7);
        light.intensity = 1.6;
      });
      syncEmergencyArrowsAppearance(true);
    } else {
      restoreAtmosphereAndLights();
      applyGraphicsQualitySettings(currentGraphicsQuality);
      syncEmergencyArrowsAppearance(isEmergencyGlowActive);
      wasEmergencyGlowing = isEmergencyGlowActive;
    }
  };

  const updateWorld = (dt: number, elapsed: number) => {
    // Smooth elevator door sliding animation when triggered
    if (isDoorAnimating) {
      const diff = targetDoorOpen - doorOpenAmount;
      if (Math.abs(diff) < 0.004) {
        doorOpenAmount = targetDoorOpen;
        isDoorAnimating = false;
      } else {
        doorOpenAmount += diff * Math.min(1, dt * 6.5);
      }
      elevatorDoorLeft.position.x = -0.47 - doorOpenAmount * 0.82;
      elevatorDoorRight.position.x = 0.47 + doorOpenAmount * 0.82;
    }

    // Gentle normal rotation of standing fan blades
    if (props['standingFanBlades']) {
      props['standingFanBlades'].rotation.z += dt * 4.5;
    }

    // Mpus Oren gentle tail swish (leaves officeCat & officeCatHead free for anomalies)
    if (officeCat.visible) {
      catTailGroup.rotation.y = Math.sin(elapsed * 2.5) * 0.34;
      catTailGroup.rotation.x = 0.14 + Math.sin(elapsed * 1.7) * 0.1;
    }

    // Rhythmic blinking IT server rack LEDs
    if (serverRack.visible) {
      for (let i = 0; i < serverLedGroups.length; i++) {
        const grp = serverLedGroups[i];
        const isOn = Math.sin(elapsed * grp.speed + grp.phase) > -0.15;
        grp.mat.color.setHex(isOn ? grp.onHex : grp.offHex);
      }
    }

    // Subtle floating guidance beacon above work laptop
    if (laptopBeacon.visible) {
      laptopBeacon.position.y = 1.48 + Math.sin(elapsed * 2.8) * 0.04;
      beaconDiamond.rotation.y += dt * 1.6;
      beaconRingMat.opacity = 0.45 + 0.25 * Math.sin(elapsed * 3.4);
    }

    // Glow-in-the-Dark emergency floor arrows during Blackout, Emergency Glow, or Final Boss Mode
    const isAutoBlackout =
      ambient.intensity < 0.12 &&
      ((lights['mainCeiling0'] as THREE.PointLight | undefined)?.intensity ?? 1) < 0.05;
    const shouldGlow =
      isEmergencyGlowActive || isFinalBossModeActive || isAutoBlackout;
    if (shouldGlow) {
      wasEmergencyGlowing = true;
      const glowPulse = 1.65 + 0.55 * Math.sin(elapsed * 5.2);
      syncEmergencyArrowsAppearance(true, glowPulse);
    } else if (wasEmergencyGlowing) {
      wasEmergencyGlowing = false;
      syncEmergencyArrowsAppearance(false);
    }

    // Dramatic red-purple pulsing lighting & holographic rings during Final Boss Mode
    if (isFinalBossModeActive) {
      const pulseA = reducedEffects ? .5 : 0.5 + 0.5 * Math.sin(elapsed * 4.4);
      const pulseB = reducedEffects ? .5 : 0.5 + 0.5 * Math.cos(elapsed * 4.4);
      ambient.color.setRGB(0.32 + 0.26 * pulseA, 0.04, 0.28 + 0.34 * pulseB);
      ambient.intensity = 0.52 + 0.22 * pulseA;

      const bossLightKeys = [
        'mainCeiling0',
        'mainCeiling1',
        'mainCeiling2',
        'mainCeiling3',
        'pantryLight',
        'meetingLight',
        'elevatorLight',
        'emergencyLight',
      ];
      bossLightKeys.forEach((lk, idx) => {
        const pl = lights[lk] as THREE.PointLight | undefined;
        if (!pl) return;
        const w = reducedEffects ? .5 : 0.5 + 0.5 * Math.sin(elapsed * 4.8 + idx * 1.2);
        pl.color.setRGB(0.95 * w + 0.42 * (1 - w), 0.06, 0.18 * w + 0.92 * (1 - w));
        pl.intensity = reducedEffects ? 1.25 : 1.25 + 0.85 * Math.sin(elapsed * 5.5 + idx * 0.9);
      });

      bossHoloRings.forEach((ring, idx) => {
        const ringSpeed = bossPassedRounds >= 3 ? 0.65 : 1.0;
        ring.rotation.z += dt * (idx % 2 === 0 ? 1.8 : -2.2) * ringSpeed;
      });
      applyBossConfrontationVisuals(dt, elapsed);
    }

    // Floating office dust particles (hidden on 'low' graphics quality)
    if (ambientDust.visible) {
      const posAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < dustCount; i++) {
        const ph = dustPhases[i];
        const i3 = i * 3;
        arr[i3] = dustBasePositions[i3] + Math.sin(elapsed * 0.35 + ph) * 0.22;
        arr[i3 + 1] = dustBasePositions[i3 + 1] + Math.sin(elapsed * 0.5 + ph * 1.3) * 0.14;
        arr[i3 + 2] = dustBasePositions[i3 + 2] + Math.cos(elapsed * 0.3 + ph * 0.9) * 0.22;
      }
      posAttr.needsUpdate = true;
    }

    // Subtle occasional fluorescent flicker on 1 ceiling lamp ('mainCeiling2')
    const flickerLight = lights['mainCeiling2'] as THREE.PointLight | undefined;
    if (flickerLight && !isFinalBossModeActive) {
      const cycle = elapsed % 8.5;
      const inFlickerWindow = !reducedEffects && cycle > 8.15;
      if (
        inFlickerWindow &&
        flickerLight.visible &&
        flickerLight.color.getHex() === ceilingLightColor &&
        flickerLight.intensity > 0.4
      ) {
        if (!wasCeilingFlickering) {
          preFlickerIntensity = flickerLight.intensity;
          wasCeilingFlickering = true;
        }
        flickerLight.intensity =
          preFlickerIntensity * (0.68 + 0.32 * Math.sin(elapsed * 62));
      } else if (wasCeilingFlickering) {
        if (flickerLight.visible && flickerLight.color.getHex() === ceilingLightColor) {
          flickerLight.intensity = preFlickerIntensity;
        }
        wasCeilingFlickering = false;
      }
    }

    // Blinking SCBD skyscraper beacons & shimmering Jakarta night lights
    windowBeacons.forEach((beacon, idx) => {
      const phase = Math.sin(elapsed * 3.1 + idx * 1.15);
      beacon.visible = phase > -0.15;
    });
    windowTwinkles.forEach((twinkle, idx) => {
      const mat = twinkle.material as THREE.MeshBasicMaterial;
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 1.7 + idx * 2.1);
      mat.color.setRGB(pulse, pulse * 0.95, 0.85);
    });

    // Floating radio musical notes animation when radio is turned on
    if (radioNotesGroup.visible) {
      radioNotesGroup.children.forEach((note, idx) => {
        note.position.y = idx * 0.06 + Math.sin(elapsed * 3.4 + idx * 1.4) * 0.035;
        note.rotation.y = Math.sin(elapsed * 2.0 + idx) * 0.25;
      });
    }

    // Subtle idle typing motion on Mas Dika's arms (leaves colleagueHead free for anomalies)
    if (seniorColleague.visible) {
      dikaLeftArm.position.y = 0.85 + Math.sin(elapsed * 7.5) * 0.012;
      dikaRightArm.position.y = 0.85 + Math.cos(elapsed * 8.2) * 0.012;
    }

    // v6.0 Ceiling CCTV pan & red alert sweep beam
    if (officeCctv.visible) {
      const panSpeed = isCctvAlertActive ? 1.45 : 0.55;
      const panAmp = isCctvAlertActive ? 0.72 : 0.56;
      cctvSwivelGroup.rotation.y = cctvBaseYaw + Math.sin(elapsed * panSpeed) * panAmp;

      if (isCctvAlertActive) {
        const alertPulse = reducedEffects ? .5 : 0.5 + 0.5 * Math.sin(elapsed * 14);
        cctvLedMat.color.setRGB(1.0, 0.08 + 0.14 * alertPulse, 0.08);
        cctvLed.scale.setScalar(1.05 + 0.35 * alertPulse);
        cctvConeMat.opacity = 0.12 + 0.12 * alertPulse;
        cctvFloorSpotMat.opacity = 0.2 + 0.18 * alertPulse;
        cctvAlertLight.intensity = 1.6 + 1.1 * alertPulse;
      } else {
        const isDefaultGreen =
          cctvLedMat.color.getHex() === 0x22c55e ||
          cctvLedMat.color.getHex() === 0x166534;
        if (isDefaultGreen) {
          cctvLedMat.color.setHex(
            Math.sin(elapsed * 2.4) > -0.25 ? 0x22c55e : 0x166534
          );
        }
      }
    }

    // v6.0 Ringing desk phone LED & handset vibration
    if (isPhoneRinging && officePhone.visible) {
      const ringBurst = reducedEffects || elapsed % 1.4 < 0.75;
      if (ringBurst) {
        const blink = reducedEffects || Math.sin(elapsed * 26) > 0;
        phoneRingLedMat.color.setHex(blink ? 0xff1e1e : 0x991b1b);
        phoneRingLed.scale.setScalar(blink ? 1.32 : 1.0);
        phoneRingHaloMat.opacity = blink ? 0.65 : 0.15;
        phoneHandset.position.y = 0.095 + Math.abs(Math.sin(elapsed * 44)) * 0.009;
        phoneHandset.rotation.z = Math.sin(elapsed * 52) * 0.075;
      } else {
        phoneRingLedMat.color.setHex(0xdc2626);
        phoneRingLed.scale.setScalar(1.08);
        phoneRingHaloMat.opacity = 0.12;
        phoneHandset.position.y = 0.095;
        phoneHandset.rotation.z = 0;
      }
    }

    // v6.0 Subtle blacklight shimmer on UV secret layer when UV mode is active
    if (isUvModeActive) {
      const uvPulse = 0.9 + 0.1 * Math.sin(elapsed * 3.5);
      syncUvLayerAppearance(true, uvPulse);
    }

    syncCeilingFixtures();
    atmosphere.update(dt, elapsed);
    coworkers.update(dt, elapsed);
    crisisWorld.update(dt, elapsed);
    annex.update(dt, elapsed);
    officeRooms.update(dt, elapsed);
    roomDoors.update(dt, elapsed);
    westGenset.update(dt, elapsed);
    campus.update(dt, elapsed);
    episode.update(dt, elapsed);outdoor.update(dt,elapsed);
  };

  // Spawn player near the Elevator facing South into the office room
  const spawnPoint = new THREE.Vector3(0, 1.65, -7.5);
  const spawnRotationY = Math.PI;

  return {
    props,
    lights,
    textures,
    interactables,
    colliders,
    roomBounds: OFFICE_BOUNDS,
    spawnPoint,
    spawnRotationY,
    updateFloorDisplay,
    updateConfigTexts,
    updateRadioDisplay,
    animateElevatorDoors,
    setGraphicsQuality,
    setReducedEffects: (value: boolean) => { reducedEffects=value; atmosphere.setReducedEffects(value); },
    setPlayerLaptopDone,
    setEmergencyGlow,
    setFinalBossMode,
    setBossConfrontationStage,
    setUvMode,
    setPhoneRinging,
    setCctvAlert,
    setCrewState: coworkers.setState,
    setCrewRoutineContext: coworkers.setRoutineContext,
    getCrewPosition: coworkers.getCrewPosition,
    getCrewRoutines: coworkers.getRoutineSnapshots,
    getCrewDoorHolds: coworkers.getDoorHolds,
    captureCrewRoutines: coworkers.captureState,
    restoreCrewRoutines: coworkers.restoreState,
    setCrisisState: crisisWorld.setState,
    setInvestigationState: annex.setState,
    toggleRoomDoor: roomDoors.toggle,
    getRoomDoorStates: roomDoors.getStates,
    restoreRoomDoorStates: roomDoors.restoreStates,
    setCampusPatrol: campus.setPatrol,
    setEpisodeState: episode.setState,
    setOutdoorState: outdoor.setState,
    getCurrentRoom: () => getRoomAt(_camera.position.x, _camera.position.z),
    getAnomalyFocusPoint,
    resetOfficeWorld,
    updateWorld,
  };
}

export function resetOfficeWorld(world: OfficeWorldInstance): void {
  world.resetOfficeWorld();
}
