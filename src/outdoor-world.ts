import {getRoomAt} from './rooms';
import * as THREE from 'three';
import {OUTDOOR_STATIONS,outdoorSignal,type OutdoorState,type OutdoorAction} from './outdoor-chapter';
import {GroundNavigator,type GroundPoint} from './ground-navigation';
import type {GraphicsQuality,Interactable,WorldCallbacks} from './types';
export function buildOutdoorWorld(root:THREE.Group,callbacks:WorldCallbacks,lights:Record<string,THREE.Light>,shared:THREE.Box3[]){
 const group=new THREE.Group();group.name='outdoor_chapter';root.add(group);const props:Record<string,THREE.Object3D>={outdoor_chapter:group},colliders:THREE.Box3[]=[],interactables:Interactable[]=[];
 const gray=new THREE.MeshStandardMaterial({color:0x53606a,roughness:.9}),dark=new THREE.MeshStandardMaterial({color:0x1b2d35}),rust=new THREE.MeshStandardMaterial({color:0x7e6450}),cream=new THREE.MeshStandardMaterial({color:0xc7c9a8}),yellow=new THREE.MeshBasicMaterial({color:0xe9c178}),green=new THREE.MeshBasicMaterial({color:0x91dcbb});
 const batches=new Map<THREE.Material,THREE.Matrix4[]>(),cube=new THREE.BoxGeometry(1,1,1);
 const box=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,solid=false)=>{if(!batches.has(m))batches.set(m,[]);batches.get(m)!.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion(),new THREE.Vector3(w,h,d)));if(solid)colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,h,z+d/2)));};
 const sign=(text:string[],x:number,y:number,z:number,w=3,h=.9,yaw=0)=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!,tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,toneMapped:false}),p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);p.position.set(x,y,z);p.rotation.y=yaw;group.add(p);const draw=(lines:string[])=>{ctx.fillStyle='#162b30';ctx.fillRect(0,0,768,384);ctx.strokeStyle='#d3c489';ctx.lineWidth=8;ctx.strokeRect(12,12,744,360);ctx.textAlign='center';lines.forEach((line,i)=>{ctx.fillStyle=i?'#bad2ca':'#f4da9c';ctx.font=`${i?'':'bold '}40px monospace`;ctx.fillText(line,384,80+i*78,710)});tex.needsUpdate=true;};draw(text);return {draw,mesh:p};};
 box(gray,52,-.12,53.5,28,.24,27);for(const x of [38,66])box(dark,x,1.6,53.5,.25,3.2,27,true);box(dark,52,1.6,40,28,3.2,.25,true);box(dark,52,1.6,67,28,3.2,.25,true);
 for(const z of [51,56]){box(gray,44.4,1.6,z,12.8,3.2,.2,true);box(gray,59.6,1.6,z,12.8,3.2,.2,true);box(gray,52,3,z,2.4,.4,.2);}
 for(const [x,z,w,d] of [[49,44,3,2],[55,47,3,2],[59,42.8,2,3],[46,48.5,2,1.2],[54.7,60.5,2.4,1.3]] as const){box(rust,x,.65,z,w,1.3,d,true);box(yellow,x,.01,z-1,w,.03,.1);}
 box(cream,40.4,.55,47.8,2,1.1,.8,true);box(yellow,40.4,1.15,47.6,.6,.04,.4);box(rust,62.5,.4,46.3,1,.8,.7,true);box(yellow,62.5,.85,46.3,.3,.1,.3);
 box(dark,48,.8,54,.7,1.6,.4,true);box(green,48,1.25,53.77,.5,.35,.02);
 // Low roof, seat and solid shelter back provide visible physical cover.
 box(dark,41.5,2.7,61,5,.15,5);box(gray,39.1,1.2,61,.18,2.4,5,true);box(gray,41.5,.45,62,4,.9,.6,true);box(gray,43.9,1.2,61,.18,2.4,4.7,true);box(gray,41.5,1.2,63.3,4.7,2.4,.18,true);box(green,41.5,.018,60.8,3.8,.035,3.6);
 for(const x of [39.3,43.7])for(const z of [58.7,63.3])box(cream,x,1.3,z,.12,2.6,.12,true);
 // An optional lower route passes under overhead pipework; a standing route stays open around the crates.
 box(rust,56.5,1.36,43.3,.42,.28,4.4);
 colliders.push(new THREE.Box3(new THREE.Vector3(56.29,1.22,41.1),new THREE.Vector3(56.71,1.5,45.5)));
 for(const z of [41.1,45.5])box(rust,56.5,.68,z,.22,1.36,.22,true);
 box(yellow,56.5,.012,43.3,1.1,.025,1.8);
 sign(['JALUR TEKNISI','CTRL / MERUNDUK','JALUR BIASA: LEWAT SELATAN'],56.5,2,43.3,2.8,1.05,Math.PI/2);
 sign(['BILIK LAMPU AMAN','BERHENTI UNTUK MENGHINDAR'],41.5,2.35,63.15,3.5,.65);
 // A compact night shuttle; the boarding door faces the playable stop.
 box(cream,61,1.4,65.7,6,2.6,1.6,true);for(let i=0;i<5;i++)box(dark,58.7+i,1.8,64.87,.7,.7,.03);box(green,62,1.1,64.86,.8,1.7,.03);box(yellow,62,.06,64.5,1.1,.12,.6);for(const x of [59,63])box(dark,x,.3,65.6,.6,.6,1.7);
 for(let i=0;i<9;i++){const x=37+i*3.5,h=5+(i*7)%13;box(dark,x,h/2,70,2.4,h,2);for(let y=2;y<h;y+=2)box(i%2?yellow:green,x,y,68.98,.6,.7,.02);}
 sign(['GANG SERVIS','SURAT JALAN → GERBANG → HALTE'],51,2.8,40.18,9,1.2);sign(['JALAN PULANG','BUKA PANEL GERBANG'],52,2.7,50.8,5,.7);sign(['HALTE JAM NOL','HIJAU: JALAN','MERAH: BERHENTI + SENTER MATI'],41.5,2,58.6,4,1.3);
 const signalMat=new THREE.MeshBasicMaterial({color:0x87d6aa}),lamp=new THREE.Mesh(new THREE.SphereGeometry(.24,12,8),signalMat);lamp.position.set(51.7,2.7,57.3);group.add(lamp);const signalSign=sign(['LAMPU HIJAU','JALUR BOLEH DILINTASI'],52,2.9,56.6,3,.75);
 for(const station of OUTDOOR_STATIONS){sign([station.label,'E / INTERAKSI'],station.x,1.9,station.z+.15,2.6,.65,Math.PI);interactables.push({id:'outdoor_'+station.id,label:station.label,hint:'Jalan Pulang · E / Interaksi',position:new THREE.Vector3(station.x,1.3,station.z),radius:2,onInteract:()=>callbacks.onOutdoorAction?.(station.id),enabled:false});}
 const ghost=new THREE.Group();ghost.name='penunggu_halte';ghost.userData.isGhostEncounter=true;ghost.userData.title='Petugas Halte Jam Nol';ghost.userData.photoVisible=true;props.outdoor_guardian=ghost;group.add(ghost);
 const coat=new THREE.MeshStandardMaterial({color:0x596e65,emissive:0x22382c,emissiveIntensity:.3}),face=new THREE.MeshStandardMaterial({color:0x879486,roughness:1}),voidMat=new THREE.MeshBasicMaterial({color:0x0b1414});
 const torso=new THREE.Mesh(new THREE.ConeGeometry(.36,1.5,10),coat);torso.position.y=.9;ghost.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.21,12,9),face);head.position.y=1.85;ghost.add(head);const visor=new THREE.Mesh(new THREE.BoxGeometry(.34,.1,.06),voidMat);visor.position.set(0,1.88,.19);ghost.add(visor);const hat=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.1,12),coat);hat.position.y=2.1;ghost.add(hat);const arm=new THREE.Mesh(new THREE.BoxGeometry(.12,.8,.15),coat);arm.position.set(-.35,1.2,0);ghost.add(arm);
 for(const [name,x,z] of [['alley',44,44],['gate',52,53],['stop',48,61]] as const){const l=new THREE.PointLight(name==='stop'?0xadc0d9:0xd4c9ab,22,22,1.5);l.position.set(x,3.5,z);root.parent!.add(l);lights['outside_'+name]=l;}
 for(const [m,items] of batches){const mesh=new THREE.InstancedMesh(cube,m,items.length);items.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();group.add(mesh);}
 const nav=new GroundNavigator(shared);let state:OutdoorState|undefined,path:GroundPoint[]=[],replan=0,lastLamp='';
 const sightRay=new THREE.Ray(),sightHit=new THREE.Vector3();
 const visibleTo=(from:{x:number;z:number},to:{x:number;z:number},eyeHeight=1.65)=>{
   const origin=new THREE.Vector3(from.x,1.86,from.z),target=new THREE.Vector3(to.x,eyeHeight,to.z),d=origin.distanceTo(target);
   if(d>.01)sightRay.set(origin,target.sub(origin).normalize());else return true;
   return !shared.some(b=>!b.isEmpty()&&b.max.y>.08&&sightRay.intersectBox(b,sightHit)
     &&sightHit.distanceTo(origin)>.04&&sightHit.distanceTo(origin)<d-.08);
 };
 const setState=(s:OutdoorState)=>{state=s;if(s.active&&s.started&&!nav.free(s.guardian.x,s.guardian.z)){s.guardian={x:58,z:61};s.warning=0;s.mode='watch';}interactables.forEach(t=>t.enabled=s.active&&s.started&&!s.finished);ghost.visible=s.active&&s.started&&!s.finished;ghost.userData.photoVisible=ghost.visible;};
 const update=(dt:number,elapsed:number)=>{
   if(!state)return;ghost.visible=state.active&&state.started&&!state.finished;ghost.userData.photoVisible=ghost.visible;if(!ghost.visible)return;
   ghost.position.set(state.guardian.x,0,state.guardian.z);
   const senses=callbacks.getOutdoorSenses?.() as ReturnType<NonNullable<WorldCallbacks['getOutdoorSenses']>>&{eyeHeight?:number;noise?:number;crouching?:boolean}|undefined;
   if(!senses?.active||!Number.isFinite(dt)||dt<=0)return;
   const playerRoom=getRoomAt(senses.player.x,senses.player.z);
   if(!['service_alley','street_gate','night_stop'].includes(playerRoom)){state.warning=0;state.mode='watch';return;}
   const step=Math.min(.1,dt);state.elapsed+=step;
   const signal=outdoorSignal(state),label=signal.green?'HIJAU':'MERAH';
   if(label!==lastLamp){lastLamp=label;signalMat.color.setHex(signal.green?0x87d6aa:0xe58d7e);signalSign.draw(['LAMPU '+label,signal.green?'BOLEH BERJALAN':'BERHENTI + SENTER MATI']);}
   const p=senses.player,distance=Math.hypot(p.x-state.guardian.x,p.z-state.guardian.z);
   const cover=p.x>39.4&&p.x<43.6&&p.z>58.95&&p.z<62.8;
   const clear=visibleTo(state.guardian,p,senses.eyeHeight??(senses.crouching?1:1.65));
   const noise=senses.noise??(senses.moving?.5:0),hearingRadius=noise*15*(clear?1:.38);
   const heard=senses.moving&&distance<hearingRadius;
   const seen=clear&&distance<15&&(senses.moving||senses.flashlight);
   const disturbed=!signal.green&&!cover&&(seen||heard)&&state.elapsed-state.caughtAt>12;
   const previous=state.mode;
   if(disturbed){state.warning=Math.min(3,state.warning+step);state.mode=state.warning<2?'warn':'chase';}
   else {state.warning=0;state.mode='return';}
   if(state.mode==='warn'&&previous!=='warn')callbacks.onOutdoorWarning?.();
   const goal=state.mode==='chase'?p:{x:58,z:61};
   replan-=step;if(replan<=0||previous!==state.mode){path=nav.path(state.guardian,goal);replan=.6;}
   while(path.length&&Math.hypot(path[0].x-state.guardian.x,path[0].z-state.guardian.z)<.15)path.shift();
   const next=state.mode==='warn'?undefined:path[0];
   if(next){const dx=next.x-state.guardian.x,dz=next.z-state.guardian.z,d=Math.hypot(dx,dz),move=Math.min(d,step*(state.mode==='chase'?2.6:.9));
     const point={x:state.guardian.x+dx/d*move,z:state.guardian.z+dz/d*move};
     if(nav.clear(state.guardian,point)){state.guardian=point;ghost.rotation.y=Math.atan2(dx,dz);}else {path=[];replan=0;}
   }
   ghost.position.set(state.guardian.x,0,state.guardian.z);
   arm.rotation.z=senses.reduced?state.mode==='warn'?-.6:0:state.mode==='warn'?-.8:state.mode==='chase'?-1.3:Math.sin(elapsed*2)*.1;
   torso.rotation.z=senses.reduced?0:Math.sin(elapsed*1.3)*.018;
   ghost.userData.ghostMode=state.mode;ghost.userData.phaseHint=state.mode==='warn'?'Mengangkat tangan sebagai peringatan':state.mode==='chase'?'Mengejar cahaya dan langkah':'Menunggu lampu';
   if(state.mode==='chase'&&state.warning>=2&&!cover&&Math.hypot(p.x-state.guardian.x,p.z-state.guardian.z)<1.3&&visibleTo(state.guardian,p,senses.eyeHeight??1.65)){
     state.caughtAt=state.elapsed;state.warning=0;state.mode='return';path=[];replan=0;callbacks.onOutdoorCaught?.();
   }
 };

 return {props,colliders,interactables,setState,update,reset:()=>{path=[];replan=0;lastLamp='';},setQuality:(_q:GraphicsQuality)=>{}};
}
