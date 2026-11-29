import {perPotteryRoom} from './pottery-layout';
import {perSignRoom} from './sign-layout';
import {perLibraryRoom} from './library-layout';
import {perIceRoom} from './ice-layout';
import {perFairRoom} from './fair-layout';
import {line as fairLine} from './fair-script';
import {sites as kiteSites,perKiteRoom} from './kite-layout';
import {sites as auctionSites,perAuctionRoom} from './auction-layout';
import {sites as batikSites,perBatikRoom} from './batik-layout';
import {sites as planetSites,perPlanetRoom} from './planet-layout';
import {sites as flatsSites,perFlatsRoom} from './flats-layout';
import {sites as rallySites,perRallyRoom} from './rally-layout';
import {sites as daySites,perDayRoom} from './daycare-layout';
import {line as exhibitLine} from './exhibit-script';
import {spots as exhibitSpots,perExhibitRoom} from './exhibit-layout';
import {perTrainingRoom} from './training-layout';
import {displayText, text} from './language';
import {floorNames, mapRooms, mapSectors, roomCenter, roomMapName, shortMapName, sectorFor} from './map-sectors';
import './room-map.css';
import {localFloorMap} from './local-map';
import { createChalkMarks, CHALK_SYMBOLS, setChalkMark, removeChalkMark, type ChalkState, type ChalkSymbol } from './chalk-marks';
import { episodeLevel, episodeDestinationWaypoint, normalizeDestination, type DestinationOptions, type Waypoint } from './episode-wayfinding';
import type { EpisodeState } from './episode';
import { getRoomAt, ROOM_DEFINITIONS, ROOM_DOORS, ROOM_FOOTPRINTS, RoomDoorStatus, RoomId, type RoomDoorId } from './rooms';
import { POWER_SECTORS, type PowerState } from './power';

import {routeSignNames} from './rooms';
const signName=(room:typeof ROOM_DEFINITIONS[number])=>{
  const sign=routeSignNames[room.id as keyof typeof routeSignNames];
  return (sign?sign.split(' ')[0]+' ':'')+roomMapName(room);
};
export interface RoomsUICallbacks { onModalChange(open: boolean): void; onDestinationChange?(room:RoomId|null):void; onChalkChange?(state:ChalkState):void }
type PlayerPosition = { x: number; z: number; yaw: number };
const esc = (text: string) => text.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));
const SHORT_NAMES: Record<RoomId, string> = {
  ...perPotteryRoom(r=>r.name.toUpperCase()),
  ...perSignRoom(r=>r.name.toUpperCase()),
  ...perLibraryRoom(r=>r.name.toUpperCase()),
  ...perIceRoom(r=>r.name.toUpperCase()),
  ...perFairRoom(r=>r.name.toUpperCase()),
  ...perKiteRoom(r=>r.name.toUpperCase()),
  ...perAuctionRoom(r=>r.name.toUpperCase()),
  ...perBatikRoom(r=>r.name.toUpperCase()),
  ...perPlanetRoom(r=>r.name.toUpperCase()),
  ...perFlatsRoom(r=>r.name.toUpperCase()),
  ...perRallyRoom(r=>r.name.toUpperCase()),
  ...perDayRoom(r=>r.name.toUpperCase()),
  ...perExhibitRoom(r=>r.name.toUpperCase()),
  ...perTrainingRoom(r=>r.name.toUpperCase()),
  aula_lobby25:'LOKET AULA',aula25:'AULA G-13',aula_stage25:'PANGGUNG',aula_back25:'BELAKANG PANGGUNG',aula_booth25:'BILIK LAMPU',
  veranda71:'BERANDA KACA',cistern71:'TADAH HUJAN',beds71:'PERSEMAIAN',arbor71:'PERGOLA AKAR',herbarium71:'HERBARIUM',
  foyer70:'FOYER BIOSKOP',gallery70:'GALERI BAYANGAN',foley70:'EFEK SUARA',projection70:'PROYEKSI',
  wardrobe69:'DEPO SERAGAM',press69:'SETRIKA UAP',claim69:'BARANG TEMUAN',
  personnel68:'STUDIO FOTO',operator24:'OPERATOR',cable_west24:'KABEL BARAT',cable_mid24:'KABEL TENGAH',cable_east24:'KABEL TIMUR',
  glass_bridge23:'JEMBATAN KACA',print_room23:'PERCETAKAN',darkroom23:'KAMAR GELAP',print_service23:'SELASAR SERVIS',
  service_alley:'GANG SERVIS',street_gate:'GERBANG',night_stop:'HALTE MALAM',
  basement_hall:'B2 SERVIS',basement_control:'B2 KONTROL',basement_archive:'B2 ARSIP',roof_cabin:'LIFT ATAP',rooftop:'ANTENA ATAP',helipad:'HELIPAD',
  office: 'KANTOR UTAMA', east_hall: 'SAYAP TIMUR', server: 'SERVER', archive: 'ARSIP',
  vault: 'BRANKAS', link: 'AKSES UTARA', north_hall: 'KORIDOR DIVISI', hrd: 'HRD',
  director: 'DIREKSI', creative: 'CREATIVE', meeting: 'MEETING', pantry: 'PANTRY', lounge: 'ISTIRAHAT',
  nw_link: 'AKSES BARAT', west_hall: 'SAYAP BARAT', mushola: 'MUSHOLA',
  south_link: 'ATRIUM', service_link: 'SERVIS', atrium: 'TAMAN ATRIUM', reception: 'RESEPSIONIS', canteen: 'KANTIN MALAM', guard_post: 'POS SATPAM', parking: 'PARKIR', loading: 'LOADING DOCK',
  clinic: 'KLINIK', studio: 'STUDIO', storage: 'GUDANG ATK', genset: 'GENSET',
};
const ROOM_COUNT = ROOM_DEFINITIONS.filter((room) => room.kind === 'room').length;
const doorLabel = (door?: RoomDoorStatus): string => !door ? 'Belum terbaca'
  : door.amount >= 0.98 ? door.blocked ? 'Terhalang' : 'Terbuka'
  : door.amount <= 0.02 ? 'Tertutup' : door.open ? 'Sedang membuka' : 'Sedang menutup';

/** The denah selects walking directions while doors remain physical interactions. */
export class RoomsUI {
  private button: HTMLButtonElement;
  private modal: HTMLElement | null = null;
  private previousFocus: HTMLElement | null = null;
  private visible = false;
  private currentRoom: RoomId = 'office';
  private clue: { room: RoomId; text: string } | null = null;
  private selectedRoom: RoomId = 'office';
  private doors: RoomDoorStatus[] = [];
  private power?: PowerState;
  private player: PlayerPosition = { x: 0, z: 0, yaw: 0 };
  private lastRoom = '';
  private lastMapKey = '';
  private lastPoseKey = '';
  private mapWidth = 360;
  private mapHeight = 300;
  private sector = sectorFor('office');
  private center = {x:0,z:0};
  private zoom = 1;
  private regionView = false;
  private resize?: ResizeObserver;
  private drag: {id:number; x:number; y:number; origin:{x:number;z:number}; moved:boolean} | null = null;
  private suppressClick = false;
  private layer:'complex'|'basement'|'roof'|'outside'='complex';
  private missionPin:Waypoint|null=null;
  private objective:Waypoint|null=null;
  private destination:RoomId|null=null;
  private episode:EpisodeState|null=null;
  private destinationOptions:DestinationOptions={};
  private chalk = createChalkMarks();
  private chalkDoor: RoomDoorId | null = null;
  private chalkSymbol: ChalkSymbol = 'home';
  private chalkDrafts = new Map<RoomDoorId, string>();
  setChalkState(state: ChalkState): void { this.chalk = state; this.chalkDrafts.clear(); this.lastMapKey = ''; }
  getChalkState(): ChalkState { return this.chalk; }
  openChalkDoor(doorId: RoomDoorId): void {
    const door = ROOM_DOORS.find(value => value.id === doorId);
    if (!door) return;
    this.open();
    if (!this.modal) return;
    const side = door.to === this.currentRoom ? door.to : door.from;
    this.focusRoom(side,door.position);
    this.setDetailsOpen(true);
    this.chooseChalkDoor(doorId); this.render();
    this.modal.querySelector('[data-chalk-editor]')?.scrollIntoView({ block: 'nearest' });
  }
  private chooseChalkDoor(doorId: RoomDoorId): void {
    if (!ROOM_DOORS.some(door => door.id === doorId)) return;
    this.chalkDoor = doorId;
    const mark = this.chalk.marks.find(mark => mark.doorId === doorId);
    this.chalkSymbol = mark?.symbol ?? 'home';
  }
  getDestination():RoomId|null { return this.destination; }
  restoreDestination(raw:unknown):void { this.destination=normalizeDestination(raw);this.lastMapKey=''; }
  setEpisodeContext(episode:EpisodeState|null,options:DestinationOptions={}):void { this.episode=episode;this.destinationOptions=options; }
  private chooseDestination(room:RoomId|null):void {
    this.destination=room;this.callbacks.onDestinationChange?.(room);this.render();
  }
  private get mapScale() {
    if (!this.regionView) return Math.min(this.mapWidth / 34, this.mapHeight / 26) * this.zoom;
    const s=this.sector;
    return Math.min((this.mapWidth-36)/(s.maxX-s.minX),(this.mapHeight-40)/(s.maxZ-s.minZ))*this.zoom;
  }
  private focusRoom(id:RoomId, point = roomCenter(mapRooms.get(id)!)):void {
    this.sector = sectorFor(id);
    this.layer = this.sector.floor;
    this.selectedRoom = id;
    this.center = {x:point.x,z:point.z};
    this.regionView = false;
    this.zoom = 1;
  }
  private fitSector(id:RoomId):void {
    this.focusRoom(id);
    const s=this.sector;
    this.center={x:(s.minX+s.maxX)/2,z:(s.minZ+s.maxZ)/2};
    this.regionView=true;
  }
  private setDetailsOpen(open:boolean) {
    const details=this.modal?.querySelector<HTMLDetailsElement>('[data-map-tools]');
    if(details)details.open=open;
  }
  private scrollToMap() {
    this.modal?.querySelector('.lt-room-map-content')?.scrollTo(0,0);
  }
  private selectRoom(id:RoomId):void {
    this.focusRoom(id);
    this.hideSearch();
    this.render();
    this.scrollToMap();
  }
  showClueDestination(room: RoomId, message: string, options = { localized: false }): void {
    this.open();
    if (!this.modal) return;
    this.clue = { room, text: options.localized ? message : displayText(message) };
    this.focusRoom(room);
    this.chooseDestination(room);
  }
  setObjective(point:Waypoint|null){this.objective=point;}
  showMissionTarget(point:Waypoint) {
    this.open();
    if(!this.modal)return;
    this.missionPin=point;
    this.focusRoom(point.room,point);
    this.render();
  }
  showObjective(){this.open();}

  constructor(private callbacks: RoomsUICallbacks) {
    this.button = document.createElement('button');
    this.button.id = 'lt-room-map-toggle';
    this.button.className = 'lt-room-map-toggle interactive-ui';
    this.button.type = 'button'; this.button.hidden = true;
    this.button.setAttribute('aria-haspopup', 'dialog'); this.button.setAttribute('aria-expanded', 'false');
    this.button.addEventListener('click', () => { if (this.visible) this.open(); });
    document.addEventListener('keydown', (event) => {
      if (this.modal && event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); this.close(); return;
      }
      if (this.modal && event.key === 'Tab') {
        const controls = Array.from(this.modal.querySelectorAll<HTMLElement>('button:not([disabled]),input,select,textarea,summary,[tabindex="0"]'));
        const visible = controls.filter(el => el.getClientRects().length);
        const first = visible[0]; const last = visible[visible.length - 1];
        if (first && event.shiftKey && (document.activeElement === first || !this.modal.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (last && !event.shiftKey && (document.activeElement === last || !this.modal.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
        event.stopPropagation(); return;
      }
      const typing = event.target instanceof Element && Boolean(event.target.closest('input,textarea,select,[contenteditable="true"]'));
      if (!this.visible || event.repeat || event.ctrlKey || event.metaKey || event.altKey || typing || event.code !== 'KeyM') return;
      const otherDialog = Array.from(document.querySelectorAll(
        '[role="dialog"][aria-modal="true"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay'
      ))
        .some((dialog) => !this.modal?.contains(dialog));
      if (otherDialog) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (this.modal) this.close(); else this.open();
    }, true);
  }

  isOpen(): boolean { return this.modal !== null; }

  update(currentRoom: RoomId, doors: RoomDoorStatus[], player: PlayerPosition, visible: boolean, power?: PowerState): void {
    this.power = power;
    this.currentRoom = currentRoom; this.doors = doors; this.player = player; this.visible = visible;
    const card = document.querySelector('.lt-minimap-card');
    if (card && this.button.parentElement !== card) card.appendChild(this.button);
    this.button.hidden = !visible || !card;
    if (!visible && this.modal) this.close();
    if (this.lastRoom !== currentRoom) {
      this.lastRoom = currentRoom;
      const name = ROOM_DEFINITIONS.find((room) => room.id === currentRoom)?.name || 'Kantor Utama';
      this.button.innerHTML = `<span>RUANG: ${esc(name)}</span><kbd>M</kbd>`;
      this.button.setAttribute('aria-label', `Kamu berada di ${name}. Buka denah ${ROOM_COUNT} ruangan dengan tombol M.`);
      this.button.title = `${name} · Denah Ruangan [M]`;
    }
    if (!this.modal) return;
    const mapKey = this.mapStateKey();
    if (mapKey !== this.lastMapKey) { this.lastMapKey = mapKey; this.render(); }
    this.updatePlayerArrow();
  }

  private open(): void {
    if (!this.visible || this.modal) return;
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.clue = null;
    this.focusRoom(this.currentRoom,this.player);
    const overlay = document.createElement('div');
    overlay.id = 'lt-room-map-modal'; overlay.className = 'lt-room-map-overlay interactive-ui';
    const options = Object.entries(floorNames).map(([floor,name]) => `<optgroup label="${esc(name)}">${mapSectors.filter(s=>s.floor===floor).map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
    overlay.innerHTML = `<section class="lt-room-map-panel" role="dialog" aria-modal="true" aria-labelledby="lt-room-map-title" tabindex="-1">
      <header><div><h2 id="lt-room-map-title" translate="no">${text('Denah gedung','Floor plan')}</h2>
        <p class="lt-map-location" translate="no"><i></i>${text('Kamu di','You’re in')} <b data-map-current></b></p></div>
        <button type="button" data-room-map-close aria-label="${text('Tutup denah','Close map')}">✕</button></header>
      <div class="lt-room-map-content">
        <div class="lt-map-directory" translate="no">
          <label><span>${text('Wilayah','Area')}</span><select data-map-sector aria-label="${text('Pilih wilayah','Choose an area')}"><option value="fit">${text('Lihat seluruh wilayah ini','Fit this area on screen')}</option>${options}</select></label>
          <button type="button" data-map-search-toggle aria-controls="lt-map-search-panel" aria-expanded="false">${text('Cari','Search')}</button>
        </div>
        <div id="lt-map-search-panel" hidden translate="no"><input type="search" data-map-search autocomplete="off" aria-label="${text('Cari ruangan di semua wilayah','Search rooms in all areas')}" placeholder="${text('Cari di semua wilayah…','Search all areas…')}"><div data-map-results aria-live="polite"></div></div>
        <div class="lt-room-map-drawing">
          <svg data-map-canvas role="img" tabindex="0" aria-label="${text('Denah wilayah. Gunakan tombol panah untuk menggeser.','Area map. Use the arrow keys to pan.')}"></svg>
          <div class="lt-map-north" aria-hidden="true" translate="no">↑ ${text('U','N')}</div>
          <div class="lt-map-ruler" aria-hidden="true" translate="no"><span data-map-ruler></span>5 m</div>
        </div>
        <nav class="lt-map-controls" translate="no" aria-label="${text('Kontrol denah','Map controls')}">
          <button type="button" data-map-action="player"><i></i>${text('Lokasiku','My location')}</button>
          <button type="button" data-map-action="target"><b>!</b>${text('Tujuan','Target')}</button>
          <button type="button" data-map-action="out" aria-label="${text('Perkecil','Zoom out')}">−</button>
          <button type="button" data-map-action="in" aria-label="${text('Perbesar','Zoom in')}">+</button>
        </nav>
        <div data-map-info></div>
      </div></section>`;
    this.modal = overlay; this.lastMapKey = ''; this.lastPoseKey = '';
    (document.getElementById('ui-root') || document.body).appendChild(overlay);
    overlay.querySelector('[data-room-map-close]')!.addEventListener('click', () => this.close());
    overlay.addEventListener('click', (event) => {
      if (this.suppressClick) { this.suppressClick=false; return; }
      if (!(event.target instanceof Element)) return;
      if (event.target.closest('[data-map-search-toggle]')) {
        const panel=overlay.querySelector<HTMLElement>('#lt-map-search-panel')!;
        if(!panel.hidden)this.hideSearch();
        else {
          panel.hidden=false;
          overlay.querySelector('[data-map-search-toggle]')!.setAttribute('aria-expanded','true');
          overlay.querySelector<HTMLInputElement>('[data-map-search]')!.focus();
          this.searchRooms();
        }
        return;
      }
      const action=event.target.closest<HTMLElement>('[data-map-action]')?.dataset.mapAction;
      if(action){this.mapAction(action);return;}
      if (event.target === overlay) { this.close(); return; }
      const chalkButton = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-chalk-door],[data-chalk-symbol],[data-chalk-save],[data-chalk-remove]') : null;
      if (chalkButton) {
        if (chalkButton.dataset.chalkDoor) {
          const door = ROOM_DOORS.find(value => value.id === chalkButton.dataset.chalkDoor);
          if (door) {
            const side=[door.from,door.to].find(id=>id===this.selectedRoom) ?? (this.sector.ids.has(door.from)?door.from:door.to);
            this.selectedRoom=side;
            this.chooseChalkDoor(door.id); this.setDetailsOpen(true);
          }
        } else if (chalkButton.dataset.chalkSymbol) {
          const symbol = CHALK_SYMBOLS.find(value => value.id === chalkButton.dataset.chalkSymbol);
          if (symbol) this.chalkSymbol = symbol.id;
        } else if (this.chalkDoor) {
          if (chalkButton.hasAttribute('data-chalk-remove')) removeChalkMark(this.chalk, this.chalkDoor);
          else setChalkMark(this.chalk, this.chalkDoor, this.chalkSymbol, this.chalkDrafts.get(this.chalkDoor) ?? this.chalk.marks.find(mark => mark.doorId === this.chalkDoor)?.note ?? '');
          this.chalkDrafts.delete(this.chalkDoor);
          this.callbacks.onChalkChange?.(this.chalk);
        }
        this.render(); return;
      }
      const targetButton=event.target instanceof Element?event.target.closest<HTMLElement>('[data-map-destination],[data-map-clear-destination]'):null;
      if(targetButton){
        if(targetButton.hasAttribute('data-map-clear-destination'))this.chooseDestination(null);
        else this.chooseDestination(normalizeDestination(targetButton.dataset.mapDestination));
        return;
      }
      const layer=event.target instanceof Element?event.target.closest('[data-map-layer]')?.getAttribute('data-map-layer'):null;
      if(layer&&['complex','basement','roof','outside'].includes(layer)){const sector=mapSectors.find(s=>s.floor===layer)!;this.fitSector(sector.id);this.render();return;}
      const target = event.target instanceof Element ? event.target.closest('[data-room-select]') : null;
      if (!target) return;
      const id = target.getAttribute('data-room-select') as RoomId;
      if (!ROOM_DEFINITIONS.some((room) => room.id === id)) return;
      this.selectRoom(id);
      if(target.closest('[data-map-results]'))overlay.querySelector<HTMLButtonElement>('[data-map-search-toggle]')?.focus({preventScroll:true});
    });
    overlay.addEventListener('input', event => {
      const input = event.target;
      if(input instanceof HTMLInputElement && input.hasAttribute('data-map-search'))this.searchRooms();
      if (this.chalkDoor && input instanceof HTMLInputElement && input.hasAttribute('data-chalk-note')) this.chalkDrafts.set(this.chalkDoor, input.value.slice(0, 180));
    });
    overlay.addEventListener('pointerdown' , (event) => event.stopPropagation());
    overlay.addEventListener('change',event=>{
      if(event.target instanceof HTMLSelectElement && event.target.hasAttribute('data-map-sector')) {
        const id=event.target.value==='fit'?this.selectedRoom:normalizeDestination(event.target.value);
        if(id){this.fitSector(id);this.hideSearch();this.render();}
      }
    });
    this.bindMapCanvas();
    this.render(); this.button.setAttribute('aria-expanded', 'true');
    this.callbacks.onModalChange(true);
    (overlay.querySelector('[data-room-map-close]') as HTMLButtonElement).focus({ preventScroll: true });
  }

  private mapX(x:number){return this.mapWidth/2+(x-this.center.x)*this.mapScale;}
  private mapY(z:number){return this.mapHeight/2+(z-this.center.z)*this.mapScale;}

  private hideSearch() {
    const panel=this.modal?.querySelector<HTMLElement>('#lt-map-search-panel');
    if(panel)panel.hidden=true;
    this.modal?.querySelector('[data-map-search-toggle]')?.setAttribute('aria-expanded','false');
  }
  private searchRooms() {
    const input=this.modal?.querySelector<HTMLInputElement>('[data-map-search]');
    const target=this.modal?.querySelector<HTMLElement>('[data-map-results]');
    if(!input||!target)return;
    const normalize=(name:string)=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const words=normalize(input.value.trim()).split(/\s+/).filter(Boolean);
    const rooms=words.length ? ROOM_DEFINITIONS.filter(room=>{
      const name=normalize([room.name,roomMapName(room),displayText(room.name),sectorFor(room.id).name,SHORT_NAMES[room.id]].join(' '));
      return words.every(word=>name.includes(word));
    }) : [];
    const summary=!words.length ? text('Ketik nama ruangan atau wilayah.','Type a room or area name.') :
      !rooms.length ? text('Ruangan tidak ditemukan.','No matching rooms.') :
      rooms.length>8 ? text(`8 dari ${rooms.length} hasil · perjelas pencarian`,`8 of ${rooms.length} matches · refine your search`) : '';
    target.innerHTML=(summary?`<p>${esc(summary)}</p>`:'')+rooms.slice(0,8).map(room=>`<button type="button" data-room-select="${room.id}"><b>${esc(roomMapName(room))}</b><small>${esc(sectorFor(room.id).name)}</small></button>`).join('');
  }
  private mapAction(action:string) {
    const pin=this.missionPin??this.objective;
    switch(action){
      case 'player': this.focusRoom(this.currentRoom,this.player);break;
      case 'target':
        if(this.destination)this.focusRoom(this.destination);
        else if(pin)this.focusRoom(pin.room,pin);
        else return;
        break;
      case 'step': if(!pin)return;this.focusRoom(pin.room,pin);this.scrollToMap();break;
      case 'in': this.zoom=Math.min(4,this.zoom*1.4);break;
      case 'out': this.zoom=Math.max(.45,this.zoom/1.4);break;
      default:return;
    }
    this.limitCenter();
    this.render();
  }
  private limitCenter() {
    const s=this.sector, mx=this.mapWidth/(4*this.mapScale), mz=this.mapHeight/(4*this.mapScale);
    this.center.x=Math.max(s.minX-mx,Math.min(s.maxX+mx,this.center.x));
    this.center.z=Math.max(s.minZ-mz,Math.min(s.maxZ+mz,this.center.z));
  }
  private bindMapCanvas() {
    const svg=this.modal!.querySelector<SVGSVGElement>('[data-map-canvas]')!;
    const updateSize=()=>{
      const width=svg.clientWidth,height=svg.clientHeight;
      if(!width||!height||(width===this.mapWidth&&height===this.mapHeight))return;
      this.mapWidth=width;this.mapHeight=height;
      this.paint();
    };
    updateSize();
    this.resize=new ResizeObserver(updateSize);this.resize.observe(svg);
    svg.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      this.suppressClick=false;
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:{...this.center},moved:false};
    });
    svg.addEventListener('pointermove',e=>{
      const d=this.drag;
      if(!d||d.id!==e.pointerId)return;
      const dx=e.clientX-d.x,dy=e.clientY-d.y;
      if(!d.moved&&Math.hypot(dx,dy)<5)return;
      if(!d.moved){svg.setPointerCapture(e.pointerId);svg.classList.add('is-dragging');}
      d.moved=true;
      this.center={x:d.origin.x-dx/this.mapScale,z:d.origin.z-dy/this.mapScale};
      this.limitCenter();this.paint();
    });
    const finish=(e:PointerEvent)=>{
      if(this.drag?.id!==e.pointerId)return;
      if(this.drag.moved){
        this.suppressClick=true;
        window.setTimeout(()=>{this.suppressClick=false;},0);
      }
      this.drag=null;svg.classList.remove('is-dragging');
    };
    svg.addEventListener('pointerup',finish);svg.addEventListener('pointercancel',finish);
    svg.addEventListener('pointerleave',e=>{if(!this.drag?.moved)finish(e);});
    svg.addEventListener('keydown',e=>{
      const dirs:Record<string,[number,number]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
      const d=dirs[e.key];if(!d)return;e.preventDefault();e.stopPropagation();
      this.center.x+=d[0]*this.mapWidth/(4*this.mapScale);this.center.z+=d[1]*this.mapHeight/(4*this.mapScale);
      this.limitCenter();this.paint();
    });
  }

  private mapStateKey(): string {
    return `${Math.round(this.episode?.fair.x??0)},${Math.round(this.episode?.fair.z??0)}|${JSON.stringify(this.chalk)}|${this.destination}|${this.episode?.card}|${this.episode?.report}|${this.episode?.valveTurns}|${this.episode?.antenna}|${this.episode?.choice}|${JSON.stringify(this.destinationOptions)}|${this.layer}|${this.objective?.stationId}|${this.objective?.x.toFixed(0)}|${this.objective?.z.toFixed(0)}|${this.currentRoom}|${this.selectedRoom}|${this.power?.armed}|${this.power?.tripped}|${this.power?.restored.join(',')}|${this.doors.map((door) => `${door.id}:${door.open}:${doorLabel(door)}:${door.blocked}`).join('|')}`;
  }

  private exhibitMarks() {
    const ex=this.episode?.exhibit,exhibitMarks:{point:{room:RoomId;x:number;z:number};label:string;symbol:string}[]=this.layer==='complex'&&ex?.tiny?[
      {point:exhibitSpots.enter,label:exhibitSpots.enter.label,symbol:'◇'},
      ...(localFloorMap.discovered('o:exhibit74/model')?[{point:exhibitSpots.model,label:exhibitSpots.model.label,symbol:'▦'}]:[]),
      ...(ex.step>=8?[{point:exhibitSpots.hook,label:exhibitLine('shortcutMap'),symbol:'↔'}]:[]),
    ]:[];
    if(this.layer==='complex'&&this.episode?.daycare.step&&this.episode.daycare.step>=4){
      exhibitMarks.push(...(['rug','duck',...(this.episode.daycare.shortcut?['quick','shortcut'] as const:[])] as const).map(id=>({point:daySites[id],label:daySites[id].label,symbol:id==='rug'?'▧':id==='duck'?'♫':'↔'})));
    }
    if(this.layer==='complex'&&this.episode&&this.episode.rally.step>=4){
      exhibitMarks.push(...(['seatA','mat',...(this.episode.rally.shortcut?['hook','quick'] as const:[])] as const).map(id=>({point:rallySites[id],label:rallySites[id].label,symbol:id==='seatA'?'▥':id==='mat'?'▧':'↔'})));
    }
    if(this.layer==='complex'&&this.episode){const s=this.episode.flats;
      for(const [bit,id] of [[1,'cloth'],[2,'tray']] as const)if(s.traced&bit)exhibitMarks.push({point:flatsSites[id],label:flatsSites[id].label,symbol:bit===1?'◇':'▽'});
      if(s.shortcut)for(const id of ['stairs','latch'] as const)exhibitMarks.push({point:flatsSites[id],label:flatsSites[id].label,symbol:'↔'});
    }
    if(this.layer==='complex'&&this.episode){const s=this.episode.planet;
      for(const [mark,id] of [[s.bearingA,'slitA'],[s.bearingB,'slitB']] as const)if(mark>=0)exhibitMarks.push({point:planetSites[id],label:planetSites[id].label,symbol:String(mark+1)});
      if(s.bearingA===1&&s.bearingB===3)exhibitMarks.push({point:planetSites.shutters,label:planetSites.shutters.label,symbol:'☾'});
    }
    if(this.layer==='complex'&&this.episode){const s=this.episode.batik;
      if(s.step>=6)exhibitMarks.push({point:batikSites.cabinet,label:batikSites.cabinet.label,symbol:'◇'});
      if(s.step>=7)exhibitMarks.push({point:batikSites.line,label:batikSites.line.label,symbol:'≈'});
    }
    if(this.layer==='complex'&&this.episode?.auction.entered){
      for(const id of ['scale','copies','rostrum'] as const)exhibitMarks.push({point:auctionSites[id],label:auctionSites[id].label,symbol:'◇'});
    }
    if(this.layer==='complex'&&this.episode?.kite.entered){
      for(const id of ['vane','demo','chair'] as const)exhibitMarks.push({point:kiteSites[id],label:kiteSites[id].label,symbol:'◇'});
    }
    if(this.layer==='complex'&&this.episode?.fair.entered&&this.episode.fair.step>=3){
      const f=this.episode.fair;exhibitMarks.push({point:{room:getRoomAt(f.x,f.z),x:f.x,z:f.z},label:fairLine('four'),symbol:'♞'});
    }
    return exhibitMarks.filter(({point})=>this.sector.ids.has(point.room));
  }

  private paint():void {
    const svg=this.modal?.querySelector<SVGSVGElement>('[data-map-canvas]');
    if(!svg)return;
    const width=this.mapWidth,height=this.mapHeight,scale=this.mapScale;
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const ruler=this.modal?.querySelector<HTMLElement>('[data-map-ruler]');
    if(ruler)ruler.style.width=`${5*scale}px`;
    const rooms=[...this.sector.neighbours,...this.sector.rooms];
    const footprints=(room:typeof rooms[number])=>ROOM_FOOTPRINTS[room.id].map(b=>({
      x:this.mapX(b.minX),y:this.mapY(b.minZ),w:(b.maxX-b.minX)*scale,h:(b.maxZ-b.minZ)*scale
    })).filter(b=>b.x<width && b.y<height && b.x+b.w>0 && b.y+b.h>0);
    const statusById=new Map(this.doors.map(d=>[d.id,d]));
    const rects=rooms.map(room=>{
      const nearby=!this.sector.ids.has(room.id),current=room.id===this.currentRoom,selected=room.id===this.selectedRoom;
      const fill=current?'#31564d':nearby?'#172b2a':room.kind==='corridor'?'#203a34':'#29433c';
      const stroke=selected?'#efd398':current?'#89ddcd':nearby?'#5d7870':`#${room.color.toString(16).padStart(6,'0')}`;
      return `<g class="lt-room-map-svg-room" data-room-select="${room.id}"><title>${esc(roomMapName(room))}</title>${footprints(room).map(b=>`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${fill}" stroke="${stroke}" stroke-width="${selected?2.5:1.4}" ${nearby?'stroke-dasharray="4 3"':''}/>`).join('')}</g>`;
    }).join('');
    const occupied:{x:number;y:number;w:number;h:number}[]=[];
    const playerX=this.mapX(this.player.x),playerY=this.mapY(this.player.z);
    if(this.sector.ids.has(this.currentRoom))occupied.push({x:playerX-13,y:playerY-13,w:26,h:26});
    const waypoint=this.missionPin??this.objective;
    if(waypoint&&this.sector.ids.has(waypoint.room))occupied.push({x:this.mapX(waypoint.x)-12,y:this.mapY(waypoint.z)-12,w:24,h:24});
    const priority=(id:RoomId)=>id===this.selectedRoom?0:id===this.currentRoom?1:this.sector.ids.has(id)?2:3;
    const ordered=rooms.slice().sort((a,b)=>priority(a.id)-priority(b.id));
    const labels=ordered.map(room=>{
      const shapes=footprints(room).map(b=>{
        const x=Math.max(5,b.x),y=Math.max(5,b.y);
        return {x,y,w:Math.min(width-5,b.x+b.w)-x,h:Math.min(height-5,b.y+b.h)-y};
      }).sort((a,b)=>b.w*b.h-a.w*a.h);
      const b=shapes[0];
      if(!b||b.w<18||b.h<16)return '';
      const num=this.sector.rooms.indexOf(room)+1;
      const full=roomMapName(room);
      const short=shortMapName(room,SHORT_NAMES[room.id]);
      const candidates=[full,short,...(num?[String(num)]:[])];
      for(const name of candidates){
        const lines:string[]=[];
        for(const word of name.split(/\s+/)){
          const last=lines.length-1;
          if(last>=0&&(lines[last].length+word.length+1)*7.7<=b.w-6)lines[last]+=' '+word;
          else lines.push(word);
        }
        if(lines.length>2)continue;
        const w=Math.max(...lines.map(l=>l.length))*7.7+4,h=lines.length*15;
        if(w>b.w+6||h>b.h)continue;
        const x=b.x+b.w/2;
        for(const y of [b.y+b.h/2,b.y+b.h*.25,b.y+b.h*.75]){
          const box={x:x-w/2,y:y-h/2,w,h};
          if(box.x<3||box.x+w>width-3||box.y<b.y||box.y+h>b.y+b.h||occupied.some(r=>r.x<box.x+w+2&&r.x+r.w+2>box.x&&r.y<box.y+h+2&&r.y+r.h+2>box.y))continue;
          occupied.push(box);
          return `<g data-room-select="${room.id}" class="lt-map-label" translate="no"><title>${esc(full)}</title>${lines.map((line,i)=>`<text x="${x}" y="${box.y+12+i*15}">${esc(line)}</text>`).join('')}</g>`;
        }
      }
      return '';
    }).join('');
    const doorShapes = this.sector.doors.map((door) => {
      const status = statusById.get(door.id);
      const amount = status?.amount ?? 0;
      const open = amount >= .98 && !status?.blocked;
      const moving = amount > .02 && amount < .98;
      const half = door.width/2;
      const x1 = this.mapX(door.position.x - (door.axis === 'z' ? half : 0));
      const x2 = this.mapX(door.position.x + (door.axis === 'z' ? half : 0));
      const y1 = this.mapY(door.position.z - (door.axis === 'x' ? half : 0));
      const y2 = this.mapY(door.position.z + (door.axis === 'x' ? half : 0));
      const chalk = this.chalk.marks.find(mark => mark.doorId === door.id);
      const glyph = CHALK_SYMBOLS.find(symbol => symbol.id === chalk?.symbol)?.glyph;
      const chalkIcon = chalk ? `<text data-chalk-map="${door.id}" x="${this.mapX(door.position.x) + 9}" y="${this.mapY(door.position.z) - 6}" font-size="15" fill="#fff6ca">${glyph}<title>${esc(chalk.note || CHALK_SYMBOLS.find(symbol => symbol.id === chalk.symbol)!.label)}</title></text>` : '';
      return `<g data-chalk-door="${door.id}" data-map-door="${door.id}" data-door-state="${open ? 'open' : moving ? 'moving' : 'closed'}"><title>${esc(door.name)}: ${doorLabel(status)}</title><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="16"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0a1512" stroke-width="7"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${open ? '#a3cead' : moving ? '#dece87' : '#c28e75'}" stroke-width="4" ${open ? 'stroke-dasharray="3 5"' : ''}/>${chalkIcon}</g>`;
    }).join('');
    const powerMarkers = this.power?.armed ? POWER_SECTORS.filter(sector=>this.sector.ids.has(sector.room)).map((sector) => {
      const restored = this.power!.restored.includes(sector.id);
      const color = restored ? '#a3cead' : '#edbe78';
      return `<g data-map-power="${sector.id}" data-room-select="${sector.room}" data-restored="${restored}" style="cursor:pointer"><title>${esc(sector.location)} · ${restored ? 'Pulih' : this.power!.tripped ? 'Padam' : 'Siaga'}</title><circle cx="${this.mapX(sector.position.x)}" cy="${this.mapY(sector.position.z)}" r="10" fill="#10241e" stroke="${color}" stroke-width="2"/><text x="${this.mapX(sector.position.x)}" y="${this.mapY(sector.position.z)+4}" text-anchor="middle" fill="${color}" font-size="13">ϟ</text></g>`;
    }).join('') : '';
    const marks=this.exhibitMarks().map(({point,label,symbol})=>`<g data-room-select="${point.room}" data-exhibit-marker><title>${esc(label)}</title><text x="${this.mapX(point.x)}" y="${this.mapY(point.z)}" fill="#ffd890" font-size="14" text-anchor="middle">${symbol}</text></g>`).join('');
    let marker='';
    if(waypoint&&this.sector.ids.has(waypoint.room)){
      const px=this.mapX(waypoint.x),py=this.mapY(waypoint.z);
      const dx=px-width/2,dy=py-height/2;
      const t=Math.min(1,(width/2-17)/Math.max(.01,Math.abs(dx)),(height/2-17)/Math.max(.01,Math.abs(dy)));
      const edge=t<1, x=width/2+dx*t,y=height/2+dy*t;
      marker=`<g id="lt20-map-objective" data-map-action="step" transform="translate(${x} ${y})"><title>${esc(waypoint.label)}</title><circle r="10" fill="#ebbc6f" stroke="#222b22" stroke-width="2"/>${edge?`<path d="M-4 -2 L1 -2 L1 -5 L6 0 L1 5 L1 2 L-4 2Z" fill="#18231d" transform="rotate(${Math.atan2(dy,dx)*180/Math.PI})"/>`:'<text y="4.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#18231d">!</text>'}</g>`;
    }
    let goal='';
    if(this.destination&&this.sector.ids.has(this.destination)){
      const at=roomCenter(mapRooms.get(this.destination)!);
      goal=`<g data-room-select="${this.destination}" data-map-pin transform="translate(${this.mapX(at.x)} ${this.mapY(at.z)})"><title>${esc(roomMapName(mapRooms.get(this.destination)!))}</title><path d="M0 2V-16L12 -13L1 -8" stroke="#f1d498" stroke-width="2" fill="#674a2d"/></g>`;
    }
    const grid=4*scale;
    svg.innerHTML=`<defs><pattern id="lt-map-grid" x="${this.mapX(0)%grid}" y="${this.mapY(0)%grid}" width="${grid}" height="${grid}" patternUnits="userSpaceOnUse"><path d="M${grid} 0H0V${grid}" fill="none" stroke="#233b34" stroke-width=".8"/></pattern></defs><rect width="100%" height="100%" fill="url(#lt-map-grid)"/>${rects}${labels}${doorShapes}${powerMarkers}${marks}${goal}${marker}<g id="lt-room-map-player" pointer-events="none"><circle r="10" fill="#0d211d" stroke="#91d9df" stroke-width="1.5"/><path d="M0 -8 L5.5 5 L0 2 L-5.5 5Z" fill="#9be9f0"/></g>`;
    this.lastPoseKey='';this.updatePlayerArrow();
  }

  private render():void {
    if(!this.modal)return;
    const content=this.modal.querySelector<HTMLElement>('[data-map-info]')!;
    const wasOpen=content.querySelector<HTMLDetailsElement>('[data-map-tools]')?.open??false;
    const listOpen=content.querySelector<HTMLDetailsElement>('[data-map-directory-list]')?.open??false;
    const routeOpen=content.querySelector<HTMLDetailsElement>('[data-map-path]')?.open??false;
    const focused=document.activeElement;
    const attr=focused instanceof HTMLElement && content.contains(focused)?Array.from(focused.attributes).find(a=>a.name.startsWith('data-')):null;
    const cursor=focused instanceof HTMLInputElement?focused.selectionStart:null;
    this.lastMapKey=this.mapStateKey();
    this.modal.querySelector<HTMLElement>('[data-map-current]')!.textContent=roomMapName(mapRooms.get(this.currentRoom)!);
    this.modal.querySelector<HTMLSelectElement>('[data-map-sector]')!.value=this.sector.id;
    this.modal.querySelector<HTMLButtonElement>('[data-map-action="out"]')!.disabled=this.zoom<=.45;
    this.modal.querySelector<HTMLButtonElement>('[data-map-action="in"]')!.disabled=this.zoom>=4;
    const pin=this.missionPin??this.objective;
    this.modal.querySelector<HTMLButtonElement>('[data-map-action="target"]')!.disabled=!pin&&!this.destination;
    const selected=mapRooms.get(this.selectedRoom)!;
    const entry=localFloorMap.officeEntry();
    const returnButton=entry?'<p data-entry-door>Masuk dari '+esc(entry.name)+' · <button type="button" data-map-destination="'+entry.id+'">Rute kembali</button></p>':'';
    const selectedPanel = this.power?.armed ? POWER_SECTORS.find((sector) => sector.room === this.selectedRoom) : undefined;
    const powerDetails = selectedPanel ? `<p class="lt-room-power-details"><strong>⚡ ${esc(selectedPanel.location)}</strong><br>${this.power!.restored.includes(selectedPanel.id) ? 'Pulih — CCTV dan speaker sektor ini aktif kembali.' : this.power!.tripped ? 'Padam — dekati panel fisik dan ulangi pola sakelarnya. Pengawas tetap bergerak saat panel dibuka.' : 'Pemadaman dimulai setelah masa persiapan.'}</p>` : '';
    const links = ROOM_DOORS.filter((door) => door.from === this.selectedRoom || door.to === this.selectedRoom);
    if (!links.some(door => door.id === this.chalkDoor)) this.chooseChalkDoor(links[0]?.id!);
    const chalkEditor = this.renderChalkEditor(links.map(door => door.id));
    const planned=this.episode?episodeDestinationWaypoint(this.episode,this.player,this.doors,this.selectedRoom,this.destinationOptions):null;
    const routeDetails=planned?`<div class="lt-room-personal-route"><div class="lt-room-route-actions"><button type="button" data-map-destination="${selected.id}" translate="no" aria-pressed="${this.destination===selected.id}">${this.destination===selected.id?text('Tujuan pribadi aktif','Current destination'):text('Jadikan tujuan pribadi','Set as destination')}</button>${this.destination?`<button type="button" data-map-clear-destination translate="no">${text('Hapus tujuan · ikuti misi','Clear destination & follow mission')}</button>`:''}</div>
      ${planned.steps.length?`<details data-map-path ${routeOpen?'open':''}><summary>${text('Rute berjalan','Walking route')} · ${planned.steps.length}</summary><ol>${planned.steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol></details>`:''}${planned.reason?`<p role="status">${esc(planned.reason)}</p>`:''}</div>`:'';
    const targetName=this.destination?roomMapName(mapRooms.get(this.destination)!):null;
    const marks=this.exhibitMarks().map(({point,label,symbol})=>`<button type="button" data-map-destination="${point.room}">${symbol} ${esc(label)}</button>`).join('');
    content.innerHTML=`
      ${pin?`<button class="lt-map-next" type="button" data-map-action="step" data-map-objective><b>!</b><span><small translate="no">${text('Langkah berikutnya','Next step')}${targetName?' · '+esc(targetName):''}</small><strong translate="no">${esc(displayText(pin.label))}</strong></span><span aria-hidden="true">›</span></button>`:''}
      ${this.clue&&this.clue.room===selected.id&&this.clue.room===this.destination?`<p translate="no" data-map-clue>${esc(this.clue.text)}</p>`:''}
      <section class="lt-room-map-details"><span class="lt-room-map-kicker" translate="no">${text('Pilihanmu','Selected location')}</span><h3 translate="no">${esc(signName(selected))}</h3>
      ${powerDetails}${routeDetails}</section>
      <details data-map-directory-list ${listOpen?'open':''}><summary translate="no">${text('Daftar ruangan','Room directory')} · ${this.sector.rooms.length}</summary>
        <nav class="lt-room-map-room-list" aria-label="${text('Ruangan di wilayah ini','Rooms in this area')}">${this.sector.rooms.map((r,i)=>`<button type="button" data-room-select="${r.id}" aria-pressed="${r.id===selected.id}" translate="no"><small>${i+1}</small> ${esc(roomMapName(r))}</button>`).join('')}</nav>
      </details>
      <details data-map-tools ${wasOpen?'open':''}><summary translate="no">${text('Pintu, tanda & legenda','Doors, chalk marks & legend')}</summary>
        <div class="lt-room-map-door-legend"><span><i class="is-open"></i>Terbuka</span><span><i class="is-closed"></i>Tertutup</span><span><i class="is-moving"></i>Bergerak</span><span>▲ Posisi kamu</span></div>
        ${returnButton}${marks?`<div class="lt-room-map-room-list">${marks}</div>`:''}${chalkEditor}
        ${links.length?`<ul>${links.map(d=>`<li>${esc(d.name)} · ${doorLabel(this.doors.find(s=>s.id===d.id))}</li>`).join('')}</ul>`:''}
        ${pin?`<p>${esc(pin.detail)}</p>`:''}
        <nav class="lt-room-map-room-list" aria-label="${text('Lantai','Floors')}">${Object.entries(floorNames).map(([id,name])=>`<button type="button" data-map-layer="${id}" aria-pressed="${this.layer===id}" translate="no">${esc(name)}</button>`).join('')}</nav>
      </details>`;
    this.paint();
    if(attr){
      const el=content.querySelector<HTMLElement>(`[${attr.name}="${CSS.escape(attr.value)}"]`);
      el?.focus({preventScroll:true});
      if(cursor!==null&&el instanceof HTMLInputElement)el.setSelectionRange(cursor,cursor);
    }
  }

  private renderChalkEditor(doorIds: RoomDoorId[]): string {
    if (!doorIds.length || !this.chalkDoor) return '';
    const selected = ROOM_DOORS.find(door => door.id === this.chalkDoor)!;
    const mark = this.chalk.marks.find(mark => mark.doorId === this.chalkDoor);
    const note = this.chalkDrafts.get(this.chalkDoor) ?? mark?.note ?? '';
    const doors = doorIds.map(id => {
      const door = ROOM_DOORS.find(value => value.id === id)!;
      const stored = this.chalk.marks.find(value => value.doorId === id);
      const symbol = CHALK_SYMBOLS.find(value => value.id === stored?.symbol);
      return `<button type="button" data-chalk-door="${id}" aria-pressed="${id === this.chalkDoor}">${symbol?.glyph ?? '○'} ${esc(door.name)}</button>`;
    }).join('');
    const symbols = CHALK_SYMBOLS.map(symbol =>
      `<button type="button" data-chalk-symbol="${symbol.id}" aria-pressed="${symbol.id === this.chalkSymbol}">${symbol.glyph} ${symbol.label}</button>`
    ).join('');
    const savedSymbol = CHALK_SYMBOLS.find(symbol => symbol.id === mark?.symbol);
    const status = mark ? `Tersimpan · ${savedSymbol!.label}${mark.note ? ' · ' + mark.note : ''}` : 'Pintu ini belum diberi tanda.';
    return `<section class="lt-chalk-editor" data-chalk-editor>
      <h4>Tanda kapur pada kusen</h4>
      <p>Pilih pintu yang ingin ditandai. Simbol terlihat dari kedua sisi kusen dan pada denah.</p>
      <div class="lt-chalk-buttons">${doors}</div>
      <p><b>${esc(selected.name)}</b></p>
      <div class="lt-chalk-buttons">${symbols}</div>
      <label>Catatan pintu<input type="text" data-chalk-note maxlength="180" value="${esc(note)}" placeholder="Contoh — kembali setelah daya menyala"></label>
      <div class="lt-chalk-buttons"><button type="button" data-chalk-save>Simpan tanda dan catatan</button><button type="button" data-chalk-remove ${mark ? '' : 'disabled'}>Hapus tanda</button></div>
      <p role="status">${esc(status)}</p>
    </section>`;
  }

  private updatePlayerArrow(): void {
    const key = `${this.player.x.toFixed(1)}|${this.player.z.toFixed(1)}|${this.player.yaw.toFixed(2)}`;
    if (key === this.lastPoseKey) return;
    this.lastPoseKey = key;
    const arrow = this.modal?.querySelector<SVGGElement>('#lt-room-map-player');
    if(arrow)arrow.style.display=this.sector.ids.has(this.currentRoom)?'':'none';
    arrow?.setAttribute('transform', `translate(${this.mapX(this.player.x)},${this.mapY(this.player.z)}) rotate(${-this.player.yaw*180/Math.PI})`);
  }

  close(): void {
    if (!this.modal) return;
    this.resize?.disconnect();this.drag=null;this.suppressClick=false;this.missionPin=null;this.modal.remove(); this.modal = null; this.lastMapKey = ''; this.lastPoseKey = '';
    this.button.setAttribute('aria-expanded', 'false');
    const previous = this.previousFocus; this.previousFocus = null;
    if (previous?.isConnected) previous.focus({ preventScroll: true });
    this.callbacks.onModalChange(false);
  }

}
