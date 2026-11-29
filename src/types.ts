import type {OutdoorState,OutdoorAction} from './outdoor-chapter';
import type { EpisodeState, EpisodeDifficulty, EpisodeCrewId } from './episode';
import * as THREE from 'three';
import type { CrewRoutineContext, CrewRoutineSnapshot, CrewRoutinesState } from './crew-routines';
import type { CrewId, TeamState, TeamStationId } from './crew';
import type { CrisisState, CrisisStationId } from './crisis';
import type { CaseFileId, InvestigationState } from './investigation';
import type { CampusStationId } from './campus';
import type { RoomId, RoomDoorId, RoomDoorStatus } from './rooms';

export type GameMode = 'normal' | 'sprint' | 'endless' | 'daily';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type FlashlightMode = 'off' | 'normal' | 'uv';

export type EndingType =
  | 'resign_elegan'
  | 'budak_abadi'
  | 'whistleblower'
  | 'pulang_bersama'
  | 'tumbal_proyek';

export interface EndingDef {
  id: EndingType;
  title: string;
  subtitle: string;
  icon: string;
  requirement: string;
  epilogue: string;
}

export const ENDINGS_LIST: EndingDef[] = [
  {
    id: 'pulang_bersama',
    title: 'Pulang Bersama',
    subtitle: 'Tidak Ada yang Ditinggal Lembur',
    icon: '🤝',
    requirement: 'Episode Jam Nol: pilih Lindungi Tim dan antar Mira, Anton, Tia sampai helipad; atau selesaikan shift: lengkapi arsip dan Lindungi Tim dengan bantuan tiga rekan; atau kumpulkan empat catatan divisi, tentukan tiga pilihan cerita, pilih Pulang Bersama dengan Bayu, dan evakuasi Mira, Anton, Tia.',
    epilogue: 'Sari mengunci berkas, Raka mematikan monitor, dan Pak Bayu menahan pintu lift. Bukti Jam Nol menjadi perlindungan untuk kalian semua. Untuk pertama kalinya, tidak ada kursi yang masih ditempati saat matahari terbit.',
  },
  {
    id: 'resign_elegan',
    title: 'Resign Elegan',
    subtitle: 'Bebas Merdeka Bermartabat',
    icon: '🥂',
    requirement: 'Episode Jam Nol: kembalikan nama Laras dan siarkan pembebasannya; atau menang shift dengan Kewarasan ≥ 75% & lolos Sidang Pak Bos (≥ 2/3).',
    epilogue:
      'Surat resign diserahkan dengan senyum paling manis di SCBD. Pesangon cair penuh, mental aman, langsung mute grup WA kantor selamanya!',
  },
  {
    id: 'whistleblower',
    title: 'Whistleblower HRD',
    subtitle: 'Pembongkar Rahasia Gedung',
    icon: '📸',
    requirement: 'Episode Jam Nol: siarkan bukti melalui radio rooftop; atau menang dengan ≥ 4 foto bukti anomali; serahkan arsip Jam Nol ke audit; atau tuntaskan jalur cerita salinan bukti bersama Sari dan Raka.',
    epilogue:
      'Bukti dari gedung ini akhirnya sampai ke internal audit pusat. Pak Bos dipanggil komisaris, aturan lembur abadi dibekukan, dan penyelidikan dimulai. Untuk pertama kalinya, laporanmu tidak dibalas dengan permintaan revisi.',
  },
  {
    id: 'budak_abadi',
    title: 'Budak Korporat Abadi',
    subtitle: 'Pulang Selamat Tapi Masih Trauma',
    icon: '⛓️',
    requirement: 'Menang shift tanpa memenuhi syarat Pulang Bersama, Resign Elegan, atau Whistleblower.',
    epilogue:
      'Kamu memang keluar dari lobi pagi ini, namun besok jam 08.00 WIB jarimu tetap refleks buka chat revisi sambil nyeruput kopi saset.',
  },
  {
    id: 'tumbal_proyek',
    title: 'Tumbal Proyek Lantai 13',
    subtitle: 'Diangkat Jadi Penghuni Tetap',
    icon: '🕯️',
    requirement: 'Kewarasan & kafein habis total sebelum keluar dari shift lembur.',
    epilogue:
      'Namamu resmi masuk daftar piket abadi ruang server Lantai 13 — lembur 24/7 tanpa uang makan hingga gedung dirobohkan.',
  },
];

export interface RunRecord {
  date: string;
  companyName: string;
  mode: GameMode;
  durationSec: number;
  totalPayRp: number;
  ending: EndingType;
  floorsCleared: number;
}

export function getTodayWibDateStr(): string {
  const wibTime = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const year = wibTime.getUTCFullYear();
  const month = String(wibTime.getUTCMonth() + 1).padStart(2, '0');
  const day = String(wibTime.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailyChallengeSeed(): string {
  return `DAILY-${getTodayWibDateStr()}`;
}

export type AchievementId =
  | 'first_win'
  | 'pulang_tenggo'
  | 'paparazzi_hrd'
  | 'kebal_kopi'
  | 'sobat_mas_dika'
  | 'anti_salah_pintu'
  | 'tahan_banting'
  | 'endless_survivor'
  | 'daily_champion'
  | 'boss_slayer'
  | 'kolektor_25'
  | 'teman_seperjuangan'
  | 'crisis_manager'
  | 'arsip_jam_nol'
  | 'penjaga_shift'
  | 'penjaga_arus'
  | 'korban_lembur';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  icon: string;
  description: string;
}

export const ACHIEVEMENTS_LIST: AchievementDef[] = [
  {
    id: 'penjaga_arus',
    title: 'Terang Sampai Pulang',
    icon: '⚡',
    description: 'Pulihkan tiga panel listrik, evakuasi tiga rekan, dan laporkan tantangan blackout.',
  },
  {
    id: 'penjaga_shift',
    title: 'Tak Ada yang Tertinggal',
    icon: '📻',
    description: 'Antar tiga rekan divisi utara ke titik kumpul dan laporkan evakuasi Jam Nol.',
  },
  {
    id: 'arsip_jam_nol',
    title: 'Pembaca Arsip Jam Nol',
    icon: '🗄️',
    description: 'Temukan seluruh 4 bukti rahasia Proyek Jam Nol di kantor dan Sayap Arsip.',
  },
  {
    id: 'crisis_manager',
    title: 'Manajer Krisis Shift Malam',
    icon: '📟',
    description: 'Selesaikan 3 krisis operasional sungguhan dalam satu shift.',
  },
  {
    id: 'teman_seperjuangan',
    title: 'Teman Seperjuangan',
    icon: '🤝',
    description: 'Selesaikan 6 permintaan rekan kerja dalam satu shift lembur.',
  },
  {
    id: 'first_win',
    title: 'Resign Sukses Pertama',
    icon: '🏆',
    description: 'Berhasil menyelesaikan shift lembur dan lolos ke Lobi Lantai 1.',
  },
  {
    id: 'pulang_tenggo',
    title: 'Juara Pulang Tenggo',
    icon: '⏱️',
    description: 'Menangkan shift dalam waktu kurang dari 4 menit (240 detik).',
  },
  {
    id: 'paparazzi_hrd',
    title: 'Paparazzi Bukti HRD',
    icon: '📸',
    description: 'Potret minimal 3 bukti anomali menggunakan Kamera HP dalam 1 shift.',
  },
  {
    id: 'kebal_kopi',
    title: 'Kebal Kopi Pantry',
    icon: '🚫',
    description: 'Menang shift tanpa minum Es Kopi Susu pantry sekali pun.',
  },
  {
    id: 'sobat_mas_dika',
    title: 'Sobat Kental Mas Dika',
    icon: '💻',
    description: 'Ngobrol dengan Mas Dika (Senior IT) di minimal 3 lantai dalam 1 shift.',
  },
  {
    id: 'anti_salah_pintu',
    title: 'Mata Elang K3',
    icon: '👁️',
    description: 'Menang shift tanpa pernah 1x pun salah memilih Lift atau Pintu Darurat.',
  },
  {
    id: 'tahan_banting',
    title: 'Mental Baja Korporat',
    icon: '🧠',
    description: 'Bertahan hidup meski Kewarasan sempat turun di bawah 15% lalu menang!',
  },
  {
    id: 'endless_survivor',
    title: 'Budak Lembur Abadi',
    icon: '♾️',
    description: 'Capai minimal Lantai 15 pada mode Lembur Abadi (Endless).',
  },
  {
    id: 'daily_champion',
    title: 'Karyawan Teladan Nasional',
    icon: '📅',
    description: 'Menangkan mode Shift Harian Nasional (8 Lantai, seed WIB hari ini).',
  },
  {
    id: 'boss_slayer',
    title: 'Pembungkam Pak Bos',
    icon: '👔',
    description: 'Lolos Sidang Exit Interview Pak Bos di Lobi tanpa kena potongan gaji.',
  },
  {
    id: 'kolektor_25',
    title: 'Detektif Anomali Senior',
    icon: '📁',
    description: 'Temukan & catat minimal 25 anomali berbeda di Arsip Kamus HRD.',
  },
  {
    id: 'korban_lembur',
    title: 'Korban Revisi Beruntun',
    icon: '💀',
    description: 'Terkena penalti salah pintu / revisi sebanyak 3 kali dalam 1 shift.',
  },
];

export interface DailyBestScore {
  date: string;
  won: boolean;
  timeSec: number;
  bonusRp: number;
}

export interface CapturedPhoto {
  floor: number;
  imageDataUrl: string;
  hasAnomaly: boolean;
  anomalyTitle?: string;
  timestamp: string;
}

export type PerkId =
  | 'perk_tumbler'
  | 'perk_kamera_pro'
  | 'perk_jimat_hrd'
  | 'perk_sepatu_lari'
  | 'perk_powerbank_emf'
  | 'perk_kacamata_anti_radiasi';

export interface PerkDef {
  id: PerkId;
  title: string;
  icon: string;
  priceRp: number;
  description: string;
}

export const KOPERASI_PERKS: PerkDef[] = [
  {
    id: 'perk_tumbler',
    title: 'Tumbler Kopi Corkcicle SCBD',
    icon: '🧋',
    priceRp: 75000,
    description: 'Kafein tidak pernah turun di bawah 30% & kopi pantry memberi +45% Kafein.',
  },
  {
    id: 'perk_kamera_pro',
    title: 'HP Kamera Flagship Cicilan Paylater',
    icon: '📱',
    priceRp: 100000,
    description: 'Kuota kamera HP naik jadi 4x jepret/lantai & bonus foto anomali naik jadi +Rp 75.000.',
  },
  {
    id: 'perk_jimat_hrd',
    title: 'Kalung Lanyard Keramat Orang Dalam',
    icon: '🧿',
    priceRp: 125000,
    description: 'Kebal 1x salah pilih pintu per permainan (HRD memaafkan 1x kesalahan tanpa reset lantai!).',
  },
  {
    id: 'perk_sepatu_lari',
    title: 'Sepatu Pantofel Aerodinamis',
    icon: '👞',
    priceRp: 60000,
    description: 'Kecepatan jalan & lari dasar +20% permanen.',
  },
  {
    id: 'perk_powerbank_emf',
    title: 'Powerbank EMF & Senter Taktis',
    icon: '🔋',
    priceRp: 90000,
    description: 'Jangkauan detektor EMF +25% lebih peka & sinyal tetap stabil menembus sekat tembok.',
  },
  {
    id: 'perk_kacamata_anti_radiasi',
    title: 'Kacamata Anti-Radiasi Lembur',
    icon: '🕶️',
    priceRp: 115000,
    description: 'Drain Kewarasan berkurang 25% & tahan terhadap efek kejut lampu berkedip.',
  },
];

export interface RadioStationDef {
  index: number;
  freqLabel: string;
  name: string;
  shortName: string;
}

export const RADIO_STATIONS: RadioStationDef[] = [
  {
    index: 0,
    freqLabel: 'OFF',
    name: 'MATI (Hening Mencekam)',
    shortName: 'OFF',
  },
  {
    index: 1,
    freqLabel: '98.8 FM',
    name: '98.8 FM Lo-Fi Kopi Senja',
    shortName: '98.8 LO-FI',
  },
  {
    index: 2,
    freqLabel: '104.2 FM',
    name: '104.2 FM Dangdut Koplo Pantura',
    shortName: '104.2 KOPLO',
  },
  {
    index: 3,
    freqLabel: '66.6 FM',
    name: '66.6 FM Malam Jumat Kliwon',
    shortName: '66.6 MISTIS',
  },
];

export interface PlayerProfile {
  walletRp: number;
  careerTitle: string;
  careerLevel: number;
  totalWins: number;
  totalFloorsCleared: number;
  unlockedBadges: string[];
  achievements: string[];
  ownedPerks: string[];
  activePerks: string[];
  emergencyLoanClaimed?: boolean;
  dailyBestScore?: DailyBestScore;
  topRuns: RunRecord[];
  unlockedEndings: EndingType[];
}

export interface CustomConfig {
  episodeMode?: boolean;
  difficulty?: EpisodeDifficulty;
  companyName: string;
  bossName: string;
  playerName: string;
  gameMode?: GameMode;
  lookSensitivity?: number;
  audioMuted?: boolean;
  challengeSeed?: string;
  radioStation?: number;
  activePerks?: string[];
  graphicsQuality?: GraphicsQuality;
}

export type SoundType =
  | 'ambient'
  | 'footstep'
  | 'sprint_step'
  | 'keyboard'
  | 'wa_notif'
  | 'phone_ring'
  | 'elevator_ding'
  | 'jumpscare'
  | 'coffee_slurp'
  | 'click'
  | 'success'
  | 'fail'
  | 'printer_jam'
  | 'weird_hum'
  | 'camera_shutter'
  | 'vending_buy'
  | 'heartbeat'
  | 'radio_switch'
  | 'elevator_rumble'
  | 'door_slide'
  | 'ui_click'
  | 'power_outage'
  | 'badge_unlock'
  | 'cat_meow'
  | 'boss_alarm'
  | 'quick_turn'
  | 'emf_beep'
  | 'uv_click'
  | 'cctv_alert'
  | 'combo_up'
  | 'locker_open';

export type AnomalyCategory = 'visual' | 'horror' | 'satire' | 'audio';

export interface AnomalyDef {
  id: string;
  title: string;
  description: string;
  category: AnomalyCategory;
  /**
   * Applies the anomaly to the current office scene.
   * Can optionally return a cleanup function `() => void`,
   * OR register a per-frame update callback via `ctx.onUpdate((dt, elapsed) => ...)`.
   * When the floor resets, both the returned cleanup function (if any) and `resetOfficeWorld` will run.
   */
  apply: (ctx: OfficeContext) => void | (() => void);
}

export interface Interactable {
  shortLabel?: string;
  setTargetOutline?(selected: boolean): void;
  id: string;
  label: string;
  hint: string;
  position: THREE.Vector3;
  radius: number;
  onInteract: () => void;
  enabled?: boolean;
  /** A secondary affordance (e.g. marking a jamb) can defer to its own closed door. */
  secondaryTo?: string;
  prioritizeOverSecondary?: boolean;
}

export interface WorldCallbacks {
  onSelectSafeLift: () => void;
  onSelectAnomalyExit: () => void;
  onOpenLaptopTask: () => void;
  onDrinkCoffee: () => void;
  onUseVendingMachine?: () => void;
  onScanFingerprint?: () => void;
  onSwitchRadio?: () => void;
  onTalkColleague?: () => void;
  onTalkCoworker?: (id: CrewId) => void;
  onUseTeamStation?: (id: TeamStationId) => void;
  onCrisisStation?: (id: CrisisStationId) => void;
  onReadCaseFile?: (id: CaseFileId) => void;
  onOpenCaseVault?: () => void;
  onToggleRoomDoor?: (id: RoomDoorId) => void;
  onOutdoorAction?: (id:OutdoorAction)=>void;
  onOutdoorWarning?: ()=>void;
  onOutdoorCaught?: ()=>void;
  getOutdoorSenses?: ()=>{active:boolean;player:{x:number;z:number};moving:boolean;eyeHeight?:number;noise?:number;crouching?:boolean;flashlight:boolean;reduced:boolean;danger?:boolean;noiseEvent?:{x:number;z:number;at:number;radius:number}};
  onEpisodeAction?: (stationId: string) => void;
  onEpisodeCrewSafe?: (id: EpisodeCrewId) => void;
  onCampusAction?: (id: CampusStationId | 'directory') => void;
  onWestRoomAction?: (actionId: string) => void;
  onInspectWhiteboard?: () => void;
  onPetOfficeCat?: () => void;
  onAnswerPhone?: () => void;
  onOpenLocker?: () => void;
  onInspectProp?: (propName: string, message: string) => void;
}

export interface OfficeContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  config: CustomConfig;
  /**
   * Standard named 3D objects in the office:
   * - 'directorPainting': Lukisan Pak Direktur
   * - 'wallClock': Jam dinding bulat
   * - 'clockHourHand': Jarum jam
   * - 'clockMinuteHand': Jarum menit
   * - 'waterDispenser': Dispenser pantry
   * - 'waterGallon': Galon air di atas dispenser
   * - 'coffeeMug': Gelas Es Kopi Susu Gula Aren di pantry
   * - 'pantryFridge': Kulkas pantry
   * - 'officePrinter': Mesin printer/fotokopi
   * - 'vendingMachine': Vending Machine "Kantin Kejujuran 24 Jam" (v2.0)
   * - 'fingerprintScanner': Mesin Absen Fingerprint LED dekat lift (v2.0)
   * - 'prayerCorner': Mushola / Pojok Istirahat Kecil dengan karpet sajadah (v2.0)
   * - 'standingFan': Kipas angin berdiri di sudut ruangan (v2.0)
   * - 'standingFanBlades': Baling-baling kipas angin berdiri (v2.0)
   * - 'officeRadio': Radio Tape Kantor Retro FM (v3.0)
   * - 'seniorColleague': NPC Rekan Kerja Senior IT "Mas Dika" (v3.0)
   * - 'colleagueHead': Kepala 3D Mas Dika Senior IT (v3.0)
   * - 'jakartaWindow': Jendela Kaca Besar Siluet Malam SCBD Jakarta (v3.0)
   * - 'extraGallons': Tumpukan galon cadangan & kardus Indomie di dekat pantry (v4.0)
   * - 'bestEmployeeBoard': Papan Foto Karyawan Terbaik Bulan Ini (v4.0)
   * - 'officeTrashBin': Tong sampah kantor di samping meja pemain (v4.0)
   * - 'documentTrolley': Troli dokumen di lorong Timur (v4.0)
   * - 'ambientDust': THREE.Points partikel debu kantor atmosferik (v4.0)
   * - 'officeCat': NPC Kucing Kantor "Mpus Oren Penunggu Pantry" (v5.0)
   * - 'officeCatHead': Kepala 3D Mpus Oren (v5.0)
   * - 'serverRack': Rak Server IT berkedip LED di dekat meja Mas Dika (v5.0)
   * - 'emergencyFloorArrows': Jalur panah evakuasi glow-in-the-dark di lantai (v5.0)
   * - 'officePhone': Telepon kabel meja kantor yang bisa berdering (v6.0)
   * - 'officeLocker': Loker besi karyawan & papan sticky notes (v6.0)
   * - 'officeCctv': Kamera CCTV kubah kantor di plafon (v6.0)
   * - 'cctvLed': Lampu LED indikator kamera CCTV (v6.0)
   * - 'uvSecretLayer': Grup mesh jejak kaki & pesan rahasia fluorescent Senter UV (v6.0)
   * - 'motivationBanner': Spanduk motivasi kantor ("Kerja Keras Bagai Kuda...")
   * - 'meetingWhiteboard': Papan tulis ruang meeting
   * - 'meetingTable': Meja ruang meeting
   * - 'hrdStandee': Manekin / Standee Maskot HRD
   * - 'elevatorDoorLeft', 'elevatorDoorRight', 'elevatorFrame': Pintu Lift Turun (Aman)
   * - 'emergencyDoor': Pintu Darurat / Lapor HRD
   * - 'floorLedDisplay': Panel LED indikator lantai di atas lift
   * - 'playerDesk': Meja kerja pemain
   * - 'playerLaptop': Laptop kerja pemain
   * - 'cubicleGroup0', 'cubicleGroup1', 'cubicleGroup2', 'cubicleGroup3': Grup kubikel rekan kerja
   * - 'chair0', 'chair1', 'chair2', 'chair3', 'chair4', 'chair5': Kursi-kursi kantor yang bisa berputar
   * - 'monitor0', 'monitor1', 'monitor2', 'monitor3': Layar PC monitor kubikel
   * - 'paperStack0', 'paperStack1', 'paperStack2': Tumpukan kertas revisi
   * - 'pottedPlant0', 'pottedPlant1': Tanaman hias kantor
   * - 'anomalyContainer': THREE.Group khusus tempat @anomalies menaruh mesh tambahan
   */
  props: Record<string, THREE.Object3D>;
  /**
   * Standard named lights in the office:
   * - 'ambient': AmbientLight utama
   * - 'mainCeiling0', 'mainCeiling1', 'mainCeiling2', 'mainCeiling3': PointLight lampu neon plafon
   * - 'pantryLight': Lampu area pantry
   * - 'meetingLight': Lampu ruang meeting
   * - 'elevatorLight': Lampu dekat lift
   * - 'emergencyLight': Lampu merah dekat pintu darurat
   */
  lights: Record<string, THREE.Light>;
  /**
   * Standard dynamic CanvasTextures so @anomalies or @world-3d can redraw/swap them:
   * - 'directorPaintingTex'
   * - 'wallClockTex'
   * - 'motivationBannerTex'
   * - 'meetingWhiteboardTex'
   * - 'monitorScreenTex'
   * - 'floorLedTex'
   * - 'elevatorSignTex'
   * - 'hrdStandeeTex'
   * - 'vendingMachineTex' (v2.0 optional)
   * - 'fingerprintTex' (v2.0 optional)
   * - 'radioDisplayTex' (v3.0 optional)
   * - 'playerLaptopTex' (v4.0 optional)
   * - 'bestEmployeeTex' (v4.0 optional)
   */
  textures: Record<string, THREE.CanvasTexture>;
  interactables: Interactable[];
  /** Register a per-frame animation hook for the current floor (cleared automatically on floor reset) */
  onUpdate: (fn: (dt: number, elapsed: number) => void) => void;
  colliders?: readonly THREE.Box3[];
  getGhostPacing?: (id:string,distance:number,clear:boolean)=>import('./episode-horror').GhostPacing;
  getEncounterSettings?: () => { posture?:{crouching:boolean;peeking:-1|0|1;eyeHeight:number;noise:number;moving:boolean;sprinting:boolean}; active: boolean; reducedEffects: boolean; flashlightMode: FlashlightMode; episode?: EpisodeState; noise?: {x:number;z:number;at:number;radius:number}; hidden?: boolean };
  onGhostCaught?: (kind: string) => void;
  getGhostHideOrder?: (id:string)=>import('./episode-stealth-state').GhostHideOrder|null;
  playGhostCue?: (cue: 'land' | 'whisper' | 'vanish' | 'step' | 'laugh' | 'cloth', position?: {x:number;y:number;z:number}) => void;
  showEncounterCue?: (message: string) => void;
  triggerJumpscare: (msg: string) => void;
  playSound: (type: SoundType) => void;
  showToast: (msg: string) => void;
  showWhatsApp: (sender: string, message: string) => void;
  setTaskCompleted: () => void;
  setAnomalyFocusPoint?: (point: THREE.Vector3 | null) => void;
}

export interface OfficeWorldInstance {
  props: Record<string, THREE.Object3D>;
  lights: Record<string, THREE.Light>;
  textures: Record<string, THREE.CanvasTexture>;
  interactables: Interactable[];
  colliders: THREE.Box3[];
  roomBounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawnPoint: THREE.Vector3;
  spawnRotationY: number;
  updateFloorDisplay: (floor: number, timeStr: string) => void;
  updateConfigTexts: (config: CustomConfig) => void;
  updateRadioDisplay?: (stationIndex: number, stationName?: string) => void;
  animateElevatorDoors?: (open: boolean) => void;
  setGraphicsQuality?: (q: GraphicsQuality) => void;
  setReducedEffects?: (reduced: boolean) => void;
  setCrewState?: (team: TeamState) => void;
  setCrewRoutineContext?: (context: Partial<CrewRoutineContext>) => void;
  getCrewPosition?: (id: CrewId) => {x:number;z:number};
  getCrewRoutines?: () => CrewRoutineSnapshot[];
  getCrewDoorHolds?: () => Array<{crewId:CrewId;doorId:RoomDoorId}>;
  captureCrewRoutines?: () => CrewRoutinesState;
  restoreCrewRoutines?: (raw:unknown) => boolean;
  setCrisisState?: (crisis: CrisisState) => void;
  setInvestigationState?: (investigation: InvestigationState) => void;
  setPlayerLaptopDone?: (done: boolean) => void;
  setFinalBossMode?: (active: boolean) => void;
  setEmergencyGlow?: (active: boolean) => void;
  setUvMode?: (active: boolean) => void;
  setPhoneRinging?: (ringing: boolean) => void;
  setCctvAlert?: (active: boolean) => void;
  getAnomalyFocusPoint?: () => THREE.Vector3 | null;
  toggleRoomDoor?: (id: RoomDoorId) => 'opening' | 'closing' | 'blocked' | 'unknown';
  getRoomDoorStates?: () => RoomDoorStatus[];
  restoreRoomDoorStates?: (states: RoomDoorStatus[]) => void;
  setOutdoorState?: (state:OutdoorState)=>void;
  setEpisodeState?: (state: EpisodeState) => void;
  setCampusPatrol?: (completed: readonly CampusStationId[]) => void;
  getCurrentRoom?: () => RoomId;
  resetOfficeWorld: () => void;
  updateWorld: (dt: number, elapsed: number) => void;
}

export interface FloorHistoryItem {
  floor: number;
  hadAnomaly: boolean;
  anomalyId?: string;
  anomalyTitle?: string;
  playerChoice: 'lift_safe' | 'emergency_anomaly';
  correct: boolean;
  photoTaken?: boolean;
}

export interface GameState {
  phase: 'start' | 'playing' | 'conversation' | 'minigame' | 'finale' | 'jumpscare' | 'victory' | 'gameover';
  team: TeamState;
  crisis: CrisisState;
  investigation: InvestigationState;
  gameMode: GameMode;
  floor: number; // Normal: 13 -> 1, Sprint: 6 -> 1, Daily: 8 -> 1, Endless: 1 -> infinity
  timeString: string; // "23:00" to "06:00"
  sanity: number; // Kewarasan 0 - 100
  caffeine: number; // Kafein 0 - 100
  taskCompleted: boolean;
  coffeeDrunkOnFloor: boolean;
  vendingUsedOnFloor: boolean;
  fingerprintScannedOnFloor: boolean;
  cameraBattery: number; // Remaining photo shots on this floor (2 default, 4 with perk_kamera_pro)
  photosTaken: number;
  anomalyPhotosCaptured: number;
  overtimeBonusRp: number; // Bonus uang lembur tunai dari Foto Bukti HRD & Absen Fingerprint
  speedBuffRemainingSec: number; // Buff kecepatan dari Minuman Energi Vending Machine
  stressShieldActive: boolean; // Perisai Anti-Stres dari Minyak Angin / Tolak Angin
  highestEndlessFloor: number;
  isSprinting?: boolean;
  isFlashlightOn?: boolean;
  isAudioMuted?: boolean;
  // v3.0 additions
  challengeSeed: string;
  radioStationIndex: number;
  radioStationName: string;
  walletRp: number;
  careerTitle: string;
  careerLevel: number;
  unlockedBadges: string[];
  activePerks: string[];
  jimatReviveAvailable?: boolean;
  finalBossCompleted?: boolean;
  npcTalkedOnFloor?: boolean;
  dispenserUsedOnFloor?: boolean;
  // v4.0 additions
  capturedPhotos: CapturedPhoto[];
  playerPos: { x: number; z: number; yaw: number };
  isTransitioning: boolean;
  lastPenaltyReason?: string;
  hasAnomaly: boolean;
  activeAnomaly: AnomalyDef | null;
  discoveredAnomalyIds: string[];
  missedAnomalies: AnomalyDef[];
  falseAlarms: number;
  correctDecisions: number;
  wrongDecisions: number;
  revisionsCompleted: number;
  coffeesConsumed: number;
  totalFloorsVisited: number;
  history: FloorHistoryItem[];
  gameOverReason?: string;
  // v5.0 additions
  newlyUnlockedAchievements: AchievementDef[];
  hasMpusPettedOnFloor?: boolean;
  dailyBestScore?: DailyBestScore;
  runDurationSec?: number;
  // v6.0 additions
  flashlightMode: FlashlightMode;
  isUvLightOn?: boolean;
  emfLevel: number;
  correctStreak: number;
  bestStreak: number;
  phoneRinging: boolean;
  phoneAnsweredOnFloor: boolean;
  lockerLootedOnFloor: boolean;
  sidakActive: boolean;
  sidakWarningSec: number;
  endingType?: EndingType;
}
