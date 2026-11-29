import * as THREE from 'three';
import { GroundNavigator, type GroundPoint } from './ground-navigation';
import type { Interactable } from './types';
import {
  createTelephoneCase, telephoneAction, telephoneHazardTarget, tickTelephoneCase, TELEPHONE_LABELS,
  type TelephoneAction, type TelephoneCaseState, type TelephoneEffect, type TelephoneId,
} from './telephone-case';
import { TelephoneUI } from './telephone-ui';

export const TELEPHONE_POINTS: Record<TelephoneId, { x: number; z: number }> = {
  reception: { x: 21.2, z: 19.5 }, print: { x: -48, z: 27.6 }, operator: { x: 30, z: 19.3 },
};
export const TELEPHONE_BOARD = { x: 28.5, z: 16 };
export const TELEPHONE_STATIONS: Array<{ id: TelephoneAction; label: string; x: number; z: number; radius: number }> = [
  { id: 'phone_reception24', label: '101 · Angkat / Taruh Gagang', ...TELEPHONE_POINTS.reception, radius: 1.85 },
  { id: 'phone_print24', label: '203 · Angkat / Taruh Gagang', ...TELEPHONE_POINTS.print, radius: 1.85 },
  { id: 'board24', label: 'Papan Sambungan · Pasangkan Kabel', ...TELEPHONE_BOARD, radius: 2 },
  { id: 'family_response24', label: '101 · Putar Balasan Keluarga', x: 20.5, z: 19.5, radius: 1.85 },
  { id: 'collect_receipt24', label: 'POS/24 · Ambil / Baca Tanda Terima', x: 21.9, z: 19.5, radius: 1.85 },
];
export interface TelephoneSenses {
  active: boolean;
  enabled: boolean;
  player: { x: number; y?: number; z: number };
  difficulty?: string;
  reduced?: boolean;
  hidden?: boolean;
  letterReady: boolean;
}
export interface TelephoneCallbacks {
  onAction(id: TelephoneAction): void;
  onWarning?(message: string): void;
  onCue?(cue: 'ring' | 'warning' | 'appear' | 'step', position: THREE.Vector3): void;
  onCaught?(pose: { x: number; y: number; z: number; yaw: number }): void;
  onEvidence?(id: string, title: string, note: string): void;
  onModalChange?(open: boolean): void;
}

export function buildTelephoneWorld(root: THREE.Object3D, camera: THREE.PerspectiveCamera, sharedColliders: THREE.Box3[], callbacks: TelephoneCallbacks) {
  const group = new THREE.Group(); group.name = 'telephone_world24'; root.add(group);
  const colliders: THREE.Box3[] = [], interactables: Interactable[] = [];
  const props: Record<string, THREE.Object3D> = { telephone_world24: group };
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  const material = (color: number) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .86 }));
    return materials.get(color)!;
  };
  const box = (color: number, x: number, y: number, z: number, width: number, height: number, depth: number, solid = false, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(boxGeometry, material(color)); mesh.position.set(x, y, z); mesh.scale.set(width, height, depth); parent.add(mesh);
    if (solid) colliders.push(new THREE.Box3(new THREE.Vector3(x - width / 2, 0, z - depth / 2), new THREE.Vector3(x + width / 2, height, z + depth / 2)));
    return mesh;
  };
  const sign = (lines: string[], x: number, y: number, z: number, width = 2.5, height = .8, yaw = 0) => {
    const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 300;
    const context = canvas.getContext('2d')!, texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }));
    mesh.position.set(x, y, z); mesh.rotation.y = yaw; group.add(mesh);
    const draw = (text: string[]) => {
      context.fillStyle = '#19332e'; context.fillRect(0, 0, 768, 300); context.strokeStyle = '#b2ae86'; context.lineWidth = 5; context.strokeRect(6, 6, 756, 288);
      context.textAlign = 'center'; text.forEach((line, index) => { context.fillStyle = index ? '#d3e1c7' : '#f1d6a3'; context.font = `${index ? '' : 'bold '}${text.length > 3 ? 30 : 36}px monospace`; context.fillText(line, 384, 58 + index * (210 / Math.max(2, text.length - 1)), 730); }); texture.needsUpdate = true;
    };
    draw(lines); return { mesh, draw };
  };
  const lit = new THREE.MeshBasicMaterial({ color: 0xffc16b }), dark = new THREE.MeshBasicMaterial({ color: 0x263e36 });
  const phones: Record<TelephoneId, { root: THREE.Group; handset: THREE.Mesh; lights: THREE.Mesh[]; label: ReturnType<typeof sign> }> = {} as never;
  for (const id of ['reception', 'print', 'operator'] as TelephoneId[]) {
    const point = TELEPHONE_POINTS[id],modelPoint=id==='operator'?{x:30,z:20.2}:point, phone = new THREE.Group(); phone.name = `telephone_${id}24`; phone.position.set(modelPoint.x, 0, modelPoint.z); group.add(phone); props[phone.name] = phone;
    if (id !== 'operator') box(0x5b6754, point.x, .53, point.z, .64, 1.06, .56, true);
    box(0x243b38, 0, 1.12, 0, .55, .16, .4, false, phone);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .025, 16), material(0xa39f76)); dial.position.set(0, 1.22, .04); phone.add(dial);
    const handset = box(0x112a29, 0, 1.27, -.09, .62, .11, .12, false, phone);
    for (const side of [-1, 1]) box(0x122a28, side * .25, 1.25, -.09, .13, .16, .18, false, phone);
    const lights = [-.16, 0, .16].map(x => { const lamp = new THREE.Mesh(new THREE.SphereGeometry(.046, 8, 6), dark); lamp.position.set(x, 1.33, -.22); phone.add(lamp); return lamp; });
    const label = sign([TELEPHONE_LABELS[id], id === 'operator' ? 'GAGANG DIKENDALIKAN DARI PAPAN' : 'E · ANGKAT / TARUH GAGANG'], modelPoint.x, 2.05, modelPoint.z + .18, id === 'operator' ? 2 : 2.7, .68, Math.PI);
    phones[id] = { root: phone, handset, lights, label };
  }
  const board = new THREE.Group(); board.name = 'telephone_switchboard24'; board.position.set(28.5, 1.12, 15.2); group.add(board); props.telephone_switchboard24 = board;
  box(0x5c694c, 0, .27, 0, 2.2, .75, .3, false, board);
  const sockets: THREE.Mesh[] = [];
  for (let row = 0; row < 2; row++) for (let index = 0; index < 3; index++) {
    const socket = new THREE.Mesh(new THREE.TorusGeometry(.095, .026, 8, 12), material(0xb1a77b)); socket.position.set(-.65 + index * .65, .1 + row * .3, .19); board.add(socket); sockets.push(socket);
  }
  const cableGeometry = new THREE.BufferGeometry(), cableMaterial = new THREE.LineBasicMaterial({ color: 0xe5b363 });
  const cable = new THREE.Line(cableGeometry, cableMaterial); board.add(cable);
  sign(['PAPAN SAMBUNGAN','MASUK 101 · 203 · 000','PASANG KABEL DENGAN E'],28.5,2.35,15.2,3.4,.9);
  sign(['BILIK UJI SALURAN 000','TIGA LAMPU → OPERATOR DATANG','TARUH GAGANG / CABUT KABEL'],30.1,2.75,18.43,2.6,.85,Math.PI);
  // The first demonstration stays behind this fixed glass partition.
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x91b8b0, transparent: true, opacity: .18, side: THREE.DoubleSide, roughness: .2 });
  const front = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.1, .09), glassMaterial); front.position.set(30.4, 1.55, 18.45); group.add(front);
  const side = new THREE.Mesh(new THREE.BoxGeometry(.09, 3.1, 2.95), glassMaterial); side.position.set(29.15, 1.55, 19.9); group.add(side);
  colliders.push(new THREE.Box3(new THREE.Vector3(29.1, 0, 18.4), new THREE.Vector3(31.7, 3.1, 18.5)));
  colliders.push(new THREE.Box3(new THREE.Vector3(29.1, 0, 18.4), new THREE.Vector3(29.2, 3.1, 21.4)));
  for (const x of [29.15,31.65]) box(0x71877d,x,1.6,18.45,.08,3.2,.09);
  const receipt = box(0xd3c49c,21.9,1.13,19.5,.45,.025,.32); props.telephone_receipt24 = receipt;
  const paper = sign(['NOMOR ANTREAN 24','101 → OPERATOR → 203'],21.2,.68,19.83,.62,.28,Math.PI);
  const spirit = new THREE.Group(); spirit.name = 'penunggu_saluran_nol24'; group.add(spirit); props.penunggu_saluran_nol24 = spirit;
  const coat = box(0x324643,0,1.05,0,.52,1.15,.33,false,spirit);
  box(0x132a2a,0,.32,0,.42,.6,.25,false,spirit);box(0xb4b69d,0,1.82,0,.27,.35,.24,false,spirit);
  box(0x142424,0,1.83,.13,.23,.24,.04,false,spirit);
  for (const side of [-1,1]) { box(0x2c423d,side*.34,1.15,0,.15,.8,.16,false,spirit);box(0xd4c39a,side*.08,1.86,.16,.028,.034,.025,false,spirit); }
  const headset = new THREE.Mesh(new THREE.TorusGeometry(.22,.035,8,20,Math.PI),material(0x141f20));headset.position.y=1.89;headset.rotation.z=Math.PI;spirit.add(headset);
  spirit.userData.title='Penunggu Saluran Nol';spirit.visible=false;
  const targets = TELEPHONE_STATIONS.map(station => {
    const target: Interactable = { id: station.id, label: station.label, hint: 'Sambungan Terakhir · E / Interaksi', position: new THREE.Vector3(station.x,1.35,station.z),radius:station.radius,enabled:false,onInteract:()=>callbacks.onAction(station.id) };
    interactables.push(target);return target;
  });
  const ui = new TelephoneUI({ onAction: callbacks.onAction, onModalChange: callbacks.onModalChange });
  let state=createTelephoneCase(),senses:TelephoneSenses={enabled:false,active:false,player:{x:0,z:0},letterReady:false};
  let lastVisual='',lastRing=-100,lastWarningStep=-1,planAt=-100,stepAt=-100,path:GroundPoint[]=[];
  const navigator = new GroundNavigator(sharedColliders,.3),ray = new THREE.Ray(),hit = new THREE.Vector3();
  const freePhoneAnchor=(id:TelephoneId):GroundPoint|null=>{
    const phone=TELEPHONE_POINTS[id];
    if(id==='operator')return navigator.free(phone.x,phone.z)?phone:null;
    for(const radius of [.85,1.15,1.45])for(let index=0;index<16;index++){
      const angle=index*Math.PI/8,point={x:phone.x+Math.cos(angle)*radius,z:phone.z+Math.sin(angle)*radius};
      if(navigator.free(point.x,point.z))return point;
    }
    return null;
  };
  const clear=(from:{x:number;z:number},to:{x:number;y?:number;z:number})=>{
    const origin=new THREE.Vector3(from.x,1.65,from.z),direction=new THREE.Vector3(to.x,to.y??1.65,to.z).sub(origin),distance=direction.length();
    if(distance<.05)return true;ray.set(origin,direction.normalize());
    return !sharedColliders.some(box=>!box.isEmpty()&&box.max.y>.1&&ray.intersectBox(box,hit)&&hit.distanceTo(origin)>.05&&hit.distanceTo(origin)<distance-.12);
  };
  const sync=()=>{
    const g=state.ghost;spirit.position.set(g.x,0,g.z);spirit.visible=senses.enabled&&g.phase==='present';
    receipt.visible=state.decision==='pos';paper.mesh.visible=state.started;
    for(const id of ['reception','print','operator'] as TelephoneId[]){
      const phone=phones[id];phone.handset.position.y=state.handsets[id]?1.65:1.27;phone.handset.rotation.z=state.handsets[id]?.4:0;
      const warning=g.target===id&&g.phase==='warning',step=Math.min(3,Math.floor(g.age/1.2)+1);
      const connected=state.route?.output===id || state.route?.source===id;
      phone.lights.forEach((lamp,index)=>lamp.material=warning?index<step?lit:dark:connected?lit:dark);
    }
    const source=state.route?.source,output=state.route?.output;
    cable.visible=!!state.route;
    if(source&&output){const a=['reception','print','zero'].indexOf(source),b=['reception','print','operator'].indexOf(output);cableGeometry.setFromPoints([new THREE.Vector3(-.65+a*.65,.4,.24),new THREE.Vector3(-.65+a*.65,-.16,.45),new THREE.Vector3(-.65+b*.65,-.16,.45),new THREE.Vector3(-.65+b*.65,.1,.24)]);}
    const key=JSON.stringify([state.handsets,state.route,state.started,state.decision,state.responsePlayed,state.receiptCollected]);
    if(key!==lastVisual){lastVisual=key;
      for(const id of ['reception','print','operator'] as TelephoneId[])phones[id].label.draw([TELEPHONE_LABELS[id],state.handsets[id]?'GAGANG TERANGKAT':'GAGANG DITARUH',id==='operator'?'TUAS ADA PADA PAPAN':id==='reception'&&state.decision?'BALASAN TERSEDIA DI SINI':'E · ANGKAT / TARUH']);
    }
    targets.forEach(target=>{target.enabled=senses.enabled&&senses.active&&(target.id!=='family_response24'||state.decision==='family')&&(target.id!=='collect_receipt24'||state.decision==='pos');});
  };
  const setState=(saved:TelephoneCaseState)=>{state=saved;path=[];lastVisual='';lastWarningStep=-1;planAt=-100;sync();};
  const atBoard=()=>Math.hypot(senses.player.x-TELEPHONE_BOARD.x,senses.player.z-TELEPHONE_BOARD.z)<=2.25;
  const interact=(id:TelephoneAction):TelephoneEffect=>{
    if(!senses.enabled||!senses.active&&!ui.isOpen())return {ok:false,message:'Telepon dapat diperiksa saat perjalanan gedung sedang berjalan.'};
    const boardAction=id==='board24'||id.startsWith('source_')||id.startsWith('plug_')||['phone_operator24','unplug24','send_family24','send_pos24','phone_hint24'].includes(id);
    if(boardAction&&!atBoard())return {ok:false,message:'Dekati papan sambungan di ruang operator.'};
    if(!boardAction){const station=TELEPHONE_STATIONS.find(station=>station.id===id);if(!station||Math.hypot(senses.player.x-station.x,senses.player.z-station.z)>station.radius+.2||!clear(station,senses.player))return {ok:false,message:'Dekati pesawat dari sisi yang terbuka.'};}
    const effect=telephoneAction(state,id,senses.letterReady);
    if(effect.evidence)callbacks.onEvidence?.(effect.evidence.id,effect.evidence.title,effect.evidence.note);
    if(effect.openBoard)ui.open(state,senses.letterReady);else ui.update(state,senses.letterReady,effect.message);
    if(!telephoneHazardTarget(state)||state.ghost.armedRevision!==state.revision){state.ghost.phase='idle';state.ghost.target=null;state.ghost.age=0;path=[];}
    sync();return effect;
  };
  const update=(rawDt:number,next:TelephoneSenses)=>{
    senses=next;sync();
    if(!next.enabled){ui.close();spirit.visible=false;return;}
    if(!next.active||!Number.isFinite(rawDt)||rawDt<=0)return;
    const dt=Math.min(.1,rawDt),g=state.ghost,event=tickTelephoneCase(state,dt,true);
    if(event.warning){lastWarningStep=-1;path=[];callbacks.onWarning?.(`Tiga lampu pada ${TELEPHONE_LABELS[g.target!]} menyala berurutan. ${!state.taught?'Putar badan dari papan ke telepon di balik kaca untuk mengamati bilik uji.':'Taruh gagang tujuan atau cabut kabel 000 sebelum operator masuk.'}`);}
    if(g.phase==='warning'){
      const index=Math.floor(g.age/1.2);if(index!==lastWarningStep){lastWarningStep=index;const p=TELEPHONE_POINTS[g.target!];callbacks.onCue?.('warning',new THREE.Vector3(p.x,1.35,p.z));}
    }
    if(event.appeared){const point=freePhoneAnchor(g.target!);if(!point){g.phase='recover';g.age=0;sync();return;}g.x=point.x;g.z=point.z;planAt=-100;callbacks.onCue?.('appear',new THREE.Vector3(point.x,1.4,point.z));callbacks.onWarning?.(state.taught?'Operator tiba pada pesawat yang terangkat. Taruh gagang atau cabut kabel untuk memutusnya.':'Operator muncul di balik kaca. Bilik ini aman untuk mengamati. Tiga lampu selalu mendahului kedatangannya.');}
    if(event.taught)callbacks.onWarning?.('Aturan Saluran Nol tercatat. Operator hanya tiba di pesawat yang terangkat pada sambungan 000. Pesawat kosong dapat dijadikan umpan.');
    if(g.phase==='present'&&g.target==='operator')spirit.rotation.y=Math.atan2(next.player.x-g.x,next.player.z-g.z);
    if(g.phase==='present'&&state.taught&&g.target!=='operator'){
      const distance=Math.hypot(next.player.x-g.x,next.player.z-g.z),visible=!next.hidden&&distance<6&&clear(g,next.player);
      const anchor=freePhoneAnchor(g.target!)??g,goal=visible?next.player:anchor;
      if(state.elapsed-planAt>.65){planAt=state.elapsed;path=navigator.path(g,goal);}
      while(path.length&&Math.hypot(path[0].x-g.x,path[0].z-g.z)<.15)path.shift();
      const point=path[0];if(point){const dx=point.x-g.x,dz=point.z-g.z,length=Math.hypot(dx,dz),step=Math.min(length,dt*.95);const candidate={x:g.x+dx/length*step,z:g.z+dz/length*step};
        if(length>.001&&navigator.clear(g,candidate)){g.x=candidate.x;g.z=candidate.z;spirit.rotation.y=Math.atan2(dx,dz);}
      }
      if(state.elapsed-stepAt>1.1&&path.length){stepAt=state.elapsed;callbacks.onCue?.('step',new THREE.Vector3(g.x,.2,g.z));}
      if(visible&&distance<.9&&next.difficulty!=='explore'){
        state.caught++;g.phase='recover';g.age=0;path=[];
        callbacks.onWarning?.('Sambungan menyentak. Kamu kembali ke meja operator. Bukti dan surat tetap dibawa. Cabut kabel 000 untuk menutup jalannya.');
        callbacks.onCaught?.({x:27.6,y:1.65,z:17.1,yaw:0});
      }
    }
    const ringTarget:TelephoneId|null=!state.started?'reception':state.decision&&!state.responsePlayed&&!state.receiptCollected?'reception':state.route&&state.route.source!=='zero'&&state.handsets[state.route.source]&&!state.handsets[state.route.output]?state.route.output:null;
    if(ringTarget&&state.elapsed-lastRing>=5){lastRing=state.elapsed;const point=TELEPHONE_POINTS[ringTarget];callbacks.onCue?.('ring',new THREE.Vector3(point.x,1.2,point.z));}
    coat.rotation.z=next.reduced?0:Math.sin(state.elapsed*.8)*.025;sync();
  };
  return {group,props,colliders,interactables,setState,getState:()=>state,interact,update,isOpen:()=>ui.isOpen(),close:()=>ui.close(),reset:()=>{ui.close();setState(createTelephoneCase());},isThreatActive:()=>senses.enabled&&['warning','present'].includes(state.ghost.phase)&&state.ghost.target!==null&&Math.hypot(senses.player.x-TELEPHONE_POINTS[state.ghost.target].x,senses.player.z-TELEPHONE_POINTS[state.ghost.target].z)<15};
}
