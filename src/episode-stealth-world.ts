import * as THREE from 'three';
import {isWalkableFootprint} from './rooms';
import type {Interactable} from './types';
import {PHYSICAL_HIDE_SPOTS,STEALTH_STATIONS,createEpisodeStealth,interactEpisodeStealth,tickHideInspection,physicalHidePose,getGhostHideOrder,type EpisodeStealthState,type EpisodeStealthAction,type PhysicalHideId,type StealthPose,type HideWitness,type StealthEffect} from './episode-stealth-state';

export interface PhysicalStealthSenses{active:boolean;enabled:boolean;reduced?:boolean;canSearch?:boolean;player:{x:number;y?:number;z:number};ghosts:Array<{id:string;x:number;z:number;yaw?:number;visible:boolean}>;}
export interface PhysicalStealthCallbacks{
 onAction(id:EpisodeStealthAction):void;
 getSenses():PhysicalStealthSenses;
 /** Called only when the inspector physically arrived, warned, and opened the occupied spot. */
 onSearched(ghostId:string,spotId:PhysicalHideId,exit:StealthPose):void;
 onCue?(type:'step'|'cloth'|'whisper',position:THREE.Vector3):void;
 onNoise?(position:{x:number;z:number},radius:number):void;
 onWarning?(message:string):void;
}
/** Three authored reusable tools and two real spaces. All moving solids retain their Box3 identity. */
export function buildEpisodeStealthWorld(root:THREE.Group,callbacks:PhysicalStealthCallbacks,shared:THREE.Box3[]){
 const group=new THREE.Group();group.name='episode_stealth22';root.add(group);const props:Record<string,THREE.Object3D>={episode_stealth22:group},colliders:THREE.Box3[]=[],interactables:Interactable[]=[];
 const steel=new THREE.MeshStandardMaterial({color:0x3d625b,roughness:.8}),wood=new THREE.MeshStandardMaterial({color:0x856a4d}),dark=new THREE.MeshStandardMaterial({color:0x112c2d}),amber=new THREE.MeshBasicMaterial({color:0xe4c37f}),cloth=new THREE.MeshStandardMaterial({color:0x738979,roughness:1});
 const addBox=(parent:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,solid=false)=>{const p=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);p.position.set(x,y,z);parent.add(p);if(solid){p.updateWorldMatrix(true,false);colliders.push(new THREE.Box3().setFromObject(p));}return p;};
 const sign=(lines:string[],x:number,y:number,z:number,w=2,h=.65)=>{const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const c=canvas.getContext('2d')!,tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,toneMapped:false}));p.position.set(x,y,z);group.add(p);const draw=(text:string[])=>{c.fillStyle='#142f2a';c.fillRect(0,0,768,256);c.strokeStyle='#c2c9a3';c.lineWidth=6;c.strokeRect(6,6,756,244);c.textAlign='center';text.forEach((t,i)=>{c.fillStyle=i?'#c5d9c0':'#f4dca7';c.font=`${i?'':'bold '}34px monospace`;c.fillText(t,384,55+i*65,730);});tex.needsUpdate=true;};draw(lines);return {mesh:p,draw};};
 // Locker entrance faces south (-Z); its slit is a physical gap between opaque door panels.
 const locker=new THREE.Group();locker.name='physical_locker22';locker.position.set(15.3,0,18.4);group.add(locker);props.physical_locker22=locker;
 addBox(locker,steel,-.68,1.13,0,.12,2.26,1.22,true);addBox(locker,steel,.68,1.13,0,.12,2.26,1.22,true);addBox(locker,steel,0,1.13,.57,1.36,2.26,.12,true);addBox(locker,steel,0,2.22,0,1.36,.08,1.22,true);
 const door=new THREE.Group();door.position.set(-.62,0,-.6);locker.add(door);props.physical_locker_door22=door;
 addBox(door,steel,.62,.69,0,1.24,1.38,.08);addBox(door,steel,.62,1.91,0,1.24,.62,.08);addBox(door,steel,.07,1.51,0,.14,.24,.08);addBox(door,steel,1.17,1.51,0,.14,.24,.08);addBox(door,amber,1.08,1.03,-.07,.045,.22,.05);
 const doorCollider=new THREE.Box3();colliders.push(doorCollider);sign(['LOKER TEKNISI','Celah berbunyi · dua sisi keluar'],15.3,2.58,18.3,2.4,.65);
 // Table legs and kneepanel are separate solids. Its overhead collider starts ABOVE crouched body height.
 const desk=new THREE.Group();desk.name='physical_underdesk22';desk.position.set(-5.5,0,5.3);group.add(desk);props.physical_underdesk22=desk;
 addBox(desk,wood,0,1.2,0,1.7,.14,1.2,true);for(const x of [-.77,.77])for(const z of [-.5,.5])addBox(desk,steel,x,.57,z,.1,1.14,.1,true);
 addBox(desk,wood,0,.77,.53,1.6,.66,.1,true);sign(['BAWAH MEJA ARSIP','Merunduk · amati celah · keluar dua sisi'],-5.5,1.78,5.57,2.4,.55);
 const trolley=new THREE.Group();trolley.name='trolley_cover22';group.add(trolley);props.trolley_cover22=trolley;
 addBox(trolley,steel,0,.22,0,1.35,.12,.8);addBox(trolley,cloth,0,.91,0,1.23,1.26,.68);for(const x of [-.58,.58])for(const z of [-.3,.3]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.07,10),dark);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.11,z);trolley.add(wheel);}
 const trolleyCollider=new THREE.Box3();colliders.push(trolleyCollider);for(const x of [20.2,22.2])addBox(group,amber,x,.012,19.9,1.65,.024,.95);sign(['TROLI TUTUPAN','Dorong / kembalikan · roda terdengar'],21.2,2.12,20.4,2.7,.65);
 const wedge=addBox(group,amber,14.8,.05,17.6,.32,.1,.24);wedge.name='door_wedge22';props.door_wedge22=wedge;sign(['GANJAL PINTU ATRIUM','Terbuka untukmu DAN penunggu'],14.8,1.83,17.7,1.8,.55);
 addBox(group,steel,22.4,.66,14.5,.5,1.32,.42,true);const bell=addBox(group,amber,22.4,1.38,14.45,.28,.14,.28);props.noisemaker22=bell;const bellSign=sign(['BEL PENGALIH','3 detik bunyi · 18 detik jeda'],22.4,1.97,14.5,2.2,.6);
 const hideSign=sign(['PERSEMBUNYIAN','Penunggu hanya mencari jejak yang diketahui'],17.55,2.6,18.5,3,.65);
 for(const station of STEALTH_STATIONS)interactables.push({id:'stealth_'+station.id,label:station.label,hint:'E / Interaksi · alat bertahan',position:new THREE.Vector3(station.x,station.id==='enter_underdesk22'?.88:1.3,station.z),radius:station.id==='trolley22'?2.3:1.85,enabled:false,onInteract:()=>callbacks.onAction(station.id)});
 const staticSolids=colliders.filter(b=>b!==doorCollider&&b!==trolleyCollider).map(b=>({box:b,base:b.clone()}));
 let state=createEpisodeStealth(),wasActive=false,bellPulse=-1,rollAt=-100,lastStatus='',lastBell='',lastDoor=Infinity,solidsEnabled=true;
 const ray=new THREE.Ray(),hit=new THREE.Vector3();
 const clear=(from:{x:number;y?:number;z:number},to:{x:number;y?:number;z:number})=>{const o=new THREE.Vector3(from.x,from.y??1.78,from.z),v=new THREE.Vector3(to.x,to.y??1.4,to.z).sub(o),d=v.length();if(d<.08)return true;ray.set(o,v.normalize());return !shared.some(b=>!b.isEmpty()&&b.max.y>.08&&ray.intersectBox(b,hit)&&hit.distanceTo(o)>.05&&hit.distanceTo(o)<d-.16);};
 const sync=()=>{
   trolley.position.set(state.trolleyX,0,19.9);trolley.updateWorldMatrix(true,true);if(solidsEnabled)trolleyCollider.set(new THREE.Vector3(trolley.position.x-.675,0,19.5),new THREE.Vector3(trolley.position.x+.675,1.54,20.3));else trolleyCollider.makeEmpty();
   const occupied=state.activeSpot==='locker_reception22';if(occupied&&solidsEnabled)doorCollider.set(new THREE.Vector3(14.66,0,17.75),new THREE.Vector3(15.94,2.22,17.85));else doorCollider.makeEmpty();
   wedge.visible=state.wedge;
 };
 const enableSolids=(enabled:boolean)=>{solidsEnabled=enabled;staticSolids.forEach(p=>enabled?p.box.copy(p.base):p.box.makeEmpty());sync();};
 const safePose=(pose:StealthPose)=>isWalkableFootprint(pose.x,pose.z,.35)&&!shared.some(b=>!b.isEmpty()&&b.min.y<(pose.crouching?1.08:1.83)&&b.max.y>.08&&pose.x+.35>b.min.x&&pose.x-.35<b.max.x&&pose.z+.35>b.min.z&&pose.z-.35<b.max.z);
 const witnesses=(senses:PhysicalStealthSenses,noise=false):HideWitness[]=>(senses.canSearch===false?[]:senses.ghosts).filter(g=>g.visible).flatMap<HideWitness>(g=>{const d=Math.hypot(g.x-senses.player.x,g.z-senses.player.z),sight=clear(g,senses.player),facing=g.yaw===undefined||Math.sin(g.yaw)*(senses.player.x-g.x)+Math.cos(g.yaw)*(senses.player.z-g.z)>-.1;
   if(noise)return d<3.5*(sight?1:.38)?[{id:g.id,distance:d,reason:'heard' as const}]:[];
   return d<13&&sight&&facing?[{id:g.id,distance:d,reason:'seen' as const}]:[];});
 const interact=(id:EpisodeStealthAction):StealthEffect=>{
   const senses=callbacks.getSenses();if(!senses.active||!senses.enabled)return {ok:false,message:'Peralatan dapat dipakai saat episode sedang berjalan.'};
   const station=STEALTH_STATIONS.find(s=>s.id===id);
   if(station&&(Math.hypot(senses.player.x-station.x,senses.player.z-station.z)>3||!clear(senses.player,{...station,y:id==='enter_underdesk22'?.88:1.3})))return {ok:false,message:'Dekati alat dari sisi yang terbuka.'};
   if((id==='hide_left22'||id==='hide_right22')&&state.activeSpot){const spot=PHYSICAL_HIDE_SPOTS.find(p=>p.id===state.activeSpot)!;if(!safePose(id==='hide_left22'?spot.left:spot.right))return {ok:false,message:'Sisi itu sedang terhalang. Coba sisi lainnya atau tunggu penunggu lewat.'};}
   if(id==='trolley22'&&senses.player.x>19.1&&senses.player.x<23.25&&Math.abs(senses.player.z-19.9)<.8)return {ok:false,message:'Mundur ke sisi utara atau selatan garis troli sebelum mendorongnya.'};
   const result=interactEpisodeStealth(state,id,witnesses(senses,id==='hide_slit22'));sync();
   if(result.ok&&id!=='bell22'){const spot=PHYSICAL_HIDE_SPOTS.find(p=>p.id===state.activeSpot);callbacks.onCue?.(id==='trolley22'?'step':'cloth',id==='trolley22'?trolley.position:id==='wedge22'?wedge.position:spot?new THREE.Vector3(spot.x,1.3,spot.z):new THREE.Vector3(senses.player.x,1,senses.player.z));}
   return result;
 };
 const setState=(s:EpisodeStealthState)=>{state=s;bellPulse=-1;rollAt=-100;lastStatus='';lastBell='';lastDoor=Infinity;enableSolids(callbacks.getSenses().enabled);};
 const update=(dt:number,_elapsed=0)=>{
   const senses=callbacks.getSenses(),enabled=senses.active&&senses.enabled;if(solidsEnabled!==senses.enabled)enableSolids(senses.enabled);interactables.forEach(t=>t.enabled=enabled&&!state.activeSpot);group.visible=senses.enabled;
   if(!enabled||!Number.isFinite(dt)||dt<=0){wasActive=false;return;}
   const trolleyGoal=state.trolley==='cover'?20.2:22.2,nextX=THREE.MathUtils.clamp(trolleyGoal,state.trolleyX-Math.min(dt,.1)*1.3,state.trolleyX+Math.min(dt,.1)*1.3);
   if(!(Math.abs(senses.player.x-nextX)<1.04&&Math.abs(senses.player.z-19.9)<.76)){const rolling=Math.abs(state.trolleyX-nextX)>.0001;state.trolleyX=nextX;sync();if(rolling&&state.elapsed-rollAt>.65){rollAt=state.elapsed;callbacks.onCue?.('step',trolley.position);callbacks.onNoise?.(trolley.position,13);}}
   if(senses.canSearch===false)state.inspection=null;
   const event=tickHideInspection(state,dt,senses.ghosts.filter(g=>g.visible));
   if(event?.warning){callbacks.onCue?.('cloth',new THREE.Vector3(PHYSICAL_HIDE_SPOTS.find(p=>p.id===event.warning!.spotId)!.x,1.5,PHYSICAL_HIDE_SPOTS.find(p=>p.id===event.warning!.spotId)!.z));callbacks.onWarning?.('Gagang bergerak. Penunggu akan memeriksa dalam 5 detik — keluar kiri atau kanan!');}
   if(event?.searched&&state.activeSpot===event.searched.spotId){const spot=PHYSICAL_HIDE_SPOTS.find(p=>p.id===event.searched!.spotId)!,front:StealthPose={...spot.approach,y:spot.kind==='underdesk'?1:1.65,yaw:0,crouching:spot.kind==='underdesk'},exit=[spot.left,spot.right,front].find(safePose);if(exit){state.activeSpot=null;state.view='inside';sync();callbacks.onSearched(event.searched.ghostId,event.searched.spotId,{...exit});}else {state.inspection={...event.searched,age:1.5};callbacks.onWarning?.('Semua sisi sedang terhalang. Tunggu jalur terbuka; kamu belum dipindahkan.');}}
   const ringing=state.elapsed-state.bellAt<3,pulse=Math.floor((state.elapsed-state.bellAt)*2);if(ringing&&(pulse!==bellPulse||!wasActive)){bellPulse=pulse;callbacks.onCue?.('step',bell.position);callbacks.onNoise?.({x:22.4,z:14.4},24);}
   bell.material=ringing?amber:steel;const status=state.inspection?state.inspection.phase==='approach'?'Ada jejak menuju tempat berlindung':state.inspection.phase==='warning'?'GAGANG BERGERAK — KELUAR SEKARANG':'PINTU DIBUKA — PEMERIKSAAN':state.activeSpot?'Hening. Tidak ada jejak yang diketahui.':'Celah kecil berbunyi · dua sisi keluar';
   if(status!==lastStatus){lastStatus=status;hideSign.draw(['PERSEMBUNYIAN',status]);}const bellLabel=ringing?'BERBUNYI — 3 DETIK':state.elapsed-state.bellAt<18?'MENUNGGU ISI ULANG':'SIAP · 3 DETIK BUNYI';if(bellLabel!==lastBell){lastBell=bellLabel;bellSign.draw(['BEL PENGALIH',bellLabel]);}
   const opening=state.inspection?.spotId==='locker_reception22'&&state.inspection.phase==='inspect',angle=opening?-.85:state.activeSpot==='locker_reception22'?0:-1.7;
   if(angle!==lastDoor){door.rotation.y=angle;lastDoor=angle;}if(!senses.reduced&&state.inspection?.phase==='warning'&&state.activeSpot==='locker_reception22')door.rotation.y=Math.sin(state.elapsed*7)*.025;
   wasActive=true;
 };
 sync();
 return {props,colliders,interactables,setState,interact,update,getState:()=>state,getGhostHideOrder:(id:string)=>getGhostHideOrder(state,id),getHidePose:()=>physicalHidePose(state),getWedgeDoor:()=>state.wedge?'atrium_reception' as const:null,reset:()=>{bellPulse=-1;rollAt=-100;lastStatus='';lastDoor=Infinity;sync();}};
}
