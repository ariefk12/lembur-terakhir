import * as THREE from 'three';
import {getRoomAt} from './rooms';
import {GroundNavigator,type GroundPoint} from './ground-navigation';
import type {Interactable} from './types';
import {MIMIC_STATIONS,createMimic,interactMimic,tickMimic,type MimicState,type MimicAction,type MimicEffect} from './mimic-state';
export interface MimicWorldSenses{active:boolean;enabled:boolean;reduced?:boolean;harmless?:boolean;hidden:boolean;player:{x:number;y?:number;z:number};noise?:number;}
export interface MimicWorldCallbacks{onAction(id:MimicAction):void;getSenses():MimicWorldSenses;onCaught():void;onWarning?(message:string):void;onCue?(type:'step'|'whisper',position:THREE.Vector3):void;}
/** Optional B2 encounter. Identity, response and recovery are the same in every seeded run. */
export function buildMimicWorld(root:THREE.Group,callbacks:MimicWorldCallbacks,shared:THREE.Box3[]){
 const group=new THREE.Group();group.name='mimic_world22';root.add(group);const props:Record<string,THREE.Object3D>={mimic_world22:group},colliders:THREE.Box3[]=[],interactables:Interactable[]=[];
 const uniform=new THREE.MeshStandardMaterial({color:0x637269,roughness:.95}),skin=new THREE.MeshStandardMaterial({color:0xb6b8a0,roughness:1}),dark=new THREE.MeshStandardMaterial({color:0x142425}),amber=new THREE.MeshBasicMaterial({color:0xe6c588}),off=new THREE.MeshBasicMaterial({color:0x304940});
 const box=(parent:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;};
 const sign=(parent:THREE.Object3D,lines:string[],x:number,y:number,z:number,w=2.5,h=.7)=>{const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;const c=canvas.getContext('2d')!,tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,toneMapped:false}));mesh.position.set(x,y,z);parent.add(mesh);const draw=(text:string[])=>{c.fillStyle='#142d2a';c.fillRect(0,0,768,384);c.strokeStyle='#c6be94';c.lineWidth=6;c.strokeRect(8,8,752,368);c.textAlign='center';text.forEach((t,i)=>{c.fillStyle=i?'#bbd0b8':'#f0d6a1';c.font=`${i?'':'bold '}39px monospace`;c.fillText(t,384,70+i*80,724);});tex.needsUpdate=true;};draw(lines);return {draw,mesh};};
 box(group,dark,44.5,1.1,14.78,1.55,1.1,.15);sign(group,['PROTOKOL TIA ASLI','KARTU: T-03','BALASAN: ● ● ● / 3 KETUKAN','PENIRU: 03-T dan ● ●'],44.5,1.64,14.65,2.7,1.2);
 box(group,dark,46.3,1.1,14.8,.7,.85,.2);sign(group,['RADIO ASLI / T-03','● ● ● — TIGA KETUKAN','Selalu bisa memutus peniru'],46.3,1.72,14.6,2.6,.9);
 const radioLights=[-.25,0,.25].map(x=>box(group,off,46.3+x,1.2,14.64,.14,.14,.03));
 const doorTest=MIMIC_STATIONS.find(station=>station.id==='mimic_door_test83')!;
 box(group,dark,doorTest.x,1.33,19.18,.65,.53,.13);
 sign(group,['UJI KETUKAN','Tekan dari ruang kontrol'],doorTest.x,1.77,19.11,1.55,.55);
 const doorLights=[-.13,.13].map(offset=>box(group,off,doorTest.x+offset,1.33,19.26,.09,.09,.03));
 const actor=new THREE.Group();actor.name='mimic_companion22';actor.userData.isGhostEncounter=true;actor.userData.isMimic=true;actor.userData.title='Sosok Menyerupai Tia';actor.userData.guideHidden=true;actor.userData.photoVisible=true;props.mimic_companion22=actor;group.add(actor);
 box(actor,uniform,0,1.08,0,.49,.72,.28);const head=new THREE.Mesh(new THREE.SphereGeometry(.2,12,8),skin);head.position.y=1.7;actor.add(head);box(actor,dark,0,1.79,-.08,.4,.21,.27);
 const arms=[-1,1].map(side=>box(actor,uniform,side*.32,1.05,0,.14,.65,.16));for(const side of [-1,1]){box(actor,dark,side*.13,.47,0,.17,.58,.2);box(actor,dark,side*.13,.13,.04,.2,.17,.31);}
 sign(actor,['03-T'],.12,1.25,.16,.21,.15);const actorSign=sign(actor,['TIA? / KANAL B2','Periksa kartu atau balasan','● ● — DUA KETUKAN'],0,2.37,0,2.3,.85);const actorLights=[-.13,.13].map(x=>box(actor,off,x,2.02,.02,.12,.12,.06));
 for(const station of MIMIC_STATIONS)interactables.push({id:station.id,label:station.label,hint:'E / Interaksi · verifikasi identitas',position:new THREE.Vector3(station.x,1.3,station.z),radius:station.actor?2.1:1.85,enabled:false,onInteract:()=>callbacks.onAction(station.id)});
 let state=createMimic(),path:GroundPoint[]=[],replan=0,pulseCount=0,pulseStarted=-100,lastPulse=-1,lastMode='',atDoor=false;
 const nav=new GroundNavigator(shared),ray=new THREE.Ray(),hit=new THREE.Vector3();
 const clear=(from:{x:number;z:number},to:{x:number;y?:number;z:number})=>{const o=new THREE.Vector3(from.x,1.7,from.z),v=new THREE.Vector3(to.x,to.y??1.65,to.z).sub(o),d=v.length();if(d<.08)return true;ray.set(o,v.normalize());return !shared.some(b=>!b.isEmpty()&&b.max.y>.08&&ray.intersectBox(b,hit)&&hit.distanceTo(o)>.04&&hit.distanceTo(o)<d-.1);};
 const sync=()=>{actor.position.set(state.actor.x,0,state.actor.z);const verified=state.badgeChecked||state.patternChecked||state.safeDemoSeen;actor.userData.guideHidden=!verified;actor.userData.title=verified?'Penunggu Peniru Rekan':'Sosok Menyerupai Tia';interactables.forEach((t,i)=>{if(MIMIC_STATIONS[i].actor)t.position.set(state.actor.x,1.3,state.actor.z);});};
 const setState=(s:MimicState)=>{state=s;if(!nav.free(s.actor.x,s.actor.z)){s.actor={x:59,z:16};if(s.mode==='chase'||s.mode==='lure'||s.mode==='warning'){s.mode='recover';s.age=0;}}path=[];replan=0;pulseCount=0;lastMode='';sync();};
 const interact=(id:MimicAction):MimicEffect=>{
  const senses=callbacks.getSenses(),i=MIMIC_STATIONS.findIndex(s=>s.id===id),target=interactables[i];
  const door=id==='mimic_door_test83';
  if(!senses.active||!senses.enabled||!target||door&&getRoomAt(senses.player.x,senses.player.z)!=='basement_control'
    ||Math.hypot(target.position.x-senses.player.x,target.position.z-senses.player.z)>target.radius+.25||!clear(target.position,senses.player))
    return {ok:false,message:'Dekati radio atau sosok dari sisi yang terbuka.'};
  const result=interactMimic(state,id);
  if(result.pulses){atDoor=door;pulseCount=result.pulses;pulseStarted=state.elapsed;lastPulse=-1;}
  sync();return result;
 };
 const update=(dt:number,_elapsed=0)=>{
  const senses=callbacks.getSenses(),enabled=senses.enabled&&senses.active;group.visible=senses.enabled;actor.visible=senses.enabled&&!state.resolved;actor.userData.photoVisible=actor.visible;interactables.forEach((t,i)=>t.enabled=enabled&&(!MIMIC_STATIONS[i].actor||!state.resolved));if(!enabled||!Number.isFinite(dt)||dt<=0)return;
  const d=Math.hypot(senses.player.x-state.actor.x,senses.player.z-state.actor.z),sight=clear(state.actor,senses.player),inHall=getRoomAt(senses.player.x,senses.player.z)==='basement_hall';
  const event=tickMimic(state,dt,{inHall,clear:sight&&d<15,heard:!senses.hidden&&d<(senses.noise??0)*12*(sight?1:.35),harmless:senses.harmless,hidden:senses.hidden,player:senses.player,distance:d});
  if(event.warning)callbacks.onWarning?.('Sosok berhenti dan mengangkat tangan. TIGA DETIK sebelum pengejaran. Uji ketukan lalu tolak atau kembali ke radio T-03.');
  if(event.caught){path=[];replan=0;callbacks.onCaught();}
  if(event.goal){replan-=Math.min(dt,.1);if(replan<=0){path=nav.path(state.actor,event.goal);replan=.45;}while(path.length&&Math.hypot(path[0].x-state.actor.x,path[0].z-state.actor.z)<.15)path.shift();const next=path[0];if(next){const dx=next.x-state.actor.x,dz=next.z-state.actor.z,distance=Math.hypot(dx,dz),step=Math.min(distance,Math.min(dt,.1)*(event.speed??1)),point={x:state.actor.x+dx/distance*step,z:state.actor.z+dz/distance*step};if(nav.clear(state.actor,point)){state.actor=point;actor.rotation.y=Math.atan2(dx,dz);}else {path=[];replan=0;}}}
  sync();actor.userData.isThreatActive=state.mode==='warning'||state.mode==='chase';actor.userData.ghostMode=state.mode;actor.userData.phaseHint=state.mode==='demonstration'?'Latihan aman: kartu terbalik, dua ketukan':state.mode==='warning'?'Mengangkat tangan — tiga detik untuk menolak':state.mode==='chase'?'Mengejar panggilan palsu':state.mode==='recover'?'Panggilan terputus':'Kartu 03-T · dua ketukan';
  if(lastMode!==state.mode){lastMode=state.mode;actorSign.draw([state.mode==='demonstration'?'LATIHAN AMAN':state.mode==='warning'?'PERINGATAN: 3 DETIK':state.mode==='chase'?'KEMBALI KE RADIO T-03':'TIA? / KANAL B2','Kartu: 03-T',state.mode==='demonstration'?'Peniru: ● ● / asli: ● ● ●':'Jawaban: ● ● — DUA']);}
  arms.forEach((arm,i)=>arm.rotation.x=state.mode==='warning'?-.9:state.mode==='chase'?-.5:senses.reduced?0:Math.sin(state.elapsed*2+i)*.06);head.rotation.z=senses.reduced?0:Math.sin(state.elapsed*.8)*.025;
  const age=state.elapsed-pulseStarted,index=Math.floor(age/.65),on=age>=0&&age<pulseCount*.65&&age% .65<.28;if(on&&index!==lastPulse){lastPulse=index;callbacks.onCue?.('step',pulseCount===3?new THREE.Vector3(46.3,1.2,15):actor.position);}
  radioLights.forEach((light,i)=>light.material=pulseCount===3&&on&&index===i?amber:off);actorLights.forEach((light,i)=>light.material=pulseCount===2&&on&&index===i?amber:off);
  doorLights.forEach((light,i)=>light.material=atDoor&&pulseCount===2&&(senses.reduced?index>=i&&index<3:on&&index===i)?amber:off);
 };
 sync();return {props,colliders,interactables,setState,interact,update,getState:()=>state,isThreatActive:()=>['lure','warning','chase'].includes(state.mode),reset:()=>{path=[];replan=0;pulseCount=0;lastMode='';sync();}};
}
