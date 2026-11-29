import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {line,type Copy} from './rally-script';
import {rallyRooms,rallyDoors,sites,standHeight,inRally,type Site} from './rally-layout';
import {available,court,judgeZ,replayFrame,type RallyState} from './rally-case';
import {displayText} from './language';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import type {Interactable} from './types';

const green=0x336860,navy=0x243a40,brass=0xe1b45b,cream=0xf5e8cb,red=0xbb685a,wood=0x9f7958,ink=0x273436,teal=0x73ac9d;
const clamp=(a:number)=>Math.max(0,Math.min(1,a));
export function buildRally(scene:THREE.Scene,onUse:(id:Site)=>void){
 const root=new THREE.Group(),parking=new THREE.Group();scene.add(root,parking);
 const skylight=new THREE.HemisphereLight(0xffe4bc,0x82a89d,1.52),courtLight=new THREE.DirectionalLight(0xffebc7,.84);
 courtLight.position.set(-3.4,6.5,3.1);root.add(skylight,courtLight,courtLight.target);
 const kit=createRoomScenery(root),out=createRoomScenery(parking),{box,part,sign,wallX,wallZ}=kit;
 const word=(k:Copy)=>displayText(line(k));
 function group(x:number,z:number,parent=root){const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);return g;}
 const tube=new THREE.TorusGeometry(1,.078,5,24),cone=new THREE.ConeGeometry(.16,.28,10,1,true);
 const materials=new Map<number,THREE.MeshLambertMaterial>();
 function mesh(parent:THREE.Object3D,geometry:THREE.BufferGeometry,color:number){
  if(!materials.has(color))materials.set(color,new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.22,side:THREE.DoubleSide}));
  const m=new THREE.Mesh(geometry,materials.get(color));parent.add(m);return m;
 }
 function shuttle(parent:THREE.Group,size=1){
  const g=new THREE.Group();parent.add(g);const feathers=mesh(g,cone,cream);feathers.rotation.z=Math.PI;
  const tip=part(g,brass,0,-.18,0,.12,.10,.12);tip.rotation.z=.35;g.scale.setScalar(size);return g;
 }
 function racket(parent:THREE.Group,x:number,y:number,z:number,color=brass){
  const g=new THREE.Group();parent.add(g);g.position.set(x,y,z);
  part(g,wood,0,-.20,0,.055,.45,.055);const rim=mesh(g,tube,color);rim.position.y=.25;rim.scale.set(.21,.28,.18);
  for(let i=-1;i<=1;i++){part(g,cream,i*.085,.25,0,.012,.44,.015);part(g,cream,0,.25+i*.10,0,.33,.012,.015);}return g;
 }
 function figure(x:number,z:number,color:number,faceless=false){
  const g=group(x,z);part(g,color,0,1.05,0,.49,.64,.31);part(g,faceless?ink:0xbf967e,0,1.58,0,.36,.41,.31);
  part(g,navy,0,1.81,-.02,.39,.12,.33);const arm=part(g,color,.31,1.14,.02,.14,.53,.16);
  part(g,color,-.31,1.14,.02,.14,.52,.16);
  const legs=[-1,1].map(side=>part(g,navy,side*.137,.41,0,.18,.81,.19));const shoes=[-1,1].map(side=>part(g,cream,side*.137,.08,.04,.19,.14,.29));
  return {g,arm,legs,shoes};
 }
 function plaque(id:Site,yaw=0,w=2.1){
  const t=sites[id];return sign(displayText(t.label),word('short'),t.x,Math.max(1.97,t.y+.76),t.z-.44*Math.cos(yaw),yaw,w);
 }
 function desk(x:number,z:number,w:number){box(wood,x,.85,z,w,.15,.68,true);for(const dx of [-1,1])box(navy,x+dx*(w/2-.14),.4,z,.17,.8,.54,true);}
 // Parking entrance faces the central walking lane.
 out.box(navy,-.8,1.52,45.39,2.52,1.57,.11);out.box(green,-.8,1.5,45.28,2.27,1.27,.08);
 out.box(cream,-.8,1.2,45.18,1.87,.035,.036);const frozen=shuttle(parking,.67);frozen.position.set(-.8,1.62,45.04);
 out.sign(word('title'),word('window'),-.8,2.63,45.24,Math.PI,2.82);out.box(green,-3.15,1.26,45.35,1.6,2.52,.12);out.sign(word('entry'),'◀',-3.15,1.81,45.24,Math.PI,1.38);const nextNightLight=out.part(parking,0xffe3a0,-.8,2.02,45.12,1.98,.11,.06);
 const parkBench=out.part(parking,wood,-.8,1.13,45.05,1.61,.09,.32);out.finish();
 for(const r of rallyRooms){
  const b=r.bounds,w=b.maxX-b.minX,d=b.maxZ-b.minZ,x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;
  box(r.color,x,-.08,z,w,.16,d);if(r.id!=='yard76')box(0x7c8980,x,3.60,z,w,.13,d);
  if(r.id!=='final76')for(const dx of [-2,2])box(cream,x+dx,3.50,z,.16,.08,2.1);
  sign(displayText(r.name),word('short'),b.minX+1.9,2.92,b.minZ+.15,0,2.8);
 }
 wallZ(52,-32,32,navy);wallZ(68,-32,32,navy);wallX(-32,52,68,navy);wallX(32,52,68,navy);wallZ(60,-4,4,navy);
 for(const x of [-24,-16,-4,4,12,24]){
  let start=52;for(const d of rallyDoors.filter(d=>d.position.x===x)){const z=d.position.z;wallX(x,start,z-1.30,navy);start=z+1.30;box(wood,x,3.12,z,.22,.48,2.60);}
  wallX(x,start,68,navy);
 }
 function doorPanel(id:Site){const t=sites[id];box(green,t.x,1.21,t.z+.68,1.62,2.42,.12);plaque(id,Math.PI,1.7);}
 doorPanel('back');doorPanel('quick');doorPanel('hook');
 desk(-28,53.5,3.8);for(let i=0;i<3;i++){box(brass,-29+i,.99,53.54,.29,.15,.24);box(brass,-29+i,1.22,53.54,.11,.35,.11);box(brass,-29+i,1.44,53.54,.37,.22,.24);}
 box(0x628a86,-28,1.80,52.56,2.8,1.1,.09);box(cream,-28,1.40,52.78,1.75,.034,.06);
 const mirrorShuttle=shuttle(root,.73);mirrorShuttle.position.set(-28,1.48,53.75);
 box(brass,-28,.023,56.65,1.28,.046,1.14);const floorRacket=racket(root,-28,.07,56.65);floorRacket.rotation.x=-Math.PI/2;
 plaque('photo');sign('20  –  20',word('oldReport'),-25.4,1.29,58.76,0,1.66);
 const secret=part(root,green,-24.31,1.23,60,.14,2.45,2.54);
 desk(-20.7,55.85,2.65);plaque('rack');const racketA=racket(root,-21.39,1.4,55.9,red),racketB=racket(root,-20.25,1.4,55.9,teal);
 const cork=part(root,brass,-20.75,1.22,55.98,.16,.17,.16);box(cream,-20.75,1.72,55.98,.015,.76,.015);
 for(let i=0;i<4;i++)box(i%2?teal:wood,-23+i*1.75,.65,52.75,1.35,1.30,.72,true);
 for(const center of [-10,18]){
  box(green,center,.018,60,8.3,.032,11.7);
  for(const dx of [-3.96,0,3.96])box(cream,center+dx,.046,60,.045,.033,11.2);
  for(const z of [54.4,57.1,60,62.9,65.6])box(cream,center,.047,z,7.95,.033,.048);
  for(const dx of [-3.25,3.25])box(navy,center+dx,.81,59.4,.12,1.62,.12,true);
  box(cream,center,1.57,59.4,6.63,.075,.06);
  for(let j=0;j<4;j++)box(navy,center,1.02+j*.15,59.4,6.47,.02,.025);
  for(let j=-10;j<=10;j++)box(navy,center+j*.30,1.29,59.4,.017,.52,.019);
  box(brass,center,.064,64.25,1.2,.023,.12);
  sign(center===18?'20  —  20':word('ajeng'),word(center===18?'finalCourt':'warm'),center,2.63,52.18,0,3.55);
  for(const side of [-1,1]){
   box(side<0?red:teal,center+side*3.5,2.18,52.18,.85,1.55,.06);
   box(cream,center+side*3.5,2.29,52.23,.37,.085,.04);
   box(wood,center+side*3.9,.45,54.04,1.7,.18,.50);
  }
 }
 const ajeng=figure(-10,56.6,teal),opponent=figure(18,55.8,navy,true),otherFace=part(opponent.g,0xc59980,0,1.59,.167,.31,.34,.033);
 const ajengRacket=racket(ajeng.g,.39,.99,.17),rivalRacket=racket(opponent.g,.4,1,.15,red);
 const ball=shuttle(root),ring=mesh(root,tube,brass),shadow=mesh(root,new THREE.CircleGeometry(.51,24),ink);
 ring.rotation.x=shadow.rotation.x=-Math.PI/2;const floorMark=part(root,cream,0,.075,0,.19,.04,.19);
 // A narrow stepped aisle gives the unfolded banks an actual crossing surface.
 const barriers:THREE.Box3[]=[],blocks:THREE.Mesh[]=[];
 for(const x of [-1.6,.83]){
  wallX(x,52,55.03,wood);wallX(x,57.32,60,wood);
  const panel=part(root,red,x,.95,56.18,.24,1.9,2.3);blocks.push(panel);
  const bound=new THREE.Box3();kit.colliders.push(bound);barriers.push(bound);
 }
 for(let i=0;i<14;i++){const x=-3.39+i*.50,h=standHeight(x,56);box(wood,x,h/2,56.03,.50,Math.max(.025,h),4.98);box(brass,x-.22,h+.011,56.03,.045,.021,4.85);}
 plaque('seatA');plaque('seatB');plaque('perch');
 box(cream,0,.035,64,.11,.06,7.45);for(let j=0;j<13;j++)box(cream,.14,.05,60.7+j*.51,.14,.03,.08);
 const mat=part(root,teal,-2.35,.057,64,1.66,.09,1.54);
 const crossMark=[-.77,.77].map(angle=>{const m=part(root,brass,0,.095,64,.07,.045,.64);m.rotation.y=angle;return m;});
 const judge=figure(0,64,0xa7a299);const chalkDust=part(root,cream,0,.08,64,.44,.07,.36);
 for(let i=0;i<2;i++){box(ink,2.05+i*.35,.043,65.1,.10,.07,.73);box(wood,2.05+i*.35,1.02,67.79,.17,.29,.07);}
 plaque('prints',Math.PI);
 desk(8.68,54.2,4.45);plaque('rail');plaque('score');desk(9.65,66.05,2.33);plaque('report',Math.PI);
 const tableCards=[0,1,2].map(i=>{const m=part(root,cream,6.97+i*.46,.97,54.24,.38,.09,.36);m.material=m.material.clone();return m;});
 const numberSigns=new Map<string,THREE.Object3D>();
 for(let i=18;i<=21;i++)for(const side of ['home','away'] as const){numberSigns.set(side+i,sign(String(i),word(side),side==='home'?9.56:10.27,1.38,53.9,0,.71));}
 // Miniature silhouettes make the testimony visible from both routes and through the booth glass.
 function memory(x:number,z:number,yaw:number){
  const g=group(x,z);g.rotation.y=yaw;part(g,0x324a50,0,1.62,0,2.65,1.20,.09);part(g,brass,.93,1.58,.09,.41,.89,.07);
  const bodies=[-.59,-.24].map(dx=>part(g,cream,dx,1.55,.15,.15,.43,.09));
  const heads=[-.59,-.24].map(dx=>part(g,cream,dx,1.86,.15,.15,.15,.09));
  const sticks=[-.46,-.11].map(dx=>part(g,brass,dx,1.55,.19,.055,.35,.06));return {g,bodies,heads,sticks};
 }
 const memories=[memory(2.36,52.55,0),memory(2.3,67.76,Math.PI),memory(7.55,52.55,0)];
 const bench=group(21.6,59.03);part(bench,wood,0,.48,0,1.75,.20,.54);for(const x of [-.65,.65])part(bench,navy,x,.22,0,.15,.44,.40);
 const laid=racket(bench,.36,.62,0,brass);laid.rotation.x=-Math.PI/2;const otherLaid=racket(bench,-.4,.63,0,red);otherLaid.rotation.x=-Math.PI/2;
 const handle=part(root,brass,23.68,1.13,62,.08,.11,.44);
 const lamps=[-2,2].map(dx=>part(root,cream,18+dx,3.40,62,.31,.11,2));
 const dark=new THREE.Mesh(new THREE.PlaneGeometry(11.8,15.8),new THREE.MeshBasicMaterial({color:0x12252e,transparent:true,opacity:0,depthWrite:false}));dark.position.set(18,.082,60);dark.rotation.x=-Math.PI/2;root.add(dark);
 wallZ(58.1,24,25.7,wood);wallZ(58.1,30.25,32,wood);
 const leaves=[group(25.7,58.1),group(30.25,58.1)],leafBounds:THREE.Box3[]=[];
 leaves.forEach((g,i)=>{const dir=i?-1:1;part(g,green,dir*1.13,1.2,0,2.26,2.4,.13);part(g,brass,dir*1.89,1.0,.12,.29,.11,.09);const b=new THREE.Box3();kit.colliders.push(b);leafBounds.push(b);});
 const crew=[figure(26.9,55.1,teal),figure(28,54.6,red),figure(29,55,wood)];
 const trophies=[racket(root,-30.3,1.32,53.62),racket(root,-29.84,1.32,53.62,red)],keyRing=mesh(root,tube,brass);keyRing.position.set(-30,1.37,53.62);keyRing.scale.setScalar(.17);
 const keyTeeth=part(root,brass,-29.97,1.10,53.62,.085,.32,.06);
 const ids=Object.keys(sites) as Site[];
 const interactables:Interactable[]=ids.map(id=>{const t=sites[id];return {id:'rally76_'+id,label:t.label,shortLabel:t.label,hint:'E / Interaksi',radius:1.88,position:new THREE.Vector3(t.x,t.y,t.z),enabled:false,onInteract:()=>onUse(id)};});
 kit.finish();
 const target=new THREE.Vector3();let blackout=0;
 let lastSeats=-1,lastAngle=-1,secondAngle=-1;
 function syncBarriers(s:RallyState){
  if(lastSeats!==s.seats){lastSeats=s.seats;
  blocks.forEach((m,i)=>{const open=s.seats>i;m.position.y=open?.14:1.0;m.scale.y=open?.22:2.0;
   if(open)barriers[i].makeEmpty();else barriers[i].setFromCenterAndSize(m.position,m.scale);});
  }
  const first=clamp(s.doorTime/1.65),second=s.latched?1:0;
  if(first===lastAngle&&second===secondAngle)return;
  lastAngle=first;secondAngle=second;const angles=[first,second];
  leaves.forEach((g,i)=>{g.rotation.y=angles[i]*(i?-1:1)*1.48;
   if(angles[i]>.92)leafBounds[i].makeEmpty();else leafBounds[i].setFromObject(g);});
 }
 function update(active:boolean,s:RallyState,room:string,p:{x:number;z:number},dt:number,reduced:boolean){
  root.visible=active&&inRally(room);parking.visible=active&&room==='parking';
  ids.forEach((id,i)=>interactables[i].enabled=active&&sites[id].room===room&&available(s,id));
  syncBarriers(s);
  frozen.position.y=s.step>=11?.62:1.62;
  if(!root.visible&&!parking.visible)return;
  const epilogue=parking.visible&&s.step===12;nextNightLight.visible=epilogue&&s.gift==='keys';parkBench.visible=epilogue&&s.gift==='pair';
  // The park-side window frames the two figures sitting together or the returning practice crew.
  const gymScene=epilogue?parking:root;
  for(const f of [ajeng.g,opponent.g,...crew.map(a=>a.g)])if(f.parent!==gymScene)gymScene.add(f);
  if(!root.visible&&!epilogue)return;
  secret.visible=!s.aligned;
  const elapsed=s.testAge,osc=Math.sin(elapsed*6)*Math.exp(-elapsed*.65);
  cork.position.x=-20.75+(s.lastTest==='B'?osc*.62:0);cork.rotation.y=s.lastTest==='A'?elapsed*9:0;
  racketA.rotation.z=s.lastTest==='A'?osc*.33:0;racketB.rotation.z=s.lastTest==='B'?osc*.33:0;
  ring.visible=shadow.visible=floorMark.visible=ball.visible=root.visible&&s.playing&&(room==='warm76'||room==='final76');
  if(ball.visible){const c=court(s,room),incoming=clamp(s.flight/c.duration),t=s.returning?clamp(s.flight/.85):incoming;
   const fromX=s.returning?c.x:c.center,toX=s.returning?c.center+(s.lastAim==='left'?-2:2):c.x;
   ball.position.set(fromX+(toX-fromX)*t,1.05+(c.high?2.0:1.12)*Math.sin(t*Math.PI),s.returning?c.z+(56-c.z)*t:56+(c.z-56)*t);
   ball.rotation.z=(s.returning?-1:1)*(.28+t);ring.position.set(c.x,.122,c.z);ring.scale.setScalar(.50+(1-incoming)*.65);shadow.position.set(c.x,.10,c.z);
   floorMark.position.set(c.x,.125,c.z);floorMark.rotation.y=Math.PI/4;
  }
  const atFinal=room==='final76',atYard=room==='yard76';
  ajeng.g.visible=room==='warm76'||atFinal||atYard||epilogue;opponent.g.visible=atFinal||epilogue;
  ajeng.g.position.set(atYard?26.38:atFinal?21.2:-10,0,atYard?56.3+Math.min(2,s.doorTime)*.94:atFinal?58.60:s.misses>=2?58.4:56.3);
  ajeng.arm.rotation.x=s.playing?Math.sin(s.flight*5)*.52:0;ajengRacket.visible=!atYard&&(!atFinal||s.step<9);
  opponent.g.position.set(18+(s.lastAim==='left'?-.85:.85),0,56.65);opponent.g.rotation.z=s.step<10?(s.lastAim==='left'?.22:-.22):0;
  otherFace.visible=s.step>=10;rivalRacket.visible=s.step<10;laid.visible=s.step>=9;otherLaid.visible=s.step>=10;
  if(s.playing&&room==='warm76'&&s.misses>=2)ajengRacket.rotation.z=court(s,room).high?.65:-.65;else ajengRacket.rotation.z=0;
  crossMark.forEach(m=>{m.visible=s.chalkHit>0;m.position.z=s.chalkZ;});
  mat.position.x=s.mat?0:-2.35;judge.g.visible=room==='under76'&&s.step>=4;judge.g.position.z=judgeZ(s);
  chalkDust.position.z=s.mat?63.06:64+2.35*Math.sin((s.judgeTime+.43)*1.3);
  for(const [k,g] of numberSigns)g.visible=k==='home'+s.home||k==='away'+s.away;
  tableCards.forEach((m,i)=>m.material.color.setHex(s.cards[i]==='lights'?0xb0bc89:s.cards[i]==='rackets'?0xd3a665:0x82abb1));
  memories.forEach((v,i)=>{const frame=replayFrame(s,i===2),seen=i===2||s.witness===(i===0?'upper':'lower');v.g.visible=seen;
   const card=frame.card,walk=card==='door'&&!frame.broken?frame.motion:0;
   v.bodies.forEach((m,j)=>{m.position.x=-.59+j*.35+walk*1.02;v.heads[j].position.x=m.position.x;v.sticks[j].position.y=card==='lights'?1.55:1.14;v.sticks[j].rotation.z=card==='lights'?0:1.35;});
  });
  blackout+=((s.step>=9&&s.step<=10?1:0)-blackout)*Math.min(1,dt*(reduced?.95:2.4));
  skylight.intensity=atFinal?1.52-blackout*.66:1.52;courtLight.intensity=atFinal?.84-blackout*.56:.84;dark.material.opacity=blackout*.69;dark.visible=atFinal&&blackout>.005;lamps.forEach(m=>m.visible=blackout<.60);
  handle.rotation.x=s.step===9?Math.sin(s.knockTime>0?s.knockTime*16:performance.now()*.004)*.30:0;
  crew.forEach((f,i)=>{f.g.visible=atYard&&s.step>=10||epilogue&&s.gift==='keys';f.g.position.set(27+i*.96,0,55.20+clamp((s.passTime-i*1.05)/2.6)*8.1);});
  for(const m of trophies)m.visible=s.mounted&&s.gift==='pair';keyTeeth.visible=keyRing.visible=s.mounted&&s.gift==='keys';
  for(const f of [ajeng,opponent]){
   const sits=epilogue&&s.gift==='pair';
   for(const leg of f.legs){leg.rotation.x=sits?-1.22:0;leg.position.y=sits?.62:.41;leg.position.z=sits?.23:0;}
   for(const shoe of f.shoes){shoe.position.y=sits?.44:.08;shoe.position.z=sits?.55:.04;}
  }
  if(epilogue){ajeng.g.visible=opponent.g.visible=s.gift==='pair';ajeng.g.position.set(-1.23,0.93,45.04);opponent.g.position.set(-.45,0.93,45.04);
   for(const f of [ajeng.g,opponent.g]){f.scale.setScalar(.48);f.rotation.y=Math.PI;}
   crew.forEach((f,i)=>{f.g.scale.setScalar(.47);f.g.rotation.y=Math.PI;f.g.position.set(-1.55+i*.68,1.03,45.12);});
  }else{for(const f of [ajeng.g,opponent.g,...crew.map(a=>a.g)]){f.scale.setScalar(1);f.rotation.y=0;}}
 }
 function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
  if(!root.visible)return null;
  for(const [f,name] of [[ajeng,'ajeng'],[judge,'judge'],[opponent,'rival']] as const){
   if(f.g.visible&&checkAnomalyPhotoFraming({camera,target:target.copy(f.g.position).setY(1.6),hasAnomaly:true,colliders,ndcMargin:.63,maxDistance:8}).captured)return {id:'rally76_'+name,title:line(name),category:'horror' as const};
  }return null;
 }
 return {update,syncBarriers,photoSubject,interactables,colliders:[...kit.colliders,...out.colliders]};
}
