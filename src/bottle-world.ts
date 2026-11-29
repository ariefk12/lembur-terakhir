import * as THREE from 'three';
import {bottleAreas,bottleAvailable,bottleHeight,bottleStations,type BottleCommand,type BottleStation} from './bottle-case';
import type {HotelState} from './hotel-case';
import type {DockTools} from './dock-world';
import type {Interactable} from './types';

export function buildBottle({scene,box,plaque,colliders,interactables,action}:Omit<DockTools,'action'|'label'>&{action:(cmd:BottleCommand)=>void}){
  const root=new THREE.Group();scene.add(root);
  const iron=0x384c4e, tile=0x78817c, copper=0xbc8954, cream=0xefdaa4;
  const slab=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false)=>box(c,x,y,z,w,h,d,solid,root);
  const glow=(mesh:THREE.Mesh,color:number)=>{mesh.material=new THREE.MeshBasicMaterial({color});};
  for(const [id,a] of Object.entries(bottleAreas)){
    const w=a.maxX-a.minX,d=a.maxZ-a.minZ,x=(a.minX+a.maxX)/2;
    const steps=id==='stairs'||id==='back';
    const count=steps?Math.ceil(d/.42):1;
    for(let i=0;i<count;i++){
      const z=a.minZ+(i+.5)*d/count,y=bottleHeight({x,z})??0;
      slab(tile,x,y-.105,z,w,.21,d/count);
      if(steps)slab(cream,x,y+.008,z-.45*d/count,w*.92,.015,.032);
    }
  }
  function door(x:number,z:number,width:number,y=0){
    const mesh=slab(0x6d7668,x,y+1.11,z,width,2.22,.13);
    const fixed=new THREE.Box3().setFromObject(mesh),bar=fixed.clone();colliders.push(bar);
    return (open:boolean)=>{mesh.visible=!open;if(open)bar.makeEmpty();else bar.copy(fixed);};
  }
  const entry=door(344.55,619.95,1.92),back=door(340.45,619.95,1.8),backFoot=door(340.45,636.49,1.85,-3);
  const wall=(x:number,z:number,w:number,d:number,bottom:number,top:number)=>slab(0x505e59,x,(bottom+top)/2,z,w,top-bottom,d,true);
  wall(347.73,630,.12,20,-3.1,2.6);wall(339.54,630,.1,20,-3.15,2.7);wall(343.52,639.99,4.24,.12,-3.15,-.25);wall(347.63,639.99,.25,.12,-3.15,-.25);
  wall(341.63,628,.14,16,-3.18,2.64);wall(345.61,632.12,.11,7.95,-3.15,1.92);
  slab(0x465550,343.63,2.88,630,8.32,.16,20.2);
  for(const [x,y,z] of [[344,2.69,622],[346.7,1.77,630.3],[343.1,-.32,638.3],[340.45,1.65,628]]){
    glow(slab(cream,x,y,z,.74,.09,.3),0xffdda8);
  }
  // The windows enclose opposite sides of one open shaft. The winch and both niches share its vertical axis.
  const cx=343.7,cz=631.84;
  wall(341.96,631.84,.15,3.8,-3.9,2.62);
  slab(0x365453,cx,-3.77,cz,3.52,.16,3.78);
  function windowFrame(z:number,y:number){
    for(const x of [342.05,345.38])slab(iron,x,y+.98,z,.12,2.32,.13,true);
    for(const h of [-.14,2.10])slab(copper,cx,y+h,z,3.48,.095,.14);
    const glass=slab(0x9ed5d0,cx,y+.98,z,3.32,2.15,.026,true);
    glass.material=new THREE.MeshBasicMaterial({color:0x98c4bd,transparent:true,opacity:.075,depthWrite:false});
  }
  windowFrame(630,0);windowFrame(633.7,-3);
  const mist=new THREE.Group();root.add(mist);mist.position.set(344.35,-1.87,633.73);
  const haze=new THREE.MeshBasicMaterial({color:0xb6d3c5,transparent:true,opacity:.26,depthWrite:false});
  const streaks=[-1,1].map(side=>{
    const pane=box(0xb6d3c5,0,0,0,.51,.88,.014,false,mist);pane.material=haze;return {pane,side};
  });
  // Masonry above the lower pane gives the upper sightline a dark back wall.
  slab(0x34423f,cx,.88,633.72,3.4,3.48,.13);
  for(const [height,n] of [[.86,1],[-1.84,4]]){
    const z=cz+.05;
    slab(iron,342.74,height,z,1.41,.14,.62);
    const ridges=n===1?[0]:[-.13,.13];
    for(const off of ridges)slab(copper,cx-.28,height+.12,z+off,.58,.25,n===1?.24:.074);
  }
  const axle=slab(copper,342.48,1.08,626.85,.47,.49,.52);
  slab(iron,342.48,.46,626.85,.75,.9,.79,true);
  const crank=slab(cream,342.77,1.12,626.85,.11,.51,.09);
  slab(iron,342.14,1.17,628.78,.13,2.35,.13);
  slab(iron,342.91,2.34,cz,1.7,.1,.11);
  slab(iron,342.14,2.34,630.3,.1,.10,3.2);
  const rope=slab(copper,cx,2,cz,.034,.6,.034);
  const cage=new THREE.Group();cage.position.set(cx,0,cz);root.add(cage);
  const part=(g:THREE.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>box(c,x,y,z,w,h,d,false,g);
  for(const y of [-.37,.38])part(cage,copper,0,y,0,.69,.066,.64);
  for(const x of [-.30,.30])for(const z of [-.27,.27])part(cage,iron,x,0,z,.047,.75,.047);
  function bottle(g:THREE.Object3D,color:number){
    part(g,color,0,-.04,0,.25,.38,.22);part(g,color,0,.19,0,.13,.14,.13);
    part(g,cream,0,.22,0,.17,.06,.16);part(g,copper,0,.296,0,.12,.067,.12);
  }
  bottle(cage,0x84aa9b);
  const courier=new THREE.Group();root.add(courier);bottle(courier,0xd3b46b);
  const hand=new THREE.Group();courier.add(hand);
  part(hand,0x668678,.31,-.012,-.10,.32,.23,.17);
  for(let i=0;i<4;i++){
    const y=.064-i*.049;
    part(hand,0x8eac9a,.175,y,-.133,.28-i*.017,.033,.065);
    part(hand,0x7a978a,.047+i*.009,y,-.104,.038,.034,.085);
  }
  part(hand,0x89a38e,.185,.14,-.038,.22,.066,.088).rotation.z=.34;
  part(hand,0x334847,.59,-.008,-.08,.31,.23,.23).rotation.z=-.12;
  for(const x of [.20,.27,.35])part(hand,0x8ebbb7,x,-.123,.085,.019,.12,.018);
  slab(0x74634d,344.45,-2.56,639.37,2.06,.88,.78,true);
  slab(cream,344.83,-2.09,639.31,.62,.046,.43);
  const original=new THREE.Group();original.position.set(343.93,-1.85,639.37);root.add(original);bottle(original,0x95ada0);
  plaque(['SUMUR SAMPEL','Tangga servis'],344.55,2.28,619.81,1.77,.44,Math.PI);
  plaque(['RAK PENGERING','Tangga balik'],340.45,2.18,620.08,1.57,.42);
  plaque(['ENGKOL','↓ Ulur  ·  ↑ Tarik'],342.53,1.68,626.88,1.32,.39,Math.PI/2);
  plaque(['KACA ATAS','I  ·  takik 1'],343.72,2.39,629.92,1.5,.39,Math.PI);
  plaque(['KACA BAWAH','II  ·  takik 4'],343.72,-.63,633.78,1.5,.39);
  plaque(['↓ KACA BAWAH','Meja segel'],346.7,1.96,627.85,1.48,.41,Math.PI);
  plaque(['MEJA SEGEL','B-04'],344.45,-1.25,639.65,1.54,.39,Math.PI);
  plaque(['↑ RAK PENGERING','Kait tangga balik'],340.45,-.82,636.65,1.56,.43);
  const targets=Object.entries(bottleStations).map(([key,p])=>{
    const id=key as BottleStation;
    const t:Interactable={id:'bottle_'+id,label:p.title,shortLabel:p.title,hint:'E / Interaksi',
      position:new THREE.Vector3(p.x,1.12+(bottleHeight(p)??0),p.z),radius:1.9,enabled:false,onInteract:()=>action({kind:'bottle',action:id})};
    interactables.push(t);return {id,t};
  });
  let risingStart=0,phase='';
  return {apparition:hand,handAtUpperWindow:()=>courier.visible&&hand.visible,sync(s:HotelState|null,near:boolean,reduced:boolean){
    const v=s?.bottle;root.visible=near;entry(!!v?.entered);back(!!v?.shortcut||!!s?.transit.shortcut);backFoot(!!v?.shortcut||!!s?.transit.shortcut);
    for(const {id,t} of targets)t.enabled=!!s&&near&&bottleAvailable(s)&&!s.dock.aboard&&(id==='gate'?!v?.entered:!!v?.entered)&&(id!=='latch'||!v?.shortcut);
    if(!v||!near)return;
    cage.position.y=1.76-.90*v.notch;
    const length=2.33-cage.position.y-.39;rope.scale.y=length;rope.position.y=2.33-length/2;
    crank.rotation.x=v.notch*1.15;axle.rotation.x=crank.rotation.x;
    if(phase!==v.haunt){phase=v.haunt;risingStart=performance.now();}
    mist.visible=v.haunt==='waiting';
    const opening=reduced?1:Math.min(1,(performance.now()-risingStart)/1200);
    for(const {pane,side} of streaks)pane.position.x=side*(.25+.35*opening);
    const progress=v.haunt==='seen'?1:v.haunt==='rising'?Math.min(1,(performance.now()-risingStart)/(reduced?3000:4800)):0;
    courier.visible=v.haunt!=='idle';courier.position.set(cx+.65,-2.06+progress*3.3,633.1-progress*2.53);
    hand.visible=progress>=.94;
  }};
}
