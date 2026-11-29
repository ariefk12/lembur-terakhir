import * as THREE from 'three';
import { GroundNavigator, type GroundPoint } from './ground-navigation';
import { ROOM_DOORS, ROOM_FOOTPRINTS, type RoomDoorId } from './rooms';
import type { Interactable } from './types';
import { createPrintworksState, inPrintworks, photoAlignment, PRINT_PHOTO_TARGET, PRINT_PHOTO_VIEW, PRINT_PUDDLES, PRINT_STATIONS, printTrailGoal, tickPrintTrail, type PrintAction, type PrintworksState } from './printworks';

export interface PrintSenses {active:boolean;enabled:boolean;player:{x:number;z:number};difficulty?:string;reduced?:boolean;}
export interface PrintEffect {ok:boolean;message:string;unlockDoors?:RoomDoorId[];}
export interface PrintCallbacks {
  onAction(id:PrintAction):void;
  onCue?(cue:'step'|'whisper'|'cloth',point:THREE.Vector3):void;
  onWarning?(message:string):void;
  onCaught?(pose:{x:number;y:number;z:number;yaw:number}):void;
  onEvidence?(id:string,title:string,note:string):void;
  onAim?(target:{x:number;y:number;z:number}):void;
  onBag?():void;
  onMap?():void;
}

export function buildPrintworksWorld(root:THREE.Object3D,camera:THREE.PerspectiveCamera,sharedColliders:THREE.Box3[],callbacks:PrintCallbacks) {
  const group=new THREE.Group();group.name='printworks23';root.add(group);
  const props:Record<string,THREE.Object3D>={printworks23:group};
  const colliders:THREE.Box3[]=[],interactables:Interactable[]=[],geometry=new THREE.BoxGeometry(1,1,1),materials=new Map<number,THREE.MeshStandardMaterial>();
  const material=(color:number)=>{if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.83}));return materials.get(color)!;};
  const box=(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false,parent:THREE.Object3D=group)=>{
    const mesh=new THREE.Mesh(geometry,material(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.receiveShadow=true;parent.add(mesh);
    if(solid)colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,h,z+d/2)));
    return mesh;
  };
  const sign=(lines:string[],x:number,y:number,z:number,w=3,h=.8,yaw=0)=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const c=canvas.getContext('2d')!,texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    c.fillStyle='#17282b';c.fillRect(0,0,768,256);c.strokeStyle='#bea56f';c.lineWidth=6;c.strokeRect(7,7,754,242);c.textAlign='center';
    lines.forEach((line,i)=>{c.fillStyle=i?'#c6d1bc':'#f2d895';c.font=`${i?'':'bold '}${lines.length>3?31:37}px monospace`;c.fillText(line,384,56+i*(185/Math.max(2,lines.length-1)),730);});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false}));mesh.position.set(x,y,z);mesh.rotation.y=yaw;group.add(mesh);return mesh;
  };
  const wall=(axis:'x'|'z',fixed:number,min:number,max:number,height=3.5)=>{
    const doors=ROOM_DOORS.filter(d=>d.axis===axis&&Math.abs(d.position[axis]-fixed)<.01&&d.position[axis==='x'?'z':'x']>min&&d.position[axis==='x'?'z':'x']<max).sort((a,b)=>a.position[axis==='x'?'z':'x']-b.position[axis==='x'?'z':'x']);
    const segment=(a:number,b:number)=>{if(b-a<.01)return;axis==='x'?box(0x68766e,fixed,height/2,(a+b)/2,.18,height,b-a,true):box(0x68766e,(a+b)/2,height/2,fixed,b-a,height,.18,true);};
    let cursor=min;for(const door of doors){const center=door.position[axis==='x'?'z':'x'];segment(cursor,center-door.width/2);cursor=center+door.width/2;
      if(height>2.8)axis==='x'?box(0x68766e,fixed,3.15,center,.18,.7,door.width):box(0x68766e,center,3.15,fixed,door.width,.7,.18);
    }segment(cursor,max);
  };
  for(const id of ['glass_bridge23','print_room23','darkroom23','print_service23'] as const)for(const b of ROOM_FOOTPRINTS[id]) {
    box(id==='darkroom23'?0x433c3a:0x526460,(b.minX+b.maxX)/2,-.07,(b.minZ+b.maxZ)/2,b.maxX-b.minX,.14,b.maxZ-b.minZ);
    if(id!=='print_service23')box(0x263c3d,(b.minX+b.maxX)/2,3.6,(b.minZ+b.maxZ)/2,b.maxX-b.minX,.16,b.maxZ-b.minZ);
  }
  wall('x',-62,13.6,50);wall('x',-52,13.6,29.6);wall('x',-36,13.6,29.6);wall('z',13.6,-62,-36);wall('z',29.6,-62,-36);
  // The return gallery forms a physical U around the parking boundary.
  wall('x',-58,29.6,47,1.15);wall('z',47,-58,28,1.15);wall('z',50,-62,31.8,1.15);wall('x',31.8,45.6,50,1.15);wall('x',28,45.6,47,1.15);
  const glass=new THREE.MeshStandardMaterial({color:0x9ac7c6,transparent:true,opacity:.18,roughness:.2,metalness:.15,side:THREE.DoubleSide});
  for(const z of [17.1,20.1]){
    box(0x394e50,-28.8,.55,z,14.4,1.1,.12,true);
    const window=new THREE.Mesh(new THREE.BoxGeometry(14.4,2,.06),glass);window.position.set(-28.8,2.1,z);group.add(window);
    for(let x=-35.7;x<-22;x+=2.2)box(0x7b9a96,x,1.8,z,.08,3.6,.1);
  }
  sign(['PERCETAKAN LAMA','JEMBATAN KACA → KAMAR GELAP'],-22.1,2.7,18.6,2.6,.75,Math.PI/2);
  sign(['KEMBALI KE KANTIN','Kantor melewati taman atrium'],-35.5,2.7,18.6,2.5,.75,Math.PI/2);
  sign(['PERCETAKAN LARAS','Kamar Gelap ←    Mesin Cetak →'],-43.4,2.8,13.73,7,.9);
  sign(['SELASAR BALIK → LOADING DOCK','Lepas kait dari dalam kamar gelap'],-60,2.65,29.47,3,.65,Math.PI);
  sign(['← PERCETAKAN','LOADING DOCK →'],28.3,1.65,48.4,3.2,.7,Math.PI/2);
  sign(['LOADING DOCK','Akses kembali ke kantor'],29.8,2.7,46.1,2.7,.65,Math.PI);
  for(let x=-54;x<27;x+=12){box(0x9aa08a,x,2,49.8,.09,4,.09);box(0x1f3436,x,4.05,48.5,4,.14,3);}
  // Main printing press and its glazed operator's booth leave two readable routes.
  box(0x3f5952,-44,.6,17.3,4,1.2,2.1,true);box(0x698378,-44,1.4,17.3,3.7,.42,1.5);
  for(const x of [-45,-43]){const roller=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,2.2,16),material(0x283f40));roller.rotation.z=Math.PI/2;roller.position.set(x,1.82,17.3);group.add(roller);}
  box(0xd3c5a5,-43.3,1.73,18.3,1.4,.05,.7);box(0x203f35,-44,1.1,18.43,1.4,.42,.2);
  const drawer=box(0x9c8a5b,-44,.9,18.55,.8,.32,.28);props.print_drawer23=drawer;
  sign(['MESIN CETAK NO. 03','Laci memuat bekas pita merah'],-44,2.6,16.2,4.8,.7);
  const observationGlass=new THREE.Mesh(new THREE.BoxGeometry(.08,2.6,5),glass);observationGlass.position.set(-41,1.8,23.6);group.add(observationGlass);
  colliders.push(new THREE.Box3(new THREE.Vector3(-41.06,0,21.1),new THREE.Vector3(-40.94,3.1,26.1)));
  for(const z of [21.1,26.1])box(0x849d8c,-41,1.6,z,.1,3.2,.14);
  sign(['PENUNGGU JEJAK BASAH','Amati dari balik kaca','Ia mengikuti TAPAK, bukan suara'],-40.85,2.25,23.6,3.5,.85,Math.PI/2);
  // Ink racks, hanging negatives and a red-lit processing basin.
  box(0x576456,-59,.65,15.3,4.8,1.3,.9,true);box(0x94a48e,-59,1.35,15.3,4.9,.1,1);
  for(let i=0;i<5;i++){box(0x1b3438,-60.7+i*.75,1.5,15.3,.5,.15,.65);box(0xb69271,-60.7+i*.75,1.59,15.3,.4,.02,.5);}
  box(0x77684d,-54,.55,15,1.8,1.1,.8,true);
  const photoProp=box(0xd1b480,-54,1.14,15.15,.58,.035,.4);props.print_photo23=photoProp;
  for(let x=-60;x<-54;x+=1.2){box(0x343a36,x,2.7,24.3,.7,.8,.025);box(0xb8a98d,x,2.73,24.28,.51,.55,.015);}
  box(0x846b4a,-59,2.18,27.2,2,.09,.08);box(0x947e4d,-60,1.34,29.43,.22,.22,.18);
  sign(['FOTO LARAS · AMBIL DI MEJA','Cocokkan mesin dari tanda lantai','Buka laci yang terlihat di foto'],-57,2.85,13.74,5.9,.95);
  sign(['KAIT DARI DALAM','E: buka jalan pintas pulang'],-60,2.2,29.42,2.4,.7,Math.PI);
  const puddleMaterial=new THREE.MeshBasicMaterial({color:0x8dc8c8,transparent:true,opacity:.4,side:THREE.DoubleSide});
  for(const p of PRINT_PUDDLES){const m=new THREE.Mesh(new THREE.CircleGeometry(1,24),puddleMaterial);m.rotation.x=-Math.PI/2;m.scale.set(p.rx,p.rz,1);m.position.set(p.x,.012,p.z);group.add(m);
    box(0x9dc2c1,p.x,.015,p.z,.08,.028,p.rz*1.6);
  }
  box(0xa58f59,-35.65,.016,18.6,1.4,.032,2.2);sign(['KESET · KERINGKAN SEPATU','Tapak yang tertinggal mengering 35 dtk'],-35.5,2.5,18.6,3,.72,Math.PI/2);
  box(0xc5b077,PRINT_PHOTO_VIEW.x,.015,PRINT_PHOTO_VIEW.z,1.4,.03,.09);box(0xc5b077,PRINT_PHOTO_VIEW.x-.7,.015,PRINT_PHOTO_VIEW.z-.35,.08,.03,.7);box(0xc5b077,PRINT_PHOTO_VIEW.x+.7,.015,PRINT_PHOTO_VIEW.z-.35,.08,.03,.7);
  sign(['TITIK FOTO LAMA','Hadap mesin · E angkat foto'],-44,2.65,28.9,3.6,.7,Math.PI);
  const ghost=new THREE.Group();ghost.name='penunggu_jejak_basah23';props.penunggu_jejak_basah23=ghost;group.add(ghost);
  box(0x435254,0,1,0,.55,1.1,.33,false,ghost);box(0x80938b,0,1.77,0,.29,.4,.26,false,ghost);box(0x263d3c,0,1.88,.12,.3,.25,.05,false,ghost);
  for(const side of [-1,1]){box(0x2e4646,side*.14,.38,0,.2,.76,.24,false,ghost);box(0x7f9b8f,side*.36,.91,0,.16,.8,.16,false,ghost);}
  const memory=new THREE.Group();memory.name='laras_photo_memory23';group.add(memory);props.laras_photo_memory23=memory;
  box(0xccb98f,0,1,0,.5,1.4,.3,false,memory);box(0xbda17d,0,1.83,0,.26,.3,.24,false,memory);memory.position.set(-43.3,0,19);memory.visible=false;
  const trail=new THREE.Group();trail.name='wet_footprints23';group.add(trail);props.wet_footprints23=trail;
  const footprints=Array.from({length:48},()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.17,.33),new THREE.MeshBasicMaterial({color:0xb7e1d5,transparent:true,opacity:.85,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.visible=false;trail.add(m);return m;});
  const lamp=new THREE.PointLight(0xc5d9c1,35,23,1.5);lamp.position.set(-43,3,22);group.add(lamp);
  const darklamp=new THREE.PointLight(0xff8271,24,18,1.5);darklamp.position.set(-57,3,20);group.add(darklamp);
  for(const s of PRINT_STATIONS)interactables.push({id:s.id,label:s.label,hint:'Percetakan Lama · E / Interaksi',position:new THREE.Vector3(s.x,1.25,s.z),radius:s.radius,enabled:false,onInteract:()=>callbacks.onAction(s.id)});

  const hud=document.createElement('aside');hud.id='lt23-print-hud';hud.className='interactive-ui';hud.hidden=true;
  const photo=document.createElement('div');photo.id='lt23-print-photo';photo.hidden=true;
  const style=document.createElement('style');style.textContent=`#lt23-print-hud{position:fixed;bottom:124px;left:12px;z-index:42;max-width:310px;padding:9px 12px;border:1px solid #a2b69b;background:#112c2aec;color:#e1dfbd;font:11px/1.65 monospace}#lt23-print-hud[hidden],#lt23-print-photo[hidden]{display:none}#lt23-print-hud button{background:#2b4a3c;color:#f2deaf;border:1px solid #a2b69b;padding:8px;min-height:35px;font:11px monospace;margin:4px 6px 0 0}#lt23-print-photo{pointer-events:none;position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);z-index:41;width:min(380px,65vw);color:#f0dfb0;text-align:center;font:11px/1.6 monospace}#lt23-print-photo canvas{display:block;width:100%;height:auto;border:9px solid #c8b893;box-shadow:0 0 0 2px #503f28;background:#c5b28a;opacity:.65}#lt23-print-photo p{background:#142e2bed;padding:6px;margin:5px 0}#lt23-print-photo[data-aligned=true] canvas{border-color:#a2dbaf}@media(max-width:640px){#lt23-print-hud{bottom:calc(155px + env(safe-area-inset-bottom,0px));left:8px;max-width:calc(100vw - 16px);font-size:10px;padding:7px}#lt23-print-photo{top:36%;width:min(300px,63vw)}}@media(max-height:500px){#lt23-print-hud{left:8px;bottom:20px;max-width:260px}#lt23-print-photo{top:47%;width:230px}}`;
  // The main HUD is constructed after world modules and replaces ui-root's contents.
  document.head.append(style);document.body.append(hud,photo);
  const oldPhoto=document.createElement('canvas');oldPhoto.width=480;oldPhoto.height=300;const pc=oldPhoto.getContext('2d')!;
  pc.fillStyle='#c7b48d';pc.fillRect(0,0,480,300);pc.strokeStyle='#5b533e';pc.lineWidth=4;
  pc.strokeRect(38,20,405,230);pc.strokeRect(110,110,260,110);pc.strokeRect(130,80,220,40);pc.strokeRect(215,175,52,25);
  for(const x of [190,290]){pc.beginPath();pc.ellipse(x,84,44,19,0,0,Math.PI*2);pc.stroke();}
  pc.fillStyle='#8c483c';pc.fillRect(236,180,10,18);pc.fillStyle='#493e30';pc.font='18px monospace';pc.fillText('LARAS · CETAKAN 03',105,278);
  photo.append(oldPhoto);const photoStatus=document.createElement('p');photo.append(photoStatus);
  const label=document.createElement('span'),actions=document.createElement('div');hud.append(label,actions);
  const hold=document.createElement('button');hold.type='button';hold.textContent='Angkat foto [B]';hold.addEventListener('click',()=>callbacks.onAction('print_align23'));
  const assist=document.createElement('button');assist.type='button';assist.textContent='Bantu arah foto';assist.addEventListener('click',()=>{if(held&&senses.active&&Math.hypot(senses.player.x-PRINT_PHOTO_VIEW.x,senses.player.z-PRINT_PHOTO_VIEW.z)<1.8)callbacks.onAim?.(PRINT_PHOTO_TARGET);});actions.append(hold,assist);
  const navigation=document.createElement('div'),bag=document.createElement('button'),map=document.createElement('button');
  bag.type='button';bag.textContent='Tas [I]';bag.addEventListener('click',()=>callbacks.onBag?.());
  map.type='button';map.textContent='Denah';map.addEventListener('click',()=>callbacks.onMap?.());navigation.append(bag,map);hud.append(navigation);
  hud.addEventListener('pointerdown',e=>e.stopPropagation());
  document.addEventListener('keydown',e=>{if(e.code==='KeyB'&&!e.repeat&&senses.active&&senses.enabled&&inPrintworks(senses.player)&&!(e.target instanceof Element&&e.target.closest('input,textarea,select'))&&![...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')].some(dialog=>dialog.getClientRects().length>0)){e.preventDefault();callbacks.onAction('print_align23');}});
  let state=createPrintworksState(),senses:PrintSenses={active:false,enabled:false,player:{x:0,z:0}},held=false,alignTime=0,memoryUntil=0,path:GroundPoint[]=[],pathAt=-100,lastGoal=0,lastHud='',searchCue=-100;
  // This penunggu investigates the print building. Its trails never lead into the return gallery.
  const ghostBoundaries=[new THREE.Box3(new THREE.Vector3(-36.15,0,17.05),new THREE.Vector3(-35.85,3,20.15)),new THREE.Box3(new THREE.Vector3(-61.3,0,29.45),new THREE.Vector3(-58.7,3,29.75))];
  const navigator=new GroundNavigator([...sharedColliders,...colliders,...ghostBoundaries],.3),forward=new THREE.Vector3(),ray=new THREE.Ray(),hit=new THREE.Vector3();
  const clear=(p:{x:number;z:number})=>{const from=new THREE.Vector3(state.ghost.x,1.4,state.ghost.z),to=new THREE.Vector3(p.x,1.4,p.z).sub(from),length=to.length();ray.set(from,to.normalize());return !sharedColliders.some(b=>!b.isEmpty()&&ray.intersectBox(b,hit)&&hit.distanceTo(from)>.08&&hit.distanceTo(from)<length-.1);};
  const sync=()=>{ghost.position.set(state.ghost.x,0,state.ghost.z);drawer.position.z=state.drawer?18.95:18.55;photoProp.visible=!state.photo;
    state.footprints.forEach((p,i)=>{const m=footprints[i];m.visible=true;m.position.set(p.x+(p.id%2?.13:-.13),.025,p.z);m.rotation.z=-p.yaw;(m.material as THREE.MeshBasicMaterial).opacity=Math.max(.25,1-(state.elapsed-p.at)/40);});for(let i=state.footprints.length;i<48;i++)footprints[i].visible=false;
  };
  const setState=(s:PrintworksState)=>{state=s;held=false;alignTime=0;memoryUntil=0;path=[];pathAt=-100;lastGoal=0;lastHud='';sync();};
  const interact=(id:PrintAction):PrintEffect=>{
    const station=PRINT_STATIONS.find(p=>p.id===id);
    if(!senses.active||!senses.enabled||!station)return {ok:false,message:'Percetakan dapat diperiksa saat perjalanan sedang berjalan.'};
    if(id==='print_align23'&&held){held=false;alignTime=0;return {ok:true,message:'Foto diturunkan. Progres pemeriksaan tetap tercatat.'};}
    if(Math.hypot(senses.player.x-station.x,senses.player.z-station.z)>station.radius+.15)return {ok:false,message:'Dekati '+station.label.toLowerCase()+'.'};
    if(id==='print_photo23'){state.photo=true;callbacks.onEvidence?.('print_photo23','Foto Lama Laras','Foto mesin cetak no. 03. Berdiri pada garis kuningan di ruang cetak dan cocokkan kusen serta mesin. Pita merah menandai laci tersembunyi.');sync();return {ok:true,message:'Foto lama diambil. Tanda lantai kuningan menghadap mesin cetak. E atau B mengangkat foto, tombol Bantu arah foto membantumu melihat sudut yang sama.'};}
    if(id==='print_align23'){if(!state.photo)return {ok:false,message:'Foto lama berada di meja kamar gelap, di sebelah barat ruang cetak.'};held=true;alignTime=0;return {ok:true,message:'Sejajarkan kusen dan mesin, tahan pandangan 2 detik. Gunakan Bantu arah foto dari tanda lantai jika perlu.'};}
    if(id==='print_dry23'){state.wetUntil=state.elapsed;state.lastStep=null;return {ok:true,message:'Sepatu kering. Tidak ada tapak baru. Jejak yang sudah ada tetap terlihat sampai mengering, dan penunggu akan berhenti di ujungnya.'};}
    if(id==='print_latch23'){state.shortcut=true;callbacks.onEvidence?.('print_shortcut23','Kait Selasar Terbuka','Jalan balik dari kamar gelap tersambung ke loading dock. Kedua pintu dapat dipakai dari kedua sisi.');return {ok:true,message:'Kait dilepas. Ikuti selasar sampai plang Loading Dock untuk kembali ke kompleks.',unlockDoors:['dark_service23','service_loading23']};}
    if(!state.aligned)return {ok:false,message:'Laci menyatu dengan panel mesin. Cocokkan foto Laras dari tanda lantai untuk melihat letak pita merah.'};
    state.drawer=true;callbacks.onEvidence?.('print_drawer23','Laci Mesin Cetak No. 03','Laras menyimpan salinan absen asli dan kunci lemari cetak di balik pita merah. Nama-nama yang dihapus tetap terbaca pada lapisan karbon. Foto lama menunjukkan lokasi tepatnya.');sync();return {ok:true,message:'Laci terbuka. Salinan karbon absen dan kunci lemari cetak ditemukan. Catatan bukti masuk album.'};
  };
  const update=(dt:number,next:PrintSenses)=>{
    senses=next;group.visible=true;ghost.visible=next.enabled;trail.visible=next.enabled;
    const inside=inPrintworks(next.player),visible=next.active&&next.enabled&&inside;
    hud.hidden=!visible;interactables.forEach(i=>i.enabled=next.active&&next.enabled);
    if(!next.active||!next.enabled){photo.hidden=true;memory.visible=false;return;}
    const delta=Math.max(0,Math.min(.1,dt));camera.getWorldDirection(forward);
    const step=tickPrintTrail(state,delta,next.player,Math.atan2(forward.x,forward.z));
    if(step.firstWet){state.ghost.graceUntil=state.elapsed+10;callbacks.onWarning?.('Sepatumu meninggalkan tapak terang. Amati penunggu dari balik kaca: ia mengikuti ujung jejak. Keset di jembatan mengeringkan sepatu.');}
    if(step.newStep)callbacks.onCue?.('step',new THREE.Vector3(next.player.x,.2,next.player.z));
    const goal=printTrailGoal(state,clear);
    if(goal){
      if(goal.id!==state.ghost.targetId){state.ghost.targetId=goal.id;state.ghost.mode='following';path=[];}
      const distance=Math.hypot(state.ghost.x-goal.x,state.ghost.z-goal.z);
      if(distance>.35){
        if(goal.id!==lastGoal||state.elapsed-pathAt>1.1){lastGoal=goal.id;pathAt=state.elapsed;path=navigator.path(state.ghost,goal);}
        const target=path[0];if(target){const dx=target.x-state.ghost.x,dz=target.z-state.ghost.z,d=Math.hypot(dx,dz),travel=Math.min(delta*.95,d);
          if(d>.001){const x=state.ghost.x+dx/d*travel,z=state.ghost.z+dz/d*travel;if(navigator.free(x,z)){state.ghost.x=x;state.ghost.z=z;ghost.rotation.y=Math.atan2(dx,dz);}else path=[];}
          if(d<.2)path.shift();}
      }else {state.ghost.mode='searching';state.ghost.searchLeft=4;}
    }else if(state.ghost.mode==='following'){state.ghost.mode='searching';state.ghost.searchLeft=4;}
    if(state.ghost.mode==='searching'){state.ghost.searchLeft=Math.max(0,state.ghost.searchLeft-delta);if(state.ghost.searchLeft===0)state.ghost.mode='idle';}
    if(state.ghost.mode==='following'&&state.elapsed-searchCue>3&&inside){searchCue=state.elapsed;callbacks.onCue?.('cloth',ghost.position);}
    const nearby=inside&&Math.hypot(state.ghost.x-next.player.x,state.ghost.z-next.player.z)<1.05&&clear(next.player);
    if(nearby&&state.ghost.mode==='following'&&state.elapsed>state.ghost.graceUntil&&next.difficulty!=='explore'){
      state.caught++;state.ghost.graceUntil=state.elapsed+18;state.ghost.mode='idle';state.ghost.targetId=state.sequence;state.wetUntil=state.elapsed;state.footprints=[];state.lastStep=null;path=[];
      callbacks.onWarning?.('Penunggu mencapai tapakmu. Kamu kembali ke keset jembatan; foto, laci, dan kait tetap tercatat.');callbacks.onCaught?.({x:-34.9,y:1.65,z:18.6,yaw:Math.PI/2});
    }
    if(!inside)held=false;
    const aligned=held&&photoAlignment(next.player,forward,camera.position.y)>.68;
    if(held&&!state.aligned){alignTime=aligned?alignTime+delta:0;if(alignTime>=2){state.aligned=true;held=false;memoryUntil=state.elapsed+6;callbacks.onEvidence?.('print_aligned23','Kenangan Cetakan Terakhir','Dari sudut foto lama terlihat Laras menyelipkan salinan absen di balik pita merah mesin cetak. Laci itu kini bisa diperiksa.');callbacks.onWarning?.('Pada foto, Laras menyentuh pita merah di bawah roller. Dekati sisi depan mesin dan buka lacinya.');}}
    memory.visible=memoryUntil>state.elapsed;photo.hidden=!visible||!held;photo.dataset.aligned=String(aligned);
    photoStatus.textContent=aligned?'Sudut cocok · tahan '+Math.max(0,2-alignTime).toFixed(1)+' dtk':'Cocokkan mesin dan kusen · berdiri pada garis kuningan';
    const hudText=memory.visible?'Kenangan Laras menunjukkan laci di bawah roller.':state.drawer?'Salinan karbon tersimpan di album. Selasar balik bisa dibuka dari kamar gelap.':state.aligned?'Dekati mesin cetak dan periksa laci berpita merah.':state.photo?'Foto Laras di tangan. Cocokkan dari garis kuningan menghadap mesin.':'Foto lama ada di meja kamar gelap. Jejak basah menarik penunggu.';
    const status=hudText+' '+(state.wetUntil>state.elapsed?'Sepatu BASAH · '+Math.ceil(state.wetUntil-state.elapsed)+' dtk.':'Sepatu KERING.')+' '+(state.ghost.mode==='following'?'Penunggu mengikuti tapak.':state.ghost.mode==='searching'?'Penunggu memeriksa ujung jejak.':'');
    if(status!==lastHud){lastHud=status;label.textContent=status;}actions.hidden=!state.photo;assist.hidden=!held;hold.textContent=held?'Turunkan foto [B]':'Angkat foto [B]';sync();
  };
  let referenceRenderer:THREE.WebGLRenderer|null=null,referenceScene:THREE.Scene|null=null;
  const captureReference=(renderer:THREE.WebGLRenderer,scene:THREE.Scene)=>{
    referenceRenderer=renderer;referenceScene=scene;
    const photoWidth=innerHeight<=500?230:innerWidth<=640?Math.min(300,innerWidth*.63):Math.min(380,innerWidth*.65);
    const cropHeight=photoWidth/1.6,referenceFov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)*cropHeight/innerHeight));
    const target=new THREE.WebGLRenderTarget(480,300),reference=new THREE.PerspectiveCamera(referenceFov,1.6,.1,180);
    reference.position.set(PRINT_PHOTO_VIEW.x,1.65,PRINT_PHOTO_VIEW.z);reference.lookAt(PRINT_PHOTO_TARGET.x,PRINT_PHOTO_TARGET.y,PRINT_PHOTO_TARGET.z);
    const previousTarget=renderer.getRenderTarget(),viewport=renderer.getViewport(new THREE.Vector4()),scissor=renderer.getScissor(new THREE.Vector4()),scissorTest=renderer.getScissorTest(),wasMemory=memory.visible,wasGhost=ghost.visible;
    try {
      memory.visible=true;ghost.visible=false;renderer.setRenderTarget(target);renderer.setViewport(0,0,480,300);renderer.setScissorTest(false);renderer.render(scene,reference);
      const pixels=new Uint8Array(480*300*4);renderer.readRenderTargetPixels(target,0,0,480,300,pixels);
      const image=pc.createImageData(480,300);
      for(let y=0;y<300;y++)for(let x=0;x<480;x++){const from=((299-y)*480+x)*4,to=(y*480+x)*4,luma=pixels[from]*.3+pixels[from+1]*.59+pixels[from+2]*.11;
        image.data[to]=Math.min(255,luma*1.05+38);image.data[to+1]=Math.min(255,luma*.91+28);image.data[to+2]=Math.min(255,luma*.67+15);image.data[to+3]=255;
      }
      pc.putImageData(image,0,0);pc.fillStyle='#ddcaa2';pc.fillRect(0,277,480,23);pc.fillStyle='#42382b';pc.font='15px monospace';pc.fillText('LARAS · CETAKAN 03 · 23:57',18,294);
    } finally {memory.visible=wasMemory;ghost.visible=wasGhost;renderer.setRenderTarget(previousTarget);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);target.dispose();}
  };
  window.addEventListener('resize',()=>{if(referenceRenderer&&referenceScene)captureReference(referenceRenderer,referenceScene);});
  return {props,colliders,interactables,setState,getState:()=>state,interact,update,captureReference,reset:()=>setState(createPrintworksState()),setQuality:()=>{lamp.castShadow=false;darklamp.castShadow=false;}};
}
