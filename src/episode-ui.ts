interface SideObjective { title:string; caseName:string; shortName:string; completed:number; total:number }
import { activeMissionCard, missionJournal, type StoryProgress } from './story-missions';
import {makePinnedNote,type ShiftMessage} from './shift-messages';
import { renderJourneyMap } from './journey-map';
import type {CasebookEntry} from './casebook';
import { DIFFICULTIES, episodeInventory, episodeVariant,episodeHintText,episodeConsequences,episodeCrewRole,episodeAntennaReading,DEDUCTIONS,episodeEvidence,episodeDeductionHint,episodeCasePerks, type EpisodeAction, type EpisodeState } from './episode';
const esc=(text:string)=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export class EpisodeUI {
  private panel:HTMLElement;private modal:HTMLElement|null=null;private state?:EpisodeState;private visible=false;private lastKey='';private hudKey='';
  private cases:CasebookEntry[]=[];
  private mission?: StoryProgress;
  private sideLabel='';
  get missionLabel() { return this.sideLabel || (this.mission ? `Misi ${this.mission.step}/${this.mission.total} · ${this.mission.title}` : ''); }
  private context='';
  private casesKey='';
  private lastFocus:HTMLElement|null=null;
  constructor(private callbacks:{pinned?():ShiftMessage|null;onMission():void;onMap():void;onAction(action:EpisodeAction):void;onModal(open:boolean):void;onAlbum():void;onGhostNotebook():void;onMessages():void;onSlots():void;getNearby():Array<{id:string;label:string;hint:string}>;onSelect(id:string):boolean;onCaseDestination?(id:string):void}){
    const style=document.createElement('style');style.textContent=`
      .lt20-hud{position:fixed;left:12px;top:246px;width:280px;z-index:30;padding:12px;background:#112923ed;border:1px solid #8fa881;border-radius:7px;color:#dce2bf;font:11px/1.65 monospace;pointer-events:auto;box-shadow:0 8px 35px #0007}.lt20-hud[hidden]{display:none}.lt20-kicker{font-size:9px;color:#b6bf95;letter-spacing:1px}.lt20-hud strong{display:block;font-size:13px;color:#f0ddad;margin:4px 0}.lt20-hud p{margin:5px 0;color:#b8d0bb;font-size:10px}.lt20-actions{display:flex;gap:6px;flex-wrap:wrap}.lt20-hud button,.lt20-modal button{background:#2a4337;color:#e1e6c4;border:1px solid #879e78;border-radius:4px;font:11px monospace;min-height:34px;padding:6px 10px;cursor:pointer}.lt20-hud button:focus-visible,.lt20-modal button:focus-visible{outline:2px solid #f1d69b;outline-offset:3px}.lt20-modal{position:absolute;inset:0;z-index:1800;background:#071511e8;backdrop-filter:blur(5px);display:grid;place-items:center;padding:16px;color:#d7e0bf;font:12px/1.8 monospace;pointer-events:auto}.lt20-card{width:min(620px,100%);max-height:calc(100dvh - 32px);overflow:auto;background:#173026;border:1px solid #91aa80;border-radius:8px;padding:22px}.lt20-card header{display:flex;justify-content:space-between;align-items:center;gap:12px}.lt20-card h2{margin:0;font-size:22px;color:#eee0b9}.lt20-card h3{font-size:12px;margin:20px 0 8px;color:#d9c595}.lt20-item{padding:10px;margin:8px 0;border:1px solid #536c56;border-radius:5px;background:#213b2d}.lt22-evidence[aria-pressed="true"]{background:#72875b;color:#081911;border-color:#e2d39c}.lt22-board{border-left:3px solid #b5c98e}.lt22-panic{font-weight:bold;color:#ffd391}.lt20-item b{display:block;color:#e3dfb7}.lt20-item small{display:block;color:#b2c6ac}.lt20-notes{padding-left:20px;color:#bbd0b5}.lt20-notes li{margin:10px 0}.lt20-route{color:#a8d4ce}.lt20-progress{height:4px;background:#304b39;margin:9px 0}.lt20-progress i{display:block;height:100%;background:#b7c98e}.lt20-key{color:#c8b786;font-size:9px}body.is-session-paused .lt20-hud{display:none}
      @media(max-width:640px){.lt20-hud{top:auto;bottom:calc(126px + env(safe-area-inset-bottom,0px));left:8px;width:calc(100% - 16px);padding:8px 10px}.lt20-hud strong{font-size:11px;margin:1px 0}.lt20-hud p{font-size:9px;margin:3px 0}.lt20-kicker{font-size:8px}.lt20-hud button{font-size:9px;min-height:30px;padding:5px 8px}.lt20-card{padding:16px;font-size:11px}.lt20-card h2{font-size:18px}.lt20-progress{margin:5px 0}}
      @media(max-height:500px) and (orientation:landscape){.lt20-hud{top:80px;bottom:auto;left:8px;width:220px;padding:7px}.lt20-hud p{max-height:32px;overflow:auto}.lt20-hud strong{font-size:10px}.lt20-kicker{font-size:8px}.lt20-hud button{min-height:26px;font-size:9px}.lt20-progress{margin:4px 0}}
    `;document.head.append(style);
    this.panel=document.createElement('aside');this.panel.id='lt20-objective';this.panel.className='lt20-hud interactive-ui';this.panel.hidden=true;
    this.panel.innerHTML='<span class="lt20-kicker"></span><strong></strong><div class="lt20-progress"><i></i></div><p></p><div class="lt20-actions"><button type="button" data-ep-map>Tandai denah</button><button type="button" data-ep-bag>Tas [I]</button><button type="button" data-ep-throw>Baut [G]</button><button type="button" data-ep-unhide hidden>Keluar bilik</button></div><small class="lt20-key"></small>';
    if(window.matchMedia('(pointer: coarse)').matches){
      this.panel.querySelector('[data-ep-bag]')!.textContent='Tas';
      this.panel.querySelector('[data-ep-throw]')!.textContent='Baut';
    }
    (document.getElementById('ui-root')||document.body).append(this.panel);
    this.panel.querySelector('[data-ep-map]')!.addEventListener('click',()=>callbacks.onMap());
    this.panel.querySelector('[data-ep-bag]')!.addEventListener('click',()=>this.open());
    this.panel.querySelector('[data-ep-throw]')!.addEventListener('click',()=>callbacks.onAction('decoy'));
    this.panel.querySelector('[data-ep-unhide]')!.addEventListener('click',()=>callbacks.onAction('unhide'));
    this.panel.addEventListener('pointerdown',e=>e.stopPropagation());
    document.addEventListener('keydown',event=>{
      if(this.modal){if(event.code==='KeyI'||event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();this.close();return;}
        if(event.key==='Tab'){const buttons=Array.from(this.modal.querySelectorAll<HTMLButtonElement>('button:not([disabled])')),first=buttons[0],last=buttons[buttons.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}event.stopPropagation();}return;}
      if(!this.visible||event.repeat||event.ctrlKey||event.altKey||event.metaKey||(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable="true"]'))||[...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')].some(dialog=>dialog.getClientRects().length>0))return;
      if(event.code==='KeyI'){event.preventDefault();event.stopImmediatePropagation();this.open();}
      if(event.code==='KeyG'){event.preventDefault();event.stopImmediatePropagation();callbacks.onAction('decoy');}
    },true);
  }
  setCases(entries:CasebookEntry[]):void {
    const key=JSON.stringify(entries);
    if(key===this.casesKey)return;
    this.casesKey=key;this.cases=entries;
    if(this.modal)this.render();
  }
  isOpen(){return !!this.modal;}
  update(state:EpisodeState,visible:boolean,navigation:string,mission?:StoryProgress,side?:SideObjective){
    this.state=state;this.visible=visible||!!this.modal;this.panel.hidden=!visible;
    this.mission=mission;
    this.sideLabel=side?`${side.shortName} ${Math.min(side.completed+1,side.total)}/${side.total} · ${side.title}`:'';
    if(!state.enabled||!mission){this.close();return;}
    const objective=mission,key=[this.sideLabel,objective.title,objective.detail,objective.step,objective.total,objective.completed,navigation,state.hiding,state.bolts,state.difficulty].join('|');
    if(key!==this.hudKey){this.hudKey=key;this.panel.querySelector('.lt20-kicker')!.textContent=side?`${side.caseName.toUpperCase()} · ${Math.min(side.completed+1,side.total)}/${side.total}`:`PENUNGGU JAM NOL · ${DIFFICULTIES[state.difficulty].name.toUpperCase()} · MISI ${objective.step}/${objective.total}`;
      this.panel.querySelector('strong')!.textContent=state.hiding?'Kamu sedang bersembunyi':side?.title??objective.title;
      this.panel.querySelector('p')!.textContent=state.hiding?'Langkahmu teredam. Tunggu penunggu lewat, lalu keluar dari bilik.':navigation||objective.detail;
      (this.panel.querySelector('.lt20-progress i') as HTMLElement).style.width= `${(side?side.completed/side.total:objective.completed/objective.total)*100}%`;
      (this.panel.querySelector('[data-ep-unhide]') as HTMLElement).hidden=!state.hiding;
      (this.panel.querySelector('[data-ep-throw]') as HTMLButtonElement).disabled=state.bolts===0||!!state.hiding;
      this.panel.querySelector('.lt20-key')!.textContent='E: benda fisik · C: foto · M: denah · I: tas & catatan';
    }
    if(!this.modal)return;
    const modalKey=JSON.stringify([objective.title,objective.detail,objective.checked,state.register,state.fuse,state.powered,state.photos,state.card,state.valveTurns,state.tape,state.report,state.dials,state.antenna,state.choice,state.named,state.crew,state.bolts,state.depth,state.casework]);
    if(this.modal&&modalKey!==this.lastKey){this.lastKey=modalKey;this.render();}
  }
  open(context=''){
    if(!this.state?.enabled||!this.visible||this.modal)return;
    this.context=context;
    this.lastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    this.modal=document.createElement('div');this.modal.id='lt20-inventory';this.modal.className='lt20-modal interactive-ui';
    this.modal.innerHTML='<section class="lt20-card" role="dialog" aria-modal="true" aria-label="Tas dan catatan Penunggu Jam Nol"><header><h2>Tas & Catatan</h2><button type="button" data-ep-close aria-label="Tutup inventaris">✕</button></header><div data-ep-body></div></section>';
    const pinned=this.callbacks.pinned?.();if(pinned)this.modal.querySelector('header')!.after(makePinnedNote(pinned));
    (document.getElementById('ui-root')||document.body).append(this.modal);this.modal.querySelector('[data-ep-close]')!.addEventListener('click',()=>this.close());
    this.modal.addEventListener('click',event=>{if(event.target===this.modal)this.close();});this.modal.addEventListener('pointerdown',e=>e.stopPropagation());
    this.modal.addEventListener('click',event=>{
      const target=event.target instanceof Element?event.target.closest<HTMLButtonElement>('button'):null;if(!target)return;
      const action=target.dataset.epAction,select=target.dataset.epSelect;
      if(target.dataset.caseDestination){const id=target.dataset.caseDestination;this.close();this.callbacks.onCaseDestination?.(id);return;}
      if(action){const keep=/^case_(link_|answer_|hint_|studio_key_|studio_reset)/.test(action),scroll=this.modal?.querySelector('.lt20-card')?.scrollTop??0;this.close();this.callbacks.onAction(action as EpisodeAction);if(keep){this.open(this.context);const card=this.modal?.querySelector('.lt20-card');if(card)card.scrollTop=scroll;this.modal?.querySelector<HTMLButtonElement>(`[data-ep-action="${action}"]`)?.focus({preventScroll:true});}}
      else if(select){this.close();this.callbacks.onSelect(select);}
      else if(target.hasAttribute('data-ep-ghosts')){this.close();this.callbacks.onGhostNotebook();}
      else if(target.hasAttribute('data-ep-history')){this.close();this.callbacks.onMessages();}
      else if(target.hasAttribute('data-ep-album')){this.close();this.callbacks.onAlbum();}
      else if(target.hasAttribute('data-ep-slots')){this.close();this.callbacks.onSlots();}
    });
    this.render();this.callbacks.onModal(true);(this.modal.querySelector('button') as HTMLButtonElement).focus();
  }
  close(){if(!this.modal)return;this.modal.remove();this.modal=null;this.lastKey='';this.callbacks.onModal(false);this.lastFocus?.focus({preventScroll:true});}
  private render(){
    if(!this.modal||!this.state||!this.mission)return;
    const previous=this.modal.querySelector<HTMLDetailsElement>('.lt-story-missions');
    const restoreFocus=document.activeElement===previous?.querySelector('summary');
    const openedCases=[...this.modal.querySelectorAll<HTMLDetailsElement>('[data-case-entry][open]')].map(element=>element.dataset.caseEntry);
    const s=this.state,o=this.mission,signals=episodeAntennaReading(s),consequences=episodeConsequences(s);
    const choiceLabel=(id:string|null)=>id?({restore:'nama dipulihkan',seal:'berkas disegel',recover:'salinan dipulihkan',erase:'pancingan dihapus',share:'pesan disampaikan',archive:'pesan diarsipkan',protect:'nama dilindungi',publish:'kesaksian diterbitkan',backup:'suara dicadangkan',wait:'menunggu bersama',push:'memimpin lebih cepat'}[id]??id):'';
    const nearby=this.callbacks.getNearby().slice(0,10),c=s.casework,perks=episodeCasePerks(s),evidence=episodeEvidence(s);
    const button=(action:string,label:string,disabled=false)=>`<button type="button" data-ep-action="${esc(action)}" ${disabled?'disabled':''}>${esc(label)}</button>`;
    const arcChoices={mira:[['protect','Lindungi nama · lebih berani'],['publish','Publikasikan · bantu uplink']],anton:[['backup','Cadangkan suara · bantu uplink'],['erase','Hapus panggilan · jejak lebih tenang']],tia:[['wait','Tunggu bersama · cepat tenang'],['push','Segera bergerak · lebih cepat']]};
    const board=DEDUCTIONS.map(def=>{const d=c.deductions[def.id];return `<article class="lt20-item lt22-board" data-deduction="${def.id}"><b>${esc(def.title)} · ${d.confirmed?'TERBUKTI':'Belum dikonfirmasi'}</b><small>Pilih sumber yang mendukung kesimpulan. Tombol terpilih adalah hubungan yang kamu buat, bukan bukti otomatis.</small><div class="lt20-actions">${evidence.map(e=>`<button type="button" class="lt22-evidence" data-ep-action="case_link_${def.id}_${e.id}" aria-pressed="${d.links.includes(e.id)}" ${e.found?'':'disabled'}>${d.links.includes(e.id)?'✓ ':''}${esc(e.label)}${e.found?'':' · belum ditemukan'}</button>`).join('')}</div><p>${d.links.map(id=>{const e=evidence.find(x=>x.id===id)!;return esc(e.label+' ('+e.location+')');}).join(' + ')||'Belum ada hubungan.'}</p><div class="lt20-actions">${def.choices.map(([value,label])=>button('case_answer_'+def.id+'_'+value,(d.answer===value?'● ':'')+label)).join('')}${button('case_hint_'+def.id,'Bantuan '+d.hint+'/3')}</div>${d.confirmed?`<p>${esc(def.reason)}</p>`:d.answer?'<p>Kesimpulan belum didukung. Hubungan tetap dapat diubah; tidak ada barang yang hilang.</p>':''}${d.hint?`<small>${esc(episodeDeductionHint(s,def.id))}</small>`:''}</article>`;}).join('');
    const mysteries=`<article class="lt20-item"><b>Klinik · Nama pasien terhapus ${c.clinic.choice?'— '+choiceLabel(c.clinic.choice):''}</b><small>Periksa daftar pasien dan baki gelang pada tempat berbeda, lalu cocokkan A/B/C di penanda fisik. Saat ini ${['A','B','C'][c.clinic.pair]} · ${c.clinic.matched?'Cocok':'Belum cocok'}.</small>${c.clinic.matched?`<div class="lt20-actions">${button('case_clinic_restore','Pulihkan nama · tenangkan tim',!!c.clinic.choice)}${button('case_clinic_seal','Segel berkas · jejak tenang',!!c.clinic.choice)}</div>`:''}</article>
      <article class="lt20-item"><b>Studio · Suara shift sebelumnya ${c.studio.choice?'— '+choiceLabel(c.studio.choice):''}</b><small>Dengar rekaman fisik, lalu dekati konsol. Masukan: ${c.studio.input.join(' – ')||'kosong'} · ${c.studio.solved?'Terverifikasi':'Belum cocok'}.</small><div class="lt20-actions">${[1,2,3].map(n=>button('case_studio_key_'+n,String(n),!c.studio.heard||c.studio.solved)).join('')}${button('case_studio_reset','Reset',c.studio.solved)}</div>${c.studio.solved?`<div class="lt20-actions">${button('case_studio_recover','Pulihkan suara · cadangan uplink',!!c.studio.choice)}${button('case_studio_erase','Hapus pancingan · jejak tenang',!!c.studio.choice)}</div>`:''}</article>
      <article class="lt20-item"><b>Pantry · Pesan di bawah noda ${c.pantry.choice?'— '+choiceLabel(c.pantry.choice):''}</b><small>Baca pesan pada rak, nyalakan lampu UV, lalu periksa noda kembali. ${c.pantry.trace?'Penerima pesan: TIA.':c.pantry.lamp?'Lampu menyala; noda belum diperiksa.':'Tulisan tersembunyi belum terbaca.'}</small>${c.pantry.trace?`<div class="lt20-actions">${button('case_pantry_share','Sampaikan ke Tia · bantuan tim',!!c.pantry.choice)}${button('case_pantry_archive','Arsipkan · cadangan uplink',!!c.pantry.choice)}</div>`:''}</article>`;
    const cases=this.cases.map(entry=>
      `<details class="lt20-item" data-case-entry="${esc(entry.id)}"><summary><b>${esc(entry.title)} · ${entry.complete?'Selesai':'Sedang diselidiki'}</b></summary><p>Temuan tersimpan · ${esc(entry.finding)}</p><p>${esc(entry.next)}</p><button type="button" data-case-destination="${esc(entry.id)}">Tandai lokasi pada denah</button>${entry.notes.map(note=>`<p style="white-space:pre-line">${esc(note)}</p>`).join('')}</details>`).join('');
    this.modal.querySelector('[data-ep-body]')!.innerHTML=`<p class="lt20-route"><b>Misi ${o.step}/${o.total}</b> · ${esc(o.title)}<br>${esc(o.detail)}</p>
      <div class="lt20-actions"><button type="button" data-ep-album>Album & Papan Investigasi</button><button type="button" data-ep-ghosts>Buku Penunggu</button><button type="button" data-ep-history>Riwayat percakapan</button><button type="button" data-ep-slots>Slot Simpanan</button><button type="button" data-ep-action="hint">Bantuan bertahap ${s.depth.hintLevel}/3</button></div>
      ${s.depth.hintLevel?`<article class="lt20-item">${esc(s.campaignLength===50&&s.finished?o.detail:episodeHintText(s))}</article>`:''}
      ${c.legacyFinale?'<article class="lt20-item">Simpanan dari versi sebelumnya mempertahankan penutup lama. Deduksi, kisah rekan, dan misteri sampingan tetap tersedia. Mulai slot baru untuk tiga tantangan akhir baru.</article>':''}
      ${renderJourneyMap({area:'office'})}<h3>DAFTAR KASUS</h3><div data-casebook-list>${cases||'<p>Periksa benda di ruangan untuk menemukan kasus. Temuan perjalanan ini akan muncul di sini.</p>'}</div>
      <h3>PAPAN DEDUKSI · BUKTI PERJALANAN INI</h3><p>Hubungan tersimpan di slot ini. Album menyimpan dokumentasi foto; papan ini menguji kesimpulan dari temuan perjalananmu.</p>${board}
      <p>Hasil: ${perks.releaseAnyOrder?'Fragmen Laras boleh dikembalikan dalam urutan bebas. ':''}${perks.transmitBackup?'Cadangan uplink tersedia: cukup 8 detik. ':''}${perks.quiet?'Jejak penunggu lebih tenang. ':''}${!perks.releaseAnyOrder&&!perks.transmitBackup&&!perks.quiet?'Deduksi identitas membuka urutan bebas; deduksi penghapusan membuka cadangan uplink.':''}</p>
      <h3>PENYELIDIKAN KLINIK, STUDIO &amp; PANTRY · DEKATI BENDANYA</h3>${mysteries}
      <h3>BARANG MISI</h3>${episodeInventory(s).map(item=>`<article class="lt20-item" data-episode-item="${item.id}"><b>${esc(item.name)}</b><small>${esc(item.detail)}</small></article>`).join('')}
      <h3>FOTO PENUNGGU · ${s.photos.length}/3</h3><p>${s.photos.map(id=>esc(id.includes('kuntilanak')?'Kuntilanak Atrium':id.includes('pocong')?'Pocong Parkir':'Satpam Tanpa Wajah')).join(' · ')||'C / Foto mengabadikan sosok yang terlihat. Buka Album untuk melihat gambar yang tersimpan.'}</p>
      ${signals.transcript.length?`<h3>TRANSKRIP RADIO</h3><p>${esc(signals.transcript.join(' · '))}</p>`:''}
      <h3>AKIBAT PILIHAN</h3>${consequences.map(note=>`<article class="lt20-item">${esc(note)}</article>`).join('')||'<p>Catatan absen membuka pilihan tentang bukti dan jalur servis.</p>'}
      ${s.report?`<h3>PERINTAH REKAN · DEKATI DALAM 3 METER</h3>${(['mira','anton','tia'] as const).map(id=>`<article class="lt20-item"><b>${id.toUpperCase()} · ${s.crew[id]==='safe'?'Aman':s.depth.crewCommands[id]==='follow'?'Berjalan':s.depth.crewCommands[id]==='hide'?'Berlindung':'Menunggu'}</b><small>${esc(episodeCrewRole(id).detail)}</small><p class="lt22-panic">Kepanikan ${Math.round(c.arcs[id].panic)}/100 · ${c.arcs[id].panic>=70?'Berhenti, perlu ditenangkan':c.arcs[id].panic>=45?'Berjalan lebih lambat':'Dapat bergerak'} · Bantuan ${s.depth.crewHelp[id]?'tersedia':'belum disiapkan'}</p><small>Kisah: ${c.arcs[id].decision?esc(choiceLabel(c.arcs[id].decision)):c.arcs[id].inspected?'Petunjuk pribadi diperiksa':c.arcs[id].talked?'Cari petunjuk pribadi di rooftop':'Belum dibicarakan'}</small><div class="lt20-actions">${button('arc_talk_'+id,'Dengarkan kisah')}${button('arc_calm_'+id,'Tenangkan')}${c.arcs[id].inspected?arcChoices[id].map(([value,label])=>button('arc_choose_'+id+'_'+value,label,!!c.arcs[id].decision||(id==='anton'&&!c.arcs.anton.checked))).join(''):''}</div><div class="lt20-actions">${[['follow','Ikut'],['wait','Tunggu'],['hide','Berlindung'],['help','Bantu tugas']].map(([command,label])=>`<button type="button" data-ep-action="crew_${command}_${id}" ${s.crew[id]==='safe'?'disabled':''}>${label}</button>`).join('')}</div></article>`).join('')}`:''}
      <h3>PILIH BENDA DI DEKATMU</h3><p>Memilih benda hanya mengarahkannya menjadi target. Tekan E / Interaksi untuk menggunakannya.</p><div class="lt20-actions">${nearby.map(t=>`<button type="button" data-ep-select="${esc(t.id)}">${esc(t.label)}</button>`).join('')||'<p>Belum ada benda dalam jangkauan.</p>'}</div>
      <h3>MENGHADAPI PENUNGGU</h3><p>Kuntilanak: perhatikan untuk menahan pendekatan. Pocong: tatap untuk menghentikan lompatan. Satpam: hindari suara dan gunakan tutupan atau baut. Ctrl / Merunduk meredam langkah; Z dan V untuk mengintip. Hantu memberi pertanda sebelum sergapan.</p><p>${esc(DIFFICULTIES[s.difficulty].description)}</p>`;
    const journal=missionJournal(o);
    journal.open=previous?.open??false;
    const body=this.modal.querySelector('[data-ep-body]')!;
    if(this.context){
      const selectors:Record<string,string>={clinic:'case_clinic_restore',studio:'case_studio_key_1',pantry:'case_pantry_share',mira:'arc_talk_mira',anton:'arc_talk_anton',tia:'arc_talk_tia'};
      const article=body.querySelector('[data-deduction="'+this.context+'"]')??body.querySelector('[data-ep-action="'+selectors[this.context]+'"]')?.closest('article');
      if(article){
        const name=article.querySelector('b')?.textContent??'Interaksi';
        this.modal.querySelector('h2')!.textContent=name;
        this.modal.querySelector('[role=dialog]')!.setAttribute('aria-label',name);
        body.replaceChildren(article);return;
      }
    }
    const card=activeMissionCard(o,()=>{this.close();this.callbacks.onMission();});
    body.querySelector('.lt20-route')!.replaceWith(card,journal);
    if(restoreFocus)journal.querySelector('summary')?.focus({preventScroll:true});
    for(const detail of this.modal.querySelectorAll<HTMLDetailsElement>('[data-case-entry]'))if(openedCases.includes(detail.dataset.caseEntry))detail.open=true;
  }
}
