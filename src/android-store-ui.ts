/**
 * Android Google Play F2P Hybrid Store & Chapter Unlock Modal.
 * Strictly renders ONLY when running on the Android channel (`monetization.detectChannel() === 'android'`).
 * Completely inert on Paid PC / Steam / Direct Web / Demo builds.
 */
import { monetization } from './monetization-sdk';
import { unlockAllCosmeticSkins } from './cosmetics';
import { text } from './language';

export interface AndroidStoreCallbacks {
  onUnlocked?: () => void;
  onToast?: (message: string) => void;
}

export function isAndroidF2P(): boolean {
  return monetization.detectChannel() === 'android';
}

export function openAndroidStoreModal(callbacks: AndroidStoreCallbacks = {}): void {
  if (!isAndroidF2P()) return;
  const existing = document.getElementById('lt-android-store-modal');
  if (existing) existing.remove();

  const unlocked = monetization.isFullUnlocked();
  const modal = document.createElement('div');
  modal.id = 'lt-android-store-modal';
  modal.className = 'lt-dossier-overlay interactive-ui';
  modal.innerHTML = `
    <section class="lt-dossier-box" role="dialog" aria-modal="true" aria-labelledby="lt-android-store-title" style="max-width:560px">
      <div class="lt-dossier-header">
        <div>
          <div class="lt-title-badge">GOOGLE PLAY STORE · LEMBUR TERAKHIR</div>
          <h3 id="lt-android-store-title">${text('🔓 Buka Semua Bab & Bebas Iklan', '🔓 Unlock Full Game & Remove Ads')}</h3>
        </div>
        <button id="lt-android-store-close" class="lt-btn lt-btn-small lt-btn-danger" type="button">✕</button>
      </div>
      <div style="display:grid;gap:12px;padding:16px">
        <p style="font-size:12px;line-height:1.65;color:#cbd5e1;margin:0">
          ${text(
            'Shift Klasik & Prolog Kantor gratis selamanya. Dukung developer indie Indonesia untuk membuka seluruh cerita panjang & menghapus semua iklan.',
            'Classic Shift & Office Prologue are free forever. Unlock the complete narrative campaign and remove all ads with a one-time purchase.',
          )}
        </p>
        <article style="padding:14px;border:1px solid #d1c58d;border-radius:8px;background:#152c21">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <strong style="color:#f4e9be">${text('Edisi Lengkap + Bebas Iklan', 'Full Edition + Ad-Free')}</strong>
            <span style="font-weight:800;color:#86efac">${text('Rp 35.000', 'US$3.99')}</span>
          </div>
          <p style="font-size:11px;margin:6px 0 12px;color:#cbd8be">
            ${text('Semua 50 misi Penunggu Jam Nol, Bus Terakhir, Terminal Subuh, Bagasi, Penginapan Transit (38 kasus) + 0 iklan selamanya.', 'All 50 Zero Hour missions, Night Bus, Dawn Terminal, Baggage, Transit Hotel (38 cases) + zero ads forever.')}
          </p>
          <button type="button" class="lt-btn lt-btn-primary" data-iap-sku="lembur_full_unlock" ${unlocked ? 'disabled' : ''}>
            ${unlocked ? text('✅ Sudah Terbuka', '✅ Already Unlocked') : text('🔓 Beli Sekarang (Google Play)', '🔓 Unlock Now (Google Play)')}
          </button>
        </article>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <article style="padding:12px;border:1px solid #496656;border-radius:8px;background:#10221a">
            <strong style="font-size:12px;color:#e8dfba">${text('DLC Arsip Kasus Vol. 1 & 2', 'Case Archive DLC Vol. 1 & 2')}</strong>
            <p style="font-size:10px;margin:6px 0 10px;color:#a8bfb0">${text('14 bab ekspansi luar gedung.', '14 standalone expansion chapters.')}</p>
            <button type="button" class="lt-btn lt-btn-secondary" data-iap-sku="lembur_dlc_vol1" style="font-size:11px">${text('Rp 25.000', 'US$2.49')}</button>
          </article>
          <article style="padding:12px;border:1px solid #496656;border-radius:8px;background:#10221a">
            <strong style="font-size:12px;color:#e8dfba">${text('Paket Skin Senter & Kamera', 'Flashlight & Camera Skin Pack')}</strong>
            <p style="font-size:10px;margin:6px 0 10px;color:#a8bfb0">${text('Buka langsung semua skin senter horor.', 'Instant unlock for all horror flashlight skins.')}</p>
            <button type="button" class="lt-btn lt-btn-secondary" data-iap-sku="lembur_skin_pack" style="font-size:11px">${text('Rp 15.000', 'US$1.49')}</button>
          </article>
        </div>
        <button type="button" id="lt-android-restore" class="lt-btn lt-btn-secondary" style="font-size:11px">
          ${text('🔄 Pulihkan Pembelian (Restore Purchases)', '🔄 Restore Purchases')}
        </button>
        <p id="lt-android-store-status" role="status" style="font-size:11px;color:#f3e8be;margin:0"></p>
      </div>
    </section>
  `;

  (document.getElementById('ui-root') || document.body).appendChild(modal);
  const statusEl = modal.querySelector('#lt-android-store-status')!;
  const close = () => modal.remove();
  modal.querySelector('#lt-android-store-close')?.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  modal.querySelectorAll<HTMLButtonElement>('[data-iap-sku]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sku = btn.dataset.iapSku as 'lembur_full_unlock' | 'lembur_dlc_vol1' | 'lembur_skin_pack';
      btn.disabled = true;
      statusEl.textContent = text('Menghubungkan ke Google Play…', 'Connecting to Google Play…');
      const ok = await monetization.purchaseSku(sku);
      if (ok) {
        if (sku === 'lembur_skin_pack') unlockAllCosmeticSkins();
        statusEl.textContent = text('✅ Pembelian berhasil! Terima kasih telah mendukung Lembur Terakhir.', '✅ Purchase successful! Thank you for supporting Lembur Terakhir.');
        callbacks.onToast?.(statusEl.textContent);
        callbacks.onUnlocked?.();
      } else {
        btn.disabled = false;
        statusEl.textContent = text('Pembelian dibatalkan atau Google Play belum tersedia di perangkat ini.', 'Purchase cancelled or Google Play Billing is unavailable on this device.');
      }
    });
  });

  modal.querySelector('#lt-android-restore')?.addEventListener('click', async () => {
    statusEl.textContent = text('Memeriksa riwayat Google Play…', 'Checking Google Play history…');
    try {
      const restored = await window.LemburNativeBridge?.restorePurchases?.();
      if (Array.isArray(restored) && restored.length > 0) {
        if (restored.includes('lembur_skin_pack')) unlockAllCosmeticSkins();
        statusEl.textContent = text(`✅ ${restored.length} pembelian dipulihkan.`, `✅ Restored ${restored.length} purchase(s).`);
        callbacks.onUnlocked?.();
      } else {
        statusEl.textContent = text('Tidak ada pembelian sebelumnya yang ditemukan.', 'No previous purchases found.');
      }
    } catch {
      statusEl.textContent = text('Gagal memulihkan pembelian. Coba lagi saat online.', 'Failed to restore purchases. Please retry online.');
    }
  });
}
