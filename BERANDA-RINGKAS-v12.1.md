# Lembur Terakhir v12.1 — Beranda Ringkas

Beranda awal berfokus pada judul, pilihan shift, dan satu tombol **Mulai shift**. Pengaturan identitas, panduan panjang, dompet, koperasi, lencana, arsip, dan riwayat tidak lagi memenuhi layar pertama.

## Alur awal

1. Pilih Normal, Kilat, Harian, atau Abadi. Penjelasan singkat mengikuti pilihan.
2. Tekan **Mulai shift**. Pengaturan bawaan dapat langsung dipakai.
3. Jika diperlukan, buka salah satu bagian tambahan:
   - **Pengaturan shift**: nama perusahaan, atasan, pemain, serta kontrol sentuh/keyboard.
   - **Cara bermain**: tiga aturan utama, kontrol, dan penjelasan singkat eksplorasi opsional.
   - **Profil & koleksi**: profil, saldo, koperasi, lencana, riwayat/ending, dan arsip anomali.

Ketiga bagian tambahan tertutup saat beranda dibuka. Membuka satu bagian menutup bagian lainnya. Nilai isian tetap tersimpan ketika bagian dilipat. Tab profil mendukung tombol panah, Home, dan End.

Tantangan teman tetap menampilkan seed serta tombol Acak. Shift Harian memakai seed WIB dan catatan harian. Pembelian perk, bantuan dana, arsip, dan progres profil tetap tersedia melalui bagian Profil & koleksi. Pengaturan radio juga dipertahankan ketika kembali ke beranda dari shift sebelumnya.

Perubahan berfokus pada beranda. Kontrol permainan dan Mode Fokus tetap mengikuti versi sebelumnya.

Build produksi `npm run build` lulus. Pengujian lima ukuran layar, keyboard/sentuh, seluruh mode, seed, identitas, koperasi/perk, profil, arsip, dan penyimpanan pengaturan lulus tanpa error runtime. Smoke build produksi pada desktop dan HP 360×640 juga lulus.

Snapshot sebelum perubahan tersedia di workspace Codex: `backups/lembur-terakhir-before-simple-home-2026-11-13.tar.gz`. Patch, laporan verifikasi, dan tangkapan layar disimpan dalam direktori `artifacts` workspace.
