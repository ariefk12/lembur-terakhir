export type ShiftShopItemId =
  | 'kopi_aren'
  | 'tolak_angin'
  | 'baterai_kamera'
  | 'gorengan_dika'
  | 'air_galon';

export interface ShiftShopItem {
  id: ShiftShopItemId;
  title: string;
  badge: string;
  icon: string;
  priceRp: number;
  shortEffect: string;
  flavor: string;
}

export const SHIFT_SHOP_ITEMS: ShiftShopItem[] = [
  {
    id: 'kopi_aren',
    title: 'Kopi Gula Aren Susu Oat',
    badge: 'ENERGI & LARI',
    icon: '🧋',
    priceRp: 8000,
    shortEffect: '+40% Kafein, +15% Kewarasan, Lari +35% (40d)',
    flavor:
      'Racikan manis andalan lembur SCBD biar mata melek sampai subuh dan langkah lari segesit ngejar KRL terakhir.',
  },
  {
    id: 'tolak_angin',
    title: 'Tolak Angin + Kayu Putih',
    badge: 'PERISAI STRES',
    icon: '🌿',
    priceRp: 12000,
    shortEffect: '+22% Kewarasan, +20% Kafein, Perisai Anti-Stres',
    flavor:
      'Orang pintar minum ini sebelum disidang atasan. Menenangkan detak jantung dan mengaktifkan Perisai Anti-Stres!',
  },
  {
    id: 'baterai_kamera',
    title: 'Baterai Kamera + Flash Eksternal',
    badge: 'ALAT BUKTI',
    icon: '📸',
    priceRp: 15000,
    shortEffect: '+2 Kuota Foto HP di lantai ini, +10% Kewarasan',
    flavor:
      'Powerbank mini plus lampu kilat ekstra buat paparazi HRD yang kehabisan kuota jepret saat berburu bukti lembur.',
  },
  {
    id: 'gorengan_dika',
    title: 'Gorengan Hangat + Gosip Mas Dika',
    badge: 'BOCORAN SAYAP',
    icon: '🥟',
    priceRp: 10000,
    shortEffect: '+15% Kafein & bocoran gosip sayap lantai dari Mas Dika!',
    flavor:
      'Bakwan jagung plus tahu isi hangat, bonus info selentingan Mas Dika soal sayap mana yang hawanya agak aneh malam ini.',
  },
  {
    id: 'air_galon',
    title: 'Air Galon Kantor (Gratis)',
    badge: 'DARURAT RP 0',
    icon: '💧',
    priceRp: 0,
    shortEffect: '+18% Kafein, +10% Kewarasan. Gratis sekali per lantai.',
    flavor:
      'Air mineral dispenser inventaris HRD. Agak bau plastik galon dikit, tapi gratis Rp 0 dan menyelamatkan dompet tanggal tua.',
  },
];

export type WingHintZone = 'office' | 'north' | 'east' | 'west';

export interface MasDikaRumorParams {
  floor: number;
  seed: number;
  hasAnomaly: boolean;
  wingHint: WingHintZone;
}

const WING_RUMORS: Record<WingHintZone, string[]> = {
  office: [
    'Mas Dika nyengir sambil ngunyah bakwan: "Barusan OB bilang area kantor utama deket kubikel tengah sama resepsionis lift agak merinding—katanya ada yang gak beres, tapi entah apaan."',
    'Mas Dika bisik pelan: "Tadi pas nganter galon di kantor utama, perasaanku kok ada yang beda di sekitar meja kerja depan lift. Coba liat-liat lagi sebelum absen pulang."',
    'Mas Dika ngepel keringat: "Katanya satpam shift sore tadi sempet nyium bau kopi gosong di area kantor utama padahal mesin udah dimatiin. Cek teliti area tengah, ya!"',
    'Mas Dika ngelap tangan pakai tisu: "Firasatku malam ini pusat kantor agak rewel—dari kubikel sampai deket pantry depan kayak ada yang ngawasin. Jangan buru-buru masuk lift dulu."',
    'Mas Dika nyenggol siku: "Anak magang tadi lari dari area meja kerja utama sambil bilang suasananya aneh. Aku sih gak mau ikut ngecek, kamu aja deh yang bawa senter."',
  ],
  north: [
    'Mas Dika bisik sambil ngunyah tahu isi: "Tadi kulirik arah Sayap Utara—koridor divisi HRD, Creative, Direksi, sampai Lounge—hawanya dingin banget kayak AC di-setting minus lima."',
    'Mas Dika ngelirik lorong utara: "Barusan terdengar suara kursi geser dari deretan ruang divisi di Sayap Utara, padahal semua manajer udah pada pulang jam delapan."',
    'Mas Dika cengar-cengir tegang: "Menurut gosip grup WA OB, lantai ini kerasa ganjil di sekitar Sayap Utara dekat ruang meeting dan lounge. Coba intip pelan-pelan ke sana."',
    'Mas Dika nyeruput es teh: "Tadi waktu ngecek Wi-Fi Sayap Utara, sinyalnya mendadak drop pas lewat lorong HRD sama Creative. Biasanya kalau router ngambek, ada yang iseng di sayap situ."',
    'Mas Dika garuk-garuk helm proyek: "Security tadi nyatet lampu Sayap Utara kedip-kedip sendiri ke arah ruang Direksi & Pantry dalam. Kalau penasaran, cek sayap utara dulu deh."',
  ],
  east: [
    'Mas Dika nunjuk pakai bakwan ke arah timur: "Kata Pak Bayu barusan, di Sayap Timur—lorong Server sama Ruang Arsip—suasananya agak bikin bulu kuduk berdiri. Cek sana coba."',
    'Mas Dika berbisik dramatis: "Log ping Ruang Server di Sayap Timur barusan loncat-loncat sendiri, padahal gak ada yang deploy jam segini. Firasatku ada kejanggalan di sayap timur."',
    'Mas Dika menghela napas: "OB yang biasa ngepel Lorong Timur sama area Brankas tadi balik kanan sambil bilang ‘besok aja ngepelnya’. Kayaknya ada sesuatu di sayap timur deh."',
    'Mas Dika ngelirik pos timur: "Angin dari Lorong Timur barusan bau kertas arsip tua sama ozon server. Kalau feeling anak IT bener, coba telusuri area Sayap Timur malam ini."',
    'Mas Dika nyomot cabai rawit: "Barusan pintu arah Sayap Timur kayak bergetar sendiri meski gak ada angin. Hati-hati kalau ngecek area Server, Arsip, atau Brankas di sebelah sana."',
  ],
  west: [
    'Mas Dika ngelirik arah barat sambil ngelap kacamata: "Dari lorong Sayap Barat—deket Mushola sama Klinik—barusan kecium bau kemenyan campur minyak kayu putih. Coba cek sayap barat deh."',
    'Mas Dika nurunin volume suara: "Katanya mic di Studio Podcast Sayap Barat barusan nyala sendiri di rekaman internal, padahal nggak ada jadwal live. Ada yang ganjil di sayap barat."',
    'Mas Dika nunjuk lorong barat pakai sendok teh: "Gudang ATK di Sayap Barat barusan kedengeran suara mesin fotokopi jalan sendiri padahal listriknya sepi. Hati-hati pas nyisir Sayap Barat."',
    'Mas Dika meringis pelan: "Barusan anak magang lewat depan Klinik & Mushola di Sayap Barat langsung balik kanan katanya merinding. Kalau berani, cek area sayap barat malam ini."',
    'Mas Dika bisik-bisik: "Sekring tambahan di ujung Sayap Barat deket Gudang ATK sama Studio katanya suka kedip aneh jam segini. Coba pantau Sayap Barat lebih teliti."',
  ],
};

const CALM_RUMORS: string[] = [
  'Mas Dika ngunyah tempe santai: "Kata Pak Bayu sama grup OB, lantai ini suasananya adem ayem mencurigakan sih—paling banter suara AC bocor sama cicak ngorok di plafon."',
  'Mas Dika nguap lebar: "Malam ini hawanya normal-normal aja perasaan, cuma deadline revisi kita aja yang horor. Tetap cek keliling biar gak kena prank gedung."',
  'Mas Dika nyengir tipis: "Barusan keliling sambil nganter gorengan, rasanya gak ada yang aneh-aneh amat di lantai ini—kalaupun ada bunyi tek-tek paling pipa gedung memuai."',
  'Mas Dika nyeruput air putih: "Tumben lantai ini tenang banget malam ini. Malah saking tenangnya aku jadi curiga sama suara kulkas pantry sendiri, hahaha."',
  'Mas Dika merentangkan tangan: "Menurut pantauan anak IT sih status lantai ini aman terkendali, tapi ya namanya gedung SCBD tua, tetap pake mata kepala sendiri ya!"',
];

const NOISY_CALM_RUMORS: string[] = [
  'Mas Dika agak parno: "Tadi aku sempat kaget liat bayangan di Sayap Timur, eh pas dideketin ternyata tumpukan kardus Indomie... kayaknya lantai ini aman deh, tapi coba cek lagi."',
  'Mas Dika garuk kepala: "Kupingku agak berdenging habis berdiri deket rak server, jadi tadi sempat denger suara aneh di Sayap Utara—tapi kata satpam itu cuma suara kipas angin."',
  'Mas Dika ketawa canggung: "Barusan aku nyangka printer di kantor utama gerak sendiri, ternyata kesenggol kabel rol... mending kamu pastiin sendiri pakai mata dan senter ya."',
  'Mas Dika nyengir kikuk: "Barusan aku kira ada suara langkah dari arah Mushola sama Studio di Sayap Barat, taunya sandal jepitku sendiri yang bunyi... tetap cek pakai senter ya."',
];

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function makeRng(seedValue: number): () => number {
  let state = seedValue >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getShiftShopItem(id: ShiftShopItemId): ShiftShopItem | undefined {
  return SHIFT_SHOP_ITEMS.find((item) => item.id === id);
}

/**
 * Deterministic Mas Dika gossip generator (~85% directional wing accuracy when an anomaly is active,
 * or calm/ambiguous night-shift banter when normal, never naming the exact anomaly object).
 */
export function buildMasDikaRumor(params: MasDikaRumorParams): string {
  const safeFloor = Number.isFinite(params.floor) ? Math.trunc(params.floor) : 0;
  const safeSeed = Number.isFinite(params.seed) ? Math.trunc(params.seed) : 0;
  const rng = makeRng(
    hashSeed(`dika:${safeFloor}:${safeSeed}:${params.hasAnomaly ? 1 : 0}:${params.wingHint}`)
  );
  const accuracyRoll = Math.floor(rng() * 100);
  const pick = <T>(list: T[]): T => list[Math.floor(rng() * list.length) % list.length];

  if (params.hasAnomaly) {
    if (accuracyRoll < 85) {
      return pick(WING_RUMORS[params.wingHint] ?? WING_RUMORS.office);
    }
    const alternatives: WingHintZone[] = (['office', 'north', 'east', 'west'] as WingHintZone[]).filter(
      (zone) => zone !== params.wingHint
    );
    const misdirectZone = pick(alternatives);
    return `${pick(WING_RUMORS[misdirectZone])} (Tapi kupingku juga agak pengang habis ngopi, cek sudut lain tetap wajib!)`;
  }

  if (accuracyRoll < 85) {
    return pick(CALM_RUMORS);
  }
  return pick(NOISY_CALM_RUMORS);
}
