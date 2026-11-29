export type CrewId = 'sari' | 'raka' | 'bayu';
export type TeamStationId = 'printer' | 'coffee' | 'power';
export type RequestStage = 'available' | 'active' | 'ready' | 'completed';

export interface CrewMemberDef {
  id: CrewId;
  name: string;
  role: string;
  icon: string;
  color: number;
  position: { x: number; z: number };
  intro: string;
  requestTitle: string;
  requestText: string;
  objective: string;
  readyText: string;
  thanks: string;
  stationId: TeamStationId;
  rewardRp: number;
  sanityReward: number;
}

export const CREW_MEMBERS: CrewMemberDef[] = [
  {
    id: 'sari',
    name: 'Mbak Sari',
    role: 'Finance · Penjaga Neraca Malam',
    icon: '🧾',
    color: 0xbda6c9,
    position: { x: -3.6, z: -1.45 },
    intro: 'Aku masih cocokkan laporan lembur. Angka harus balance; jam pulang kita rupanya boleh selisih tanpa batas.',
    requestTitle: 'Tiga Lembar Sebelum Pulang',
    requestText: 'Printer mengacak laporan penggajian lagi. Tolong susun halaman 1, 2, lalu 3 di baki printer, setelah itu bawa hasilnya ke sini. Jangan ikut cetak file FINAL_FIX_BENERAN_27.',
    objective: 'Susun halaman 1 → 2 → 3 di printer, lalu lapor ke Mbak Sari.',
    readyText: 'Laporannya sudah urut? Sini, aku cek sebelum Pak Bos menganggap halaman kosong sebagai persetujuan lembur.',
    thanks: 'Lengkap. Ini uang kas kecil yang sah, bukan bonus berbentuk ucapan terima kasih. Duduk sebentar; kita masih manusia.',
    stationId: 'printer',
    rewardRp: 25000,
    sanityReward: 8,
  },
  {
    id: 'raka',
    name: 'Raka',
    role: 'Creative · Revisi ke-27',
    icon: '🎨',
    color: 0xcbaa72,
    position: { x: -1.2, z: 2.15 },
    intro: 'Brief-nya cuma “bikin lebih hidup”. Sudah aku kasih warna, gerak, dan separuh umurku. Masih diminta satu opsi lagi.',
    requestTitle: 'Kopi untuk Revisi Terakhir',
    requestText: 'Bisa racik kopi susu di baki pantry? Urutannya kopi hitam, susu, lalu gula aren. Antar ke mejaku, ya. Kalau ada yang bilang “revisi terakhir”, jangan langsung percaya.',
    objective: 'Racik kopi hitam → susu → gula aren di pantry, lalu antar ke Raka.',
    readyText: 'Itu pesanan kopiku? Taruh di sini. Aku sudah mulai melihat palet warna setiap kali merem.',
    thanks: 'Pas banget. Ongkos kopinya aku ganti, sekalian uang jasa. Kalau kita pulang nanti, nama grup ini kuganti jadi “Besok Saja”.',
    stationId: 'coffee',
    rewardRp: 20000,
    sanityReward: 6,
  },
  {
    id: 'bayu',
    name: 'Pak Bayu',
    role: 'Security · Shift Malam',
    icon: '🛡️',
    color: 0x88aca0,
    position: { x: 6.3, z: -6.5 },
    intro: 'Daftar tamu sudah tutup. Yang masih terbuka cuma spreadsheet kalian. Tenang, saya tetap keliling sampai semua selesai.',
    requestTitle: 'Pemeriksaan Panel K3',
    requestText: 'Bantu uji panel latihan K3 di dinding timur. Tekan STANDBY, UJI DARURAT, lalu NORMAL. Tombol merah tanpa label biarkan saja; terakhir ditekan, formulir insidennya tiga rangkap.',
    objective: 'Uji panel: STANDBY → UJI DARURAT → NORMAL, lalu lapor ke Pak Bayu.',
    readyText: 'Siklus panel sudah kembali NORMAL? Bagus, laporkan hasilnya. Pemeriksaan kecil begini sering dilupakan waktu semua diburu deadline.',
    thanks: 'Dicatat: pemeriksaan selesai. Ada insentif piket untuk kamu. Kerja boleh keras, tapi jangan sampai gedung ini lebih peduli pada absen daripada orangnya.',
    stationId: 'power',
    rewardRp: 30000,
    sanityReward: 10,
  },
];

export interface TeamStationDef {
  id: TeamStationId;
  title: string;
  instructions: string;
  /** Correct button labels in order. Tasks have no time limit. */
  steps: string[];
  choices: string[];
}

export const TEAM_STATIONS: Record<TeamStationId, TeamStationDef> = {
  printer: {
    id: 'printer',
    title: 'Printer Penggajian',
    instructions: 'Susun tiga halaman laporan sesuai nomor: halaman 1, lalu 2, lalu 3. Tidak ada batas waktu. Setelah selesai, kembali ke Mbak Sari.',
    steps: ['Halaman 1', 'Halaman 2', 'Halaman 3'],
    choices: ['Halaman 3', 'FINAL_FIX_27', 'Halaman 1', 'Halaman kosong', 'Halaman 2'],
  },
  coffee: {
    id: 'coffee',
    title: 'Baki Pesanan Pantry',
    instructions: 'Resep Raka: kopi hitam → susu → gula aren. Pilih bahan berurutan, tanpa batas waktu. Kopi jadi harus diantar ke mejanya.',
    steps: ['Kopi hitam', 'Susu', 'Gula aren'],
    choices: ['Gula aren', 'Kopi hitam', 'Tinta printer', 'Susu', 'Saus sambal'],
  },
  power: {
    id: 'power',
    title: 'Panel Latihan K3',
    instructions: 'Panel simulasi: STANDBY → UJI DARURAT → NORMAL. Ikuti label, tanpa batas waktu. Setelah selesai, laporkan ke Pak Bayu.',
    steps: ['STANDBY', 'UJI DARURAT', 'NORMAL'],
    choices: ['NORMAL', 'Tombol merah tanpa label', 'STANDBY', 'UJI DARURAT', 'Lewati pemeriksaan'],
  },
};

export interface TeamState {
  floor: number;
  requests: Record<CrewId, RequestStage>;
  /** Floor/member pairs rewarded during this run, including floors revisited later. */
  completedKeys: string[];
  completedCount: number;
  morale: number;
  totalBonusRp: number;
  carriedItem: string | null;
  taskSeed?: number;
}

interface SeededStationVariant {
  title: string;
  instructions: string;
  steps: [string, string, string];
  distractors: [string, string, string];
}

const SEEDED_STATION_VARIANTS: Record<TeamStationId, SeededStationVariant[]> = {
  printer: [
    {
      title: 'Printer Penggajian · Berkas Pajak',
      instructions:
        'Susun berkas pajak lembur secara urut: Lampiran PPh → Rekap Lembur → TTD HRD. Hindari file jebakan, lalu kembali ke Mbak Sari.',
      steps: ['Lampiran PPh', 'Rekap Lembur', 'TTD HRD'],
      distractors: ['Slip Gaji Kosong', 'Meme Pak Bos', 'Proposal Liburan'],
    },
    {
      title: 'Printer Penggajian · Reimburse Klien',
      instructions:
        'Urutkan bukti klaim lembur dari awal: Bon Kopi Klien → Invoice Vendor → Cap Lunas. Awas berkas nyeleneh ikut tercetak!',
      steps: ['Bon Kopi Klien', 'Invoice Vendor', 'Cap Lunas'],
      distractors: ['Struk Beli Bakwan', 'Draft Resign Basah', 'Brosur Pinjol'],
    },
    {
      title: 'Printer Penggajian · Tutup Buku',
      instructions:
        'Susun bundel audit malam ini secara urut: Neraca Awal → Mutasi Kas → Berita Acara. Setelah beres, lapor ke Mbak Sari.',
      steps: ['Neraca Awal', 'Mutasi Kas', 'Berita Acara'],
      distractors: ['Nota Fiktif', 'Kertas Buram', 'Surat Teguran SP-1'],
    },
    {
      title: 'Printer Penggajian · SPJ Dinas',
      instructions:
        'Rapikan dokumen perjalanan dinas berurutan: Surat Tugas → Tiket Kereta → Kwitansi Hotel. Jangan ikut cetak dokumen palsu.',
      steps: ['Surat Tugas', 'Tiket Kereta', 'Kwitansi Hotel'],
      distractors: ['Voucher Karaoke', 'Kertas Nyangkut', 'FINAL_REVISI_99'],
    },
    {
      title: 'Printer Penggajian · BPJS & Potongan',
      instructions:
        'Cetak dan urutkan berkas BPJS karyawan: Data Karyawan → Slip Potongan → Bukti Setor. Lalu bawa hasilnya ke Mbak Sari.',
      steps: ['Data Karyawan', 'Slip Potongan', 'Bukti Setor'],
      distractors: ['Daftar Piket Abadi', 'Form Cuti Ditolak', 'Tinta Bocor'],
    },
  ],
  coffee: [
    {
      title: 'Baki Pesanan Pantry · Oat Latte',
      instructions:
        'Racikan Raka malam ini: Espresso → Susu Oat → Kayu Manis. Pilih berurutan tanpa bahan aneh, lalu antar ke meja Raka.',
      steps: ['Espresso', 'Susu Oat', 'Kayu Manis'],
      distractors: ['Air Keran Pantry', 'Kecap Manis', 'Minyak Telon'],
    },
    {
      title: 'Baki Pesanan Pantry · Matcha Lembur',
      instructions:
        'Pesanan anti-ngantuk Raka: Bubuk Matcha → Susu Segar → Es Batu. Susun berurutan lalu bawa cangkirnya ke meja Raka.',
      steps: ['Bubuk Matcha', 'Susu Segar', 'Es Batu'],
      distractors: ['Sambal Saset', 'Kuah Bakso', 'Pewangi Ruangan'],
    },
    {
      title: 'Baki Pesanan Pantry · Kopi Tubruk',
      instructions:
        'Racik kopi begadang tradisional: Kopi Tubruk → Air Mendidih → Gula Batu. Setelah selesai, antar ke meja Raka.',
      steps: ['Kopi Tubruk', 'Air Mendidih', 'Gula Batu'],
      distractors: ['Garam Dapur', 'Saus Tiram', 'Toner Printer'],
    },
    {
      title: 'Baki Pesanan Pantry · Cokelat Hangat',
      instructions:
        'Raka butuh penenang revisi: Kakao Pekat → Krimer Hangat → Marshmallow. Susun urut tanpa salah lalu antar ke Raka.',
      steps: ['Kakao Pekat', 'Krimer Hangat', 'Marshmallow'],
      distractors: ['Bumbu Mie Instan', 'Cuka Pempek', 'Air Galon Basi'],
    },
    {
      title: 'Baki Pesanan Pantry · Americano Dingin',
      instructions:
        'Pesanan darurat deadline: Double Shot → Air Dingin → Sirup Vanila. Jangan salah racik, lalu antar ke Raka.',
      steps: ['Double Shot', 'Air Dingin', 'Sirup Vanila'],
      distractors: ['Obat Nyamuk Cair', 'Minyak Goreng', 'Santan Saset'],
    },
  ],
  power: [
    {
      title: 'Panel Latihan K3 · Uji Sektor',
      instructions:
        'Prosedur panel Pak Bayu malam ini: Cek Breaker → Tes Sirene → Kunci Panel. Hindari tombol jebakan, lalu lapor ke Pak Bayu.',
      steps: ['Cek Breaker', 'Tes Sirene', 'Kunci Panel'],
      distractors: ['Matikan Lift', 'Buka Brankas Bos', 'Pencet Alarm Palsu'],
    },
    {
      title: 'Panel Latihan K3 · Jalur Darurat',
      instructions:
        'Urutan inspeksi keselamatan: Cek Lampu Exit → Uji Intercom → Segel Pintu. Ikuti urutan label lalu lapor ke Pak Bayu.',
      steps: ['Cek Lampu Exit', 'Uji Intercom', 'Segel Pintu'],
      distractors: ['Putus Kabel CCTV', 'Reset Server', 'Tutup Tangga'],
    },
    {
      title: 'Panel Latihan K3 · Kalibrasi Genset',
      instructions:
        'Kalibrasi panel cadangan berurutan: Mode Manual → Tes Beban → Mode Auto. Setelah selesai, laporkan hasilnya ke Pak Bayu.',
      steps: ['Mode Manual', 'Tes Beban', 'Mode Auto'],
      distractors: ['Cabut Sekering', 'Matikan AC Pusat', 'Kirim Email Panik'],
    },
    {
      title: 'Panel Latihan K3 · Proteksi Kebakaran',
      instructions:
        'Uji sistem detektor lantai: Cek Sensor Asap → Tes Sprinkler → Log Aman. Jangan tekan tombol jebakan!',
      steps: ['Cek Sensor Asap', 'Tes Sprinkler', 'Log Aman'],
      distractors: ['Banjiri Kubikel', 'Kunci Lift Tamu', 'Hapus Rekaman'],
    },
    {
      title: 'Panel Latihan K3 · Patroli Listrik',
      instructions:
        'Urutan pemeriksaan arus malam: Cek Voltase → Stabilkan Relay → Catat Meteran. Setelah selesai, lapor ke Pak Bayu.',
      steps: ['Cek Voltase', 'Stabilkan Relay', 'Catat Meteran'],
      distractors: ['Overclock Mesin Kopi', 'Bypass Absensi', 'Tombol Misterius'],
    },
  ],
};

function hashSeedString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function makeSeededRng(seedValue: number): () => number {
  let state = seedValue >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getSeededStationTask(
  stationId: TeamStationId,
  floor: number,
  seed = 0
): TeamStationDef {
  const safeFloor = Number.isFinite(floor) ? Math.trunc(floor) : 0;
  const safeSeed = Number.isFinite(seed) ? Math.trunc(seed) : 0;
  const fallback = TEAM_STATIONS[stationId];

  if (safeFloor <= 0) {
    return {
      ...fallback,
      steps: [...fallback.steps],
      choices: [...fallback.choices],
    };
  }

  const variants = SEEDED_STATION_VARIANTS[stationId];
  const baseOffset = hashSeedString(`${safeSeed}:${stationId}`) % variants.length;
  const variant = variants[(baseOffset + safeFloor) % variants.length];
  const rng = makeSeededRng(hashSeedString(`${safeSeed}:${stationId}:${safeFloor}:choices`));
  const choices = shuffleWithRng([...variant.steps, ...variant.distractors], rng);

  return {
    id: stationId,
    title: variant.title,
    instructions: variant.instructions,
    steps: [...variant.steps],
    choices,
  };
}

export function getSeededCrewObjective(id: CrewId, floor: number, seed = 0): string {
  const member = CREW_MEMBERS.find((candidate) => candidate.id === id);
  if (!member) return '';
  const safeFloor = Number.isFinite(floor) ? Math.trunc(floor) : 0;
  if (safeFloor <= 0) return member.objective;

  const task = getSeededStationTask(member.stationId, safeFloor, seed);
  const seq = task.steps.join(' → ');
  if (id === 'sari') return `Susun ${seq} di printer, lalu lapor ke Mbak Sari.`;
  if (id === 'raka') return `Racik ${seq} di pantry, lalu antar ke Raka.`;
  return `Atur ${seq} di panel timur, lalu lapor ke Pak Bayu.`;
}

function completionKey(team: TeamState, id: CrewId): string {
  return `${team.floor}:${id}`;
}

export function createTeamState(taskSeed = 0): TeamState {
  return {
    floor: 0,
    requests: { sari: 'available', raka: 'available', bayu: 'available' },
    completedKeys: [],
    completedCount: 0,
    morale: 0,
    totalBonusRp: 0,
    carriedItem: null,
    taskSeed: Number.isFinite(taskSeed) ? Math.trunc(taskSeed) : 0,
  };
}

export function normalizeTeamState(value: unknown): TeamState {
  const state = createTeamState();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return state;
  const input = value as Partial<TeamState>;

  if (typeof input.floor === 'number' && Number.isFinite(input.floor) && input.floor >= 0) {
    state.floor = Math.trunc(input.floor);
  }

  if (input.requests && typeof input.requests === 'object' && !Array.isArray(input.requests)) {
    const validStages: RequestStage[] = ['available', 'active', 'ready', 'completed'];
    for (const id of ['sari', 'raka', 'bayu'] as CrewId[]) {
      const stage = input.requests[id];
      if (stage && validStages.includes(stage)) {
        state.requests[id] = stage;
      }
    }
  }

  if (Array.isArray(input.completedKeys)) {
    state.completedKeys = input.completedKeys
      .filter((entry): entry is string => typeof entry === 'string' && entry.length <= 120)
      .slice(0, 2000);
  }

  if (
    typeof input.completedCount === 'number' &&
    Number.isFinite(input.completedCount) &&
    input.completedCount >= 0
  ) {
    state.completedCount = Math.trunc(input.completedCount);
  }

  if (typeof input.morale === 'number' && Number.isFinite(input.morale)) {
    state.morale = Math.max(0, Math.min(100, input.morale));
  }

  if (
    typeof input.totalBonusRp === 'number' &&
    Number.isFinite(input.totalBonusRp) &&
    input.totalBonusRp >= 0
  ) {
    state.totalBonusRp = Math.round(input.totalBonusRp);
  }

  if (typeof input.carriedItem === 'string' && input.carriedItem.length <= 200) {
    state.carriedItem = input.carriedItem;
  } else {
    state.carriedItem = null;
  }

  if (typeof input.taskSeed === 'number' && Number.isFinite(input.taskSeed)) {
    state.taskSeed = Math.trunc(input.taskSeed);
  }

  return state;
}

export function beginTeamFloor(team: TeamState, floor: number, taskSeed?: number): void {
  team.floor = floor;
  if (typeof taskSeed === 'number' && Number.isFinite(taskSeed)) {
    team.taskSeed = Math.trunc(taskSeed);
  }
  team.carriedItem = null;
  for (const member of CREW_MEMBERS) {
    team.requests[member.id] = team.completedKeys.includes(completionKey(team, member.id))
      ? 'completed'
      : 'available';
  }
}

export function acceptTeamRequest(team: TeamState, id: CrewId): boolean {
  if (team.requests[id] !== 'available' || team.completedKeys.includes(completionKey(team, id))) {
    return false;
  }
  team.requests[id] = 'active';
  return true;
}

export function completeTeamStation(team: TeamState, stationId: TeamStationId): CrewId | null {
  const member = CREW_MEMBERS.find((candidate) => candidate.stationId === stationId);
  if (!member || team.requests[member.id] !== 'active'
    || team.completedKeys.includes(completionKey(team, member.id))) {
    return null;
  }
  team.requests[member.id] = 'ready';
  if (stationId === 'coffee') team.carriedItem = 'Kopi susu untuk Raka';
  return member.id;
}

export function claimTeamReward(
  team: TeamState,
  id: CrewId
): { rewardRp: number; sanityReward: number } | null {
  const member = CREW_MEMBERS.find((candidate) => candidate.id === id);
  const key = completionKey(team, id);
  if (!member || team.requests[id] !== 'ready' || team.completedKeys.includes(key)) {
    return null;
  }
  team.requests[id] = 'completed';
  team.completedKeys.push(key);
  team.completedCount += 1;
  team.morale = Math.min(100, team.morale + 20);
  team.totalBonusRp += member.rewardRp;
  if (member.stationId === 'coffee') team.carriedItem = null;
  return { rewardRp: member.rewardRp, sanityReward: member.sanityReward };
}

export function getTeamCaffeineMultiplier(team: TeamState): number {
  return 1 - (team.morale / 100) * 0.3;
}
