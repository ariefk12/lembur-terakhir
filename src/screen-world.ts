import * as THREE from 'three';
import type {HotelState} from './hotel-case';
import type {Interactable} from './types';
import {screenAvailable,screenFloor,screenStations,type ScreenCommand,type ScreenStation} from './screen-case';

type Tools={
  scene:THREE.Scene;colliders:THREE.Box3[];interactables:Interactable[];
  box:(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>unknown;
  action:(cmd:ScreenCommand)=>void;
};
export function buildScreen({scene,colliders,interactables,box,label,action}:Tools){
  const y=screenFloor,iron=0x354749,slate=0x647773,brass=0xbb9958,cork=0xd7a658,paper=0xe8dfb5,twine=0xa69c77;
  const root=new THREE.Group();scene.add(root);
  const fix=(c:number,x:number,h:number,z:number,w:number,t:number,d:number,solid=false)=>box(c,x,y+h,z,w,t,d,solid,root);
  const sign=(lines:string[],x:number,h:number,z:number,w:number,t:number,angle=0)=>label(lines,x,y+h,z,w,t,angle);
  function beam(a:THREE.Vector3,b:THREE.Vector3,width:number,color:number,parent:THREE.Object3D){
    const m=box(color,0,0,0,width,a.distanceTo(b),width,false,parent);
    m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());return m;
  }
  const v=(x:number,h:number,z:number)=>new THREE.Vector3(x,h,z);
  function gate(x:number,w:number,lower:boolean){
    const hinge=new THREE.Group();hinge.position.set(x-w/2,y,646);root.add(hinge);
    box(iron,w/2,1.32,0,w,2.64,.15,false,hinge);
    for(const h of (lower?[1.14,1.86]:[1.03]))box(lower?0x917a50:brass,w/2,h,.082,w,.065,.02,false,hinge);
    box(brass,w-.22,1.08,0,.25,.14,.26,false,hinge);
    const shut=new THREE.Box3(v(x-w/2,y,645.91),v(x+w/2,y+2.64,646.09)),bounds=shut.clone();colliders.push(bounds);
    return (open:boolean)=>{hinge.rotation.y=open?Math.PI*.5:0;if(open)bounds.set(v(x-w/2-.09,y,646-w),v(x-w/2+.09,y+2.64,646));else bounds.copy(shut);};
  }
  const door=gate(351.85,2.4,true),shortcut=gate(360.22,2.55,false);
  fix(slate,356.25,-.13,631.05,16.5,.26,10.1);
  fix(slate,356.25,-.13,643.6,16.5,.26,4.8);
  fix(0x294d4d,356.25,-2.21,638.65,16.5,.25,5.3);
  for(let x=348.15;x<364.5;x+=.49)fix(iron,x,-.045,638.65,.068,.09,5.3);
  for(const z of [636.05,637.8,639.55,641.24])fix(slate,356.25,-.075,z,16.5,.09,.085);
  fix(slate,348,1.2,636,.2,5.7,20,true);for(const [a,b] of [[626,641.35],[644.73,646]])fix(slate,364.5,1.2,(a+b)/2,.2,5.7,b-a,true);
  for(const [a,b] of [[348,357],[361,364.5]])fix(slate,(a+b)/2,1.55,626,b-a,4.5,.2,true);fix(slate,363.25,1.62,646,2.5,3.24,.2,true);
  fix(0x394d4c,356.25,3.55,636,16.5,.22,20);
  for(const z of [628.4,635.2,642.6]){
    fix(iron,356.25,3.33,z,16.5,.22,.21);
    fix(paper,356.25,3.17,z,1.7,.085,.37).material=new THREE.MeshBasicMaterial({color:0xf9dfa0});
  }
  sign(['RUANG UKUR','Mulut barat'],348.15,1.78,637.5,2.75,.65,Math.PI/2);
  sign(['SALURAN BUANG','Mulut timur'],364.34,1.78,637.5,3.1,.65,-Math.PI/2);
  sign(['GALERI SARINGAN','Talang uji · T-01'],353.8,2.15,637.95,3.45,.62);
  sign(['BILIK PENGANGKAT'],361.7,2.62,641.55,2.8,.52,Math.PI);
  fix(iron,359.05,1.22,644.05,.13,2.44,3.8,true);
  fix(slate,354.05,.52,638.52,7.55,.22,.92,true);
  for(const z of [638.04,639.0])fix(brass,354.05,.66,z,7.55,.23,.065);
  fix(0x4f8b86,354.05,.65,638.52,7.47,.06,.86);
  const ripples=Array.from({length:8},(_,i)=>fix(0x9bc7b9,350.6+i*.88,.689,638.51,.039,.012,.77));
  const lever=fix(brass,353.8,.79,639.89,.13,.61,.14);
  fix(iron,353.8,.35,639.89,.42,.7,.37,true);
  const rack=fix(cork,355.98,.62,639.89,.59,.14,.35);fix(iron,355.98,.29,639.89,.26,.58,.26,true);
  const crank=fix(brass,351.45,.73,639.89,.49,.095,.15);fix(iron,351.45,.36,639.89,.22,.72,.25,true);
  // Each pocket opens toward its feed end and tapers toward the shared spine.
  function pocket(parent:THREE.Object3D,side:number,crossed:boolean){
    for(const z of [-.31,0,.31]){
      beam(v(side*.54,.38,z),v(side*.08,-.15,z*.58),.035,twine,parent);
      beam(v(side*.54,-.14,z),v(side*.08,-.15,z*.58),.035,twine,parent);
    }
    for(const h of [-.14,.38])beam(v(side*.54,h,-.31),v(side*.54,h,.31),.045,brass,parent);
    for(const z of [-.31,.31])beam(v(side*.54,-.14,z),v(side*.54,.38,z),.04,brass,parent);
    beam(v(side*.5,.32,.33),v(side*.12,-.105,.22),.054,0xf1dab0,parent);
    if(crossed)beam(v(side*.5,-.105,.33),v(side*.12,.32,.22),.054,0xf1dab0,parent);
  }
  function screen(x:number,h:number,z:number){
    const g=new THREE.Group();g.position.set(x,y+h,z);root.add(g);pocket(g,-1,false);pocket(g,1,true);return g;
  }
  const test=screen(354.05,.81,638.52),original=screen(354.5,1.12,630.4);
  // The raised original can be viewed from both sides of the trestle.
  fix(iron,354.5,.5,630.4,1.6,1,.62,true);
  box(cork,.28,.05,.05,.21,.06,.15,false,original);
  box(0x93483d,.01,.25,.1,.12,.14,.13,false,original);
  beam(v(354.9,y+1.42,630.07),v(354.12,y+1.42,630.07),.055,brass,root);
  for(const dz of [-1,1])beam(v(354.12,y+1.42,630.07),v(354.31,y+1.42+dz*.10,630.07),.048,brass,root);
  sign(['S-02   → RUANG UKUR','Panah pada dudukan'],354.5,1.91,630.1,2.55,.54,Math.PI);
  sign(['S-02   ×  /','Kantong tersegel'],354.5,1.91,630.75,2.35,.52);
  fix(0x6e5941,349.75,.52,630.7,1.6,1.04,.8,true);fix(paper,349.75,1.07,630.7,.75,.035,.48);
  sign(['MEJA LAPORAN','Galeri Saringan'],349.75,1.88,630.35,2.25,.53);
  const leaf=fix(cork,354,.75,638.52,.28,.076,.13);
  leaf.rotation.y=.32;
  const retained=[-1,1].map(side=>Array.from({length:3},(_,i)=>box(cork,side*(.20+i*.07),-.05+i*.085,-.1+i*.09,.19,.05,.13,false,test)));
  // The open mesh sits below the narrow grid rather than on top of the walking surface.
  const ghost=new THREE.Group();ghost.position.set(358.78,y-.43,638.98);ghost.rotation.y=-.68;root.add(ghost);
  const skin=0xccd5bc,coat=0x516762;
  box(coat,0,-.5,0,.7,.94,.42,false,ghost);
  box(skin,0,.12,0,.38,.46,.32,false,ghost);
  box(0x283c39,0,.42,0,.85,.09,.65,false,ghost);box(0x435753,0,.53,0,.52,.19,.43,false,ghost);
  for(const x of [-.105,.105])box(0x26302a,x,.17,.172,.069,.047,.018,false,ghost);
  box(0x5c6354,0,.016,.171,.13,.026,.02,false,ghost);
  for(const side of [-1,1])box(0xad986c,side*.18,-.37,.22,.076,.45,.035,false,ghost).rotation.z=-side*.24;
  const arms=[-1,1].map(side=>{const shoulder=new THREE.Group();shoulder.position.set(side*.33,-.23,.05);ghost.add(shoulder);
    beam(v(0,0,0),v(side*.22,-.27,.18),.19,coat,shoulder);
    beam(v(side*.22,-.27,.18),v(side*.12,-.13,.58),.13,skin,shoulder);return shoulder;});
  const net=new THREE.Group();root.add(net);
  for(let i=0;i<6;i++)beam(v(353+i*.42,y-1.46,635.98),v(355.6+i*.13,y-.69,637.75),.032,twine,net);
  for(let i=0;i<5;i++){const t=i/4;beam(v(353+2.6*t,y-1.46+.77*t,635.98+1.77*t),v(355.1+1.15*t,y-1.46+.77*t,635.98+1.77*t),.032,twine,net);}
  const line=[v(355.96,y-.69,637.75),v(358.48,y-.58,639.37),v(360.4,y-.14,640.9),v(361.1,y+.035,641.5),v(362.15,y+.045,643.6)];
  for(let i=1;i<line.length;i++)beam(line[i-1],line[i],.069,twine,net);
  const coil=new THREE.Group();coil.position.set(361.65,y+.065,642.85);root.add(coil);
  let last=v(0,0,0);for(let i=1;i<=36;i++){const t=i/36,a=t*Math.PI*4.2,r=t*.75,to=v(Math.cos(a)*r,0,Math.sin(a)*r);beam(last,to,.064,twine,coil);last=to;}
  fix(0x465652,362.15,.53,644.25,1.5,1.06,.84,true);
  const drawer=fix(0x907452,362.15,.78,643.83,1.25,.23,.57),card=fix(paper,362.15,.914,643.7,.63,.035,.36);
  sign(['KARTU · S-02','Bilik pengangkat'],362.15,1.79,644.35,2.22,.5,Math.PI);
  fix(brass,350.25,.85,638.6,.34,.11,.18);
  sign(['TANGKAPAN','Periksa kantong'],350.28,1.35,638.56,1.06,.4);
  const targets=Object.entries(screenStations).map(([key,p])=>{
    const id=key as ScreenStation,t:Interactable={id:'screen_'+id,label:p.title,shortLabel:p.title,hint:'E / Interaksi',position:v(p.x,y+1.1,p.z),radius:1.85,enabled:false,onInteract:()=>action({kind:'screen',action:id})};
    const control=id==='lever'?lever:id==='cast'?rack:id==='flip'?crank:id==='drawer'?drawer:null;
    if(control){const mat=(control.material as THREE.MeshStandardMaterial).clone();control.material=mat;t.setTargetOutline=selected=>mat.emissive.setHex(selected?0x79623a:0);}
    interactables.push(t);return {id,t};
  });
  let time=0,drift=0;
  return {apparition:ghost,sync(s:HotelState|null,active:boolean,dt:number){
    const g=s?.screen;root.visible=active;door(!!g?.entered);shortcut(!!g?.shortcut);
    for(const {id,t} of targets){if(id==='drawer')t.label=t.shortLabel=g?.card?'Baca kartu':g?.drawerOpen?'Ambil kartu':'Amati laci';t.enabled=!!s&&active&&screenAvailable(s)&&(id==='door'?!g?.entered:!!g?.entered)&&(id!=='shortcut'||!g?.shortcut)&&(id!=='samples'||!!(g?.straight||g?.cross||g?.flipped));}
    if(!active||!g)return;
    time+=dt;const sign=g.flow==='room'?1:g.flow==='drain'?-1:0;drift=(drift+dt*sign*.9+7.04)%7.04;
    lever.rotation.z=sign*.42;ripples.forEach((m,i)=>m.position.x=350.56+(i*.88+drift)%7.04);
    leaf.visible=g.leaf!=='off';leaf.position.x=354.05+(g.leaf==='room'?-1:1)*(3.42-g.progress*3.09);
    test.rotation.x=THREE.MathUtils.damp(test.rotation.x,g.flipped?Math.PI:0,6,dt);retained.forEach((set,k)=>set.forEach((m,i)=>m.visible=i<(k?g.cross:g.straight)));
    ghost.visible=net.visible=g.ghost;arms.forEach((m,i)=>m.rotation.x=Math.sin(time*2.55+i*Math.PI)*.57);
    net.position.y=Math.sin(time*2.55)*.04;coil.visible=g.coil>=0;coil.scale.setScalar(Math.max(.018,g.coil/3));
    const extension=g.drawerOpen?1:Math.max(0,g.coil/3);drawer.position.z=643.83-extension*.55;card.position.z=643.7-extension*.54;card.visible=g.drawerOpen&&!g.card;
  }};
}
