import { SHIFT_SHOP_ITEMS, type ShiftShopItem } from './shift-shop';

export interface ShiftShopOpenParams {
  floor: number;
  cashRp: number;
  usedOnFloor: boolean;
  freeWaterUsedOnFloor: boolean;
  caffeine: number;
  sanity: number;
  photoQuotaLeft: number;
  stressShieldActive: boolean;
  hasAnomaly: boolean;
  onBuy: (item: ShiftShopItem) => { ok: boolean; message: string };
  onRewardedSupply?: () => Promise<{ ok: boolean; message: string; photoBonus?: number; caffeineBonus?: number; sanityBonus?: number }>;
  onOverlayToggle?: (open: boolean) => void;
  onClose?: () => void;
}

interface ShopLiveState {
  floor: number;
  cashRp: number;
  usedOnFloor: boolean;
  freeWaterUsedOnFloor: boolean;
  caffeine: number;
  sanity: number;
  photoQuotaLeft: number;
  stressShieldActive: boolean;
  feedbackText: string;
  feedbackTone: 'neutral' | 'ok' | 'error';
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]!));
}

function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

const WATER_TAKEN = '💧 Jatah Air Galon Kantor di lantai ini sudah diambil.';

function openingFeedback(params: ShiftShopOpenParams): string {
  if (params.freeWaterUsedOnFloor) return WATER_TAKEN;
  if (params.usedOnFloor) return 'Jatah jajan berbayar lantai ini sudah terpakai. Air Galon Kantor (Rp 0) tetap siap diambil jika darurat.';
  if (params.cashRp < 8000) return 'Saldo Lembur belum cukup untuk menu berbayar (< Rp 8.000). Tenang, Air Galon Kantor (Rp 0) selalu gratis!';
  return 'Pilih 1 menu berbayar per lantai (atau tekan tombol 1–5) untuk bekal bertahan hidup di shift malam.';
}

/**
 * Self-contained responsive in-shift Kantin / Warung Lembur Koperasi modal.
 * Does not depend on game controller globals and always balances onOverlayToggle(true/false).
 */
export class ShiftShopUI {
  private overlay: HTMLElement | null = null;
  private params: ShiftShopOpenParams | null = null;
  private state: ShopLiveState | null = null;
  private previousFocus: HTMLElement | null = null;
  private keyListenerBound: ((event: KeyboardEvent) => void) | null = null;

  isOpen(): boolean {
    return Boolean(this.overlay && this.overlay.isConnected);
  }

  open(params: ShiftShopOpenParams): void {
    if (this.overlay) {
      this.close();
    }
    this.injectStyles();

    this.previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.params = params;
    this.state = {
      floor: Math.max(1, Math.trunc(Number.isFinite(params.floor) ? params.floor : 1)),
      cashRp: Math.max(0, Math.round(Number.isFinite(params.cashRp) ? params.cashRp : 0)),
      usedOnFloor: Boolean(params.usedOnFloor),
      freeWaterUsedOnFloor: params.freeWaterUsedOnFloor,
      caffeine: clampPercent(params.caffeine),
      sanity: clampPercent(params.sanity),
      photoQuotaLeft: Math.max(
        0,
        Math.trunc(Number.isFinite(params.photoQuotaLeft) ? params.photoQuotaLeft : 0)
      ),
      stressShieldActive: Boolean(params.stressShieldActive),
      feedbackText: openingFeedback(params),
      feedbackTone: params.usedOnFloor ? 'error' : 'neutral',
    };

    const existingDom = document.getElementById('lt-shift-shop-modal');
    if (existingDom) existingDom.remove();

    const overlay = document.createElement('div');
    overlay.id = 'lt-shift-shop-modal';
    overlay.className = 'lt-shop-overlay interactive-ui';
    overlay.innerHTML = `
      <section class="lt-shop-panel" role="dialog" aria-modal="true" aria-labelledby="lt-shop-title" tabindex="-1">
        <header class="lt-shop-header">
          <div class="lt-shop-heading">
            <span class="lt-shop-kicker">KANTIN KEJUJURAN 24 JAM · BEKAL SHIFT MALAM</span>
            <h2 id="lt-shop-title">🛒 WARUNG LEMBUR KOPERASI — KANTIN LANTAI ${this.state.floor}</h2>
          </div>
          <div class="lt-shop-header-right">
            <div class="lt-shop-wallet" aria-label="Saldo Lembur">
              <span>Saldo Lembur</span>
              <strong id="lt-shop-wallet-val"></strong>
            </div>
            <button type="button" id="lt-shop-close" class="lt-shop-close" aria-label="Tutup Warung Lembur Koperasi">✕</button>
          </div>
        </header>
        <div class="lt-shop-body">
          <div id="lt-shop-pills" class="lt-shop-pills"></div>
          <div id="lt-shop-cap-banner" class="lt-shop-cap-banner" hidden></div>
          <div id="lt-shop-feedback" class="lt-shop-feedback" role="status" aria-live="polite"></div>
          <div id="lt-shop-grid" class="lt-shop-grid"></div>
        </div>
        <footer class="lt-shop-footer">
          <span>Tekan 1–5 untuk beli cepat · ESC tutup</span>
          <span>Batas 1 jajan berbayar/lantai · Air Galon Rp 0 anti soft-lock</span>
        </footer>
      </section>
    `;

    this.overlay = overlay;
    (document.getElementById('ui-root') || document.body).appendChild(overlay);

    overlay.querySelector('#lt-shop-close')?.addEventListener('click', () => this.close());
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) this.close();
    });
    overlay.addEventListener('pointerdown', (event) => event.stopPropagation());

    this.keyListenerBound = (event: KeyboardEvent) => this.handleKeyDown(event);
    window.addEventListener('keydown', this.keyListenerBound, true);

    this.render();
    params.onOverlayToggle?.(true);

    const closeBtn = overlay.querySelector<HTMLButtonElement>('#lt-shop-close');
    queueMicrotask(() => {
      if (this.overlay === overlay && closeBtn?.isConnected) {
        closeBtn.focus({ preventScroll: true });
      }
    });
  }

  close(): void {
    const overlay = this.overlay;
    if (!overlay) return;
    const params = this.params;
    const prevFocus = this.previousFocus;

    this.overlay = null;
    this.params = null;
    this.state = null;
    this.previousFocus = null;

    if (this.keyListenerBound) {
      window.removeEventListener('keydown', this.keyListenerBound, true);
      this.keyListenerBound = null;
    }

    overlay.remove();
    params?.onOverlayToggle?.(false);
    params?.onClose?.();

    if (prevFocus && prevFocus.isConnected) {
      prevFocus.focus({ preventScroll: true });
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.overlay || !this.state || !this.params) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.close();
      return;
    }

    if (event.key === 'Tab') {
      const focusables = Array.from(
        this.overlay.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]'
        )
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first || !this.overlay.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || !this.overlay.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
      event.stopPropagation();
      return;
    }

    if (
      !event.repeat &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey &&
      !event.shiftKey &&
      /^[1-5]$/.test(event.key)
    ) {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      const index = Number(event.key) - 1;
      const item = SHIFT_SHOP_ITEMS[index];
      if (!item) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.attemptPurchase(item);
    }
  }

  private isItemDisabled(item: ShiftShopItem): {
    disabled: boolean;
    reasonBadge: string;
    buttonLabel: string;
  } {
    const state = this.state!;
    const isFree = item.priceRp <= 0;

    if (!isFree && state.usedOnFloor) {
      return {
        disabled: true,
        reasonBadge: 'Sudah Jajan di Lantai Ini',
        buttonLabel: 'Sudah Jajan di Lantai Ini',
      };
    }

    if (isFree && state.freeWaterUsedOnFloor) {
      return {
        disabled: true,
        reasonBadge: 'Sudah Diambil di Lantai Ini',
        buttonLabel: 'Sudah Diambil',
      };
    }

    if (!isFree && state.cashRp < item.priceRp) {
      return {
        disabled: true,
        reasonBadge: 'Saldo Kurang',
        buttonLabel: `Saldo Kurang (${formatRupiah(item.priceRp)})`,
      };
    }

    if (isFree) {
      return {
        disabled: false,
        reasonBadge: 'GRATIS · ANTI SOFT-LOCK',
        buttonLabel: '💧 Ambil Gratis (Rp 0)',
      };
    }

    return {
      disabled: false,
      reasonBadge: 'TERSEDIA',
      buttonLabel: `🛒 Beli · ${formatRupiah(item.priceRp)}`,
    };
  }

  private attemptPurchase(item: ShiftShopItem): void {
    if (!this.state || !this.params) return;

    const status = this.isItemDisabled(item);
    if (status.disabled) {
      this.state.feedbackTone = 'error';
      if (item.priceRp > 0 && this.state.usedOnFloor) {
        this.state.feedbackText =
          '⛔ Sudah Jajan di Lantai Ini — batas 1 menu berbayar per lantai agar stok warung aman. Ambil Air Galon Kantor (Rp 0) bila masih tersedia.';
      } else if (item.id === 'air_galon' && this.state.freeWaterUsedOnFloor) {
        this.state.feedbackText = WATER_TAKEN;
      } else {
        this.state.feedbackText = `💸 Saldo Lembur kurang untuk ${item.title} (${formatRupiah(item.priceRp)}).`;
      }
      this.render();
      return;
    }

    const res = this.params.onBuy(item);
    this.state.feedbackText = res.message;
    this.state.feedbackTone = res.ok ? 'ok' : 'error';

    if (res.ok) {
      this.state.cashRp = Math.max(0, this.state.cashRp - item.priceRp);
      if (item.priceRp > 0) {
        this.state.usedOnFloor = true;
      }
      switch (item.id) {
        case 'kopi_aren':
          this.state.caffeine = clampPercent(this.state.caffeine + 40);
          this.state.sanity = clampPercent(this.state.sanity + 15);
          break;
        case 'tolak_angin':
          this.state.sanity = clampPercent(this.state.sanity + 22);
          this.state.caffeine = clampPercent(this.state.caffeine + 20);
          this.state.stressShieldActive = true;
          break;
        case 'baterai_kamera':
          this.state.photoQuotaLeft += 2;
          this.state.sanity = clampPercent(this.state.sanity + 10);
          break;
        case 'gorengan_dika':
          this.state.caffeine = clampPercent(this.state.caffeine + 15);
          break;
        case 'air_galon':
          this.state.caffeine = clampPercent(this.state.caffeine + 18);
          this.state.sanity = clampPercent(this.state.sanity + 10);
          this.state.freeWaterUsedOnFloor = true;
          break;
      }
    } else if (item.id === 'air_galon') {
      this.state.freeWaterUsedOnFloor = true;
    } else if (this.state.cashRp >= item.priceRp && item.priceRp > 0) {
      // Caller rejected paid item due to floor cap
      this.state.usedOnFloor = true;
    }

    this.render();
    const active = document.activeElement as HTMLElement | null;
    if (!active || !this.overlay?.contains(active) || (active as HTMLButtonElement).disabled) {
      this.overlay?.querySelector<HTMLButtonElement>('#lt-shop-close')?.focus({
        preventScroll: true,
      });
    }
  }

  private render(): void {
    if (!this.overlay || !this.state) return;
    const state = this.state;

    const walletEl = this.overlay.querySelector('#lt-shop-wallet-val');
    if (walletEl) walletEl.textContent = formatRupiah(state.cashRp);

    const pillsEl = this.overlay.querySelector('#lt-shop-pills');
    if (pillsEl) {
      pillsEl.innerHTML = `
        <span class="lt-shop-pill ${state.caffeine < 30 ? 'is-warn' : ''}">☕ Kafein <strong>${state.caffeine}%</strong></span>
        <span class="lt-shop-pill ${state.sanity < 35 ? 'is-warn' : ''}">🧠 Kewarasan <strong>${state.sanity}%</strong></span>
        <span class="lt-shop-pill">📸 Foto Tersisa <strong>${state.photoQuotaLeft}x</strong></span>
        ${state.stressShieldActive ? '<span class="lt-shop-pill is-shield">🛡️ Perisai Anti-Stres <strong>AKTIF</strong></span>' : ''}
      `;
    }

    const capBannerEl = this.overlay.querySelector<HTMLElement>('#lt-shop-cap-banner');
    if (capBannerEl) {
      if (state.usedOnFloor) {
        capBannerEl.hidden = false;
        capBannerEl.innerHTML =
          '<strong>🧾 Sudah Jajan di Lantai Ini:</strong> Koperasi membatasi maksimal <strong>1x pembelian berbayar per lantai</strong>.';
      } else if (state.cashRp < 8000) {
        capBannerEl.hidden = false;
        capBannerEl.innerHTML =
          '<strong>💧 Mode Tanggal Tua (Anti Soft-Lock):</strong> Menu berbayar mulai dari Rp 8.000.';
      } else {
        capBannerEl.hidden = true;
        capBannerEl.textContent = '';
      }
    }

    const feedbackEl = this.overlay.querySelector<HTMLElement>('#lt-shop-feedback');
    if (feedbackEl) {
      feedbackEl.className = `lt-shop-feedback is-${state.feedbackTone}`;
      feedbackEl.textContent = state.feedbackText;
    }

    const gridEl = this.overlay.querySelector('#lt-shop-grid');
    if (!gridEl) return;

    gridEl.innerHTML = SHIFT_SHOP_ITEMS.map((item, idx) => {
      const status = this.isItemDisabled(item);
      const isFree = item.priceRp <= 0;
      const priceText = isFree ? 'GRATIS (Rp 0)' : formatRupiah(item.priceRp);
      const stateClass = status.disabled
        ? state.usedOnFloor || isFree
          ? 'is-capped'
          : 'is-unaffordable'
        : isFree
          ? 'is-free'
          : 'is-affordable';

      return `
        <article class="lt-shop-card ${stateClass}" data-shop-card="${item.id}">
          <div class="lt-shop-card-top">
            <div class="lt-shop-card-title-wrap">
              <span class="lt-shop-key">[${idx + 1}]</span>
              <span class="lt-shop-icon" aria-hidden="true">${item.icon}</span>
              <div>
                <h3>${escapeHtml(item.title)}</h3>
                <span class="lt-shop-badge">${escapeHtml(item.badge)}</span>
              </div>
            </div>
            <div class="lt-shop-price ${isFree ? 'is-free' : ''}">${priceText}</div>
          </div>
          <p class="lt-shop-effect">${escapeHtml(item.shortEffect)}</p>
          <p class="lt-shop-flavor">${escapeHtml(item.flavor)}</p>
          <div class="lt-shop-card-foot">
            <span class="lt-shop-afford-tag">${escapeHtml(status.reasonBadge)}</span>
            <button
              type="button"
              class="lt-shop-buy-btn"
              data-shop-item="${item.id}"
              data-shop-key="${idx + 1}"
              ${status.disabled ? 'disabled aria-disabled="true"' : ''}
            >${escapeHtml(status.buttonLabel)}</button>
          </div>
        </article>
      `;
    }).join('') + (this.params?.onRewardedSupply ? `
        <article class="lt-shop-card is-free" data-shop-card="rewarded_supply">
          <div class="lt-shop-card-top">
            <div class="lt-shop-card-title-wrap">
              <span class="lt-shop-icon" aria-hidden="true">📺</span>
              <div>
                <h3>Paket Darurat Sponsor (Iklan Singkat)</h3>
                <span class="lt-shop-badge">REWARDED · OPSIONAL</span>
              </div>
            </div>
            <div class="lt-shop-price is-free">GRATIS (IKLAN)</div>
          </div>
          <p class="lt-shop-effect">+2 Baterai Kamera · +35% Kafein · +15% Kewarasan</p>
          <p class="lt-shop-flavor">Tonton 1 iklan singkat untuk isi ulang kamera &amp; stamina tanpa memotong Saldo Lembur.</p>
          <div class="lt-shop-card-foot">
            <span class="lt-shop-afford-tag">OPSIONAL · TANPA POTONG SALDO</span>
            <button type="button" class="lt-shop-buy-btn" data-shop-rewarded="1">📺 Tonton Iklan · Klaim Paket</button>
          </div>
        </article>
      ` : '');

    gridEl.querySelectorAll<HTMLButtonElement>('[data-shop-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.shopItem;
        const item = SHIFT_SHOP_ITEMS.find((entry) => entry.id === id);
        if (item) this.attemptPurchase(item);
      });
    });

    const rewardedBtn = gridEl.querySelector<HTMLButtonElement>('[data-shop-rewarded]');
    if (rewardedBtn && this.params?.onRewardedSupply) {
      rewardedBtn.addEventListener('click', () => {
        if (!this.params?.onRewardedSupply || !this.state) return;
        rewardedBtn.disabled = true;
        rewardedBtn.textContent = 'Memuat iklan…';
        void this.params.onRewardedSupply().then((res) => {
          if (!this.state || !this.overlay) return;
          this.state.feedbackText = res.message;
          this.state.feedbackTone = res.ok ? 'ok' : 'error';
          if (res.ok) {
            this.state.photoQuotaLeft += res.photoBonus ?? 2;
            this.state.caffeine = clampPercent(this.state.caffeine + (res.caffeineBonus ?? 35));
            this.state.sanity = clampPercent(this.state.sanity + (res.sanityBonus ?? 15));
          }
          this.render();
        });
      });
    }
  }

  private injectStyles(): void {
    if (document.getElementById('lt-shop-styles')) return;
    const style = document.createElement('style');
    style.id = 'lt-shop-styles';
    style.textContent = `
      .lt-shop-overlay {
        position: fixed;
        inset: 0;
        z-index: 162;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(12px, var(--safe-top, 0px)) max(12px, var(--safe-right, 0px)) max(12px, var(--safe-bottom, 0px)) max(12px, var(--safe-left, 0px));
        background: rgba(2, 8, 12, 0.84);
        backdrop-filter: blur(6px);
        pointer-events: auto;
        touch-action: pan-y;
      }
      .lt-shop-panel {
        width: min(760px, 100%);
        max-height: calc(100dvh - max(24px, env(safe-area-inset-top, 0px) + env(safe-area-inset-bottom, 0px)));
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border: 1px solid #59725d;
        border-radius: 12px;
        background: #0d191b;
        color: #dce6de;
        box-shadow: 0 26px 96px rgba(0, 0, 0, 0.78);
        font-family: 'JetBrains Mono', 'Courier New', monospace;
      }
      .lt-shop-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 18px 22px;
        border-bottom: 1px solid #2b443e;
        background: linear-gradient(110deg, #1b322b, #102024);
        flex-shrink: 0;
      }
      .lt-shop-heading { min-width: 0; }
      .lt-shop-kicker {
        display: block;
        font-size: 9px;
        font-weight: 700;
        letter-spacing: 1px;
        color: #b4c9a8;
      }
      .lt-shop-header h2 {
        margin: 6px 0 0;
        font-family: 'Space Grotesk', sans-serif;
        font-size: 20px;
        line-height: 1.25;
        color: #f3ecd1;
      }
      .lt-shop-header-right {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }
      .lt-shop-wallet {
        padding: 6px 11px;
        border: 1px solid #597251;
        border-radius: 8px;
        background: #142721;
        text-align: right;
      }
      .lt-shop-wallet span {
        display: block;
        font-size: 8px;
        letter-spacing: 0.6px;
        text-transform: uppercase;
        color: #9cb89f;
      }
      .lt-shop-wallet strong {
        display: block;
        margin-top: 2px;
        font-size: 13px;
        color: #e6d79b;
        white-space: nowrap;
      }
      .lt-shop-close {
        width: 40px;
        height: 40px;
        min-width: 40px;
        border: 1px solid #557064;
        border-radius: 8px;
        background: #172b28;
        color: #e2ebe2;
        font-size: 17px;
        cursor: pointer;
      }
      .lt-shop-close:hover { background: #26413c; border-color: #c2d4b5; }
      .lt-shop-body {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        touch-action: pan-y;
        -webkit-overflow-scrolling: touch;
        padding: 16px 22px 20px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .lt-shop-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .lt-shop-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 10px;
        border: 1px solid #38544b;
        border-radius: 999px;
        background: #132524;
        font-size: 11px;
        color: #c6d7cb;
      }
      .lt-shop-pill strong { color: #f0e7c8; }
      .lt-shop-pill.is-warn { border-color: #b4745c; background: #331e1b; color: #f3c8b6; }
      .lt-shop-pill.is-shield { border-color: #6b9d7b; background: #183225; color: #c7ecd0; }
      .lt-shop-cap-banner {
        padding: 10px 13px;
        border: 1px solid #8a7748;
        border-radius: 8px;
        background: #2b2719;
        color: #eadcb2;
        font-size: 11px;
        line-height: 1.55;
      }
      .lt-shop-cap-banner[hidden] { display: none; }
      .lt-shop-feedback {
        padding: 11px 13px;
        border: 1px solid #35504a;
        border-radius: 8px;
        background: #122324;
        color: #c8d8cf;
        font-size: 12px;
        line-height: 1.6;
      }
      .lt-shop-feedback.is-ok {
        border-color: #6d9e77;
        background: #152d22;
        color: #daf2dc;
      }
      .lt-shop-feedback.is-error {
        border-color: #b67b5e;
        background: #30201b;
        color: #f4d3be;
      }
      .lt-shop-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 11px;
      }
      .lt-shop-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 13px;
        border: 1px solid #36504a;
        border-radius: 10px;
        background: #112124;
      }
      .lt-shop-card.is-free {
        grid-column: 1 / -1;
        border-color: #4f8572;
        background: linear-gradient(120deg, #122929, #132225);
      }
      .lt-shop-card.is-capped,
      .lt-shop-card.is-unaffordable {
        opacity: 0.78;
        border-color: #3b4646;
        background: #10191b;
      }
      .lt-shop-card-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
      }
      .lt-shop-card-title-wrap {
        display: flex;
        align-items: flex-start;
        gap: 7px;
        min-width: 0;
      }
      .lt-shop-key {
        flex-shrink: 0;
        padding: 2px 5px;
        border: 1px solid #516b62;
        border-radius: 4px;
        font-size: 10px;
        color: #b9ccb8;
      }
      .lt-shop-icon {
        font-size: 20px;
        line-height: 1.1;
        flex-shrink: 0;
      }
      .lt-shop-card-title-wrap h3 {
        margin: 0;
        font-size: 13px;
        line-height: 1.35;
        color: #f0ead2;
      }
      .lt-shop-badge {
        display: inline-block;
        margin-top: 3px;
        padding: 2px 6px;
        border-radius: 4px;
        background: #1e3533;
        color: #9ecbb8;
        font-size: 9px;
        font-weight: 700;
        letter-spacing: 0.5px;
      }
      .lt-shop-price {
        flex-shrink: 0;
        font-size: 12px;
        font-weight: 700;
        color: #e7d698;
        white-space: nowrap;
      }
      .lt-shop-price.is-free { color: #8be0b8; }
      .lt-shop-effect {
        margin: 0;
        font-size: 11px;
        font-weight: 700;
        line-height: 1.45;
        color: #bfe4c8;
      }
      .lt-shop-flavor {
        margin: 0;
        font-size: 11px;
        line-height: 1.5;
        color: #99b2aa;
        flex: 1 1 auto;
      }
      .lt-shop-card-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-top: 8px;
        border-top: 1px solid #263b3a;
      }
      .lt-shop-afford-tag {
        font-size: 10px;
        color: #9fb7ad;
      }
      .lt-shop-card.is-capped .lt-shop-afford-tag { color: #e2b88d; }
      .lt-shop-card.is-unaffordable .lt-shop-afford-tag { color: #d8a293; }
      .lt-shop-buy-btn {
        min-height: 44px;
        padding: 9px 13px;
        border: 1px solid #a7bd8d;
        border-radius: 7px;
        background: #cdd5ad;
        color: #15251d;
        font: 700 11px 'JetBrains Mono', 'Courier New', monospace;
        cursor: pointer;
        white-space: nowrap;
      }
      .lt-shop-buy-btn:hover:not(:disabled) {
        background: #e7e4ba;
      }
      .lt-shop-buy-btn:disabled {
        background: #1b2729;
        border-color: #3f4e50;
        color: #96a8aa;
        cursor: default;
      }
      .lt-shop-overlay button:focus-visible {
        outline: 2px solid #eedb9c;
        outline-offset: 2px;
      }
      .lt-shop-footer {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        padding: 11px 22px;
        border-top: 1px solid #273e3a;
        background: #0b1517;
        color: #88a499;
        font-size: 9px;
        flex-shrink: 0;
      }
      @media (max-width: 640px) {
        .lt-shop-overlay {
          padding: max(8px, var(--safe-top, 0px)) max(8px, var(--safe-right, 0px)) max(8px, var(--safe-bottom, 0px)) max(8px, var(--safe-left, 0px));
        }
        .lt-shop-panel {
          max-height: calc(100dvh - max(16px, env(safe-area-inset-top, 0px) + env(safe-area-inset-bottom, 0px)));
          border-radius: 10px;
        }
        .lt-shop-header {
          padding: 12px 14px;
          flex-wrap: wrap;
          gap: 10px;
        }
        .lt-shop-header h2 { font-size: 16px; }
        .lt-shop-header-right {
          width: 100%;
          justify-content: space-between;
        }
        .lt-shop-wallet { text-align: left; }
        .lt-shop-body { padding: 12px 14px 16px; gap: 10px; }
        .lt-shop-grid { grid-template-columns: 1fr; }
        .lt-shop-card.is-free { grid-column: auto; }
        .lt-shop-card-foot { flex-wrap: wrap; }
        .lt-shop-buy-btn { width: 100%; }
        .lt-shop-footer {
          padding: 9px 14px;
          flex-direction: column;
          gap: 3px;
          font-size: 8px;
        }
      }
      @media (max-height: 500px) {
        .lt-shop-overlay {
          padding: 6px max(10px, var(--safe-right, 0px)) 6px max(10px, var(--safe-left, 0px));
        }
        .lt-shop-panel { max-height: calc(100dvh - 12px); }
        .lt-shop-header { padding: 9px 14px; }
        .lt-shop-header h2 { font-size: 15px; margin-top: 3px; }
        .lt-shop-body { padding: 10px 14px 14px; gap: 8px; }
        .lt-shop-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .lt-shop-card { padding: 10px; gap: 6px; }
        .lt-shop-card.is-free { grid-column: 1 / -1; }
        .lt-shop-buy-btn { min-height: 40px; padding: 7px 10px; font-size: 10px; }
        .lt-shop-footer { padding: 7px 14px; }
      }
    `;
    document.head.appendChild(style);
  }
}

export function mountShiftShopModal(params: ShiftShopOpenParams): ShiftShopUI {
  const ui = new ShiftShopUI();
  ui.open(params);
  return ui;
}
