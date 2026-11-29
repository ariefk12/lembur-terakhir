export type CaseFileId = 'memo' | 'server_log' | 'ledger' | 'master_tape';
export type CaseDecision = 'undecided' | 'expose' | 'protect';

export interface CaseFileDef {
  id: CaseFileId;
  title: string;
  subtitle: string;
  location: string;
  body: string[];
  digit?: string;
  position: { x: number; z: number };
}

export const CASE_FILES: Record<CaseFileId, CaseFileDef> = {
  memo: {
    id: 'memo',
    title: 'Memo yang Tidak Masuk Grup Kantor',
    subtitle: 'PROYEK JAM NOL · PETUNJUK A',
    location: 'Kantor utama · meja dekat akses sayap timur',
    digit: '2',
    position: { x: 8.65, z: -7.65 },
    body: [
      'Memo internal ini dilipat di balik daftar piket. Judulnya “Proyek Jam Nol: Optimalisasi Kapasitas Malam”. Isinya meminta setiap divisi menamai pekerjaan setelah tengah malam sebagai “koreksi sukarela”, agar jam tambahan tidak muncul dalam laporan lembur.',
      'Di tepi kertas ada tulisan tangan: “Kalau semua disebut sukarela, kenapa akses keluar menunggu persetujuan atasan?” Di bawahnya, paraf tiga divisi dicoret dan diganti satu stempel otomatis. Nama orang yang mencoret sengaja ditutup lakban.',
      'PETUNJUK A — digit verifikasi: 2. Ini bagian pertama kunci arsip fisik. Urutan panel selalu A → B → C; petunjuk berikutnya ada pada log server dan buku besar di sayap timur.',
      'Catatan terakhir ditulis lebih kecil: “Jangan tanyakan ini di grup yang ada Pak Bos. Simpan salinannya dulu. Kita butuh bukti bahwa waktu yang hilang itu pernah menjadi milik seseorang.”',
    ],
  },
  server_log: {
    id: 'server_log',
    title: 'Log Sinkronisasi Pukul Nol',
    subtitle: 'PROYEK JAM NOL · PETUNJUK B',
    location: 'Sayap timur · terminal ruang server',
    digit: '3',
    position: { x: 16.1, z: 0.6 },
    body: [
      'Terminal masih hangat. Di antara deretan log backup, sebuah proses bernama JAM_NOL berjalan setiap pergantian hari. Ia menyalin daftar hadir malam, mengosongkan kolom durasi tambahan, lalu mengirim laporan “kapasitas tersedia” kepada dashboard direksi.',
      'Mas Dika meninggalkan anotasi pada salinan log: “Ini bukan kerusakan jam. Seseorang menyuruh sistem melupakan berapa lama kita di sini.” Nomor tiket perbaikannya berulang kali ditutup dengan alasan “sesuai kebutuhan bisnis”.',
      'PETUNJUK B — digit verifikasi: 3. Letakkan digit ini di posisi tengah, setelah A dan sebelum C. Salinan log hanya menunjukkan bagian B; buku besar di ruang arsip menyimpan bagian terakhir.',
      'Pesan penutup proses seharusnya berbunyi GOOD NIGHT. Seseorang mengubahnya menjadi STAY AVAILABLE. Di bawah pesan itu ada baris komentar yang belum dihapus: “Backup tidak boleh ikut lupa.”',
    ],
  },
  ledger: {
    id: 'ledger',
    title: 'Buku Besar Biaya yang Hilang',
    subtitle: 'PROYEK JAM NOL · PETUNJUK C',
    location: 'Sayap timur · meja pembukuan ruang arsip',
    digit: '1',
    position: { x: 22, z: -3 },
    body: [
      'Buku besar ini menyimpan dua versi perhitungan. Versi untuk karyawan mencatat lembur nol jam. Versi untuk pemegang proyek membukukan penghematan yang terus tumbuh, lengkap dengan biaya vendor untuk menjaga Proyek Jam Nol tetap berjalan.',
      'Ada catatan Finance: “Uang makan dipotong, tetapi anggaran rapat evaluasi penghematan naik.” Halaman berikutnya memuat daftar orang yang pernah mengajukan keberatan. Daftar itu dipindahkan ke berkas personal, bukan ke laporan masalah sistem.',
      'PETUNJUK C — digit verifikasi: 1. Ini posisi terakhir dalam urutan A → B → C. Jika ketiga petunjuk sudah tersimpan, panel brankas dapat memeriksa kunci lengkap. Tidak ada digit cadangan di halaman lain.',
      'Di sampul belakang, seseorang menulis: “Salin buktinya. Jangan tinggalkan rekanmu sebagai nama di lampiran.” Tinta pada kata “rekanmu” ditekan sampai membekas di beberapa lembar berikutnya.',
    ],
  },
  master_tape: {
    id: 'master_tape',
    title: 'Master Arsip Proyek Jam Nol',
    subtitle: 'BERKAS INDUK · AKSES TERBATAS',
    location: 'Sayap timur · brankas arsip terkunci',
    position: { x: 21.2, z: 2.2 },
    body: [
      'Di dalam brankas ada paket master: memo perintah, log sebelum diubah, pembukuan asli, dan rekaman rapat. Proyek Jam Nol bukan alat untuk menyelesaikan pekerjaan. Ia dibuat agar lembur terus bisa diminta tanpa pernah terlihat sebagai lembur.',
      'Sebuah lampiran menghubungkan setiap keberatan dengan nama, shift, dan berkas personal karyawan. Bukti ini cukup untuk membongkar alurnya, tetapi mengirim seluruh paket juga berarti menyerahkan identitas orang-orang yang diam-diam membantu menyimpannya.',
      'EKSPOS berarti menyiapkan paket bukti lengkap untuk jalur audit. LINDUNGI TIM berarti mengamankan bukti, menahan lampiran identitas, dan menyusun langkah pulang bersama rekan yang sudah kamu bantu. Pilihan dicatat untuk shift ini; arsip temuan tetap tersimpan di jurnal.',
      'Pada label terakhir tertulis: “Jangan ukur keberhasilan dari siapa yang paling lama bertahan. Pastikan masih ada orang yang bisa berjalan keluar bersama.” Keputusanmu belum mengakhiri shift. Laptop, pemeriksaan ruangan, dan jalan menuju lobi masih menunggu.',
    ],
  },
};

const CASE_FILE_IDS: CaseFileId[] = ['memo', 'server_log', 'ledger', 'master_tape'];
const CLUE_IDS: CaseFileId[] = ['memo', 'server_log', 'ledger'];

export interface InvestigationState {
  collected: CaseFileId[];
  vaultUnlocked: boolean;
  decision: CaseDecision;
  wrongCodes: number;
  completed: boolean;
}

/** Only discovery IDs survive between runs; stored objects never supply gameplay state. */
export function normalizeCaseArchive(raw: unknown): CaseFileId[] {
  if (!Array.isArray(raw)) return [];
  const collected: CaseFileId[] = [];
  for (const value of raw) {
    if (typeof value === 'string' && CASE_FILE_IDS.includes(value as CaseFileId)
      && !collected.includes(value as CaseFileId)) {
      collected.push(value as CaseFileId);
    }
  }
  return collected;
}

export function createInvestigationState(known: CaseFileId[] = []): InvestigationState {
  const collected = normalizeCaseArchive(known);
  return {
    collected,
    vaultUnlocked: false,
    decision: 'undecided',
    wrongCodes: 0,
    completed: collected.includes('master_tape'),
  };
}

export function collectCaseFile(state: InvestigationState, id: CaseFileId): boolean {
  if (!CASE_FILE_IDS.includes(id) || state.collected.includes(id)) return false;
  if (id === 'master_tape' && !state.vaultUnlocked) return false;
  state.collected.push(id);
  if (id === 'master_tape') state.completed = true;
  return true;
}

export function getCaseCode(state: InvestigationState): string | null {
  if (!CLUE_IDS.every((id) => state.collected.includes(id))) return null;
  return CLUE_IDS.map((id) => CASE_FILES[id].digit!).join('');
}

export function submitVaultCode(
  state: InvestigationState,
  code: string
): 'missing_clues' | 'wrong' | 'opened' | 'already_open' {
  if (state.vaultUnlocked) return 'already_open';
  const expected = getCaseCode(state);
  if (expected === null) return 'missing_clues';
  if (code !== expected) {
    state.wrongCodes += 1;
    return 'wrong';
  }
  state.vaultUnlocked = true;
  return 'opened';
}

export function chooseCaseDecision(
  state: InvestigationState,
  decision: 'expose' | 'protect'
): boolean {
  if (!state.completed || !state.vaultUnlocked || state.decision !== 'undecided'
    || (decision !== 'expose' && decision !== 'protect')) return false;
  state.decision = decision;
  return true;
}

export function hasTeamEnding(state: InvestigationState, helpedCrewIds: string[]): boolean {
  return state.completed && state.decision === 'protect'
    && ['sari', 'raka', 'bayu'].every((id) => helpedCrewIds.includes(id));
}
