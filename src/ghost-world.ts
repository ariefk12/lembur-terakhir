import {ParkingHop} from './parking-hop';
import {text} from './language';
import type {createParkingVisual} from './pocong-visual';
import type { GhostPacing } from './episode-horror';
import type { StealthState } from './controls';
import type { GhostHideOrder } from './episode-stealth-state';
import { GroundNavigator, type GroundPoint } from './ground-navigation';
import { DIFFICULTIES } from './episode';
import { createGhostBrain, tickGhostBrain, restoreGhostBrain, type GhostBrain } from './ghost-brain';
import * as THREE from 'three';
import { createGhostState, tickGhost, type GhostKind } from './ghost-encounters';
import type { AnomalyDef, OfficeContext } from './types';

export const GHOST_LOCATIONS = [
  { id: 'hantu_kuntilanak_atrium', kind: 'kuntilanak' as GhostKind, title: 'Kuntilanak Penunggu Atrium',
    description: 'Perempuan berambut panjang melayang di taman atrium. Ia mendekat saat tak diperhatikan dan tetap terlihat ketika disorot senter.',
    x: 3.3, z: 17.6, bounds: { minX: -.5, maxX: 6.2, minZ: 15.4, maxZ: 18.7 } },
  { id: 'hantu_pocong_parkir', kind: 'pocong' as GhostKind, title: 'Pocong di Parkir Karyawan',
    description: 'Sosok terikat kain kafan berdiri di jalur parkir. Ia melompat mendekat ketika kamu memalingkan wajah, lalu diam saat dilihat.',
    x: 1, z: 36.2, bounds: { minX: -3, maxX: 4, minZ: 35, maxZ: 39.4 } },
  { id: 'hantu_satpam_resepsionis', kind: 'satpam' as GhostKind, title: 'Satpam yang Tak Pernah Absen',
    description: 'Penjaga berseragam tanpa wajah mengawasi resepsionis. Kepalanya mengikuti arah pandangmu, sementara langkahnya terdengar dari meja kosong.',
    x: 18, z: 18.8, bounds: { minX: 16.8, maxX: 19.3, minZ: 16, maxZ: 20.2 } },
] as const;

type GhostLocation = typeof GHOST_LOCATIONS[number];

function makeGhost(kind: GhostKind) {
  const body = new THREE.Group();
  const limbs:THREE.Object3D[]=[];let head:THREE.Object3D|undefined;
  const cloth = new THREE.MeshStandardMaterial({ color: kind === 'satpam' ? 0x344a51 : 0xc5cdc1,
    emissive: kind === 'satpam' ? 0x102329 : 0x687c70, emissiveIntensity: .24, roughness: .97, transparent: true });
  const hair = new THREE.MeshStandardMaterial({ color: 0x080d12, roughness: 1, transparent: true });
  const skin = new THREE.MeshStandardMaterial({ color: 0xaab6a6, emissive: 0x43574d, emissiveIntensity: .22, roughness: .9, transparent: true });
  const eyes = new THREE.MeshBasicMaterial({ color: kind === 'kuntilanak' ? 0xe9c8c8 : 0xd5e5cb, transparent: true });
  const rope = new THREE.MeshStandardMaterial({ color: 0x877c61, roughness: 1, transparent: true });
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const part = new THREE.Mesh(geometry,material);part.position.set(x,y,z);body.add(part);return part;
  };
  const box = (mat: THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number) => mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  if (kind === 'kuntilanak') {
    mesh(new THREE.CylinderGeometry(.19,.45,1.32,14),cloth,0,-.21,0);
    head=mesh(new THREE.SphereGeometry(.2,14,10),skin,0,.66,.025);head.scale.set(.9,1.25,.8);
    mesh(new THREE.SphereGeometry(.25,14,10),hair,0,.72,-.035).scale.set(1,1.4,.9);
    // Uneven strands frame a narrow visible face instead of covering the whole silhouette.
    for (const side of [-1,1]) {
      const strand=box(hair,side*.195,.34,.15,.105,.91,.09);strand.rotation.z=side*.12;
      const arm=mesh(new THREE.CylinderGeometry(.065,.042,.69,7),cloth,side*.32,.03,0);arm.rotation.z=side*.2;arm.userData.animRole='arm';arm.userData.animSide=side;limbs.push(arm);
      mesh(new THREE.SphereGeometry(.057,8,6),skin,side*.39,-.32,.06).scale.set(.8,1.6,.7);
    }
    box(skin,0,.65,.245,.21,.28,.025);
    for (const x of [-.039,.039]) box(eyes,x,.69,.266,.029,.018,.012);
    box(hair,0,.57,.267,.045,.022,.01);
    for(let i=0;i<9;i++)mesh(new THREE.ConeGeometry(.065,.28,5),cloth,Math.sin(i*2.4)*.3,-.86,Math.cos(i*2.4)*.22).rotation.z=Math.PI;
  } else if (kind === 'pocong') {
    mesh(new THREE.CapsuleGeometry(.27,.99,5,12),cloth,0,-.18,0);
    head=mesh(new THREE.SphereGeometry(.26,14,12),cloth,0,.63,0);head.scale.set(1,1.25,.85);
    mesh(new THREE.SphereGeometry(.17,12,10),hair,0,.62,.245).scale.set(.85,1.25,.3);
    for(const x of [-.059,.059])box(eyes,x,.68,.303,.033,.018,.01);
    for(const y of [-.68,-.24,.93]){
      const tie=mesh(new THREE.TorusGeometry(y>.8?.13:.26,.027,5,18),rope,0,y,0);tie.rotation.x=Math.PI/2;
    }
    for(const side of [-1,1]){const knot=mesh(new THREE.ConeGeometry(.11,.32,7),cloth,side*.065,1.03,0);knot.rotation.z=side*.42;knot.userData.animRole='knot';knot.userData.animSide=side;limbs.push(knot);}
  } else {
    box(cloth,0,.1,0,.49,.73,.25);box(rope,0,-.26,0,.48,.055,.27);
    for(const side of [-1,1]){
      const leg=box(hair,side*.125,-.62,0,.17,.7,.21);leg.userData.animRole='leg';leg.userData.animSide=side;limbs.push(leg);const shoe=box(hair,side*.125,-.98,.055,.19,.11,.32);shoe.userData.animRole='shoe';shoe.userData.animSide=side;limbs.push(shoe);
      const arm=box(cloth,side*.32,.05,0,.13,.68,.16);arm.rotation.z=side*.08;arm.userData.animRole='arm';arm.userData.animSide=side;limbs.push(arm);
      mesh(new THREE.SphereGeometry(.065,8,6),skin,side*.35,-.31,0);
    }
    head=mesh(new THREE.SphereGeometry(.19,12,10),skin,0,.69,0);head.scale.set(1,1.18,.9);
    // A smooth, dark face has no eyes or mouth.
    mesh(new THREE.SphereGeometry(.17,12,10),hair,0,.7,.105).scale.set(1,1.1,.42);
    mesh(new THREE.CylinderGeometry(.23,.23,.11,14),cloth,0,.92,0);
    box(hair,0,.87,.12,.46,.035,.32);
    box(eyes,.13,.12,.144,.085,.13,.015);box(hair,.13,.14,.157,.052,.04,.005);
  }
  const joints:THREE.Object3D[]=[];
  if(kind==='kuntilanak')for(let i=0;i<14;i++){
    const side=i%2?-1:1, strand=mesh(new THREE.CylinderGeometry(.013,.006,.75+(i%4)*.12,4),hair,side*(.15+(i%3)*.03),.25,-.12+(i%4)*.07);
    strand.rotation.z=side*(.03+(i%3)*.06);joints.push(strand);
  }
  if(kind==='pocong')for(let i=0;i<7;i++){
    const fold=mesh(new THREE.TorusGeometry(.275,.009,3,16),rope,0,-.66+i*.18,0);fold.rotation.set(Math.PI/2,0,(i%2)*.1);
  }
  if(kind==='satpam'){
    box(rope,-.12,.28,.14,.12,.045,.018);box(rope,.12,.31,.14,.1,.03,.018);
    const torch=box(hair,-.38,-.28,.1,.075,.2,.075);joints.push(torch);
  }
  const pivot=(name:string,at:THREE.Vector3,parts:THREE.Object3D[])=>{
    const group=new THREE.Group();group.name=name;group.position.copy(at);body.add(group);
    for(const part of parts)group.attach(part);
    return group;
  };
  const pieces=body.children.filter(p=>p instanceof THREE.Mesh);
  let hairPivot:THREE.Group|undefined;
  if(head&&kind!=='pocong'){
    const skull=head;
    const face=pieces.filter(p=>kind==='satpam'?p.position.y>.56:p===skull||(p.position.y>.5&&p.position.z>.1));
    head=pivot('Head',skull.position,face);
    if(kind==='kuntilanak'){
      const locks=pieces.filter(p=>(p as THREE.Mesh).material===hair&&!face.includes(p));
      hairPivot=pivot('Hair',new THREE.Vector3(0,.7,0),locks);head.attach(hairPivot);
    }
  }
  if(kind==='satpam'){
    const rig:THREE.Object3D[]=[];
    for(const side of [-1,1])for(const role of ['arm','leg']){
      const parts=limbs.filter(p=>p.userData.animSide===side&&(p.userData.animRole===role||(role==='leg'&&p.userData.animRole==='shoe')));
      if(role==='arm')parts.push(...pieces.filter(p=>Math.sign(p.position.x)===side&&(p as THREE.Mesh).material===skin&&p.position.y<0),...joints.filter(p=>Math.sign(p.position.x)===side));
      const joint=pivot(role,new THREE.Vector3(side*(role==='arm'?.32:.125),role==='arm'?.39:-.27,0),parts);
      joint.userData={animRole:role,animSide:side};rig.push(joint);
    }
    limbs.splice(0,limbs.length,...rig);
  }
  return { body, joints, limbs, head, hairPivot, materials: [cloth,hair,skin,eyes,rope] };
}

interface GhostController {capture():unknown;restore(raw:unknown,colliders:readonly THREE.Box3[]):void}
const controllers=new WeakMap<THREE.Object3D,GhostController>();
const navigators=new WeakMap<object,GroundNavigator>();
export function captureGhosts(container:THREE.Object3D){return container.children.filter(c=>controllers.has(c)).map(c=>({id:c.name,state:controllers.get(c)!.capture()}));}
export function restoreGhosts(container:THREE.Object3D,raw:unknown,colliders:readonly THREE.Box3[]){
  if(!Array.isArray(raw))return;for(const item of raw){const root=container.children.find(c=>c.name===item?.id);if(root)controllers.get(root)?.restore(item.state,colliders);}
}
function addApparition(ctx:OfficeContext,location:GhostLocation):void {
  const root=new THREE.Group();root.name=location.id;root.position.set(location.x,1.08,location.z);
  root.userData.isGhostEncounter=true;root.userData.photoVisible=true;root.userData.title=location.title;
  ctx.props.anomalyContainer.add(root);const {body,joints,limbs,head,hairPivot,materials}=makeGhost(location.kind);root.add(body);
  let state=createGhostState(),brain=createGhostBrain(location.x,location.z),path:GroundPoint[]=[],pathAt=-100,pathKey='',lastHeading=0;
  const hop=new ParkingHop();
  let parking:Awaited<ReturnType<typeof createParkingVisual>>|undefined,loading=false,retryAt=0;
  let gait=0,hairLag=0,shoulderLag=0,lookYaw=0,guardNoticeAt=-100;
  const damping=(speed:number,dt:number)=>1-Math.exp(-speed*dt);
  const colliders=ctx.colliders??[];let navigator=navigators.get(colliders);if(!navigator){navigator=new GroundNavigator(colliders);navigators.set(colliders,navigator);}
  const forward=new THREE.Vector3(),target=new THREE.Vector3(),direction=new THREE.Vector3(),ray=new THREE.Ray(),hit=new THREE.Vector3();
  const publish=()=>{root.userData.ghostPhase=state.phase;root.userData.ghostMode=brain.mode;root.userData.photoVisible=root.visible&&state.opacity>.45;};
  controllers.set(root,{capture:()=>({position:{x:root.position.x,z:root.position.z},encounter:{...state},brain:structuredClone(brain)}),restore(raw:unknown){
    if(!raw||typeof raw!=='object')return;const saved=raw as {position?:{x:number;z:number};brain?:GhostBrain;encounter?:typeof state};
    const b=restoreGhostBrain(saved.brain),p=saved.position,e=saved.encounter;
    if(b&&p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-location.x,p.z-location.z)<30&&navigator!.free(p.x,p.z)){
      brain=b;hop.reset();gait=0;guardNoticeAt=-100;root.position.set(p.x,1.08,p.z);path=[];pathAt=-100;
    }
    if(e&&['present','vanishing','hidden','returning'].includes(e.phase)&&[e.age,e.phaseAge,e.stare,e.opacity,e.cueCooldown].every(Number.isFinite)&&e.opacity>=0&&e.opacity<=1){state={...e};root.visible=state.opacity>.015;for(const m of materials)m.opacity=state.opacity*.93;}
    publish();
  }});
  ctx.onUpdate(dt=>{
    if(root.userData.openingOwned){
      if(head&&location.kind==='kuntilanak'){
        const bearing=Math.atan2(ctx.camera.position.x-root.position.x,ctx.camera.position.z-root.position.z);
        const offset=Math.atan2(Math.sin(bearing-root.rotation.y),Math.cos(bearing-root.rotation.y));
        head.rotation.y=THREE.MathUtils.lerp(head.rotation.y,THREE.MathUtils.clamp(offset,-.9,.9),damping(14,dt));
        head.rotation.z=.09;
        if(hairPivot)hairPivot.rotation.y=THREE.MathUtils.lerp(hairPivot.rotation.y,-head.rotation.y*.35,damping(3.5,dt));
      }
      return;
    }
    const settings=(ctx.getEncounterSettings?.()??{active:true,reducedEffects:false,flashlightMode:'normal' as const}) as {active:boolean;reducedEffects:boolean;flashlightMode:'off'|'normal'|'uv';episode?:import('./episode').EpisodeState;hidden?:boolean;noise?:{x:number;z:number;at:number;radius:number};posture?:StealthState};if(!settings.active)return;
    target.copy(root.position);target.y=1.5;direction.subVectors(target,ctx.camera.position);const distance=direction.length();direction.normalize();ctx.camera.getWorldDirection(forward);
    if(location.kind==='pocong'&&distance<16&&!parking&&!loading&&performance.now()>=retryAt){
      loading=true;
      import('./pocong-visual').then(m=>m.createParkingVisual()).then(visual=>{
        if(!root.parent)return;
        parking=visual;visual.pose(hop.frame,state.opacity);root.add(visual.object);body.visible=false;
      }).catch(()=>{retryAt=performance.now()+15000;}).finally(()=>{loading=false;});
    }
    const watched=forward.dot(direction)>.62;
    const prevMode=brain.mode,oldX=root.position.x,oldZ=root.position.z;
    // Cast from the spirit's eyes to the actual crouched/leaning viewpoint. Low cover must occlude sight.
    const eye=root.position.clone().setY(1.78),sight=ctx.camera.position.clone().sub(eye),sightDistance=sight.length();
    let clear=sightDistance<18;ray.set(eye,sight.normalize());
    if(clear)for(const box of colliders){if(box.isEmpty()||box.max.y<.1)continue;if(ray.intersectBox(box,hit)&&hit.distanceTo(eye)>.04&&hit.distanceTo(eye)<sightDistance-.09){clear=false;break;}}
    const pace=(ctx as OfficeContext&{getGhostPacing?:(id:string,distance:number,clear:boolean)=>GhostPacing}).getGhostPacing?.(location.id,distance,clear&&!settings.hidden&&distance<(settings.posture?.crouching?8.5:14)&&!(location.kind==='kuntilanak'&&settings.episode?.named)&&(location.kind==='satpam'||!watched));
    const lit=settings.flashlightMode!=='off'&&watched&&distance<10,episode=settings.episode;
    let cue:'whisper'|'vanish'|'step'|'laugh'|'cloth'|undefined,moving=false;
    if(episode?.enabled){
      state.age+=dt;state.opacity=1;root.visible=true;
      const hideOrder=(ctx as OfficeContext&{getGhostHideOrder?:(id:string)=>GhostHideOrder|null}).getGhostHideOrder?.(location.id);
      const result=tickGhostBrain(brain,location.kind,dt,{clear,watched,lit,distance,hidden:!!settings.hidden,player:ctx.camera.position,position:root.position,noise:settings.noise,episode,posture:settings.posture,pacing:pace,hideOrder});
      cue=result.cue;
      if(result.catch)ctx.onGhostCaught?.(location.kind);
      if(result.move&&result.goal){
        const key=`${result.goal.x.toFixed(0)}:${result.goal.z.toFixed(0)}`;
        if(brain.age-pathAt>1||key!==pathKey){path=navigator!.path(root.position,result.goal);pathAt=brain.age;pathKey=key;}
        while(path.length&&Math.hypot(path[0].x-root.position.x,path[0].z-root.position.z)<.16)path.shift();
        const next=path[0];if(next){const dx=next.x-root.position.x,dz=next.z-root.position.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*result.speed*DIFFICULTIES[episode.difficulty].speed*(pace?.speedScale??1));
          const x=root.position.x+dx/d*step,z=root.position.z+dz/d*step;
          if(navigator!.clear(root.position,{x,z})){root.position.x=x;root.position.z=z;moving=true;lastHeading=Math.atan2(dx,dz);}else {path=[];pathAt=-100;}
        }
      }

    }else{
      const result=tickGhost(state,dt,{active:settings.active,clear,distance,watched,lit});cue=result.cue;
      if(result.returned)root.position.set(location.x,1.08,location.z);
      if(result.move){const step=Math.min(.1,dt)*(location.kind==='pocong'?.64:.42),x=THREE.MathUtils.clamp(root.position.x-direction.x*step,location.bounds.minX,location.bounds.maxX),z=THREE.MathUtils.clamp(root.position.z-direction.z*step,location.bounds.minZ,location.bounds.maxZ);
        if(navigator!.clear(root.position,{x,z})){root.position.set(x,1.08,z);moving=true;}}
      root.visible=state.opacity>.015;
    }
    publish();
    const kind=location.kind,guard=kind==='satpam';
    const playerBearing=Math.atan2(ctx.camera.position.x-root.position.x,ctx.camera.position.z-root.position.z);
    const investigating=brain.mode==='investigate'||brain.mode==='inspect_warning'||brain.mode==='inspect';
    const goalBearing=Math.atan2(brain.lastKnown.x-root.position.x,brain.lastKnown.z-root.position.z);
    const facing=guard?(investigating&&!moving?goalBearing:moving?lastHeading:brain.mode==='alert'?playerBearing:root.rotation.y):playerBearing;
    const angle=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
    const turn=angle(facing-root.rotation.y);
    lookYaw=THREE.MathUtils.lerp(lookYaw,Math.max(-.95,Math.min(.95,turn)),damping(14,dt));
    shoulderLag=THREE.MathUtils.lerp(shoulderLag,lookYaw,damping(5,dt));
    hairLag=THREE.MathUtils.lerp(hairLag,shoulderLag-lookYaw,damping(3.5,dt));
    root.rotation.y+=turn*damping(guard?4:3,dt);
    root.userData.isThreatActive=!!pace?.canAttack&&['stalk','hop','chase'].includes(brain.mode);
    root.userData.phaseHint=brain.mode==='inspect_warning'?'Meraih pintu persembunyian — segera keluar':brain.mode==='inspect'?'Memeriksa tempat yang diketahui':brain.mode==='alert'?'Memperhatikan suara':brain.mode==='search'?'Mencari lokasi terakhir':brain.mode==='investigate'?'Menyelidiki bunyi':brain.mode==='telegraph'?'Kain berdesir. Tatap pocong atau mundur ke balik pintu.':brain.mode==='chase'?'Mengejar':brain.mode==='recover'?'Menjauh':'Mengamati';
    const near=distance<13&&clear;
    if(episode?.enabled&&brain.mode==='telegraph'&&prevMode!=='telegraph'&&near)
      ctx.showToast(text('Kain menegang. Tatap Pocong atau berlindung di balik pintu.','The shroud pulls tight. Face the spirit or get behind a door.'));
    if(guard&&brain.mode==='investigate'&&prevMode!=='investigate'&&distance<13&&brain.age-guardNoticeAt>3){
      guardNoticeAt=brain.age;
      const message=text('Langkah Satpam terhenti. Ia menoleh ke arah suara.','The guard stops. He turns toward the sound.');
      if(ctx.showEncounterCue)ctx.showEncounterCue(message);
      else ctx.showToast(message);
    }
    if(kind==='kuntilanak'&&near&&brain.mode==='stalk'&&prevMode!=='stalk'&&brain.age-guardNoticeAt>8){
      guardNoticeAt=brain.age;
      if(!cue)cue='cloth';
      ctx.showToast(text('Terdengar gesekan rambut di lantai. Tengok ke arah Kuntilanak.','Hair brushes the floor. Turn to face the woman in white.'));
    }
    const stride=Math.hypot(root.position.x-oldX,root.position.z-oldZ);
    if(guard&&stride>0){
      const next=gait+stride/(brain.mode==='chase'?.78:.55);
      if(Math.floor(next)!==Math.floor(gait)&&distance<18)ctx.playGhostCue?.('step',root.position);
      gait=next%2;
    }
    const inspecting=brain.mode==='inspect_warning'||brain.mode==='inspect';
    const reduced=settings.reducedEffects,factor=reduced?.25:1;
    for(const m of materials)m.opacity=state.opacity*.93;
    if(kind==='pocong'){
      const landed=hop.update(Math.min(.1,dt),episode?.enabled?brain:null,moving,pace?.warningScale??1);
      const f=hop.frame;
      // The fallback and reduced-effects poses share the same contact event.
      const jumping=f>10&&f<22;
      body.position.y=jumping?Math.sin(Math.PI*(f-10)/12)*.36*factor:0;
      body.scale.y=f<=10?1-.14*f/10:jumping?1:1-.095*(30-f)/8;
      body.rotation.x=jumping?-.095*factor:0;
      for(const knot of limbs)knot.rotation.z=knot.userData.animSide*(.42+(jumping?.16:.09*(1-body.scale.y)*6));
      if(parking){
        parking.pose(reduced&&jumping?10:f,state.opacity);
        // In reduced motion the bound silhouette stays low while airborne.
      }
      if(landed&&distance<18){ctx.playGhostCue?.('land',root.position);}
    }else{
      body.rotation.y=guard?0:shoulderLag*.36;
      body.position.y=guard?-.013*Math.sin(Math.PI*gait)**2*factor:Math.sin(state.age*1.1)*.034*factor;
      body.rotation.x=guard?(brain.mode==='chase'?.09:0):brain.mode==='stalk'?.075:0;
      if(head){head.rotation.y=lookYaw;head.rotation.z=investigating?.105:0;}
      if(hairPivot){hairPivot.rotation.y=Math.max(-.55,Math.min(.55,hairLag*.9-lookYaw*.30))*factor;hairPivot.rotation.x=(brain.mode==='stalk'?.10:.025)*factor;}
      for(const part of limbs){
        const swing=Math.cos(Math.PI*gait)*part.userData.animSide*(brain.mode==='chase'?.60:.39)*factor;
        const aim=guard?(part.userData.animRole==='leg'?(moving?swing:0):inspecting?-1.05:moving?-swing*.68:investigating?-.28:0):brain.mode==='stalk'?-.22:0;
        part.rotation.x=THREE.MathUtils.lerp(part.rotation.x,aim,damping(moving?24:10,dt));
      }
      if(!guard)joints.forEach((joint,i)=>{joint.rotation.x=factor*(.03*Math.sin(state.age*1.2+i*.47)+hairLag*.09);});
    }
    if(cue){ctx.playGhostCue?.(cue,root.position);if(cue!=='step'&&!episode?.enabled)ctx.showToast(location.kind==='kuntilanak'?'Tawa Laras terdengar dari atrium. Lihat dan sorot untuk menahan pendekatannya.':location.kind==='pocong'?'Kain kafan bergesek. Pocong diam saat diperhatikan; bunyi itu mendahului lompatan.':'Satpam memeriksa sumber suara. Bilik dan baut pengalih dapat memutus pengejaran.');}
  });
}

export const GHOST_ANOMALIES: AnomalyDef[] = GHOST_LOCATIONS.map(location=>({
  id:location.id,title:location.title,description:location.description,category:'horror',apply:ctx=>addApparition(ctx,location),
}));
