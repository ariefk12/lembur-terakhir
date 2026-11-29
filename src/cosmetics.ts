/**
 * Retention & Cosmetic Meta-Progression:
 * - Flashlight beam/tint skins (soft walletRp sinks + Android Skin Pack IAP unlock)
 * - Daily Shift Nasional streak tracker (D1/D7/D30 return habit)
 */
import { gameStorage } from './game-storage';
import { getTodayWibDateStr } from './types';

export type FlashlightSkinId = 'halogen' | 'cyber_teal' | 'satpam_amber' | 'blood_moon';

export interface FlashlightSkinDef {
  id: FlashlightSkinId;
  name: string;
  nameEn: string;
  colorHex: number;
  cssColor: string;
  priceRp: number;
  desc: string;
}

export const FLASHLIGHT_SKINS: readonly FlashlightSkinDef[] = [
  {
    id: 'halogen',
    name: 'Halogen Kantor (Standar)',
    nameEn: 'Office Halogen (Default)',
    colorHex: 0xfff5e0,
    cssColor: '#fff5e0',
    priceRp: 0,
    desc: 'Senter standar inventaris gedung.',
  },
  {
    id: 'satpam_amber',
    name: 'Senter Satpam Malam',
    nameEn: 'Night Guard Amber',
    colorHex: 0xffc966,
    cssColor: '#ffc966',
    priceRp: 150000,
    desc: 'Cahaya hangat kontras tinggi untuk lorong berkabut.',
  },
  {
    id: 'cyber_teal',
    name: 'Lumen SCBD Neo',
    nameEn: 'SCBD Cyber Teal',
    colorHex: 0x7efce8,
    cssColor: '#7efce8',
    priceRp: 240000,
    desc: 'Sorotan dingin neon khas menara perkantoran tengah malam.',
  },
  {
    id: 'blood_moon',
    name: 'Lentera Jam Nol',
    nameEn: 'Zero Hour Crimson',
    colorHex: 0xff8a80,
    cssColor: '#ff8a80',
    priceRp: 350000,
    desc: 'Cahaya merah temaram untuk pemburu anomali garis keras.',
  },
] as const;

export interface RetentionMetaState {
  version: 1;
  ownedSkins: FlashlightSkinId[];
  equippedSkin: FlashlightSkinId;
  dailyStreak: number;
  bestDailyStreak: number;
  lastDailyDate: string | null;
}

const META_KEY = 'lembur_terakhir_retention_meta_v1';

const DEFAULT_META: RetentionMetaState = {
  version: 1,
  ownedSkins: ['halogen'],
  equippedSkin: 'halogen',
  dailyStreak: 0,
  bestDailyStreak: 0,
  lastDailyDate: null,
};

const VALID_SKIN_IDS = new Set<FlashlightSkinId>(FLASHLIGHT_SKINS.map((s) => s.id));

export function loadRetentionMeta(): RetentionMetaState {
  try {
    const raw = gameStorage.getItem(META_KEY);
    if (!raw) return { ...DEFAULT_META, ownedSkins: ['halogen'] };
    const parsed = JSON.parse(raw) as Partial<RetentionMetaState>;
    const owned = Array.isArray(parsed.ownedSkins)
      ? parsed.ownedSkins.filter((id): id is FlashlightSkinId => VALID_SKIN_IDS.has(id as FlashlightSkinId))
      : [];
    if (!owned.includes('halogen')) owned.unshift('halogen');
    const equipped =
      parsed.equippedSkin && owned.includes(parsed.equippedSkin) ? parsed.equippedSkin : 'halogen';
    return {
      version: 1,
      ownedSkins: [...new Set(owned)],
      equippedSkin: equipped,
      dailyStreak: Number.isFinite(parsed.dailyStreak) ? Math.max(0, Math.trunc(parsed.dailyStreak!)) : 0,
      bestDailyStreak: Number.isFinite(parsed.bestDailyStreak) ? Math.max(0, Math.trunc(parsed.bestDailyStreak!)) : 0,
      lastDailyDate: typeof parsed.lastDailyDate === 'string' ? parsed.lastDailyDate : null,
    };
  } catch {
    return { ...DEFAULT_META, ownedSkins: ['halogen'] };
  }
}

export function saveRetentionMeta(meta: RetentionMetaState): void {
  try {
    gameStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // Non-critical cosmetic state must never interrupt gameplay.
  }
}

export function getEquippedSkinDef(): FlashlightSkinDef {
  const meta = loadRetentionMeta();
  return FLASHLIGHT_SKINS.find((s) => s.id === meta.equippedSkin) ?? FLASHLIGHT_SKINS[0];
}

export function equipFlashlightSkin(id: FlashlightSkinId): RetentionMetaState {
  const meta = loadRetentionMeta();
  if (meta.ownedSkins.includes(id)) {
    meta.equippedSkin = id;
    saveRetentionMeta(meta);
  }
  return meta;
}

export function unlockAllCosmeticSkins(): RetentionMetaState {
  const meta = loadRetentionMeta();
  meta.ownedSkins = FLASHLIGHT_SKINS.map((s) => s.id);
  saveRetentionMeta(meta);
  return meta;
}

function daysBetweenYmd(a: string, b: string): number {
  const da = Date.parse(`${a}T00:00:00Z`);
  const db = Date.parse(`${b}T00:00:00Z`);
  if (!Number.isFinite(da) || !Number.isFinite(db)) return 999;
  return Math.round((db - da) / 86_400_000);
}

/**
 * Updates Daily Shift Nasional streak & returns streak bonus Rupiah.
 */
export function recordDailyStreakParticipation(): { meta: RetentionMetaState; streakBonusRp: number; increased: boolean } {
  const today = getTodayWibDateStr();
  const meta = loadRetentionMeta();
  if (meta.lastDailyDate === today) {
    return { meta, streakBonusRp: 0, increased: false };
  }
  const gap = meta.lastDailyDate ? daysBetweenYmd(meta.lastDailyDate, today) : 999;
  meta.dailyStreak = gap === 1 ? meta.dailyStreak + 1 : 1;
  meta.bestDailyStreak = Math.max(meta.bestDailyStreak, meta.dailyStreak);
  meta.lastDailyDate = today;
  saveRetentionMeta(meta);
  const streakBonusRp = Math.min(100_000, meta.dailyStreak * 15_000);
  return { meta, streakBonusRp, increased: true };
}
