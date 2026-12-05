export { BusChapterUI } from './bus-chapter-ui';
import * as THREE from 'three';
import { flashlightRig, getFlashlightCookie } from './flashlight-rig';
import { GroundNavigator, type GroundPoint } from './ground-navigation';
import { BUS_BOUNDS,BUS_SPAWN,BUS_STATIONS,busVariant,busLocation,tickBus,busCatch,type BusState,type BusAction,type BusSenses,type BusTickEffect } from './bus-chapter';
import type { Interactable,GraphicsQuality } from './types';
export function buildBusWorld(camera:THREE.PerspectiveCamera,callbacks:{onAction(id:BusAction):void;onSpiritCue?(cue:string,position:{x:number;y:number;z:number}):void}){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x090f16);scene.fog=new THREE.FogExp2(0x101b20,.027);
 scene.add(new THREE.HemisphereLight(0xb1cbd3,0x22362a,1.4));const moon=new THREE.DirectionalLight(0x9bbbd4,.9);moon.position.set(-5,8,-4);scene.add(moon);
 const flashlight=new THREE.SpotLight(0xe8f2d7,48,21,.42,.48,1.15),flashlightTarget=new THREE.Object3D(),flashlightDirection=new THREE.Vector3(),rigAim=new THREE.Vector3();flashlight.name='bus_flashlight';flashlight.castShadow=false;flashlight.shadow.mapSize.set(512,512);scene.add(flashlight,flashlightTarget);flashlight.target=flashlightTarget;
 const colliders:THREE.Box3[]=[],interactables:Interactable[]=[],geometry=new THREE.BoxGeometry(1,1,1),mats=new Map<number,THREE.MeshStandardMaterial>(),props:Record<string,THREE.Object3D>={};
 const mat=(c:number)=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.78}));return mats.get(c)!;};
 const box=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false,parent:THREE.Object3D=scene)=>{const m=new THREE.Mesh(geometry,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=true;parent.add(m);if(solid)colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,h,z+d/2)));return m;};
 const signs:Array<{group:THREE.Group;draw(lines:string[]):void}>=[];
 const sign=(lines:string[],x:number,y:number,z:number,w=2,h=.8,yaw=0)=>{const canvas=document.createElement('canvas');canvas.width=768;canvas.height=320;const ctx=canvas.getContext('2d')!,tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const material=new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide}),group=new THREE.Group();group.position.set(x,y,z);group.rotation.y=yaw;scene.add(group);group.add(new THREE.Mesh(new THREE.PlaneGeometry(w,h),material));const draw=(text:string[])=>{ctx.fillStyle='#11292a';ctx.fillRect(0,0,768,320);ctx.strokeStyle='#c6b989';ctx.lineWidth=5;ctx.strokeRect(7,7,754,306);text.forEach((line,i)=>{ctx.fillStyle=i?'#bfd3c3':'#f2db9c';ctx.font=`${i?'':'bold '}${text.length>3?30:39}px monospace`;ctx.textAlign='center';ctx.fillText(line,384,58+i*(220/Math.max(2,text.length)),736)});tex.needsUpdate=true;};draw(lines);const value={group,draw};signs.push(value);return value;};
 box(0x33463d,0,-.12,0,18.4,.24,18.4);for(const x of [-9.2,9.2])box(0x32413f,x,1.6,0,.22,3.2,18.4,true);for(const z of [-9.2,9.2])box(0x273f3a,0,1.6,z,18.4,3.2,.22,true);
 // Three connected locations all lie in the existing office footprint. Physical bus doors connect them.
 box(0x32515b,0,.01,-.5,4.6,.04,16.4);box(0x526a6a,0,3.25,-.5,4.6,.2,16.4);
 for(const x of [-2.3,2.3]){
  const low=x<0?-.7:1.0,high=x<0?1.3:3.1;
  box(0x496a6b,x,1.6,(-9.2+low)/2,.18,3.2,low+9.2,true);box(0x496a6b,x,1.6,(high+9.2)/2,.18,3.2,9.2-high,true);
  for(let z=-7.5;z<7;z+=2.4){if(z>low-.8&&z<high+.8)continue;box(0x182d38,x,2.12,z,.20,.85,1.7);box(0x819492,x,2.58,z,.22,.055,1.76);}
 }
 box(0x44666a,0,1.6,-8.7,4.6,3.2,.2,true);box(0x324e55,0,1.6,7.7,4.6,3.2,.2,true);
 for(let i=0;i<6;i++){const z=-5.6+i*2.15;for(const side of [-1,1]){if(side===1&&z>.1&&z<3.6)continue;box(0x3d5b67,side*1.47,.48,z,.84,.9,.76,true);box(0x325366,side*1.47,1.04,z+.33,.84,1.1,.14);box(0x9a986a,side*1.47,1.67,z+.3,.17,.13,.08);}}
 for(const x of [-.65,.65]){box(0xb1b4a1,x,2.9,-.4,.055,.055,14.5);for(const z of [-6,-2,2,6])box(0x98a58a,x,1.65,z,.045,2.5,.045);}
 box(0x263f45,0,.7,-8.04,3.3,1.4,.9,true);box(0x142229,-1.55,.54,6.13,.85,1.08,.65,true);
 sign(['BUS TERAKHIR','MANIFEST DI BANGKU BELAKANG','WARUNG →  |  ← DEPO'],0,2.7,7.54,3.6,1.0,Math.PI);
 const manifestSign=sign(['MANIFEST TRAYEK','Satu nama belum pulang'], -1.5,1.8,6.05,1.4,.62,Math.PI/2);
 const dashboard=sign(['PAPAN TUJUAN','A 1 · B 1 · C 1','Cocokkan karcis dengan peta depo'],0,2.15,-8.5,3.8,1.0);
 // A persistent depot gate is a real collider, not an instant transport trigger.
 const gate=box(0x6f7d72,-2.3,1.38,.3,.14,2.76,1.95),gateCollider=new THREE.Box3(new THREE.Vector3(-2.4,0,-.7),new THREE.Vector3(-2.2,2.8,1.3));colliders.push(gateCollider);props.bus_depot_gate=gate;
 sign(['DEPO','AKSES DENGAN KARCIS'], -2.12,2.9,.3,1.8,.55,Math.PI/2);sign(['WARUNG PERSINGGAHAN','KARCIS & PENUMPANG'],2.1,2.9,2.0,2.0,.55,Math.PI/2);
 // Warung: a lit counter, benches and a waiting passenger.
 box(0x96794f,6.3,2.8,5.8,5.3,.18,5.5);for(const x of [3.8,8.8])for(const z of [3.2,8.4])box(0x7c6a4c,x,1.4,z,.12,2.8,.12,true);
 box(0x8a714c,7.5,.5,5.6,2.5,1,1.0,true);box(0xc4b18d,7.5,1.04,5.6,2.6,.08,1.1);for(let i=0;i<4;i++)box([0xa58d56,0x7c9d89,0xa9654d,0xc6c5a5][i],7+i*.4,1.2,5.6,.17,.3,.17);
 box(0x806c4d,4.7,.44,7.8,2,.88,.55,true);box(0x8f7953,4.7,.94,8.0,2,.65,.1);sign(['WARUNG BU SRI','Lampu pos memberi ruang aman','Karcis tersedia di meja'],6.4,2.25,8.9,5,1.0,Math.PI);
 const receiptSign=sign(['KARCIS PERSINGGAHAN','Urutan warna dicetak di sini'],7.4,1.8,5.85,2.3,.7);
 const depotSign=sign(['PAPAN NOMOR TRAYEK','Belum ada aliran listrik'], -8.95,2.0,-3.4,3,.9,Math.PI/2);
 // Depot: maintenance levers, starter tester and report phone are physically separate.
 box(0x536356,-5.7,2.9,0,6.6,.18,17);for(const z of [-8.3,8.3])box(0x47574d,-5.7,1.5,z,6.6,3,.12);
 for(const x of [-7.5,-5.7,-3.9])box(0x4c6157,x,.65,5.3,1.15,1.3,.65,true);
 const levers:THREE.Group[]=[];for(const x of [-7.5,-5.7,-3.9]){const root=new THREE.Group();root.position.set(x,1.25,4.93);scene.add(root);const lever=box(0xd0b76b,0,.2,0,.06,.45,.06,false,root);box(0x253c34,0,.43,0,.18,.09,.12,false,root);levers.push(root);}
 sign(['PROSEDUR STARTER','REM AKTIF  ·  AKI MENGISI','KONTAK MATI SAAT UJI'], -5.7,2.2,5.65,5.6,1.0);
 box(0x456154,-5.7,.6,2.9,1.5,1.2,.65,true);const starter=sign(['UJI RANGKAIAN','REM OFF · AKI OFF · KONTAK OFF'], -5.7,1.8,3.0,3.7,.8);
 box(0x786d52,-7,.5,-7.7,2,1,.75,true);box(0x263e35,-6.8,1.18,-7.65,.65,.35,.35);
 sign(['POS PENGAWAS DEPO','TELEPON LAPORAN MANIFEST'], -6.8,2.15,-8.8,4.1,.85);
 // Bus destination selectors with visible rotating pointers.
 const pointers:THREE.Group[]=[];for(const x of [-.72,0,.72]){const root=new THREE.Group();root.position.set(x,1.18,-7.53);scene.add(root);const dial=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.07,12),mat(0xbfb985));dial.rotation.x=Math.PI/2;root.add(dial);box(0x203c36,0,.09,.055,.04,.13,.025,false,root);pointers.push(root);}
 const guardian=new THREE.Group();guardian.name='bus_kondektur';scene.add(guardian);props.bus_kondektur=guardian;
 box(0x203b47,0,1.05,0,.5,.85,.27,false,guardian);box(0x7e968d,0,1.68,0,.26,.32,.23,false,guardian);box(0x121f27,0,1.72,.135,.23,.22,.04,false,guardian);box(0xb4a568,0,1.9,0,.43,.11,.35,false,guardian);
 for(const side of [-1,1]){box(0x182830,side*.13,.42,0,.17,.8,.2,false,guardian);box(0xb4a568,side*.085,1.72,.16,.025,.03,.02,false,guardian);}
 const arm=new THREE.Group();arm.position.set(-.32,1.35,0);guardian.add(arm);box(0x304b53,0,-.2,0,.13,.55,.14,false,arm);box(0xc2b981,0,-.45,.09,.12,.15,.12,false,arm);
 sign(['KONDEKTUR','Saat perforator diangkat:','TUNJUKKAN KARCIS [T]'],.05,2.8,-4.1,2.8,.75);
 const badge=sign(['PEMERIKSAAN KARCIS','Siapkan karcis dari warung'],0,2.25,0,2.0,.55);badge.group.removeFromParent();guardian.add(badge.group);
 const passenger=new THREE.Group();passenger.name='bus_rini';scene.add(passenger);props.bus_rini=passenger;box(0x937b75,0,1.1,0,.45,.7,.24,false,passenger);box(0xc6a582,0,1.67,0,.28,.32,.25,false,passenger);box(0x3e4740,0,1.87,0,.32,.1,.28,false,passenger);const legs:THREE.Mesh[]=[];for(const side of [-1,1])legs.push(box(0x43594b,side*.13,.45,0,.15,.9,.18,false,passenger));
 const tag=sign(['IBU RINI','E: ajak ke bus'],0,2.2,0,1.5,.45);tag.group.removeFromParent();passenger.add(tag.group);
 const lighting:THREE.PointLight[]=[];for(const [x,z,color,power] of [[0,-4,0xa3c7d0,22],[0,4,0xb4c7aa,18],[6.5,5.5,0xffd39b,25],[-6,1,0xb9d4a0,20]]){const lamp=new THREE.PointLight(color,power,15,1.4);lamp.position.set(x,2.6,z);scene.add(lamp);lighting.push(lamp);}
 for(const station of BUS_STATIONS){const target:Interactable={id:'bus_'+station.id,label:station.label,hint:'Bus Terakhir · E / Interaksi',position:new THREE.Vector3(station.x,1.25,station.z),radius:station.radius,onInteract:()=>callbacks.onAction(station.id)};interactables.push(target);
  if(!['manifest','receipt','rescue','route_map','depot_entry','depart'].includes(station.id))sign([station.label.replace(/^.* · /,''),'E / INTERAKSI'],station.x,1.85,station.z+.15,station.id.startsWith('dial')?.67:1.8,.45,Math.PI);
 }
 const nav=new GroundNavigator(colliders,.3);let state:BusState|null=null,lastBadge='',lastKey='',ghostPath:GroundPoint[]=[],humanPath:GroundPoint[]=[],ghostPlan=-100,humanPlan=-100;
 const setState=(s:BusState)=>{state=s;lastKey='';ghostPath=[];humanPath=[];sync();};
 const sync=()=>{if(!state)return;const v=busVariant(state.seed),key=JSON.stringify([state.manifest,state.receipt,state.depotDoorOpen,state.switches,state.powered,state.map,state.dials,state.verified,state.guardian.mode]);
  if(key!==lastKey){lastKey=key;manifestSign.draw(['MANIFEST '+v.route,'Satu kursi belum ditandai pulang']);receiptSign.draw(['KARCIS '+v.route,state.receipt?v.receipt:'Baca manifest sebelum mengambil']);depotSign.draw(['NOMOR TRAYEK',state.powered?v.map:'BELUM ADA DAYA']);starter.draw(['UJI RANGKAIAN',`REM ${state.switches[0]?'ON':'OFF'} · AKI ${state.switches[1]?'ON':'OFF'} · KONTAK ${state.switches[2]?'ON':'OFF'}`,state.powered?'STARTER AMAN':'Lihat prosedur pada dinding']);dashboard.draw(['PAPAN TUJUAN',`A ${state.dials[0]} · B ${state.dials[1]} · C ${state.dials[2]}`,state.verified?'TRAYEK PAGI SIAP':'Cocokkan warna karcis dengan nomor depo']);levers.forEach((l,i)=>l.rotation.x=state!.switches[i]?-.65:.65);pointers.forEach((p,i)=>p.rotation.z=-(state!.dials[i]-1)*Math.PI*2/3);}
  gate.position.z=state.depotDoorOpen?2.5:.3;if(state.depotDoorOpen)gateCollider.makeEmpty();else gateCollider.set(new THREE.Vector3(-2.4,0,-.7),new THREE.Vector3(-2.2,2.8,1.3));
  lighting[3].intensity=state.powered?20:3;guardian.position.set(state.guardian.x,0,state.guardian.z);passenger.position.set(state.passengerPosition.x,state.passenger==='aboard'?-.25:0,state.passengerPosition.z);
  interactables.find(t=>t.id==='bus_rescue')!.position.set(state.passengerPosition.x,1.25,state.passengerPosition.z);
 };
 const follow=(position:{x:number;z:number},path:GroundPoint[],speed:number,dt:number,body?:THREE.Object3D)=>{while(path.length&&Math.hypot(path[0].x-position.x,path[0].z-position.z)<.13)path.shift();const point=path[0];if(!point)return;const dx=point.x-position.x,dz=point.z-position.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*speed),next={x:position.x+dx/d*step,z:position.z+dz/d*step};if(nav.clear(position,next)){position.x=next.x;position.z=next.z;if(body)body.rotation.y=Math.atan2(dx,dz);}else path.length=0;};
 const update=(dt:number,elapsed:number,senses:BusSenses):BusTickEffect=>{flashlight.visible=senses.flashlight!==false;camera.getWorldDirection(flashlightDirection);flashlightRig.aim(camera,flashlight.position,rigAim);flashlightTarget.position.copy(flashlight.position).addScaledVector(rigAim,12);flashlight.intensity=48*flashlightRig.intensityScale;if(!state)return {};const event=tickBus(state,dt,senses);sync();if(!senses.active||state.finished)return event;const step=Math.min(.1,Math.max(0,dt)),g=state.guardian;
  if(event.cue)callbacks.onSpiritCue?.(event.cue,{x:g.x,y:1.5,z:g.z});
  if(state.passenger==='walking'){
   const goal={x:0,z:4.4};if(state.elapsed-humanPlan>1.2||!humanPath.length){humanPath=nav.path(state.passengerPosition,goal);humanPlan=state.elapsed;}
   follow(state.passengerPosition,humanPath,1.35,step,passenger);legs.forEach((l,i)=>l.rotation.x=Math.sin(state!.elapsed*7+i*Math.PI)*.28);
   if(Math.hypot(state.passengerPosition.x-goal.x,state.passengerPosition.z-goal.z)<.2){state.passenger='aboard';legs.forEach(l=>l.rotation.x=0);}
  }
  if(g.mode==='chase'||g.mode==='return'){
   const home=g.mode==='return',safe=senses.player.x>5.3&&senses.player.z>4.1,goal=home?{x:0,z:-4.3}:senses.player;
   const distance=Math.hypot(g.x-senses.player.x,g.z-senses.player.z),hold=!home&&((!g.taught||state.difficulty==='explore')&&distance<2||safe&&distance<2.7);
   if(!hold){if(state.elapsed-ghostPlan>.9||!ghostPath.length){ghostPath=nav.path(g,goal);ghostPlan=state.elapsed;}follow(g,ghostPath,home?1.3:state.difficulty==='hard'?2.2:1.65,step,guardian);}
   if(!home&&!safe&&distance<1.1&&nav.clear(g,senses.player)){const caught=busCatch(state);if(caught.caught){ghostPath=[];return caught;}}
  }
  arm.rotation.z=g.mode==='warning'?-1.0:g.mode==='chase'?-.6:.1;
  badge.group.visible=g.mode==='warning'||g.mode==='chase';const badgeKey=g.mode+':'+Math.ceil(g.warningLeft);if(badgeKey!==lastBadge){lastBadge=badgeKey;badge.draw(g.mode==='warning'?['PERFORATOR DIANGKAT',`TUNJUKKAN KARCIS [T] · ${Math.ceil(g.warningLeft)} dtk`]:['PEMERIKSAAN BERLANJUT','KARCIS [T] / berlindung di warung']);}guardian.rotation.y=Math.atan2(camera.position.x-g.x,camera.position.z-g.z);
  if(!senses.reduced)guardian.position.y=Math.sin(state.elapsed*2)*.015;sync();return event;
 };
 return {scene,props,bounds:BUS_BOUNDS,colliders,interactables,spawn:new THREE.Vector3(BUS_SPAWN.x,1.65,BUS_SPAWN.z),spawnRotationY:BUS_SPAWN.yaw,setState,update,reset:()=>{state=null;ghostPath=[];humanPath=[];lastKey='';},setQuality:(q:GraphicsQuality)=>{flashlight.castShadow=q==='high';flashlight.map=q==='high'?getFlashlightCookie():null;},getCurrentLocation:()=>busLocation({x:camera.position.x,z:camera.position.z}),isFree:(p:{x:number;z:number})=>nav.free(p.x,p.z,.38)};
}
