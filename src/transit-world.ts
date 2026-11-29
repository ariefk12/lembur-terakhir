import * as THREE from 'three';
import type {DockTools} from './dock-world';
import type {HotelState} from './hotel-case';
import type {Interactable} from './types';
import {transitArea,transitAvailable,transitStations,slotX,rackSlot,pockets,pocketPoint,pocketName,type Rack,type TransitCommand,type TransitAction,type TransitState} from './transit-case';

type Tools=Omit<DockTools,'action'|'label'|'plaque'>&{action:(a:TransitCommand)=>void;plaque:(lines:string[],x:number,y:number,z:number,w:number,h:number,yaw?:number)=>{mesh:THREE.Mesh}};
export function buildTransit({scene,box,plaque,colliders,interactables,action}:Tools){
  const root=new THREE.Group();scene.add(root);
  const iron=0x465c5a,oak=0x806748,brass=0xb99561,paper=0xe1d7ae;
  const slab=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false)=>box(c,x,y,z,w,h,d,solid,root);
  const wall=(x:number,z:number,w:number,d:number)=>slab(0x586761,x,-1.62,z,w,2.85,d,true);
  const sign=(a:string[],x:number,y:number,z:number,w:number,yaw=Math.PI)=>plaque(a,x,y,z,w,.47,yaw);
  const w=transitArea.maxX-transitArea.minX,cx=(transitArea.maxX+transitArea.minX)/2;
  slab(0x77786b,cx,-3.12,647,w,.24,14);slab(0x46544e,cx,.09,647,w,.18,14);
  wall(329.23,647,.12,14);wall(347.73,647,.12,14);wall(cx,653.95,w,.12);wall(334.35,640.03,10.25,.12);
  wall(342.38,641.7,.13,3.4);wall(338.47,641.7,.13,3.4);wall(338.92,643.4,.94,.13);
  function door(x:number){
    const mesh=slab(0x766949,x,-1.72,640,1.88,2.56,.12),bounds=new THREE.Box3().setFromObject(mesh),bar=bounds.clone();colliders.push(bar);
    return (open:boolean)=>{mesh.visible=!open;if(open)bar.makeEmpty();else bar.copy(bounds);};
  }
  const entry=door(346.55),shortcut=door(340.45);
  for(const x of [331,337,345.5])for(const z of [644.2,651.9]){
    const m=slab(paper,x,-.10,z,1.22,.08,.23);m.material=new THREE.MeshBasicMaterial({color:0xe4ddb6});
  }
  slab(oak,346.75,-2.51,643.65,1.38,.98,.85,true);slab(paper,346.75,-2,643.65,.54,.035,.32);
  slab(iron,344.45,-2.49,645.7,.80,1.02,.72,true);slab(brass,344.44,-1.91,645.7,.54,.14,.19);
  slab(oak,339,-2.51,642.35,.62,.98,.98,true);
  sign(['TRANSIT SAMPEL','Loket penerimaan'],346.55,-.56,639.88,1.9);
  sign(['LOKET','Slip kiriman'],346.72,-1.45,643.73,1.34);
  sign(['KENDALI REL','Geser satu rak'],344.45,-1.42,645.8,1.43);
  sign(['BILIK PEMERIKSA','Laporan tujuan'],340.6,-.52,643.56,1.86,0);
  sign(['TANGGA BALIK','Rak pengering'],340.45,-.62,640.14,1.54,0);
  for(const [x,side,number] of [[330.65,'BARAT','1'],[340.65,'TIMUR','4']] as const){
    sign([side,'Petak '+number],x,-.69,653.76,1.75);
    slab(iron,x,-.19,646.08,.08,.38,.09);
    sign([side,'Petak '+number],x,-.42,646.08,1.45);
  }
  for(const z of [646.86,650.75])slab(iron,335.5,-2.984,z,12.3,.032,.085);
  const part=(g:THREE.Group,c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>box(c,x,y,z,w,h,d,false,g);
  function vial(g:THREE.Group,x:number,y:number,z:number,c:number){
    part(g,c,x,y,z,.16,.28,.16);part(g,brass,x,y+.172,z,.10,.08,.10);part(g,paper,x,y,z-.084,.10,.10,.012);
  }
  const racks=([1,2,3] as Rack[]).map(id=>{
    const group=new THREE.Group();root.add(group);group.position.set(slotX(rackSlot(id,0)),-3,648.9);
    for(const x of [-1.23,1.23])for(const z of [-2.55,2.55]){
      part(group,iron,x,1.33,z,.075,2.26,.075);part(group,0x303c39,x,.17,z,.15,.28,.3);
    }
    for(const y of [.36,1.12,1.90,2.47])part(group,oak,0,y,0,2.57,.095,5.23);
    for(const x of [-.89,.89])for(const z of [-1.7,-.42,.81,1.86])vial(group,x,1.315,z,id===2?0x779a87:0x889887);
    part(group,0x394a43,0,1.40,0,.13,2.13,5.11);
    for(const x of [-1.275,1.275]){part(group,brass,x,1.23,.95,.08,.43,.48);part(group,paper,x,1.51,.95,.075,.21,.35);}
    const number=sign(['RAK '+id],0,0,0,1.24).mesh;
    group.add(number);number.position.set(0,2.02,-2.63);
    const bounds=new THREE.Box3();colliders.push(bounds);return {id,group,bounds};
  });
  // Shoes protrude beyond the front beam into the aisle. The figure fits the narrow seam behind them.
  const figure=new THREE.Group(),shoes=new THREE.Group(),last=new THREE.Group();
  for(const g of [figure,shoes,last]){root.add(g);g.position.set(332.5,-3,646.37);}
  for(const x of [-.095,.095]){
    part(shoes,0x382f29,x,.09,-.19,.16,.16,.45);part(figure,0x333f3c,x,.54,0,.13,.9,.19);
  }
  part(figure,0x758781,0,1.19,0,.34,.74,.22);part(figure,0xb2b196,0,1.76,-.015,.27,.34,.23);
  part(figure,0x394648,0,1.94,-.015,.32,.10,.28);
  for(const x of [-.071,.071])part(figure,0x27322e,x,1.79,-.137,.047,.034,.018);
  const arm=part(figure,0x93a18e,.17,1.23,-.16,.095,.13,.39);
  vial(last,0,0,0,0x98b8a4);last.position.set(332.56,-1.95,646.13);
  const tray=slab(oak,332.50,-2.15,646.16,.39,.06,.33);
  const makeTarget=(op:TransitAction,x:number,z:number,title:string)=>{
    const t:Interactable={id:'transit_'+op,label:title,shortLabel:title,hint:'E / Interaksi',position:new THREE.Vector3(x,-1.78,z),radius:1.85,enabled:false,onInteract:()=>action({kind:'transit',action:op})};
    interactables.push(t);return t;
  };
  const stations=Object.entries(transitStations).map(([id,p])=>({id,t:makeTarget(id as TransitAction,p.x,p.z,p.title)}));
  const slots=pockets.map(id=>({id,t:makeTarget(('read'+id) as TransitAction,0,0,'Periksa '+pocketName(id))}));
  let previous:TransitState|null=null;
  return {apparition:figure,sync(s:HotelState|null,near:boolean,dt:number,reduced:boolean){
    const v=s?.transit;root.visible=near;entry(!!v?.entered);shortcut(!!v?.shortcut);
    for(const {id,t} of stations)t.enabled=!!s&&near&&transitAvailable(s)&&(id==='gate'?!v?.entered:!!v?.entered)&&(id!=='latch'||!v?.shortcut);
    let settled=true;
    for(const {id,group,bounds} of racks){
      const dest=slotX(rackSlot(id,v?.gap??0)),d=dest-group.position.x;
      if(v!==previous||!near||reduced)group.position.x=dest;
      else group.position.x+=Math.sign(d)*Math.min(Math.abs(d),dt*6);
      const x=group.position.x;settled&&=Math.abs(x-dest)<.01;
      bounds.min.set(Math.min(x,dest)-1.29,-3,646.27);bounds.max.set(Math.max(x,dest)+1.29,-.48,651.53);
    }
    previous=v??null;
    for(const {id,t} of slots){
      const p=pocketPoint(id,v?.gap??0);t.position.set(p.x,-1.65,p.z);t.enabled=near&&settled&&!!v?.entered&&p.open;
    }
    const phase=v?.ghost??'idle';shoes.visible=phase==='waiting'||phase==='visible';figure.visible=phase==='visible';last.visible=phase!=='idle';tray.visible=last.visible;
    if(phase==='visible'||phase==='after'){last.rotation.y+=dt*(reduced?.7:1.7);arm.rotation.x=.2*Math.sin(last.rotation.y);}
  }};
}
