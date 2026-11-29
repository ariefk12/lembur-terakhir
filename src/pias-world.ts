import * as THREE from 'three';
import {piasAreas,piasStations,piasAvailable,type PiasCommand,type PiasStation} from './pias-case';
import type {HotelState} from './hotel-case';
import type {DockTools} from './dock-world';
import type {Interactable} from './types';

export function buildPias({scene,box,plaque,colliders,interactables,action}:Omit<DockTools,'action'|'label'>&{action:(a:PiasCommand)=>void}){
  const root=new THREE.Group();scene.add(root);
  const wood=0x79654d,metal=0x415756,ink=0x273234,paper=0xe3d3a9,brass=0xae8653;
  const block=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false)=>box(c,x,y,z,w,h,d,solid,root);
  const label=(lines:string[],x:number,y:number,z:number,w:number,h:number,yaw=0)=>plaque(lines,x,y,z,w,h,yaw);
  for(const [id,a] of Object.entries(piasAreas)){
    const w=a.maxX-a.minX,d=a.maxZ-a.minZ,x=(a.minX+a.maxX)/2,z=(a.minZ+a.maxZ)/2;
    block(id==='house'?0x747368:wood,x,-.118,z,w,.22,d);
    if(id!=='house')for(let n=.48;n<d;n+=.5)block(0x584d40,x,-.001,a.minZ+n,w,.009,.02);
  }
  const rail=(x:number,z:number,w:number,d:number)=>{
    block(metal,x,.78,z,w,.075,d);
    for(const side of [-1,1])block(metal,x+side*(w-.08)/2,.35,z+side*(d-.08)/2,.1,.9,.1);
  };
  rail(361.67,620.65,.09,3.77);rail(362.63,622.6,1.97,.09);
  rail(348.08,609.36,.08,6.66);rail(350.34,607.58,.08,7.13);rail(348.5,604.08,3.7,.08);
  function door(x:number,z:number,depth:number){
    const m=block(0x6a6350,x,1.07,z,.14,2.14,depth);const bounds=new THREE.Box3().setFromObject(m),bar=bounds.clone();colliders.push(bar);
    return (open:boolean)=>{m.visible=!open;if(open)bar.makeEmpty();else bar.copy(bounds);};
  }
  const entry=door(363.72,621.65,1.7),exit=door(346.7,618.07,1.85);
  block(metal,363.72,.66,619,.1,1.32,3.55,true);
  const wall=(x:number,z:number,w:number,d:number,height=2.7)=>block(0x52645e,x,height/2,z,w,height,d,true);
  wall(339.54,611,.12,18);wall(343.1,602.04,7.15,.12);wall(342.45,619.95,2.16,.12);wall(346.13,619.95,1.18,.12);
  wall(346.67,603.02,.12,2.04);wall(346.67,611.54,.12,11.08);wall(346.67,619.52,.12,.87);
  // A central aisle leads past two partitioned bays and around the drying screen.
  wall(340.68,607.5,2.26,.10,2.2);wall(340.68,613.6,2.26,.10,2.2);
  block(0x405552,343.1,3.06,611,7.45,.18,18.35);
  for(const z of [603.4,609.4,615.7]){
    block(0xdbcfaf,343.45,2.91,z,1.28,.072,.29).material=new THREE.MeshBasicMaterial({color:0xffe4af});
    block(0x77928c,339.64,1.68,z, .06,.69,1.36);
  }
  label(['RUMAH PIAS','Titian servis → pos barat'],363.82,2.09,621.65,1.84,.44,Math.PI/2);
  label(['← RUMAH PIAS','Lewati pos barat'],362.58,1.45,618.77,1.67,.42);
  label(['RUMAH PIAS','Ikuti titian beratap putih'],348.66,1.61,612.75,1.62,.4,Math.PI/2);
  label(['RUMAH PIAS','Bilik pelampung'],346.77,2.25,605,1.76,.45,Math.PI/2);
  label(['BILIK PELAMPUNG'],341.05,2.02,604.42,1.43,.32,Math.PI/2);
  block(metal,341,.49,604.5,1.07,.97,.95,true);
  block(0x548587,341,1.02,604.5,.86,.06,.72);
  block(brass,340.8,1.48,604.5,.047,.99,.045);
  const float=block(0xc19254,341.11,1.29,604.5,.31,.21,.31);
  block(ink,340.81,2.28,607.4,.045,.055,5.82);
  block(wood,341.15,.46,610.4,1.32,.92,.92,true);
  const axle=new THREE.Group();axle.position.set(341.15,1.28,610.4);root.add(axle);
  const cyl=(r:number,l:number,c:number)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,18),new THREE.MeshStandardMaterial({color:c,roughness:.74}));
    mesh.rotation.z=Math.PI/2;axle.add(mesh);return mesh;
  };
  cyl(.32,.86,paper);const flange=cyl(.36,.075,brass);flange.position.x=.47;
  for(let i=0;i<8;i++){const a=i*Math.PI/4;box(ink,.02,.321*Math.cos(a),.321*Math.sin(a),.7,.014,.017,false,axle);}
  const pen=block(ink,341.08,1.63,610.63,.035,.33,.036);pen.rotation.z=-.32;
  const lever=block(brass,341.76,1.12,610.54,.065,.37,.075);
  label(['DRUM LATIHAN','Satu tarikan · satu menit'],341.09,1.91,610.40,1.47,.38,Math.PI/2);
  // The drying paper passes under a slatted screen. A gap at its east end reveals the operator.
  for(const x of [339.85,342.53])block(wood,x,1.23,614.61,.12,2.49,.14,true);
  for(const y of [.67,1.13,1.59,2.05])block(0x716956,341.16,y,614.61,2.71,.34,.1);
  const tail=block(paper,341.98,.27,613.97,.34,.04,1.68);
  const curl=block(paper,341.98,.46,613.21,.34,.41,.045);
  const ghost=new THREE.Group();ghost.position.set(342.02,0,615.36);ghost.rotation.y=1.12;root.add(ghost);
  const part=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>box(c,x,y,z,w,h,d,false,ghost);
  for(const side of [-1,1])part(ink,side*.15,.43,0,.19,.77,.22);
  part(0x868877,0,1.12,0,.61,.87,.37);part(0x323b40,0,1.07,.2,.45,.83,.055);
  part(0xb3ad94,0,1.81,0,.38,.46,.32);part(ink,0,2.04,0,.48,.1,.39);
  for(const side of [-1,1])part(ink,side*.09,1.86,.172,.052,.04,.02);
  const stain=new THREE.MeshBasicMaterial({color:0x263134});
  for(const [x,y,w,h] of [[-.09,1.29,.10,.08],[-.06,1.19,.05,.19],[.09,.98,.12,.07],[.13,.89,.05,.15]]){
    part(ink,x,y,.233,w,h,.012).material=stain;
  }
  part(0x7f867a,-.35,1.23,.07,.17,.55,.18).rotation.z=.31;
  const wrist=part(paper,.39,1.41,.19,.22,.24,.24);
  const roll=new THREE.Mesh(new THREE.CylinderGeometry(.148,.148,.21,16),new THREE.MeshStandardMaterial({color:paper}));
  roll.position.set(.39,1.4,.21);roll.rotation.z=Math.PI/2;ghost.add(roll);
  for(const side of [-1,1]){
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.107,.012,5,16),stain);rim.rotation.y=Math.PI/2;rim.position.set(.39+side*.11,1.4,.21);ghost.add(rim);
  }
  part(ink,.39,1.40,.36,.18,.027,.014).material=stain;part(paper,.41,1.05,.28,.14,.52,.04);
  block(wood,341.15,.47,616.7,1.3,.94,.8,true);block(paper,341.15,.968,616.7,1.08,.03,.62);
  label(['LEMBAR SHIFT','23.21 – 23.24'],341.15,1.59,616.7,1.38,.38,Math.PI/2);
  label(['KAIT RAK','Pintas ke pos barat'],346.58,1.74,618.1,1.49,.37,-Math.PI/2);
  const targets=Object.entries(piasStations).map(([key,p])=>{
    const id=key as PiasStation;
    const t:Interactable={id:'pias_'+id,label:p.title,shortLabel:p.title,hint:'E / Interaksi',position:new THREE.Vector3(p.x,1.12,p.z),radius:1.85,enabled:false,onInteract:()=>action({kind:'pias',action:id})};
    interactables.push(t);return {id,t};
  });
  let previous=-1,started=0;
  return {apparition:ghost,sync(s:HotelState|null,near:boolean,reduced:boolean){
    root.visible=near;const v=s?.pias;entry(!!v?.entered);exit(!!v?.shortcut);
    for(const {id,t} of targets)t.enabled=!!s&&near&&piasAvailable(s)&&!s.dock.aboard&&(id==='gate'?!v?.entered:!!v?.entered)&&(id!=='latch'||!v?.shortcut);
    if(!v||!near)return;
    float.position.y=1.14+v.level*.18;pen.position.y=v.penDown?1.57:1.81;pen.position.x=340.97+v.level*.16;
    const pos=v.marks[v.marks.length-1]?.x??0;axle.rotation.x=pos*.48;lever.rotation.z=v.drive?.45:-.45;
    if(v.hauntCount!==previous){previous=v.hauntCount;started=performance.now();}
    const progress=v.haunted?(reduced?1:Math.min(1,(performance.now()-started)/2400)):0;
    tail.scale.z=1.68-progress*1.07;tail.position.z=613.97+progress*.54;
    curl.position.z=613.21+progress*1.07;ghost.visible=v.haunted;wrist.rotation.x=progress*1.1;
  }};
}
