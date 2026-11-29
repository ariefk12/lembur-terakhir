import {DIFFICULTIES} from './episode';
import {displayText, text} from './language';
import {REPLAY_BUILD,REPLAY_CHAPTERS,REPLAY_MODIFIERS,makeReplayConfig,decodeReplayConfig,encodeReplayConfig,replayShareUrl,type ReplayChallengeStore,type ReplayConfig,type ReplayChapter,type ReplayModifier,type ReplayResult} from './replay-challenges';
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const clock=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
const COPY_LABEL = 'Salin tautan tantangan';
export class ReplayChallengesUI{
 private copyAttempt = 0;
 private modal:HTMLElement|null=null;private config:ReplayConfig=makeReplayConfig();private result=false;private lastFocus:HTMLElement|null=null;
 constructor(private store:ReplayChallengeStore,private callbacks:{onStart(config:ReplayConfig):void;onClose?():void;onExit?():void}){const style=document.createElement('style');style.textContent=`.lt22-replay-overlay,.lt22-replay-overlay *{box-sizing:border-box}.lt22-replay-overlay{position:fixed;inset:0;z-index:2300;display:grid;place-items:center;padding:14px;background:#06120fe8;color:#d3dfbd;font:12px/1.8 monospace;pointer-events:auto}.lt22-replay-panel{width:min(700px,100%);max-height:calc(100dvh - 28px);overflow:auto;border:1px solid #97a779;border-radius:8px;background:#193126;padding:22px}.lt22-replay-panel header{display:flex;justify-content:space-between;align-items:center;gap:12px}.lt22-replay-panel h2{font-size:22px;color:#f0d9a7;margin:0}.lt22-replay-panel h3{font-size:13px;color:#e7d3a4;margin:16px 0 7px}.lt22-replay-panel button,.lt22-replay-panel input,.lt22-replay-panel select,.lt22-replay-panel textarea{font:11px/1.6 monospace;color:#e2e7c4;background:#294735;border:1px solid #7d966e;border-radius:4px;padding:8px;min-height:38px;max-width:100%}.lt22-replay-panel select,.lt22-replay-panel input[type=text],.lt22-replay-panel textarea{width:100%}.lt22-replay-panel textarea{min-height:70px;resize:vertical;font-size:10px;overflow-wrap:anywhere}.lt22-replay-panel button{cursor:pointer}.lt22-replay-panel button:disabled{opacity:.5;cursor:default}.lt22-replay-panel label{display:block;margin:10px 0}.lt22-replay-panel label>span{display:block;font-size:10px;color:#b4c8aa}.lt22-replay-fields{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.lt22-replay-check{border:1px solid #496d51;padding:10px;border-radius:5px;background:#203e2b}.lt22-replay-check input{width:18px;height:18px;min-height:18px;vertical-align:middle;margin-right:8px}.lt22-replay-check small{display:block;color:#a7c1a3;font-size:10px;margin:4px 0 0 30px}.lt22-replay-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.lt22-replay-status{padding:9px;background:#37412a;border:1px solid #879767;border-radius:4px;color:#e5d8b4}.lt22-replay-panel table{width:100%;border-collapse:collapse;font-size:10px}.lt22-replay-panel th,.lt22-replay-panel td{text-align:left;padding:7px;border-bottom:1px solid #4b6a4c}.lt22-replay-score{font-size:38px;color:#e9d69d;margin:12px 0}.lt22-replay-panel button:focus-visible,.lt22-replay-panel input:focus-visible,.lt22-replay-panel select:focus-visible,.lt22-replay-panel textarea:focus-visible{outline:2px solid #edcf94;outline-offset:3px}@media(max-width:640px){.lt22-replay-panel{padding:15px}.lt22-replay-panel h2{font-size:18px}.lt22-replay-fields{grid-template-columns:1fr}.lt22-replay-actions button{flex:1 1 130px}}`;document.head.append(style);
 document.addEventListener('keydown',e=>{if(!this.modal)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(this.result)this.exit();else this.close();}else if(e.key==='Tab'){const nodes=[...this.modal.querySelectorAll<HTMLElement>('button:not([disabled]),input,select,textarea')],first=nodes[0],last=nodes[nodes.length-1];if(!this.modal.contains(document.activeElement)){e.preventDefault();(e.shiftKey?last:first)?.focus();}else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}e.stopPropagation();}},true);
 }
 isOpen(){return !!this.modal;}
 private refreshShare(): string {
  const modal = this.modal!;
  const field = modal.querySelector<HTMLTextAreaElement>('[data-replay-share]')!;
  const url = replayShareUrl(this.config);
  if (field.value !== url) field.value = url;
  return url;
 }
 private resetCopyFeedback(): void {
  this.copyAttempt++;
  const button = this.modal?.querySelector('[data-replay-copy]');
  if (button) button.textContent = COPY_LABEL;
 }
 private async copyLink(button: HTMLElement) {
  this.readForm();
  const url = this.refreshShare();
  const attempt = ++this.copyAttempt;
  button.textContent = COPY_LABEL;
  let copied = false;
  try {
    await navigator.clipboard.writeText(url);
    copied = true;
  } catch { /* The current request can still offer manual copying. */ }
  if (attempt !== this.copyAttempt || !this.modal?.contains(button)) return;
  if (copied) {
    button.textContent = 'Tautan tersalin';
  } else {
    const field = this.modal.querySelector<HTMLTextAreaElement>('[data-replay-share]')!;
    field.focus();
    field.select();
    button.textContent = 'Pilih dan salin tautan di bawah';
  }
 }
 open(config?:ReplayConfig){if(this.modal)return;if(config)this.config=config;this.result=false;this.create();this.render();}
 private create(){this.lastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;this.modal=document.createElement('div');this.modal.id='lt22-replay';this.modal.className='lt22-replay-overlay interactive-ui';(document.getElementById('ui-root')||document.body).append(this.modal);this.modal.addEventListener('pointerdown',e=>e.stopPropagation());this.modal.addEventListener('submit',e=>e.preventDefault());this.modal.addEventListener('click',e=>{if(e.target===this.modal){if(this.result)this.exit();else this.close();}else this.click(e);});
  const onConfigEdit = (event: Event) => {
    if (!(event.target instanceof Element) || !event.target.matches('[data-replay-chapter],[data-replay-difficulty],[data-replay-seed],[data-replay-mod]')) return;
    this.resetCopyFeedback();
    this.modal!.querySelector('[data-replay-import-status]')!.textContent = '';
    this.readForm();
    if (event.type === 'change') this.refreshSummary();
    else this.refreshShare();
  };
  this.modal.addEventListener('input', onConfigEdit);
  this.modal.addEventListener('change', onConfigEdit);
 }
 private readForm(){if(!this.modal)return;const c=this.modal.querySelector<HTMLSelectElement>('[data-replay-chapter]')?.value as ReplayChapter,seed=this.modal.querySelector<HTMLInputElement>('[data-replay-seed]')?.value||'SHIFT-JAM-NOL',difficulty=this.modal.querySelector<HTMLSelectElement>('[data-replay-difficulty]')?.value as ReplayConfig['difficulty'];this.config=makeReplayConfig(c,seed,difficulty,[...this.modal.querySelectorAll<HTMLInputElement>('[data-replay-mod]:checked')].map(n=>n.value as ReplayModifier));}
 private render(){if(!this.modal)return;const c=this.config,unlocked=this.store.unlockedChapters();this.modal.innerHTML=`<section class="lt22-replay-panel" role="dialog" aria-modal="true" aria-label="Ulang bab dan tantangan"><header><h2>Ulang Bab & Tantangan</h2><button type="button" data-replay-close aria-label="Tutup tantangan">✕</button></header><p>Bab terbuka setelah dicapai pada perjalanan utama. Tantangan memakai slot dan skor tersendiri; tidak menambah saldo atau kemenangan profil utama.</p><div class="lt22-replay-fields"><label>Bab<select data-replay-chapter>${REPLAY_CHAPTERS.map(x=>`<option value="${x.id}" ${x.id===c.chapter?'selected':''}>${esc(x.title)}${unlocked.includes(x.id)?'':' · TERKUNCI'}</option>`).join('')}</select></label><label>Kesulitan<select data-replay-difficulty>${Object.entries(DIFFICULTIES).map(([id,d])=>`<option value="${id}" ${id===c.difficulty?'selected':''}>${d.name}</option>`).join('')}</select></label></div><label>Seed<input type="text" data-replay-seed maxlength="60" value="${esc(c.seed)}" autocapitalize="characters"/></label><h3>Aturan tambahan</h3>${REPLAY_MODIFIERS.map(m=>`<label class="lt22-replay-check"><input type="checkbox" data-replay-mod value="${m.id}" ${c.modifiers.includes(m.id)?'checked':''}/>${esc(m.title)}<small>${esc(m.detail)}</small></label>`).join('')}<p data-replay-description></p><p class="lt22-replay-status" data-replay-status></p><div class="lt22-replay-actions"><button type="button" data-replay-start>Mulai di slot pilihan</button><button type="button" data-replay-copy>${COPY_LABEL}</button></div><h3>Kode untuk dibagikan</h3><textarea data-replay-share readonly aria-label="Kode tantangan"></textarea><h3>Impor kode atau tautan</h3><textarea data-replay-import placeholder="LT22.… atau tautan dengan ?replay="></textarea><button type="button" data-replay-parse>Baca konfigurasi</button><p data-replay-import-status role="status"></p><h3>Skor lokal dengan konfigurasi yang sama</h3><div data-replay-scores></div><small>Perbandingan mengikuti versi ${REPLAY_BUILD}, bab, seed, kesulitan, dan aturan yang sama. Daftar ini disimpan di perangkat, bukan papan peringkat online.</small></section>`;this.refreshSummary();this.modal.querySelector<HTMLButtonElement>('button')?.focus();}
 private refreshSummary(){if(!this.modal)return;const c=this.config,open=this.store.unlockedChapters().includes(c.chapter),chapter=REPLAY_CHAPTERS.find(x=>x.id===c.chapter);this.modal.querySelector('[data-replay-description]')!.textContent=chapter?.detail||'';this.modal.querySelector('[data-replay-status]')!.textContent=open?'Bab terbuka. Perlengkapan dan syarat awal disiapkan secara sah, tanpa membayar ulang hadiah cerita.':'Bab ini masih terkunci. Capai lokasinya dalam episode utama dahulu.';(this.modal.querySelector('[data-replay-start]') as HTMLButtonElement).disabled=!open;this.refreshShare();const scores=this.store.scores(c).slice(0,5);this.modal.querySelector('[data-replay-scores]')!.innerHTML=scores.length?`<table><thead><tr><th>Skor</th><th>Waktu</th><th>Tersergap</th><th>Aturan</th></tr></thead><tbody>${scores.map(s=>`<tr><td>${s.score.toLocaleString('id-ID')}</td><td>${clock(s.elapsed)}</td><td>${s.caught}</td><td>${s.eligible?'Terpenuhi':'Latihan'}</td></tr>`).join('')}</tbody></table>`:'<p>Belum ada penyelesaian untuk konfigurasi ini.</p>';}
 private readImport(): void {
  const modal = this.modal;
  if (!modal) return;
  const field = modal.querySelector<HTMLTextAreaElement>('[data-replay-import]')!;
  const status = modal.querySelector('[data-replay-import-status]')!;
  const parsed = decodeReplayConfig(field.value);
  if (!parsed) {
   status.textContent = `Kode tidak valid atau berasal dari versi lain. Gunakan konfigurasi ${REPLAY_BUILD}.`;
   field.focus();
   return;
  }

  this.config = parsed;
  const chapter = modal.querySelector<HTMLSelectElement>('[data-replay-chapter]')!;
  chapter.value = parsed.chapter;
  modal.querySelector<HTMLSelectElement>('[data-replay-difficulty]')!.value = parsed.difficulty;
  modal.querySelector<HTMLInputElement>('[data-replay-seed]')!.value = parsed.seed;
  for (const rule of modal.querySelectorAll<HTMLInputElement>('[data-replay-mod]')) {
   rule.checked = parsed.modifiers.includes(rule.value as ReplayModifier);
  }
  this.resetCopyFeedback();
  this.refreshSummary();
  field.value = '';

  const title = REPLAY_CHAPTERS.find(item => item.id === parsed.chapter)!.title;
  const rules = REPLAY_MODIFIERS.filter(rule => parsed.modifiers.includes(rule.id)).map(rule => displayText(rule.title));
  const summary = [displayText(title), `Seed ${parsed.seed}`, displayText(DIFFICULTIES[parsed.difficulty].name), ...rules].join(' · ');
  const applied = text('Konfigurasi diterapkan.', 'Configuration applied.');
  const locked = modal.querySelector<HTMLButtonElement>('[data-replay-start]')!.disabled;
  const guidance = locked ? text(' Bab ini masih terkunci. Capai lokasinya dalam episode utama dahulu.',
   ' This chapter is still locked. Reach it in the main story to unlock it.') : '';
  const feedback = document.createElement('span');
  feedback.translate = false;
  feedback.textContent = `${applied} ${summary}.${guidance}`;
  status.replaceChildren(feedback);
  chapter.focus();
 }
 close(notify=true){if(!this.modal)return;this.modal.remove();this.modal=null;this.result=false;this.lastFocus?.focus({preventScroll:true});if(notify)this.callbacks.onClose?.();}
 private exit(){this.close(false);(this.callbacks.onExit??this.callbacks.onClose)?.();}
 private click(e: MouseEvent) {
  const button = e.target instanceof Element ? e.target.closest<HTMLElement>('button') : null;
  if (!button) return;
  if (button.hasAttribute('data-replay-close')) { this.close(); return; }
  if (button.hasAttribute('data-replay-exit')) { this.exit(); return; }
  if (button.hasAttribute('data-replay-again')) { const c = this.config; this.close(false); this.callbacks.onStart(c); return; }
  if (button.hasAttribute('data-replay-start')) {
   this.readForm();
   if (!this.store.unlockedChapters().includes(this.config.chapter)) return;
   const c = this.config;
   this.close(false);
   this.callbacks.onStart(c);
   return;
  }
  if (button.hasAttribute('data-replay-copy')) { void this.copyLink(button); return; }
  if (button.hasAttribute('data-replay-parse')) this.readImport();
 }
 showResult(result: ReplayResult) {
  if (this.modal) this.close(false);
  this.result = true;
  this.create();
  const modal = this.modal!;
  const s = result.score;
  if (!s) {
    modal.innerHTML = `<section class="lt22-replay-panel" role="dialog" aria-modal="true" aria-label="Hasil tantangan"><h2>Skor belum tersimpan</h2><p>${esc(this.store.lastError||'Checkpoint tantangan tetap dapat dipulihkan.')}</p><button type="button" data-replay-exit>Kembali ke menu</button></section>`;
  } else {
    this.config = s.config;
    modal.innerHTML = `<section class="lt22-replay-panel" role="dialog" aria-modal="true" aria-label="Hasil tantangan"><small>TANTANGAN ${REPLAY_BUILD}</small><h2>${!result.ok?'Skor belum tersimpan':s.eligible?'Tantangan selesai':'Perjalanan selesai · hasil latihan'}</h2><div class="lt22-replay-score">${s.score.toLocaleString('id-ID')}</div><p>${esc(REPLAY_CHAPTERS.find(x=>x.id===s.config.chapter)?.title||s.config.chapter)} · ${esc(s.config.seed)} · ${DIFFICULTIES[s.config.difficulty].name}</p><p>Waktu ${clock(s.elapsed)} · Tersergap ${s.caught} · Sprint/pengalih ${s.noise}<br>Bantuan ${s.hints} · Pemulihan ${s.recoveries}</p><p>Aturan: ${s.config.modifiers.map(id=>REPLAY_MODIFIERS.find(m=>m.id===id)!.title).join(', ')||'Standar'}</p><p class="lt22-replay-status">${!result.ok?esc(this.store.lastError||'Penyimpanan belum selesai. Checkpoint tantangan dipertahankan; kembali ke menu dan lanjutkan untuk mencoba lagi.'):result.firstClear?'Lencana penyelesaian pertama bab ini diperoleh.':result.alreadyRecorded?'Hasil ini sudah tercatat; hadiah tidak dibayar ulang.':'Skor tersimpan terpisah dari progres dan saldo cerita.'}${!s.eligible?' Aturan tambahan dilanggar; skor perbandingan tidak diberikan.':''}</p><textarea readonly aria-label="Kode hasil tantangan">${esc(encodeReplayConfig(s.config))}</textarea><div class="lt22-replay-actions"><button type="button" data-replay-again>Ulang aturan yang sama</button><button type="button" data-replay-exit>Kembali ke menu</button></div></section>`;
  }
  modal.querySelector<HTMLButtonElement>('button')?.focus();
 }
}
