import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import {displayText} from './language';
import type {Interactable} from './types';
import {sites,fairRooms,fairDoors,inFair,type Site} from './fair-layout';
import {boards,gateLine,available,type FairState} from './fair-case';
import {panorama,word} from './fair-art';
import {line} from './fair-script';
const red=0xad574c,gold=0xe9c283,ink=0x343744,wood=0xb48661,teal=0x578983,cream=0xf7dfae,iron=0x646775;
export function buildFair(scene:THREE.Scene,use:(id:Site)=>void){
 const root=new THREE.Group(),office=new THREE.Group();scene.add(root,office);root.visible=office.visible=false;
 const k=createRoomScenery(root),o=createRoomScenery(office),{box,part,sign}=k;
 const group=(x:number,y:number,z:number,parent=root)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
 const cylinder=new THREE.CylinderGeometry(1,1,1,24),cone=new THREE.ConeGeometry(1,1,24),sphere=new THREE.SphereGeometry(1,10,8);
 const mat=new Map<number,THREE.MeshLambertMaterial>();
 function solid(p:THREE.Group,shape:THREE.BufferGeometry,color:number,x:number,y:number,z:number,w:number,h:number,d:number){
  if(!mat.has(color))mat.set(color,new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.19}));
  const m=new THREE.Mesh(shape,mat.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m;}
 function star(p:THREE.Group,x:number,y:number,z:number,r:number){const a=group(x,y,z,p);for(let i=0;i<5;i++){const g=group(0,0,0,a);g.rotation.z=i*Math.PI/2.5;solid(g,cone,gold,0,r*.38,0,r*.32,r*.82,r*.12);}return a;}
 function horse(parent:THREE.Group,x:number,z:number,scale=1){const g=group(x,0,z,parent);g.scale.setScalar(scale);
  solid(g,sphere,wood,0,.76,0,.23,.30,.53);part(g,red,0,.99,-.06,.45,.105,.40);part(g,teal,0,1.05,-.06,.35,.06,.31);
  const neck=part(g,wood,0,1.04,.32,.23,.68,.28);neck.rotation.x=.35;solid(g,sphere,wood,0,1.32,.51,.16,.17,.29);part(g,ink,0,1.36,.34,.19,.18,.19);
  for(const x of [-.15,.15])part(g,ink,x,1.36,.54,.02,.045,.061);
  const ears=[-.085,.085].map(x=>solid(g,cone,cream,x,1.55,.40,.065,.19,.065));
  const tail=part(g,ink,0,.66,-.56,.16,.47,.13);tail.rotation.x=.32;
  const wheels:THREE.Mesh[]=[];for(const dx of [-.14,.14])for(const dz of [-.30,.30]){
   part(g,wood,dx,.39,dz,.11,.43,.13);const wh=solid(g,cylinder,iron,dx,.15,dz,.139,.09,.139);wh.rotation.z=Math.PI/2;wheels.push(wh);}
  return {g,ears,wheels};}
 function panel(x:number,y:number,z:number,w:number,h:number,rot=0){const cv=document.createElement('canvas');cv.width=440;cv.height=172;const ctx=cv.getContext('2d')!;
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
  const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));q.position.set(x,y,z);q.rotation.y=rot;root.add(q);return {ctx,tex,mesh:q};}
 function desk(x:number,z:number,w=1.8){box(wood,x,.45,z,w,.9,.68,true);box(gold,x,.94,z,w+.12,.09,.78);}
 function cart(x:number,z:number){const a=group(x,0,z);part(a,teal,0,.58,0,1.55,.46,.84);for(const dx of [-.57,.57])for(const dz of [-.43,.43]){
  const m=solid(a,cylinder,ink,dx,.31,dz,.23,.08,.23);m.rotation.x=Math.PI/2;}return a;}
 const roofLight=new THREE.HemisphereLight(0xffe4c9,0x9099ab,1.65);root.add(roofLight);
 const sun=new THREE.DirectionalLight(0xffdfac,1.06);sun.position.set(-20,13,-204);sun.target.position.set(-2,0,-187);root.add(sun,sun.target);
 for(const r of fairRooms){const b=r.bounds,a=b.minX,h=b.maxX,c=b.minZ,d=b.maxZ,mid=(a+h)/2,z=(c+d)/2;
  box(r.color,mid,-.09,z,h-a,.18,d-c);for(let i=a+.5;i<h;i+=1.38)box(wood,i,.008,z,.022,.012,d-c);
  if(['wood82','barn82','organ82'].includes(r.id)){box(iron,mid,4.12,z,h-a,.14,d-c);for(let i=a+.4;i<h;i+=2.6)box(wood,i,3.95,z,.11,.20,d-c);}
  for(const [axis,n,lo,hi] of [['x',a,c,d],['x',h,c,d],['z',c,a,h],['z',d,a,h]] as const){
   const idx=axis==='x'?'z':'x',cuts=fairDoors.filter(v=>(v.from===r.id||v.to===r.id)&&v.axis===axis&&v.position[axis]===n).map(v=>v.position[idx]).sort((l,r)=>l-r);
   let begin:number=lo;for(const end of [...cuts,hi+1.5]){const stop=end-1.5;if(stop>begin+.01){
    const x=axis==='x'?n:(begin+stop)/2,zz=axis==='z'?n:(begin+stop)/2;
    box(0x73847e,x,.71,zz,axis==='x'?.14:stop-begin,1.42,axis==='z'?.14:stop-begin,true);
    box(cream,x,1.44,zz,axis==='x'?.16:stop-begin,.06,axis==='z'?.16:stop-begin);}
    begin=end+1.5;}
  }
  sign(displayText(r.name),word('short'),mid,2.75,c+.24,0,3.2);
  for(let i=0;i<7;i++){const x=a+.7+(h-a-1.4)*i/6,y=3.22-.35*Math.sin(i*Math.PI/6);box(ink,x,y+.11,c+.44,(h-a)/6,.03,.03);box(i%2?gold:red,x,y,c+.44,.13,.17,.13);}
 }
 const entrance=group(8.9,0,43.35,office);
 for(let i=0;i<4;i++)solid(entrance,cylinder,gold,(i%2-.5)*.34,.035,i*.28-.64,.10,.018,.14);
 o.sign(word('short'),word('entry'),8.9,1.65,44.10,Math.PI,1.58);o.box(wood,10.6,.53,43.58,1.35,.11,.63,true);
 const painted=group(8.92,.039,42.96,office);
 solid(painted,sphere,0xceb48a,0,0,.02,.22,.007,.40);part(painted,0xceb48a,.17,0,.37,.15,.01,.32).rotation.y=.25;
 for(const dx of [-.17,.17])for(const dz of [-.24,.18])part(painted,0xceb48a,dx,0,dz,.085,.014,.21);
 const giftStar=star(office,10.6,.89,43.55,.32),giftBell=solid(office,cone,gold,10.58,.82,43.52,.16,.27,.16);giftBell.rotation.z=Math.PI;
 const wheelMarks=group(10.65,0,42.63,office);for(const x of [-.24,.24])part(wheelMarks,ink,x,.03,0,.06,.02,1.3);o.finish();
 desk(-26,-204.65);for(let i=0;i<6;i++){box(ink,-26.74+i*.29,1.57,-204.7,.18,.25,.12);box(cream,-26.74+i*.29,1.58,-204.61,.14,.16,.04);}
 const carousel=group(-13.7,0,-204.2);solid(carousel,cylinder,red,0,.18,0,2.25,.36,2.25);solid(carousel,cone,teal,0,3.04,0,2.48,.97,2.48);solid(carousel,cylinder,cream,0,2.59,0,2.43,.11,2.43);
 const mounts:THREE.Group[]=[];for(let i=0;i<6;i++){const a=i*Math.PI/3,x=1.63*Math.cos(a),z=1.63*Math.sin(a);const p=group(x,.38,z,carousel);p.rotation.y=-a;mounts.push(p);
  part(p,gold,0,1.1,0,.058,2.2,.058);if(i!==3){const m=horse(p,0,0,.59);m.g.position.y=.36;}else part(p,red,0,.88,0,.28,.09,.35);}
 const floorPlate=part(root,iron,-15.8,.055,-200,1.25,.10,.89);for(let i=0;i<4;i++)box(gold,-16.18+i*.24,.123,-200,.09,.025,.11);
 const four=horse(root,-15.5,-201),saddle=part(four.g,cream,.241,.82,-.02,.04,.27,.32);
 const plateInk=group(.265,.82,-.02,four.g);part(plateInk,ink,0,.015,.038,.008,.11,.018);part(plateInk,ink,0,-.03,-.018,.008,.15,.015);part(plateInk,ink,0,-.025,.012,.008,.017,.078);
 desk(-16.6,-192.5);const wedge=solid(root,cone,wood,-16.6,1.06,-192.42,.36,.29,.20);
 for(const b of boards){box(gold,b.x,.035,b.z,2.65,.06,.56);for(const dx of [-1,1])box(teal,b.x+dx,.071,b.z,.11,.018,.30);}
 const narti=panel(-15.15,1.85,-190.1,2.4,1.05);const photo=panel(-15.8,1.68,-181.6,1.4,.78);desk(-11.3,-184.65);
 const boothPanel=panel(-11.25,1.82,-184.85,1.68,.73);
 const hand=group(-11.48,1.47,-184.57);part(hand,0xb99280,0,0,.43,.15,.14,.87);for(let i=0;i<4;i++)part(hand,0xc5a18a,(i-1.5)*.047,.02,.94,.037,.046,.26-i*.024);
 const stubs=[0,1,2].map(i=>part(root,cream,-11.77+i*.32,1.53,-184.46,.17,.25,.03));
 const music=panel(-2.4,1.80,-192.12,2.19,.97);desk(-2.4,-192.18,2.15);
 const fans=Array.from({length:6},(_,i)=>{const x=-3.65+i*.46,h=1.43+i%3*.22;box(gold,x,h/2,-192.86,.19,h,.25);const fan=group(x,h+.30,-192.7);
 for(let j=0;j<4;j++){const blade=group(0,0,0,fan);blade.rotation.z=j*Math.PI/2;part(blade,red,0,.095,0,.09,.16,.035);}return fan;});
 const silks=[0,1].map(i=>part(root,i?cream:0xc3b1a1,-2.9+i*1.15,1.20,-180.18,1.32,1.88,.065));
 const umbrella=group(-2.5,0,-181);part(umbrella,ink,0,.8,0,.046,1.60,.05);solid(umbrella,cone,red,0,1.65,0,.47,.30,.47);const shadow=part(root,ink,-2.36,1.09,-180.13,.44,1.12,.015);
 const bridge=[0,1].map(i=>part(root,gold,9.1,.097,-184.4+(i-.5)*.83,5.95,.065,.26));
 for(let i=0;i<11;i++)box(0x725e50,6.1+i*.58,.033,-184.4,.48,.064,19.8);
 const bridgeBell=solid(root,cone,gold,13.2,1.34,-188.5,.19,.27,.19);box(wood,13.25,.73,-188.75,.11,1.46,.11);
 const panels=panel(0,2.05,-205,4.4,1.63);desk(0,-205.6,3.8);const trolley=cart(6,-204.1),cartStar=star(trolley,0,1.2,0,.42);
 const arch=group(16.5,0,-202);for(const z of [-1.5,1.5])part(arch,red,0,1.59,z,.23,3.16,.25);part(arch,gold,0,3.05,0,.25,.23,3.2);
 const gateLeaf=group(16.5,0,-203.5);part(gateLeaf,teal,0,.75,1.47,.14,1.44,2.92);
 for(let i=0;i<7;i++)box(gold,14+i*.84,.045,-202+(i%2-.5)*.35,.15,.031,.23);
 const paradeCart=cart(18.9,-198.9);const restBell=solid(root,cone,gold,-16.35,1.13,-192.5,.16,.20,.16);
 for(const id of ['rack','ride','plate','bench','palm','photo','booth','roll','silk','rails','bell','mural','cart','gate','decision','back'] as const){
  const p=sites[id];sign(displayText(p.label),word('short'),p.x+.58,2.42,p.z-.61,0,1.48);}
 const ids=Object.keys(sites) as Site[];const interactables:Interactable[]=ids.map(id=>{const p=sites[id];return {id:'fair82_'+id,label:p.label,shortLabel:p.label,hint:line('use'),position:new THREE.Vector3(p.x,p.y,p.z),radius:1.92,enabled:false,onInteract:()=>use(id)};});
 k.finish();let time=0,paint=-2,prev='',lastRoom='';const target=new THREE.Vector3();
 function update(active:boolean,s:FairState,room:string,dt:number,calm:boolean){root.visible=active&&inFair(room);office.visible=active&&room==='parking';
  if(lastRoom!==room||active||prev!==''){ids.forEach((id,i)=>interactables[i].enabled=active&&sites[id].room===room&&available(s,id));lastRoom=room;}
  if(!root.visible&&!office.visible){prev='';return;}
  painted.visible=!s.tracks;giftStar.visible=wheelMarks.visible=s.step===12&&s.choice==='parade';giftBell.visible=s.step===12&&s.choice==='rest';
  if(!root.visible)return;time+=dt;const wave=calm?0:Math.sin(time*2.1);
  carousel.rotation.y=calm?s.platform*Math.PI/3:time*.30;mounts.forEach((m,i)=>m.position.y=.38+(calm?0:.08*Math.sin(time*1.6+i)));
  floorPlate.rotation.x=s.step>=3?-.39:s.platform===3?.12+.05*wave:0;wedge.visible=s.wedge>0;
  four.g.visible=s.step>=3;four.g.position.set(s.x,0,s.z);four.g.rotation.y=s.yaw;const fear=s.gap&&!s.bell||s.step===6&&!!s.route;
  four.ears.forEach(e=>e.rotation.x=fear?-1.12:.13);four.wheels[3].position.y=.15+(fear&&!calm?.035*Math.sin(time*14):0);saddle.visible=plateInk.visible=s.plate==='number';
  hand.position.set(s.cart===3?5.9:-11.48,1.47,s.cart===3?-204.46:-184.57);hand.rotation.x=s.catches&&s.step===5?-.3:wave*.16;hand.visible=s.step>=5;
  stubs.forEach((v,i)=>v.visible=i<s.tears);fans.forEach((f,i)=>f.rotation.z=s.route==='organ'&&s.step>=7?0:calm?i:time*3+i);
  silks.forEach((v,i)=>v.position.x=-2.9+i*1.15+(s.route==='screen'&&(s.adjust&(1<<i))?(i?1:-1):0));shadow.visible=!(s.route==='screen'&&s.adjust===3);
  bridge.forEach((v,i)=>v.visible=!!(s.rails&(1<<i)));bridgeBell.visible=s.bell;cartStar.visible=s.cart>0;gateLeaf.rotation.y=s.propped?1.55:0;
  paradeCart.visible=s.choice==='parade';if(paradeCart.visible&&s.follow)paradeCart.position.set(s.x-.8,0,s.z-1.16);
  restBell.visible=s.unbell;const signature=[s.step,s.panels,s.adjust,s.turned,s.plate,s.tears,room].join('/');
  if(signature!==prev||time-paint>.24){prev=signature;paint=time;
   for(const [pic,id] of [[narti,'palm'],[photo,'photo'],[boothPanel,'booth'],[music,'roll'],[panels,'mural']] as const)if(sites[id].room===room){panorama(pic.ctx,id,s,time,calm);pic.tex.needsUpdate=true;}}
 }
 function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){if(!root.visible)return null;
  for(const [m,id,dy] of [[four.g,'four',1],[hand,'ripper',0],[narti.mesh,'painter',0]] as const){if(!m.visible)continue;m.getWorldPosition(target);target.y+=dy;
   if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,ndcMargin:.7,maxDistance:7}).captured)return {id:'fair82_'+id,title:line(id),category:'horror' as const};}return null;}
 return {update,photoSubject,interactables,colliders:[...k.colliders,...o.colliders]};
}
