import * as THREE from 'three';
import {signalAreas,signalStations,type SignalState} from './signal-case';
import type {DockTools} from './dock-world';

export function buildSignal(root:THREE.Group,{box,label}:Pick<DockTools,'box'|'label'>) {
  const wood=0x695844,iron=0x394e51,zinc=0x667470, ochre=0xad8950;
  const plank=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false)=>
    box(c,x,y,z,w,h,d,solid,root);
  for(const [name,a] of Object.entries(signalAreas)){
    const width=a.maxX-a.minX,depth=a.maxZ-a.minZ,x=(a.minX+a.maxX)/2,z=(a.minZ+a.maxZ)/2;
    plank(wood,x,-.113,z,width,.22,depth);
    const across=name==='crosswalk';
    for(let n=.48;n<(across?width:depth);n+=.52)
      plank(0x3c3932,across?a.minX+n:x,.002,across?z:a.minZ+n,across?.016:width,.009,across?depth:.016);
  }
  function rail(x1:number,z1:number,x2:number,z2:number,solid=false){
    const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
    plank(iron,(x1+x2)/2,.79,(z1+z2)/2,Math.max(.08,Math.abs(dx)),.10,Math.max(.08,Math.abs(dz)),solid);
    const count=Math.max(1,Math.ceil(len/3));
    for(let i=0;i<=count;i++)plank(iron,x1+dx*i/count,.37,z1+dz*i/count,.11,.9,.11);
  }
  rail(369.84,603.27,369.84,621.55,true);
  rail(368.19,605.55,368.19,617.42,true);
  rail(368.19,621.64,369.84,621.64,true);
  rail(351.18,605.42,368.18,605.42);
  rail(351.19,598.87,351.19,604.88);
  rail(351.19,598.87,353.92,598.87);
  rail(364.39,598.87,367.11,598.87);
  rail(367.11,598.87,367.11,603.02);
  // Plates face the approach. Raised parallel ridges distinguish the two stations.
  for(const [station,name,marks] of [[signalStations.signalWest,'BARAT',1],[signalStations.signalEast,'TIMUR',2]] as const){
    const {x,z}=station;
    plank(iron,x,.44,z-.56,.85,.86,.15);
    label([name,'Amati kap dari sini'],x,.98,z-.46,1.12,.35);
    for(let i=0;i<marks;i++)plank(ochre,x-.13+i*.23,.59,z-.46,.075,.24,.035);
  }
  label(['POS SINYAL','Titian ke buku lapangan'],368.05,2.03,620.66,1.78,.48,-Math.PI/2);
  label(['POS SINYAL','← Pelataran dan lentera'],369.12,1.48,605.28,1.5,.50);
  plank(wood,365.4,.5,605.14,.97,.98,.56,true);
  plank(0xc8b491,365.4,1.02,605.14,.71,.045,.42);
  label(['BUKU LAPANGAN','Foto perawatan'],365.4,1.36,605.27,1.12,.36,Math.PI);
  const {x,z}=signalStations.signalLamp;
  plank(iron,x,.56,z,.51,1.12,.54,true);
  plank(ochre,x,1.16,z,.79,.1,.72);
  const cap=new THREE.Group();cap.position.set(x,1.58,z);root.add(cap);
  const part=(c:number,px:number,py:number,pz:number,w:number,h:number,d:number)=>
    box(c,px,py,pz,w,h,d,false,cap);
  part(zinc,0,0,0,.58,.75,.64);
  part(iron,0,.41,0,.74,.09,.78);part(iron,0,-.4,0,.67,.085,.72);
  part(ochre,.22,.49,0,.48,.055,.06);
  part(0x242b26,.296,0,0,.014,.59,.43);
  const flame=part(0xffde87,.311,0,0,.018,.45,.27);
  flame.material=new THREE.MeshBasicMaterial({color:0xffd069});
  for(const slot of [-1,1])part(iron,.318,0,slot*.186,.045,.61,.075);
  const shutter=part(zinc,.334,0,0,.032,.53,.32);
  for(const h of [-.19,.19])part(iron,-.298,h,0,.018,.043,.53);
  // The fixed index stays on the plinth when the pointer turns with the hood.
  label(['△'],x-.32,1.18,z+.375,.18,.13);
  label(['□'],x+.32,1.18,z+.375,.18,.13);
  const glint=new THREE.Group();root.add(glint);
  for(let i=0;i<6;i++)box(0xd1b779,0,-.68,0,.32+i*.08,.014,.045,false,glint).position.set(i*.31,-.68,Math.sin(i)*.13);
  label(['KAP LENTERA','△ / □'],x,1.01,z+.31,.76,.32);
  const ghost=new THREE.Group();ghost.position.set(355.6,-.05,597.75);ghost.rotation.y=.5;root.add(ghost);
  const coat=0x716d48,skin=0xc9c6ac;
  function ghostPart(c:number,px:number,py:number,pz:number,w:number,h:number,d:number){
    return box(c,px,py,pz,w,h,d,false,ghost);
  }
  for(const side of [-1,1])ghostPart(0x384443,side*.16,.44,0,.19,.73,.23);
  const slicker=new THREE.Mesh(new THREE.CylinderGeometry(.27,.49,1.05,8),new THREE.MeshStandardMaterial({color:coat,roughness:.64}));
  slicker.position.y=1.13;ghost.add(slicker);
  ghostPart(coat,0,1.85,0,.45,.46,.38);ghostPart(coat,0,2.02,.17,.51,.09,.26);
  ghostPart(0x293534,0,1.85,.211,.30,.24,.035);
  for(const side of [-1,1])ghostPart(0x9b9b86,side*.076,1.89,.234,.033,.022,.013);
  ghostPart(0xa09c73,0,1.42,.286,.38,.043,.04);
  ghostPart(coat,.37,1.55,.03,.2,.49,.22).rotation.z=-.58;
  ghostPart(skin,.52,1.81,.06,.17,.16,.15);
  ghostPart(iron,.65,1.69,.06,.045,.22,.06);
  ghostPart(ochre,.65,1.46,.06,.23,.26,.19);
  ghostPart(0xd4c4a0,.65,1.45,.164,.13,.15,.022);
  ghostPart(coat,-.36,1.14,0,.19,.67,.22).rotation.z=-.11;
  rail(354.68,597.53,356.82,597.53);
  const reflection=new THREE.Group();reflection.position.set(355.9,-.666,600.0);root.add(reflection);
  box(coat,0,0,.04,.32,.018,.83,false,reflection).rotation.y=.31;
  box(skin,.13,.008,-.38,.25,.02,.28,false,reflection);
  for(let j=0;j<4;j++)box(skin,.044+j*.06,.013,-.58,.041,.018,.23-j*.023,false,reflection);
  box(ochre,.32,.009,-.71,.08,.018,.28,false,reflection);
  box(0xd2bc85,.43,.011,-.95,.28,.022,.29,false,reflection);
  let appearedAt=0;
  const sync=(v:SignalState)=>{
    cap.rotation.y=v.notch==='triangle'?Math.PI:0;
    shutter.position.y=v.open?.54:0;flame.visible=v.open;
    glint.visible=v.open;glint.position.set(x+(v.notch==='triangle'?-1:1)*1.6,0,z);
    glint.rotation.y=cap.rotation.y;
    if(v.phantom&&!ghost.visible)appearedAt=performance.now();
    const lift=document.body.classList.contains('lt-comfort-reduced-effects')?1:Math.min(1,(performance.now()-appearedAt)/1900);
    reflection.rotation.y=-.46+(v.phantom?.25*lift:0);
    ghost.visible=reflection.visible=v.phantom;
  };
  return Object.assign(sync,{apparition:ghost});
}
