import type { EpisodeChoice, EpisodeState } from './episode';
import type { OutdoorState } from './outdoor-chapter';

interface IndoorStep {
  title: string;
  done: (s: EpisodeState) => boolean;
  stationId?: string;
  detail?: string;
  guide?: (s: EpisodeState) => {stationId:string;detail:string};
}
export interface CampaignStep extends Omit<IndoorStep, 'done'> {
  done: (s: EpisodeState, outdoor: OutdoorState, phase: string, lobbyReady: boolean) => boolean;
}

const investigation: IndoorStep[] = [
  {title:'Baca buku absen di resepsionis', done:s=>s.register},
  {title:'Segel nama Laras atau buat salinan absennya', done:s=>!!s.depth.evidencePolicy},
  {title:'Hubungi tim lewat interkom pos satpam', done:s=>!!s.depth.approach},
  {title:'Ambil sekring di loker gudang ATK', done:s=>s.fuse},
  {title:'Pasang sekring di panel genset', done:s=>s.powered},
  {title:'Periksa log divisi yang ditunjuk catatan shift', done:s=>s.depth.routeRead},
  {title:'Foto kuntilanak di taman atrium', done:s=>s.photos.includes('hantu_kuntilanak_atrium')},
  {title:'Ambil kartu servis dari tempat kurir meninggalkan kesaksian', done:s=>s.card},
  {title:'Baca daftar pasien yang hilang di klinik', stationId:'mystery_clinic_file', detail:'Di lemari klinik, baca berkas Laras dan ingat huruf gelangnya.', done:s=>s.casework.clinic.file},
  {title:'Periksa baki gelang pasien', stationId:'mystery_clinic_tag', detail:'Di sisi lain klinik, periksa baki berisi gelang A, B, dan C.', done:s=>s.casework.clinic.tag},
  {title:'Cocokkan gelang Laras dengan daftar pasien', stationId:'mystery_clinic_pair', detail:'Gunakan penanda gelang di klinik sampai hurufnya cocok dengan berkas.', done:s=>s.casework.clinic.matched},
  {title:'Pulihkan nama pasien atau segel berkas medisnya', stationId:'mystery_clinic_pair', detail:'Tetap dekat penanda gelang. Tekan Interaksi untuk memilih nasib berkas klinik.', done:s=>!!s.casework.clinic.choice},
  {title:'Putar rekaman shift lama di studio', stationId:'mystery_studio_tape', detail:'Dengarkan tiga ketukan di meja studio. Urutannya juga muncul pada pesan.', done:s=>s.casework.studio.heard},
  {title:'Ulangi tiga ketukan di konsol studio', stationId:'mystery_studio_console', detail:'Berdiri di dekat konsol. Tekan Interaksi lalu tiga angka sesuai rekaman.', done:s=>s.casework.studio.solved},
  {title:'Simpan salinan suara atau hapus suara pancingan', stationId:'mystery_studio_console', detail:'Dekat konsol studio, tekan Interaksi dan tentukan nasib rekaman yang sudah dipisahkan.', done:s=>!!s.casework.studio.choice},
  {title:'Baca pesan terakhir di rak pantry', stationId:'mystery_pantry_note', detail:'Periksa rak pantry untuk mencari pesan yang ditinggalkan sebelum shift berakhir.', done:s=>s.casework.pantry.note},
  {title:'Nyalakan lampu pemeriksa UV di pantry', stationId:'mystery_pantry_lamp', detail:'Gunakan lampu pemeriksa di meja bernoda.', done:s=>s.casework.pantry.lamp},
  {title:'Periksa noda di bawah UV untuk membaca nama penerima', stationId:'mystery_pantry_lamp', detail:'Saat lampu menyala, gunakan lagi pemeriksa noda untuk menyingkap tulisan.', done:s=>s.casework.pantry.trace},
  {title:'Sampaikan pesan ke Tia atau arsipkan untuk audit', stationId:'mystery_pantry_lamp', detail:'Di dekat lampu pantry, tekan Interaksi untuk memilih tujuan pesan.', done:s=>!!s.casework.pantry.choice},
  {title:'Turun ke B2 dan baca diagram tekanan', stationId:'pressure_clue', detail:'Dengan kartu servis, naik lift B2 dari genset. Baca target tekanan di ruang kontrol.', done:s=>s.depth.pressureRead},
  {title:'Atur katup masuk dan buang, lalu verifikasi tekanan', stationId:'pressure_check', detail:'Sesuaikan kedua katup dengan diagram B2. Gunakan panel Verifikasi saat meter menunjukkan tekanan sasaran.', done:s=>s.depth.pressureSolved},
  {title:'Ambil rekaman identitas Laras dari arsip B2', done:s=>s.tape},
  {title:'Buktikan identitas penunggu atrium', stationId:'deduction_board', detail:'Di Tas, tautkan absensi, foto penunggu, dan suara Laras pada pertanyaan identitas. Lalu pilih siapa penunggunya.', done:s=>s.casework.deductions.identity.rewarded},
  {title:'Susun laporan Jam Nol di terminal kantor', done:s=>s.report},
  {title:'Buktikan apa yang dihapus Proyek Jam Nol', stationId:'deduction_board', detail:'Di papan deduksi dalam Tas, hubungkan absensi, log divisi, dan laporan kantor. Ajukan kesimpulan tentang proyek.', done:s=>s.casework.deductions.deletion.rewarded},
  {title:'Tangkap pulsa kanal A di rooftop', stationId:'antenna_scan', detail:'Naik lift rooftop dari genset. Gunakan penerima antena untuk merekam jumlah pulsa A.', done:s=>s.depth.antennaScans>=1},
  {title:'Rekam pola kanal B', stationId:'antenna_scan', detail:'Gunakan lagi penerima antena untuk mendengar pulsa B. Transkrip tersimpan di Tas.', done:s=>s.depth.antennaScans>=2},
  {title:'Rekam pola kanal C', stationId:'antenna_scan', detail:'Gunakan penerima untuk ketiga kalinya. Bandingkan hasilnya dengan dua kanal sebelumnya.', done:s=>s.depth.antennaScans>=3},
  {title:'Setel tiga kanal dan verifikasi antena', stationId:'tune', detail:'Putar penyetel A, B, dan C sesuai transkrip pulsa masing-masing, lalu gunakan Verifikasi.', done:s=>s.antenna},
  {title:'Dengarkan cerita Mira tentang kartu adiknya', stationId:'rescue_mira', detail:'Dekati Mira di rooftop. Tekan Interaksi di dekat Mira lalu pilih Dengarkan kisah.', done:s=>s.casework.arcs.mira.talked},
  {title:'Periksa kartu identitas berlapis di kabin lift', stationId:'arc_mira_badge', detail:'Cari kartu di kabin lift rooftop. Periksa dua nama yang tertutup stempel Jam Nol.', done:s=>s.casework.arcs.mira.inspected},
  {title:'Bantu Mira melindungi atau menerbitkan nama itu', stationId:'rescue_mira', detail:'Kembali ke Mira. Tekan Interaksi dan pilih keputusan pribadinya setelah memeriksa kartu.', done:s=>!!s.casework.arcs.mira.decision},
  {title:'Dengarkan kesaksian Anton tentang suaranya', stationId:'rescue_anton', detail:'Dekati Anton di rooftop. Tekan Interaksi lalu Dengarkan kisah.', done:s=>s.casework.arcs.anton.talked},
  {title:'Baca catatan teknisi tentang kanal pribadi Anton', stationId:'arc_anton_note', detail:'Periksa catatan teknisi radio di rooftop. Ingat nomor kanal pribadi Anton.', done:s=>s.casework.arcs.anton.inspected},
  {title:'Setel radio pribadi Anton dan verifikasi suaranya', stationId:'arc_anton_dial', detail:'Putar penyetel radio pribadi ke kanal pada catatan. Lalu gunakan panel Verifikasi Suara di sebelahnya.', done:s=>s.casework.arcs.anton.checked},
  {title:'Tentukan apakah salinan suara Anton disimpan atau dihapus', stationId:'rescue_anton', detail:'Kembali ke Anton dan tekan Interaksi. Pilih keputusan untuk rekaman yang memuat suaranya.', done:s=>!!s.casework.arcs.anton.decision},
  {title:'Simpulkan cara memutus pengulangan Laras', stationId:'protect', detail:'Buka Tas di tempatmu. Tautkan suara Laras, transkrip tiga kanal, dan laporan pada deduksi terakhir, lalu pilih kesimpulan.', done:s=>s.casework.deductions.release.rewarded},
];

export function pendingRadioMission(s: EpisodeState) {
  return investigation.find(step => !step.done(s));
}

const branch: Record<EpisodeChoice, IndoorStep[]> = {
  protect: [
    {title:'Nyalakan lampu jalur pengawalan',stationId:'finale_beacon',detail:'Gunakan lampu pengawalan di rooftop, dekat gerbang helipad.', done:s=>s.casework.finale.beacon},
    ...(['mira','anton','tia'] as const).map(id=>({
      title:'Antar '+({mira:'Mira',anton:'Anton',tia:'Tia'}[id])+' ke garis aman helipad',
      done:(s:EpisodeState)=>s.crew[id]==='safe',
      guide:(s:EpisodeState)=>s.crew[id]==='following'&&s.casework.arcs[id].panic<70
        ? {stationId:'depart',detail:'Buka gerbang helipad dan berjalan dekat rekan sampai ia melewati garis hijau. Nyalakan senter untuk menahan bayangan.'}
        : {stationId:'rescue_'+id,detail:'Dekati rekan, buka Tas dan pilih Ikut. Gunakan Tenangkan jika ia panik, lalu dampingi ke helipad.'},
    })),
  ],
  expose: [
    {title:'Aktifkan uplink audit di rooftop', done:s=>s.casework.finale.transmitting||s.casework.finale.complete},
    {title:'Selaraskan relay A', done:s=>s.casework.finale.relays[0]},
    {title:'Selaraskan relay B', done:s=>s.casework.finale.relays[1]},
    {title:'Jaga konsol sampai audit menerima siaran', done:s=>s.casework.finale.complete},
  ],
  release: [
    {title:'Kembalikan nama Laras dan konfirmasi radio pembebasan', guide:s=>s.named
      ? {stationId:'release',detail:'Kembali ke radio pembebasan di rooftop dan siarkan nama Laras.'}
      : {stationId:'name',detail:'Letakkan identitas Laras pada penanda di depan kolam atrium, lalu kembali ke radio pembebasan.'}, done:s=>s.choice==='release'},
    {title:'Letakkan fragmen absensi di penanda pertama', stationId:'finale_return_0', detail:'Di atrium, letakkan absensi pada penanda pertama. Lonceng taman bisa mengalihkan bayangan.',done:s=>s.casework.finale.returned[0]},
    {title:'Kembalikan fragmen suara ke penanda kedua', stationId:'finale_return_1', detail:'Bawa rekaman suara ke penanda kedua di taman atrium.',done:s=>s.casework.finale.returned[1]},
    {title:'Kembalikan fragmen kesaksian ke penanda ketiga', stationId:'finale_return_2', detail:'Lengkapi identitas Laras dengan kesaksian pada penanda terakhir di atrium.',done:s=>s.casework.finale.returned[2]},
  ],
};

const endings: CampaignStep[] = [
  {title:'Gunakan panel evakuasi di helipad', done:s=>s.finished},
  {title:'Ambil surat jalan di pos kurir', done:(_s,o)=>o.pass},
  {title:'Temukan baterai gerbang di gang servis', done:(_s,o)=>o.cell},
  {title:'Pasang baterai dan hidupkan panel gerbang', done:(_s,o)=>o.gate},
  {title:'Buka jalan ke halte dan baca aturan lampu', done:(_s,o)=>o.signal},
  {title:'Seberangi halte dan naik angkutan pagi', done:(_s,o)=>o.finished},
  {title:'Serahkan kartu atau bukti, atau antar rekan melintasi garis hijau lobi', done:(_s,_o,phase,ready)=>ready||phase==='victory'},
  {title:'Gunakan pintu KELUAR untuk mengakhiri shift', done:(_s,_o,phase)=>phase==='victory'},
];
const radio: IndoorStep = {title:'Pilih jalur radio untuk tim, audit, atau Laras',done:s=>!!s.choice||s.requestedRelease};
const previewBranch = branch.protect.map((step,i)=>({
  title:[step.title,branch.expose[i].title,branch.release[i].title].join(' / '),done:()=>false,
}));
function route(steps: IndoorStep[]): CampaignStep[] { return [...investigation,radio,...steps,...endings]; }
export const campaignRoutes = {preview:route(previewBranch),protect:route(branch.protect),expose:route(branch.expose),release:route(branch.release)};
