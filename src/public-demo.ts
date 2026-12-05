import * as THREE from 'three';
import { startGame } from './start-game';
import { version as VERSION } from '../package.json';
import { FirstPersonControls } from './controls';
import { ProceduralAudio } from './audio';
import { OfficeVisuals } from './visuals';
import { installMaterialDetail, setMaterialDetailQuality } from './material-detail';
import { Soundscape } from './soundscape';
import { ChapterTitleCard } from './chapter-title-card';
import { buildOfficeWorld } from './world';
import { ANOMALIES } from './anomalies';
import type { CustomConfig, GraphicsQuality, Interactable, OfficeContext } from './types';
import { language, text, changeLanguage, localizeWorldCanvas } from './language';
import { COMMERCIAL, getPublicShareBase, submitPlaytestFeedback, trackCommercialEvent } from './commercial-config';
import { renderDemoSlipBlob } from './share-cards';
import './public-demo.css';


const SAVE_KEY = 'lt_public_demo_checkpoint_v1';
const SETTINGS_KEY = 'lt_public_demo_settings_v1';
interface DemoSettings { quality: GraphicsQuality; muted: boolean; reduced?: boolean }

function readSettings(): DemoSettings {
  const raw = localStorage.getItem(SETTINGS_KEY);
  let stored;
  try { stored = JSON.parse(raw ?? '{}'); } catch { /* Fall back to the defaults for a damaged record. */ }
  return {
    quality: ['low', 'medium', 'high'].includes(stored?.quality) ? stored.quality : 'medium',
    muted: stored?.muted === true,
    reduced: typeof stored?.reduced === 'boolean' ? stored.reduced : undefined,
  };
}

const PLAN: Record<number, string | null> = {5:null,4:'monitor_merah_revisi_v99',3:null,2:'pocong_lanyard_meeting'};
type Phase = 'home' | 'playing' | 'task' | 'transition' | 'end';
type TerminalOutcome = 'completed' | 'failed';
type Outcome = TerminalOutcome | 'quit';
function outcomeMessage(outcome: TerminalOutcome): string {
  return outcome === 'completed' ? text('Kamu sudah sampai di lobi.', 'You reached the lobby.')
    : text('Kewarasanmu habis.', 'Your sanity ran out.');
}
interface Choice { floor:number; choice:'lift'|'emergency'; correct:boolean; activeSeconds:number }
interface Run {
  floor:number; sanity:number; caffeine:number; task:boolean; coffee:boolean; cat:boolean;
  activeSeconds:number; decisions:Choice[]; revisions:number; firstLaptopSeconds:number|null;
}
interface Save { schema:1; protocol:'public-demo-1'; run:Run; pose:{x:number;z:number;yaw:number}; savedAt:string }
interface StoredCheckpoint { save: Save; bytes: string }
const freshRun = ():Run => ({floor:5,sanity:100,caffeine:100,task:false,coffee:false,cat:false,activeSeconds:0,decisions:[],revisions:0,firstLaptopSeconds:null});
const finite=(v:unknown,min:number,max:number):v is number => typeof v==='number' && Number.isFinite(v) && v>=min && v<=max;
function readSave(ended: string | null): StoredCheckpoint | null {
  try {
    const bytes = localStorage.getItem(SAVE_KEY);
    if (!bytes || bytes === ended) return null;
    const v=JSON.parse(bytes) as Save;
    if(!v||v.schema!==1||v.protocol!=='public-demo-1'||!v.run||!v.pose)return null;
    const r=v.run;
    if(!Number.isInteger(r.floor)||r.floor<2||r.floor>5||!finite(r.sanity,0,100)||!finite(r.caffeine,0,100)||!finite(r.activeSeconds,0,86400)||!Number.isInteger(r.revisions)||r.revisions<0)return null;
    if(!Array.isArray(r.decisions)||r.decisions.length>100||!r.decisions.every(d=>Number.isInteger(d.floor)&&d.floor>=2&&d.floor<=5&&['lift','emergency'].includes(d.choice)&&typeof d.correct==='boolean'&&finite(d.activeSeconds,0,86400)))return null;
    if(!['task','coffee','cat'].every(k=>typeof r[k as keyof Run]==='boolean')||!(r.firstLaptopSeconds===null||finite(r.firstLaptopSeconds,0,86400)))return null;
    if(!finite(v.pose.x,-9.2,9.2)||!finite(v.pose.z,-9.2,9.2)||!finite(v.pose.yaw,-1e5,1e5))return null;
    return { save: v, bytes };
  } catch { return null; }
}

class PublicDemo {
  private scene=new THREE.Scene();
  private camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.1,100);
  private renderer:THREE.WebGLRenderer;
  private visuals:OfficeVisuals;
  private audio=new ProceduralAudio();
  private controls:FirstPersonControls;
  private world:ReturnType<typeof buildOfficeWorld>;
  private phase:Phase='home';
  private paused=false;
  private run=freshRun();
  private shiftCheckpoint: string | null = null;
  private endedCheckpoint: string | null = null;
  private hooks:Array<(dt:number,elapsed:number)=>void>=[];
  private cleanup:(()=>void)|null=null;
  private target:Interactable|null=null;
  private modal=document.createElement('div');
  private hud=document.createElement('div');
  private displayedStatus: Partial<Pick<Run, 'floor' | 'task' | 'sanity' | 'caffeine'>> = {};
  private notification=document.createElement('div');
  private noteUntil=0;
  private clock=new THREE.Clock();
  private elapsed=0;
  private nextFloor=0;
  private transitionSeconds=0;
  private saveSeconds=0;
  private quality:GraphicsQuality='medium';
  private reduced=false;
  // v90 cinematic layer shared with the full game: ambience beds and the floor title card.
  private soundscape=new Soundscape(this.audio);
  private titleCard!:ChapterTitleCard;
  private reducedOverride?: boolean;
  private unsavedSettings: Partial<DemoSettings> = {};
  private queuedSettings = new Set<Partial<DemoSettings>>();
  private config:CustomConfig={companyName:'PT Mencari Cinta Sejati',bossName:text('Pak Bambang','Mr Bambang'),playerName:'Agus',gameMode:'sprint'};
  constructor(){
    // Before the office materials compile: the same procedural wear as the full game.
    installMaterialDetail();
    localizeWorldCanvas();
    try {
      const settings = readSettings();
      this.quality = settings.quality;
      this.reducedOverride = settings.reduced;
      this.audio.setMuted(settings.muted);
    } catch {}
    const canvas=document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1;
    this.scene.background=new THREE.Color(0x0c1817);this.scene.fog=new THREE.FogExp2(0x142222,.018);
    this.world=buildOfficeWorld(this.scene,this.camera,this.config,{
      onSelectSafeLift:()=>this.decide('lift'),onSelectAnomalyExit:()=>this.decide('emergency'),
      onOpenLaptopTask:()=>this.laptop(),onDrinkCoffee:()=>this.coffee(),onUseVendingMachine:()=>this.coffee(),
      onTalkColleague:()=>this.notify(text('Normal → revisi laptop lalu lift. Ada anomali → pintu darurat.','Normal office → finish your laptop task, then take the elevator. Anomaly → emergency exit.')),
      onInspectWhiteboard:()=>this.notify(text('Ingat letak meja, kursi, dan warna monitor di lantai pertama.','Remember the desks, chairs and monitor colours on the first floor.')),
      onPetOfficeCat:()=>{if(!this.run.cat){this.run.cat=true;this.run.sanity=Math.min(100,this.run.sanity+8);this.audio.play('cat_meow');this.notify(text('Mpus membuatmu lebih tenang. +8 kewarasan.','Mpus helps you calm down. +8 sanity.'));this.save()}},
    });
    const allowed=['lift_safe','emergency_exit','player_laptop','pantry_coffee','vending_machine','senior_colleague','inspect_whiteboard','office_cat'];
    this.world.interactables=this.world.interactables.filter(item=>allowed.includes(item.id));
    // Seal the two extensions physically; their geometry is absent from this build.
    for(const [x,z,w,d] of [[9.6,-6.5,.24,2.3],[-8.45,-9.6,2.2,.24]]){
      const wall=new THREE.Mesh(new THREE.BoxGeometry(w,4,d),new THREE.MeshStandardMaterial({color:0x38554c,roughness:.9}));wall.position.set(x,2,z);this.scene.add(wall);this.world.colliders.push(new THREE.Box3().setFromObject(wall));
    }
    this.visuals=new OfficeVisuals(this.renderer);
    this.visuals.setLightningListener(strength=>this.soundscape.thunder(strength));
    this.controls=new FirstPersonControls(this.camera,this.scene,canvas,{
      onInteract:target=>target.onInteract(),onHoverInteractable:target=>{this.target=target;this.updatePrompt()},
      playSound:type=>this.audio.play(type),playFootstep:sprint=>{this.audio.playFootstep(sprint)},
      onFlashlightModeChange:mode=>this.world.setUvMode?.(mode==='uv'),
    });
    this.controls.setWorldData(this.world.colliders,this.world.interactables,{minX:-9.2,maxX:9.2,minZ:-9.2,maxZ:9.2});
    this.controls.resetPose(this.world.spawnPoint,this.world.spawnRotationY);
    const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.applyReducedEffects(this.reducedOverride ?? systemMotion.matches);
    systemMotion.addEventListener('change', event => {
      if (this.reducedOverride === undefined) this.applyReducedEffects(event.matches);
    });
    this.modal.className='pd-modal';this.hud.className='pd-hud';this.notification.className='pd-notice';this.notification.setAttribute('role','status');
    document.getElementById('ui-root')!.append(this.hud,this.modal,this.notification);
    this.titleCard=new ChapterTitleCard();
    this.mountHUD();this.applyQuality();this.home();
    window.addEventListener('storage', event => {
      if ((this.phase === 'home' || this.phase === 'end') && (event.key === SAVE_KEY || event.key === null) && event.storageArea === localStorage) {
        if (this.endedCheckpoint !== null) {
          try {
            if (localStorage.getItem(SAVE_KEY) !== this.endedCheckpoint) this.endedCheckpoint = null;
          } catch { /* Keep the retry available while the slot is unreadable. */ }
          this.updateCleanupNotice();
        }
        if (this.phase === 'home') this.updateHomeButtons();
      }
    });
    window.addEventListener('resize',()=>this.resize());
    window.addEventListener('keydown',event=>{
      if((event.code==='KeyP'||event.key==='Escape')&&!event.repeat&&!((event.target as Element)?.closest('input,textarea,select'))&&this.phase!=='home'&&this.phase!=='end'){
        event.preventDefault();event.stopImmediatePropagation();this.paused?this.resume():this.pause();
      }
    },true);
    document.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || this.modal.hidden) return;
      const dialog = this.modal.querySelector('[role="dialog"][aria-modal="true"]:not([hidden])');
      if (!dialog) return;
      const stops = Array.from(dialog.querySelectorAll<HTMLElement>('button:enabled, summary, select:enabled, input:enabled'))
        .filter(control => control.tabIndex >= 0 && control.checkVisibility({ visibilityProperty: true }));
      const first = stops[0], last = stops[stops.length - 1];
      const active = document.activeElement;
      if (first && (!dialog.contains(active) || active === (event.shiftKey ? first : last))) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    });
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.phase!=='home'&&this.phase!=='end'&&!this.paused)this.pause()});
    window.addEventListener('pagehide', () => {
      this.save();
      // Navigation can discard a lock callback before it has run.
      for (const change of this.queuedSettings) this.writeSettings(change);
    });
    window.addEventListener('beforeunload',()=>this.save());
    this.resize();this.frame();
    if(import.meta.env.PROD&&location.protocol.startsWith('http')&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
  private mountHUD(){
    this.hud.innerHTML=`<div class="pd-status"><span class="pd-eyebrow">LEMBUR TERAKHIR · DEMO</span><strong id="pd-floor"></strong><span id="pd-objective"></span><div class="pd-vitals"><span id="pd-sanity"></span><span id="pd-coffee"></span></div></div><button id="pd-pause" class="pd-small" aria-label="${text('Jeda','Pause')}">Ⅱ ${text('Jeda','Pause')} <kbd>P</kbd></button><div class="pd-reticle">·</div><button id="pd-interact" class="pd-interact" hidden></button><div id="pd-touch"><div id="pd-stick" aria-label="${text('Joystick gerak','Movement joystick')}"><i></i></div><button id="pd-touch-interact">E</button><button id="pd-light">F</button></div>`;
    this.hud.querySelector('#pd-pause')!.addEventListener('click',()=>this.pause());
    this.hud.querySelector('#pd-interact')!.addEventListener('click',()=>this.controls.triggerCurrentInteractable());
    this.hud.querySelector('#pd-touch-interact')!.addEventListener('click',()=>this.controls.triggerCurrentInteractable());
    this.hud.querySelector('#pd-light')!.addEventListener('click',()=>this.controls.toggleFlashlight());
    const stick=this.hud.querySelector<HTMLElement>('#pd-stick')!;let held:number|null=null;
    const move=(event:PointerEvent)=>{const r=stick.getBoundingClientRect(),x=Math.max(-1,Math.min(1,(event.clientX-r.x-r.width/2)/36)),y=Math.max(-1,Math.min(1,(event.clientY-r.y-r.height/2)/36));this.controls.setMobileMove(x,y);stick.querySelector<HTMLElement>('i')!.style.transform=`translate(${x*26}px,${y*26}px)`};
    stick.addEventListener('pointerdown', event => {
      event.stopPropagation();
      if (held !== null) return;
      held = event.pointerId;
      stick.setPointerCapture(held);
      move(event);
    });
    stick.addEventListener('pointermove',event=>{if(held===event.pointerId)move(event)});
    const stop = (event: PointerEvent) => {
      if (event.pointerId !== held) return;
      held = null;
      this.controls.setMobileMove(0, 0);
      stick.querySelector<HTMLElement>('i')!.style.transform = '';
    };
    stick.addEventListener('pointerup',stop);stick.addEventListener('pointercancel',stop);stick.addEventListener('lostpointercapture',stop);
  }
  private settingsMarkup(){return `<details class="pd-settings"><summary>${text('Pengaturan & aksesibilitas','Settings & accessibility')}</summary><label>${text('Bahasa','Language')}<select id="pd-language"><option value="id" ${language==='id'?'selected':''}>Bahasa Indonesia</option><option value="en" ${language==='en'?'selected':''}>English</option></select></label><label>${text('Kualitas grafis','Graphics quality')}<select id="pd-quality"><option value="low" ${this.quality==='low'?'selected':''}>${text('Rendah','Low')}</option><option value="medium" ${this.quality==='medium'?'selected':''}>${text('Sedang','Medium')}</option><option value="high" ${this.quality==='high'?'selected':''}>${text('Tinggi','High')}</option></select></label><label class="pd-check"><input id="pd-muted" type="checkbox" ${this.audio.getMuted()?'checked':''}>${text('Matikan suara','Mute audio')}</label><label class="pd-check"><input id="pd-reduced" type="checkbox" ${this.reduced?'checked':''}>${text('Kurangi kedipan dan gerakan kamera','Reduce flashing and camera motion')}</label></details>`}
  private bindSettings(){
    this.modal.querySelector<HTMLSelectElement>('#pd-language')?.addEventListener('change', event => {
      const select = event.currentTarget as HTMLSelectElement;
      const outcome = this.transitionOutcome();
      if (outcome || (this.phase !== 'home' && !this.save())) {
        select.value = language;
        const status = this.modal.querySelector<HTMLElement>('#pd-save-status')!;
        status.textContent = outcome ? text(
          'Lihat hasil shift ini dahulu. Bahasa bisa diganti di menu.',
          'View your shift results first. You can change language from the menu.'
        ) : text(
          'Shift belum tersimpan. Pilih lagi bahasa untuk mencoba menyimpan, atau lanjutkan bermain.',
          'Could not save this shift. Select the language again to retry, or resume playing.'
        );
        status.scrollIntoView({ block: 'nearest' });
        return;
      }
      changeLanguage(select.value === 'en' ? 'en' : 'id');
    });
    this.modal.querySelector<HTMLSelectElement>('#pd-quality')?.addEventListener('change', event => {
      this.quality = (event.currentTarget as HTMLSelectElement).value as GraphicsQuality;
      this.applyQuality();
      this.saveSettings({ quality: this.quality });
    });
    this.modal.querySelector<HTMLInputElement>('#pd-muted')?.addEventListener('change', event => {
      this.audio.setMuted((event.currentTarget as HTMLInputElement).checked);
      this.saveSettings({ muted: this.audio.getMuted() });
    });
    this.modal.querySelector<HTMLInputElement>('#pd-reduced')?.addEventListener('change', event => {
      this.reducedOverride = (event.currentTarget as HTMLInputElement).checked;
      this.applyReducedEffects(this.reducedOverride);
      this.saveSettings({ reduced: this.reducedOverride });
    });
  }
  private applyReducedEffects(reduced: boolean) {
    this.reduced = reduced;
    this.controls.setComfortSettings({ reducedEffects: reduced });
    this.world.setReducedEffects?.(reduced);
    const checkbox = this.modal.querySelector<HTMLInputElement>('#pd-reduced');
    if (checkbox) checkbox.checked = reduced;
  }
  private saveSettings(change: Partial<DemoSettings>) {
    this.queuedSettings.add(change);
    const write = () => this.writeSettings(change);
    // Serialize read/merge/write when separate windows edit the same v1 record.
    try {
      if (navigator.locks) {
        void navigator.locks.request(SETTINGS_KEY, write).catch(write);
        return;
      }
    } catch {}
    write();
  }
  private writeSettings(change: Partial<DemoSettings>) {
    if (!this.queuedSettings.delete(change)) return;
    Object.assign(this.unsavedSettings, change);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...readSettings(), ...this.unsavedSettings }));
      this.unsavedSettings = {};
    } catch { /* Retry these edits with the next settings change in this window. */ }
  }
  private applyQuality(){this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.quality==='low'?1:this.quality==='medium'?1.5:2));this.renderer.shadowMap.enabled=this.quality==='high';this.visuals.setQuality(this.quality);setMaterialDetailQuality(this.quality,[this.scene]);this.world.setGraphicsQuality?.(this.quality);this.controls.setGraphicsQuality(this.quality);this.resize()}
  private home(){
    this.phase='home';this.paused=false;this.controls.enabled=false;this.controls.unlockPointer();this.hud.hidden=true;this.modal.hidden=false;this.notification.hidden=true;
    this.modal.innerHTML=`<main class="pd-card pd-home"><div class="pd-meta"><span>JAKARTA · 23:15 WIB</span><span>v${VERSION} · DEMO</span></div><h1>LEMBUR<br><span>TERAKHIR</span></h1><p class="pd-tagline">${text('Satu revisi lagi.<br>Satu lantai lagi.<br>Satu cara untuk pulang.','One more revision.<br>One more floor.<br>One way home.')}</p><div class="pd-brief"><strong>${text('Kenali kantor. Temukan yang berubah.','Know the office. Spot what changed.')}</strong><p>${text('Empat keputusan dari lantai 5 ke lobi. Lantai pertama selalu normal. Setelah itu, amati setiap perubahan.','Four decisions from floor 5 to the lobby. The first floor is always normal. After that, look for anything that changed.')}</p><p>${text('Normal → kerjakan laptop lalu lift.<br>Ada anomali → pintu darurat.','Normal → finish the laptop task, then take the elevator.<br>Anomaly → take the emergency exit.')}</p></div><button class="pd-primary" id="pd-continue" hidden></button><button id="pd-start"></button><p class="pd-controls">WASD · ${text('Mouse untuk melihat','Mouse to look')} · E ${text('interaksi','interact')} · F ${text('senter','flashlight')} · P ${text('jeda','pause')}<br>${text('HP: joystick untuk berjalan, geser layar untuk melihat.','Touch: joystick to move, swipe the screen to look.')}</p>${this.settingsMarkup()}<p class="pd-fine">${text('Demo gratis · Horor kantor Indonesia · Progres tersimpan di perangkat ini.','Free demo · Indonesian office horror · Progress stays on this device.')}</p></main>`;
    this.retryCheckpointRemoval();
    this.updateHomeButtons();
    this.updateCleanupNotice();
    this.modal.querySelector('#pd-start')!.addEventListener('click', () => {
      if (readSave(this.endedCheckpoint) && !window.confirm(text('Ganti progres demo tersimpan dengan shift baru?', 'Replace the saved demo progress with a new shift?'))) return;
      this.start();
    });
    this.modal.querySelector('#pd-continue')!.addEventListener('click', () => {
      const checkpoint = readSave(this.endedCheckpoint);
      if (checkpoint) this.start(checkpoint);
      else this.updateHomeButtons();
    });
    this.bindSettings();
  }
  private updateHomeButtons() {
    const saved = readSave(this.endedCheckpoint)?.save;
    const resume = this.modal.querySelector<HTMLButtonElement>('#pd-continue')!;
    const start = this.modal.querySelector<HTMLButtonElement>('#pd-start')!;
    const startClass = saved ? 'pd-secondary' : 'pd-primary';
    if (start.className !== startClass) {
      start.className = startClass;
      const label = saved ? text('Mulai demo baru','Start a new demo') : text('Mulai shift','Start your shift');
      start.innerHTML = `${label} <span>→</span>`;
    }
    if (saved) {
      const label = `${text('Lanjutkan lantai','Continue on floor')} ${saved.run.floor}`;
      if (resume.textContent !== label) resume.textContent = label;
    } else if (document.activeElement === resume) {
      start.focus({ preventScroll: true });
    }
    resume.hidden = !saved;
  }
  private start(checkpoint?: StoredCheckpoint){
    const saved = checkpoint?.save ?? null;
    this.shiftCheckpoint = checkpoint?.bytes ?? null;
    this.run=saved?structuredClone(saved.run):freshRun();this.phase='playing';this.paused=false;this.modal.hidden=true;this.hud.hidden=false;
    this.audio.setSessionPaused(false);this.audio.startAmbientHum();this.setupFloor(this.run.floor,saved!==null);
    // A short cinematic card for the shift; it never takes focus or input and ends on pause.
    this.titleCard.reset();
    this.titleCard.show({kicker:text(`LANTAI ${this.run.floor} · 23.15 WIB`,`FLOOR ${this.run.floor} · 23:15`),title:text('Lembur Terakhir','The Last Overtime'),
      subtitle:text('Amati. Catat. Jangan menoleh terlalu lama.','Watch. Report. Don’t look back too long.')},{reduced:this.reduced,key:'demo-'+Date.now()});
    this.soundscape.duck(3.2);
    if(saved){const p=saved.pose,blocked=this.world.colliders.some(b=>!b.isEmpty()&&p.x+.38>b.min.x&&p.x-.38<b.max.x&&p.z+.38>b.min.z&&p.z-.38<b.max.z);if(!blocked)this.controls.resetPose(new THREE.Vector3(p.x,1.65,p.z),p.yaw)}
    this.controls.enabled=true;this.controls.requestPointerLock();
    if (!saved) this.save();
    this.notify(saved?text('Shift dilanjutkan.','Shift resumed.'):text('Lantai ini normal. Ingat letak dan rupa benda-bendanya. Mulai dari laptop bercahaya biru.','This floor is normal. Remember the objects and their positions. Start at the laptop with the blue marker.'));
  }
  private setupFloor(floor:number,preserve=false){
    this.cleanup?.();this.cleanup=null;this.hooks=[];this.world.resetOfficeWorld();
    this.run.floor=floor;if(!preserve){this.run.task=false;this.run.coffee=false;this.run.cat=false}
    this.world.updateFloorDisplay(floor,['','06:00','03:00','02:00','01:00','23:15'][floor]);this.world.setPlayerLaptopDone?.(this.run.task);
    this.controls.resetPose(this.world.spawnPoint,this.world.spawnRotationY);this.world.animateElevatorDoors?.(true);
    const anomaly=ANOMALIES.find(a=>a.id===PLAN[floor]);this.audio.setAmbientTension(Boolean(anomaly));
    if(anomaly){const ctx:OfficeContext={scene:this.scene,camera:this.camera,config:this.config,props:this.world.props,lights:this.world.lights,textures:this.world.textures,interactables:this.world.interactables,onUpdate:fn=>this.hooks.push(fn),playSound:type=>this.audio.play(type),showToast:message=>this.notify(message),showWhatsApp:(_sender,message)=>this.notify(message),triggerJumpscare:message=>this.notify(message),setTaskCompleted:()=>{this.run.task=true},setAnomalyFocusPoint:()=>{}};const cleanup=anomaly.apply(ctx);if(typeof cleanup==='function')this.cleanup=cleanup}
    this.updateHUD();
  }
  private updateHUD(){
    const { floor, task } = this.run;
    const sanity = Math.ceil(this.run.sanity);
    const caffeine = Math.ceil(this.run.caffeine);
    const shown = this.displayedStatus;
    if (floor !== shown.floor) {
      this.hud.querySelector('#pd-floor')!.textContent = text(`Lantai ${floor}`, `Floor ${floor}`);
      shown.floor = floor;
    }
    if (task !== shown.task) {
      this.hud.querySelector('#pd-objective')!.textContent = task
        ? text('Amati kantor. Pilih lift atau pintu darurat.', 'Check the office. Choose the elevator or emergency exit.')
        : text('Normal: laptop → lift. Anomali: pintu darurat.', 'Normal: laptop → elevator. Anomaly: emergency exit.');
      shown.task = task;
    }
    if (sanity !== shown.sanity) {
      this.hud.querySelector('#pd-sanity')!.textContent = text(`Kewarasan ${sanity}%`, `Sanity ${sanity}%`);
      shown.sanity = sanity;
    }
    if (caffeine !== shown.caffeine) {
      this.hud.querySelector('#pd-coffee')!.textContent = text(`Kafein ${caffeine}%`, `Caffeine ${caffeine}%`);
      shown.caffeine = caffeine;
    }
  }
  private updatePrompt(){
    const button=this.hud.querySelector<HTMLElement>('#pd-interact')!;button.hidden=!this.target||this.phase!=='playing'||this.paused;
    const labels:Record<string,string>={lift_safe:text('Lift — kantor normal','Elevator — normal office'),emergency_exit:text('Pintu darurat — ada anomali','Emergency exit — anomaly'),player_laptop:text('Kerjakan revisi laptop','Complete laptop revision'),pantry_coffee:text('Minum kopi','Drink coffee'),vending_machine:text('Ambil kopi','Take coffee'),senior_colleague:text('Tanya Mas Dika','Ask Mas Dika'),inspect_whiteboard:text('Baca papan tulis','Read the whiteboard'),office_cat:text('Elus Mpus','Pet Mpus')};
    button.textContent=this.target?`[E] ${labels[this.target.id]??this.target.label}`:'';
  }
  private laptop(){
    if(this.phase!=='playing'||this.paused)return;if(this.run.task){this.notify(text('Revisi sudah terkirim. Periksa kantor sebelum memilih pintu.','Revision sent. Check the office before choosing an exit.'));return}
    if(this.run.firstLaptopSeconds===null)this.run.firstLaptopSeconds=Math.round(this.run.activeSeconds);
    this.phase='task';this.controls.clearInput();this.controls.enabled=false;this.controls.unlockPointer();this.modal.hidden=false;
    this.modal.innerHTML=`<section class="pd-card pd-task" role="dialog" aria-modal="true" aria-labelledby="pd-task-title"><span class="pd-eyebrow">FINAL_FINAL_V99.xlsx</span><h2 id="pd-task-title">${text('Revisi terakhir. Katanya.','The final revision. Allegedly.')}</h2><p>${text('Pak Bambang: “Tiga perubahan kecil sebelum pulang, ya.”','Mr Bambang: “Just three tiny changes before you leave.”')}</p><button data-step="1" class="pd-secondary">1. ${text('Rapikan margin dan font','Fix margins and fonts')}</button><button data-step="2" class="pd-secondary" disabled>2. ${text('Tambahkan tanda tangan','Add the signature')}</button><button data-step="3" class="pd-primary" disabled>3. ${text('Ekspor dan kirim revisi','Export and send the revision')}</button><button id="pd-cancel-task" class="pd-link">${text('Kembali ke kantor','Back to the office')}</button></section>`;
    this.modal.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button=>button.addEventListener('click',()=>{
      button.disabled=true;button.textContent='✓ '+button.textContent;this.audio.play('keyboard');const n=Number(button.dataset.step);
      if(n<3){
        const next = this.modal.querySelector<HTMLButtonElement>(`[data-step="${n+1}"]`)!;
        next.disabled = false;
        next.focus();
      }
      else {this.run.task=true;this.run.revisions++;this.run.caffeine=Math.min(100,this.run.caffeine+4);this.world.setPlayerLaptopDone?.(true);this.closeTask();this.notify(text('Revisi terkirim. Sekarang periksa kantor dan pilih jalan keluar.','Revision sent. Now inspect the office and choose an exit.'));this.save()}
    }));
    this.modal.querySelector('#pd-cancel-task')!.addEventListener('click',()=>this.closeTask());this.modal.querySelector<HTMLButtonElement>('[data-step="1"]')!.focus();
  }
  private closeTask(){this.phase='playing';this.modal.hidden=true;this.controls.enabled=!this.paused;if(!this.paused)this.controls.requestPointerLock()}
  private coffee(){if(this.phase!=='playing'||this.paused)return;if(this.run.coffee){this.notify(text('Jatah kopi lantai ini sudah habis.','You already had this floor’s coffee.'));return}this.run.coffee=true;this.run.caffeine=Math.min(100,this.run.caffeine+35);this.run.sanity=Math.min(100,this.run.sanity+10);this.audio.play('success');this.notify(text('Kopi menyelamatkan shift. +35 kafein, +10 kewarasan.','Coffee saves the shift. +35 caffeine, +10 sanity.'));this.save()}
  private decide(choice:'lift'|'emergency'){
    if(this.phase!=='playing'||this.paused)return;
    if(choice==='lift'&&!this.run.task){this.notify(text('Lift terkunci: selesaikan revisi laptop dahulu. Ada anomali? Langsung gunakan pintu darurat.','Elevator locked: finish your laptop revision first. Found an anomaly? Use the emergency exit right away.'));this.audio.play('fail');return}
    const correct=(choice==='emergency')===Boolean(PLAN[this.run.floor]);
    this.run.decisions.push({floor:this.run.floor,choice,correct,activeSeconds:Math.round(this.run.activeSeconds)});
    if(!correct)this.run.sanity=Math.max(0,this.run.sanity-28);
    this.nextFloor=correct?this.run.floor-1:5;this.phase='transition';this.controls.enabled=false;this.controls.clearInput();this.transitionSeconds=1.2;
    this.world.animateElevatorDoors?.(false);this.audio.play(correct?'elevator_ding':'fail');
    const outcome = this.transitionOutcome();
    if (outcome) this.notify(outcomeMessage(outcome));
    else this.notify(correct ? text('Pilihan tepat. Shift berlanjut.', 'Correct choice. Your shift continues.')
      : text('Pilihan keliru. Kembali ke lantai 5.', 'Wrong choice. Back to floor 5.'));
  }
  private transitionOutcome(): TerminalOutcome | null {
    if (this.phase !== 'transition') return null;
    if (this.run.sanity <= 0) return 'failed';
    return this.nextFloor === 1 ? 'completed' : null;
  }
  private saveForPause(outcome: TerminalOutcome | null): string {
    if (!outcome) {
      return this.save() ? text('Progres tersimpan di perangkat ini.', 'Progress saved on this device.')
        : text('Penyimpanan tidak tersedia. Jangan tutup halaman jika ingin melanjutkan.', 'Saving is unavailable. Keep this page open to retain progress.');
    }
    if (!this.clearCheckpoint()) {
      return text('Shift sudah berakhir, tetapi checkpoint lama gagal dihapus. Kamu tetap bisa melihat hasil shift.',
        'The shift has ended, but the previous checkpoint could not be cleared. You can still view your results.');
    }
    return outcomeMessage(outcome) + ' ' + text('Lihat hasil untuk mengunduh laporan shift.', 'View your results to download the shift report.');
  }
  private pause(){
    if(this.phase==='home'||this.phase==='end'||this.paused)return;
    this.paused=true;this.controls.clearInput();this.controls.enabled=false;this.controls.unlockPointer();this.audio.setSessionPaused(true);this.modal.hidden=false;
    const outcome = this.transitionOutcome();
    const status = this.saveForPause(outcome);
    if (this.phase === 'task') this.modal.querySelector<HTMLElement>('.pd-task')!.hidden = true;
    else this.modal.replaceChildren();
    this.modal.insertAdjacentHTML('beforeend', `<section class="pd-card" role="dialog" aria-modal="true" aria-labelledby="pd-pause-title"><span class="pd-eyebrow">LEMBUR TERAKHIR</span><h2 id="pd-pause-title">${text('Shift dijeda','Shift paused')}</h2><p>${text('Waktu dan kebutuhan tubuh berhenti.','Time and your needs are paused.')}</p><p class="pd-fine" id="pd-save-status" role="status">${status}</p><button class="pd-primary" id="pd-resume">${text('Lanjutkan','Resume')} [P]</button><button class="pd-secondary" id="pd-menu">${outcome ? text('Lihat hasil','View results') : text('Simpan & kembali ke menu','Save & return to menu')}</button><button class="pd-link" id="pd-stop">${outcome ? text('Beri feedback','Give feedback') : text('Akhiri demo & beri feedback','End demo & give feedback')}</button>${this.settingsMarkup()}</section>`);
    this.modal.querySelector('#pd-resume')!.addEventListener('click',()=>this.resume());this.modal.querySelector('#pd-menu')!.addEventListener('click', () => {
      if (outcome) {
        this.finish(outcome);
      } else if (this.save()) {
        this.home();
      } else {
        this.modal.querySelector('#pd-save-status')!.textContent = text(
          'Gagal menyimpan. Kosongkan ruang lalu coba lagi, atau lanjutkan shift ini.',
          'Save failed. Free up storage and retry, or resume this shift.'
        );
      }
    });this.modal.querySelector('#pd-stop')!.addEventListener('click',()=>this.finish(outcome ?? 'quit'));this.bindSettings();this.modal.querySelector<HTMLButtonElement>('#pd-resume')!.focus();
  }
  private resume(){
    if (!this.paused) return;
    this.paused = false;
    this.audio.setSessionPaused(false);
    if (this.phase === 'task') {
      const task = this.modal.querySelector<HTMLElement>('.pd-task')!;
      this.modal.replaceChildren(task);
      task.hidden = false;
      task.querySelector<HTMLButtonElement>('[data-step]:enabled')!.focus();
      return;
    }
    this.modal.hidden=true;this.controls.enabled=this.phase==='playing';if(this.controls.enabled)this.controls.requestPointerLock();
  }
  private save():boolean{
    if(this.phase==='home'||this.phase==='end')return false;
    if (this.transitionOutcome()) {
      this.clearCheckpoint();
      return false;
    }
    // Commit the chosen exit when saving mid-transition, including its penalty.
    const run=structuredClone(this.run);if(this.phase==='transition'){run.floor=this.nextFloor;run.task=false;run.coffee=false;run.cat=false}
    const pose=this.phase==='transition'?{x:this.world.spawnPoint.x,z:this.world.spawnPoint.z,yaw:this.world.spawnRotationY}:this.controls.getPlayerPos();
    try {
      const bytes = JSON.stringify({schema:1,protocol:'public-demo-1',run,pose,savedAt:new Date().toISOString()} satisfies Save);
      localStorage.setItem(SAVE_KEY, bytes);
      this.shiftCheckpoint = bytes;
      this.endedCheckpoint = null;
      return true;
    } catch { return false; }
  }
  private clearCheckpoint(): boolean {
    if (this.shiftCheckpoint !== null) {
      this.endedCheckpoint = this.shiftCheckpoint;
      this.shiftCheckpoint = null;
    }
    return this.retryCheckpointRemoval();
  }
  private retryCheckpointRemoval(): boolean {
    if (this.endedCheckpoint === null) return true;
    try {
      if (localStorage.getItem(SAVE_KEY) === this.endedCheckpoint) localStorage.removeItem(SAVE_KEY);
      this.endedCheckpoint = null;
      return true;
    } catch { return false; }
  }
  private updateCleanupNotice() {
    const existing = this.modal.querySelector('#pd-cleanup');
    if (this.endedCheckpoint === null) {
      if (existing?.contains(document.activeElement)) this.modal.querySelector<HTMLElement>('#pd-start, #pd-replay')?.focus();
      existing?.remove();
      return;
    }
    if (existing) return;
    const notice = document.createElement('div');
    notice.id = 'pd-cleanup';
    notice.innerHTML = `<p class="pd-fine" role="status">${text(
      'Shift sudah berakhir, tetapi checkpoint-nya belum bisa dihapus. Biarkan tab ini terbuka dan coba lagi saat penyimpanan tersedia.',
      'Your shift has ended, but its checkpoint could not be removed. Keep this tab open and retry when storage is available.'
    )}</p><button type="button" class="pd-secondary">${text('Coba hapus checkpoint lagi', 'Retry checkpoint removal')}</button>`;
    this.modal.querySelector('#pd-start, #pd-end-title + p')!.after(notice);
    notice.querySelector('button')!.addEventListener('click', () => {
      if (!this.retryCheckpointRemoval()) {
        notice.querySelector('p')!.textContent = text(
          'Checkpoint masih belum bisa dihapus. Biarkan tab ini terbuka dan coba lagi nanti.',
          'The checkpoint still could not be removed. Keep this tab open and try again later.'
        );
        return;
      }
      if (this.phase === 'home') this.updateHomeButtons();
      this.updateCleanupNotice();
    });
  }
  private finish(outcome:Outcome){
    this.phase='end';this.paused=false;this.controls.enabled=false;this.controls.unlockPointer();this.audio.setSessionPaused(false);this.audio.setAmbientTension(false);this.audio.stopRadio();this.hud.hidden=true;this.modal.hidden=false;this.notification.hidden=true;
    this.clearCheckpoint();
    const wrongCount = this.run.decisions.filter(d=>!d.correct).length;
    const correctCount = this.run.decisions.filter(d=>d.correct).length;
    trackCommercialEvent('demo_complete', { outcome, activeSeconds: Math.round(this.run.activeSeconds), correct: correctCount, wrong: wrongCount, language });
    const rating=(name:string,label:string)=>`<label>${label}<select name="${name}"><option value="">${text('Pilih (opsional)','Choose (optional)')}</option>${[1,2,3,4,5].map(n=>`<option>${n}</option>`).join('')}</select></label>`;
    const choice=(name:string,label:string)=>`<label>${label}<select name="${name}"><option value="">${text('Pilih (opsional)','Choose (optional)')}</option><option value="yes">${text('Ya','Yes')}</option><option value="maybe">${text('Mungkin','Maybe')}</option><option value="no">${text('Tidak','No')}</option><option value="unsure">${text('Belum tahu','Not sure')}</option></select></label>`;
    const primaryBuyUrl = `${language === 'en' ? COMMERCIAL.itchUrl : COMMERCIAL.lynkBuyUrl}?utm_source=demo&utm_medium=endscreen`;
    const primaryBuyLabel = language === 'en'
      ? `🔓 Unlock Full Nightmare — ${COMMERCIAL.priceUsdLabel} (itch.io)`
      : `🔓 Buka Versi Penuh — ${COMMERCIAL.priceIdrLabel} (QRIS Instan)`;
    if (outcome !== 'quit') this.audio.play('jumpscare');
    const cliffhangerHtml = outcome === 'completed'
      ? `<div class="pd-cliffhanger">${text('⚠ Pintu lift Lantai 1 terbuka… tapi di luar bukan lobi. Bus terakhir menyalakan lampu jauhnya, dan seseorang berdiri di balik kaca resepsionis.', '⚠ Floor 1 elevator doors slide open… but it is not the lobby. The last night bus flashes its high beams, and someone is watching behind the reception glass.')}</div>`
      : '';
    const teaserStripHtml = `
      <div class="pd-teaser-grid">
        <div class="pd-teaser-tile"><strong>👻 ${text('100+ Anomali & 3 Hantu', '100+ Anomalies & 3 Spirits')}</strong>${text('Pocong Parkir, Kuntilanak Atrium & Satpam malam aktif.', 'Parking Pocong, Atrium Kuntilanak & patrolling Night Guard.')}</div>
        <div class="pd-teaser-tile"><strong>🚌 ${text('50 Misi + Bus & Hotel', '50 Missions + Bus & Hotel')}</strong>${text('Cerita Penunggu Jam Nol, Terminal Subuh & 38 kasus.', 'Zero Hour campaign, Dawn Terminal & 38 Transit Hotel cases.')}</div>
        <div class="pd-teaser-tile"><strong>📺 ${text('Mode TikTok Live Interaktif', 'TikTok Live Interactive')}</strong>${text('Penonton kirim Mawar/Kopi → matikan lampu & spawn hantu!', 'Viewers send gifts via TikFinity to trigger blackouts & ghosts!')}</div>
        <div class="pd-teaser-tile"><strong>🎬 ${text('Offline & Bebas DMCA', 'Offline & 100% DMCA-Free')}</strong>${text('Tanpa iklan, support Controller & 100% aman untuk YouTube.', 'Zero ads, Controller support & 100% streamer/VTuber safe.')}</div>
      </div>`;
    this.modal.innerHTML=`<main class="pd-card pd-feedback"><span class="pd-eyebrow">LEMBUR TERAKHIR · DEMO</span><h1 id="pd-end-title" tabindex="-1">${outcome==='completed'?text('Kamu boleh pulang.','You may go home.'):text('Shift berhenti di sini.','Your shift ends here.')}</h1><p>${outcome==='completed'?text('Empat keputusan tepat. Terima kasih sudah bermain.','Four correct decisions. Thank you for playing.'):outcome==='quit'?text('Terima kasih sudah mencoba. Apa yang membuatmu berhenti?','Thanks for trying the demo. What made you stop?'):text('Kewarasanmu habis. Ceritakan pengalamanmu agar kami dapat memperbaikinya.','Your sanity ran out. Tell us what happened so we can improve the game.')}</p>${cliffhangerHtml}<p>${text('Waktu aktif','Active time')}: ${Math.floor(this.run.activeSeconds/60)}m ${Math.floor(this.run.activeSeconds%60)}s · ${wrongCount} ${text('pilihan keliru','wrong choices')}</p><section class="pd-store" aria-label="${text('Dapatkan Versi Lengkap','Get the Full Game')}"><h2>${text('Di Balik Pintu Berikutnya · Versi Lengkap','Behind the Next Door · Full Edition')}</h2>${teaserStripHtml}<div class="pd-store-grid"><a class="pd-primary" href="${primaryBuyUrl}" target="_blank" rel="noopener noreferrer" data-pd-cta="${language==='en'?'itch':'lynk'}">${primaryBuyLabel}</a><a class="pd-secondary" href="${COMMERCIAL.steamWishlistUrl}" target="_blank" rel="noopener noreferrer" data-pd-cta="steam">${text('Wishlist di Steam','Wishlist on Steam')}</a><a class="pd-secondary" href="${language==='en'?COMMERCIAL.lynkBuyUrl:COMMERCIAL.itchUrl}" target="_blank" rel="noopener noreferrer" data-pd-cta="${language==='en'?'lynk':'itch'}">${language==='en'?`Indonesia QRIS (${COMMERCIAL.priceIdrLabel})`:`Global USD · itch.io (${COMMERCIAL.priceUsdLabel})`}</a><button type="button" class="pd-secondary" id="pd-share-slip">${text('🧾 Bagikan Struk Slip Lembur (+QR)','🧾 Share Overtime Slip (+QR)')}</button><a class="pd-secondary" href="${COMMERCIAL.trakteerUrl}" target="_blank" rel="noopener noreferrer" data-pd-cta="trakteer">${text('☕ Traktir Kopi Lembur','☕ Buy Dev a Coffee')}</a></div><p id="pd-share-status" class="pd-fine" role="status"></p></section><form id="pd-feedback"><h2>${text('Bagaimana shift-mu?','How was your shift?')}</h2><p class="pd-fine">${text('Semua jawaban opsional. 1 = rendah, 5 = tinggi. Tidak perlu menulis nama atau kontak.','All answers are optional. 1 = low, 5 = high. No name or contact information needed.')}</p><div class="pd-ratings">${rating('clarity',text('Aturannya jelas?','Were the rules clear?'))}${rating('enjoyment',text('Seberapa seru?','How enjoyable was it?'))}${rating('tension',text('Seberapa tegang?','How tense was it?'))}</div>${choice('continue',text('Ingin memainkan versi lengkap?','Would you play a full version?'))}${choice('buy',text(`Tertarik membeli versi lengkap (${COMMERCIAL.priceIdrLabel})?`,`Interested in the full game (${COMMERCIAL.priceUsdLabel})?`))}<label>${text('Bagian terbaik atau membingungkan','Best moment or most confusing part')}<textarea name="comment" rows="3" maxlength="1200"></textarea></label><button class="pd-secondary" id="pd-download" type="submit">${text('Kirim & unduh feedback','Send & download feedback')}</button><p id="pd-download-status" role="status"></p></form><button class="pd-secondary" id="pd-replay">${text('Kembali ke menu demo','Back to the demo menu')}</button></main>`;
    this.modal.querySelectorAll<HTMLAnchorElement>('[data-pd-cta]').forEach(link => {
      link.addEventListener('click', () => trackCommercialEvent('demo_store_cta', { target: link.dataset.pdCta || 'unknown', outcome, language }));
    });
    this.modal.querySelector('#pd-share-slip')?.addEventListener('click', async () => {
      const statusEl = this.modal.querySelector('#pd-share-status')!;
      trackCommercialEvent('demo_slip_share', { outcome, language });
      const blob = await renderDemoSlipBlob({ outcome, activeSeconds: this.run.activeSeconds, correct: correctCount, wrong: wrongCount, lang: language, shareUrl: getPublicShareBase() });
      if (!blob) return;
      const file = new File([blob], 'slip-lembur-demo.png', { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'Lembur Terakhir', text: text('Hasil shift demo Lembur Terakhir! Berani coba?', 'My Lembur Terakhir demo shift receipt! Dare to try?'), url: getPublicShareBase(), files: [file] });
          statusEl.textContent = text('Struk berhasil dibagikan!', 'Slip shared!');
          return;
        }
      } catch { /* fallback to download */ }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'slip-lembur-demo.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      statusEl.textContent = text('Struk Slip Lembur (+QR) diunduh! Siap post ke IG Story / TikTok / WA.', 'Overtime Slip (+QR) downloaded! Ready for IG / TikTok / Discord.');
    });
    this.modal.querySelector('form')!.addEventListener('submit',event=>{
      event.preventDefault();const answers=Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement)) as Record<string,string>;
      const report={game:'lembur-terakhir',schemaVersion:2,build:VERSION,edition:'public-demo',protocol:'public-demo-1',language,exportedAt:new Date().toISOString(),outcome,metrics:{activeSeconds:Math.round(this.run.activeSeconds),firstLaptopSeconds:this.run.firstLaptopSeconds,revisionsCompleted:this.run.revisions,correctDecisions:correctCount,wrongDecisions:wrongCount,decisions:this.run.decisions},feedback:{clarity:answers.clarity?Number(answers.clarity):null,enjoyment:answers.enjoyment?Number(answers.enjoyment):null,tension:answers.tension?Number(answers.tension):null,wouldContinue:answers.continue||null,purchaseInterest:answers.buy||null,priceQuestion:language==='id'?{currency:'IDR',amount:49000}:{currency:'USD',amount:5.99},comment:answers.comment.trim().slice(0,1200)}};
      void submitPlaytestFeedback(report);
      const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download=`lembur-terakhir-playtest-${Date.now()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);this.modal.querySelector('#pd-download-status')!.textContent=text('Terima kasih! Masukan dikirim & salinan laporan diunduh ke perangkatmu.','Thank you! Feedback submitted & a copy was downloaded to your device.');
    });
    this.updateCleanupNotice();
    this.modal.querySelector('#pd-replay')!.addEventListener('click',()=>this.home());this.modal.querySelector<HTMLElement>('h1')!.focus({preventScroll:true});
  }
  private notify(message:string){this.notification.textContent=message;this.noteUntil=this.elapsed+5;this.notification.hidden=false}
  private resize(){this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.renderer.setSize(innerWidth,innerHeight);this.visuals.resize()}
  private frame=()=>{
    requestAnimationFrame(this.frame);const dt=Math.min(this.clock.getDelta(),.1);this.elapsed+=dt;
    const live=!this.paused&&!document.hidden&&['playing','task','transition'].includes(this.phase);
    if(live){
      this.world.updateWorld(dt,this.elapsed);this.hooks.forEach(fn=>fn(dt,this.elapsed));
      if(this.phase==='playing'||this.phase==='task'){this.run.activeSeconds+=dt;this.run.caffeine=Math.max(0,this.run.caffeine-dt*.22);if(this.run.caffeine===0)this.run.sanity=Math.max(0,this.run.sanity-dt*.65);if(this.run.sanity===0)this.finish('failed')}
      if(this.phase==='playing')this.controls.update(dt,Math.max(.4,this.run.caffeine/100),false);
      if (this.phase === 'transition') {
        this.transitionSeconds -= dt;
        if (this.transitionSeconds <= 0) {
          const outcome = this.transitionOutcome();
          if (outcome) this.finish(outcome);
          else { this.phase='playing';this.setupFloor(this.nextFloor);this.controls.enabled=true;this.save(); }
        }
      }
      this.saveSeconds+=dt;if(this.saveSeconds>=8){this.saveSeconds=0;this.save()}this.updateHUD();
    }
    if(this.elapsed>=this.noteUntil)this.notification.hidden=true;
    this.hud.hidden=this.paused||['home','end','task'].includes(this.phase);
    if(this.paused||this.phase==='home'||this.phase==='end')this.titleCard.hide();
    const tension=Math.max(0,Math.min(1,(70-this.run.sanity)/70))*.6;
    this.visuals.setGrade(this.phase==='home'?'home':'office');
    this.visuals.setFlashlight({mode:live?this.controls.flashlightMode:'off'});
    this.visuals.setMoodState({sanityStress:1-this.run.sanity/100,uvActive:this.controls.flashlightMode==='uv'?1:0,fearPulse:0,blackout:0,reducedEffects:this.reduced,tension});
    this.soundscape.update(dt,{active:(live||this.phase==='home')&&!this.paused&&!document.hidden,chapter:this.phase==='home'?'home':'office',tension,camera:this.camera,scene:this.scene});
    this.visuals.render(this.scene,this.camera,this.elapsed);
  };
}

window.addEventListener('DOMContentLoaded', () => startGame(() => new PublicDemo(), language));
