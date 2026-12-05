import { gameStorage } from './game-storage';
import { text } from './language';
import { DEFAULT_POST_FX, type PostFxPrefs } from './visuals';

/** Own key: never touches save slots, checkpoints or the v16 comfort record. */
export const POST_FX_STORAGE_KEY = 'lembur_terakhir_post_fx_v90';

export function loadPostFxPrefs(storage: Pick<Storage, 'getItem'> | null = gameStorage): PostFxPrefs {
  try {
    const raw = JSON.parse(storage?.getItem(POST_FX_STORAGE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_POST_FX };
    return {
      bloom: raw.bloom !== false,
      filmGrain: raw.filmGrain !== false,
      lensEffects: raw.lensEffects !== false,
    };
  } catch { return { ...DEFAULT_POST_FX }; }
}

export function savePostFxPrefs(prefs: PostFxPrefs, storage: Pick<Storage, 'setItem'> | null = gameStorage): boolean {
  try { storage?.setItem(POST_FX_STORAGE_KEY, JSON.stringify(prefs)); return true; } catch { return false; }
}

const OPTIONS: Array<{ key: keyof PostFxPrefs; label: string; hint: string }> = [
  { key: 'bloom', label: text('Pendar lampu', 'Lamp glow'), hint: text('Cahaya lembut di lampu TL dan layar.', 'Soft glow on fluorescent tubes and screens.') },
  { key: 'filmGrain', label: text('Butiran film', 'Film grain'), hint: text('Bintik halus di area gelap.', 'Fine grain in dark areas.') },
  { key: 'lensEffects', label: text('Efek lensa saat tegang', 'Lens tension effects'), hint: text('Tepi layar menyempit dan bergeser warna saat penunggu dekat.', 'The screen edges close in and split colour when something is near.') },
];

/**
 * Adds three cinematic toggles under the shift settings' quality buttons. The
 * settings modal is rebuilt by the HUD, so a MutationObserver re-attaches them.
 */
export class CinematicSettingsUI {
  private prefs: PostFxPrefs;
  private observer: MutationObserver;
  constructor(private onChange: (prefs: PostFxPrefs) => void) {
    this.prefs = loadPostFxPrefs();
    this.injectStyles();
    this.observer = new MutationObserver(() => this.attach());
    this.observer.observe(document.getElementById('ui-root') || document.body, { childList: true, subtree: true });
    this.attach();
  }

  getPrefs(): PostFxPrefs { return { ...this.prefs }; }

  private attach(): void {
    const group = document.getElementById('lt-quality-group');
    if (!group || group.parentElement?.querySelector('.lt-cinematic-fx')) return;
    const box = document.createElement('fieldset');
    box.className = 'lt-cinematic-fx';
    const legend = document.createElement('legend');
    legend.textContent = text('Efek sinematik (Standar & Ultra)', 'Cinematic effects (Standard & Ultra)');
    box.append(legend);
    for (const option of OPTIONS) {
      const label = document.createElement('label');
      label.className = 'lt-cinematic-fx-option';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.postFx = option.key;
      input.checked = this.prefs[option.key];
      input.addEventListener('change', () => {
        this.prefs = { ...this.prefs, [option.key]: input.checked };
        savePostFxPrefs(this.prefs);
        this.onChange(this.getPrefs());
      });
      const copy = document.createElement('span');
      const strong = document.createElement('strong');
      strong.textContent = option.label;
      const hint = document.createElement('small');
      hint.textContent = option.hint;
      copy.append(strong, hint);
      label.append(input, copy);
      box.append(label);
    }
    group.insertAdjacentElement('afterend', box);
  }

  private injectStyles(): void {
    if (document.getElementById('lt-cinematic-fx-style')) return;
    const style = document.createElement('style');
    style.id = 'lt-cinematic-fx-style';
    style.textContent = `
      .lt-cinematic-fx{margin:10px 0 0;padding:8px 10px 6px;border:1px solid #3a4a44;border-radius:6px;display:grid;gap:6px}
      .lt-cinematic-fx legend{padding:0 4px;color:#cbd5c0;font:600 11px/1.4 monospace;letter-spacing:.04em}
      .lt-cinematic-fx-option{display:flex;gap:9px;align-items:flex-start;cursor:pointer;min-height:32px}
      .lt-cinematic-fx-option input{margin-top:3px;width:18px;height:18px;accent-color:#c9b77a;flex-shrink:0}
      .lt-cinematic-fx-option span{display:grid;gap:1px}
      .lt-cinematic-fx-option strong{color:#e2e8d8;font:600 12px/1.35 monospace}
      .lt-cinematic-fx-option small{color:#94a3b8;font:11px/1.4 monospace}
    `;
    document.head.append(style);
  }
}
