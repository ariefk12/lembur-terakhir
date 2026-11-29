import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {dayRooms,dayDoors,sites,inDaycare,type Site} from './daycare-layout';
import {anchor,available,type Daycare,type Node} from './daycare-case';
import {line,type Copy} from './daycare-script';
import {displayText} from './language';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import type {Interactable} from './types';

const wood=0x977354,cream=0xffeac3,mint=0x6dada0,iron=0x344741,honey=0xf4bc50,rose=0xca8881,navy=0x344f68;
function starShape(){
 const shape=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.44:1;
  if(i===0)shape.moveTo(r*Math.cos(a),r*Math.sin(a));else shape.lineTo(r*Math.cos(a),r*Math.sin(a));}
 shape.closePath();return new THREE.ShapeGeometry(shape);
}
export function buildDaycare(scene:THREE.Scene,onUse:(id:Site)=>void){
 const root=new THREE.Group(),lobby=new THREE.Group();scene.add(root,lobby);
 const kit=createRoomScenery(root),outside=createRoomScenery(lobby),{box,part,wallX,wallZ}=kit;
 const text=(key:Copy)=>displayText(line(key));
 outside.box(wood,-12.8,.88,13.95,1.65,.14,.57,true);outside.box(honey,-12.8,1.06,14.10,.29,.24,.24);
 outside.box(iron,-12.8,1.66,13.73,1.14,.62,.08);
 const shutter=outside.part(lobby,mint,-12.8,1.66,13.84,1.1,.55,.07);
 outside.box(mint,-15,1.26,13.76,1.6,2.5,.10);outside.sign(text('title'),text('bell'),-12.8,2.38,13.85,0,2.34);
 const clockFace=outside.sign('00.13',text('clockFace'),-11.12,2.12,13.86,0,1.22);
 const laterFace=outside.sign('00.14',text('clockFace'),-11.12,2.12,13.86,0,1.22);
 outside.sign(text('enter'),'↗',-15,1.70,13.86,0,1.4);outside.finish();
 for(const r of dayRooms){
  const b=r.bounds,w=b.maxX-b.minX,d=b.maxZ-b.minZ,x=(b.maxX+b.minX)/2,z=(b.maxZ+b.minZ)/2;
  box(r.color,x,-.065,z,w,.13,d);box(r.id==='walk75'?navy:0xa8ad99,x,3.53,z,w,.14,d);
  for(let i=b.minZ+1;i<b.maxZ;i+=2)box(wood,x,.008,i,w,.012,.03);
  kit.sign(displayText(r.name),text('short'),b.minX+2,2.85,b.minZ+.14,0,2.6);
 }
 function edge(axis:'x'|'z',at:number,start:number,end:number){
  const along=axis==='x'?'z':'x',wall=axis==='x'?wallX:wallZ;let from=start;
  const cuts=dayDoors.filter(d=>d.axis===axis&&d.position[axis]===at&&d.position[along]>start&&d.position[along]<end).sort((a,b)=>a.position[along]-b.position[along]);
  for(const d of cuts){const c=d.position[along];wall(at,from,c-1.2,iron);from=c+1.2;
   box(wood,d.position.x,3.05,d.position.z,axis==='x'?.23:2.4,.61,axis==='x'?2.4:.23);}
  if(end>from)wall(at,from,end,iron);
 }
 for(const x of [-56,-48,-40,-32,-24])edge('x',x,-43,-27);
 edge('x',-16,-43,-27);edge('x',-9,-35,-27);
 edge('z',-43,-56,-16);edge('z',-27,-56,-9);edge('z',-35,-40,-32);edge('z',-35,-24,-9);
 function board(id:Site,yaw=0,width=1.86){const a=sites[id];kit.sign(displayText(a.label),'◇',a.x,1.85,a.z-.23*Math.cos(yaw),yaw,width);}
 function desk(x:number,z:number,w=1.6){box(wood,x,.84,z,w,.15,.62,true);for(const dx of [-1,1])box(iron,x+dx*(w/2-.13),.39,z,.15,.78,.52,true);}
 function group(x:number,z:number){const g=new THREE.Group();g.position.set(x,0,z);root.add(g);return g;}
 const star=starShape();
 function emblem(parent:THREE.Object3D,x:number,y:number,z:number,r:number,color:number,floor=false){
  const mesh=new THREE.Mesh(star,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));mesh.position.set(x,y,z);mesh.scale.setScalar(r);if(floor)mesh.rotation.x=-Math.PI/2;parent.add(mesh);return mesh;
 }
 board('back',Math.PI);board('quick',Math.PI);desk(-52,-41.9,2.4);board('papers');desk(-54.4,-39);board('drawer');
 for(const x of [-52.45,-51.6])box(cream,x,.94,-41.9,.63,.04,.43);
 for(const [id,x] of [['back',-54.1],['quick',-50.2]] as const){box(id==='back'?mint:wood,x,1.22,-27.19,1.45,2.44,.10);box(honey,x+.43,1,-27.27,.12,.13,.10);}
 desk(-45.4,-38.3,1.9);board('soles');for(let i=0;i<6;i++){box(i%2?mint:rose,-46.15+i*.29,.98,-38.3,.16,.11,.36);}
 for(let i=0;i<4;i++){const x=-46.7+i*1.3;box(wood,x,1.03,-42.55,1.22,2.03,.48,true);box(mint,x,1,-42.27,1.03,1.77,.035);box(honey,x+.3,1.1,-42.21,.09,.12,.05);}
 for(const k of ['mat','frame'] as const){const [x,z]=anchor(k);box(k==='mat'?mint:wood,x,.025,z,1.48,.05,1.2);emblem(root,x,.056,z,.43,honey,true);}
 for(const x of [-38.55,-33.55])box(mint,x,.04,-39,2.05,.08,1.82);
 const runner=part(root,0xead4aa,-36,.07,-39,4.9,.07,1.48);
 for(const x of [-37.8,-35,-33.2]){box(rose,x,.19,-41.65,1.4,.38,1.0,true);box(cream,x,.44,-41.89,1.16,.12,.40);}
 board('rug');board('napEnd');board('duck');board('playEnd');box(navy,-36,.055,-28.97,5.8,.09,.09);
 for(let i=0;i<4;i++)box(i%2?rose:mint,-37.7+i*.77,.23,-33.82,.55,.46,.52,true);
 const toy=group(-38.5,-31);part(toy,honey,0,.37,0,.46,.36,.30);part(toy,honey,.17,.60,0,.25,.25,.24);part(toy,rose,.34,.58,0,.13,.07,.16);
 // The child aperture has a low lintel. The separate adult gate rises only after she pulls its cord.
 wallX(-27.7,-43,-38.77,wood);wallX(-27.7,-37.83,-36.75,wood);wallX(-27.7,-34.35,-27,wood);
 box(rose,-27.7,2.16,-38.3,.38,2.34,.94,true);box(wood,-27.7,3.08,-35.55,.23,.56,2.4);
 const adultGate=part(root,mint,-27.7,1.34,-35.55,.20,2.68,2.4),gateBounds=new THREE.Box3();kit.colliders.push(gateBounds);
 const curtain=part(root,rose,-29.9,1.25,-37.25,1.35,2.38,.07);
 box(honey,-29.1,.04,-36.2,1.65,.065,.14);box(honey,-26.2,1.24,-38.23,.06,2.4,.06);board('curtain');
 for(let i=0;i<5;i++)box(i%2?rose:cream,-31.5+i*.70,.32,-41.76,.67,.64,.71,true);
 desk(-20,-40.8,3.45);board('switches');board('carbon');box(cream,-18.8,.95,-40.8,.70,.045,.42);
 const glass=new THREE.Mesh(new THREE.PlaneGeometry(3.6,1.25),new THREE.MeshBasicMaterial({color:0xbcf1e6,transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false}));glass.position.set(-20.1,1.63,-41.12);root.add(glass);
 for(const x of [-21.92,-18.28])box(wood,x,1.54,-41.14,.09,2.04,.15,true);
 const lamp=part(root,honey,-20.9,1.21,-40.8,.21,.27,.20);
 board('shortcut',Math.PI);box(honey,-18.1,1.09,-27.65,.37,.12,.14);
 for(const x of [-22.9,-20.4,-17.6])box(wood,x,1.54,-27.35,.16,3.08,.22,true);
 const ceiling=part(root,cream,-20,3.36,-31,.54,.07,3.7);
 const darkFloor=part(root,0x263a42,-20,.025,-31,7.8,.028,7.8);
 const prints=(['canopy','star1','star2','star3'] as Node[]).map(k=>{const [x,z]=anchor(k);return emblem(root,x,.064,z,.49,0xb9ffcf,true);});
 desk(-13.7,-28.1,2.3);board('trays',Math.PI);board('latch',Math.PI);board('umbrella');
 for(const x of [-14.25,-12.95]){box(navy,x,1.75,-27.18,1.12,1.1,.09);box(cream,x,.95,-28.10,.79,.05,.43);}
 const handle=part(root,honey,-11.4,1.12,-27.8,.35,.09,.09);
 const umbrella=new THREE.Mesh(new THREE.ConeGeometry(.93,.46,8),new THREE.MeshLambertMaterial({color:0xc57d6c}));umbrella.position.set(-11.5,2.12,-32.6);root.add(umbrella);
 box(wood,-11.5,1.02,-32.6,.06,1.95,.06);
 function person(x:number,z:number,color:number,scale=1){
  const g=group(x,z);g.scale.setScalar(scale);part(g,color,0,1.04,0,.48,.65,.29);part(g,0xcbaa90,0,1.62,0,.35,.42,.31);part(g,iron,0,1.85,-.025,.38,.13,.32);
  for(const dx of [-.12,.12]){part(g,navy,dx,.39,0,.16,.77,.21);part(g,color,dx*2.5,1.08,0,.13,.48,.16);part(g,iron,dx*.70,1.66,.16,.049,.04,.015);}
  return g;
 }
 const child=person(-45,-35.6,navy,.67);emblem(child,0,1.09,.16,.17,honey);const palm=part(child,cream,.33,1.64,.06,.16,.24,.11);
 const teacher=person(-20.7,-41.64,mint);const wrist=part(teacher,honey,.34,1.1,.13,.12,.15,.12);
 const visitor=person(-11.6,-27.62,rose);const coat=group(-35,-41.9);
 part(coat,honey,0,1,0,.65,1.17,.33);part(coat,honey,0,1.77,0,.49,.46,.38);part(coat,0x1f292a,0,1.77,.20,.32,.28,.028);
 for(const dx of [-.40,.40])part(coat,honey,dx,1.16,0,.16,.74,.22);
 const drops=[0,1,2,3].map(()=>part(root,0x97d5d1,0,.25,0,.11,.10,.22));
 const hand=part(root,honey,0,1.15,0,.38,.08,.12);
 const ids=Object.keys(sites) as Site[];
 const interactables:Interactable[]=ids.map(id=>{const t=sites[id];return {id:'daycare75_'+id,label:t.label,shortLabel:t.label,hint:'E / Interaksi',position:new THREE.Vector3(t.x,t.y,t.z),radius:1.82,enabled:false,onInteract:()=>onUse(id)};});
 kit.finish();let activeRoom='',lastState:Daycare|undefined;let clock=0;
 const aim=new THREE.Vector3();
 function seesChild(cam:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
  return root.visible&&child.visible&&checkAnomalyPhotoFraming({camera:cam,target:aim.set(child.position.x,.96,child.position.z),colliders,hasAnomaly:true,maxDistance:8,ndcMargin:.97}).captured;
 }
 function update(active:boolean,s:Daycare,room:string,dt:number,reduced:boolean){
  activeRoom=room;lastState=s;root.visible=active&&inDaycare(room);lobby.visible=active&&room==='canteen';
  ids.forEach((id,i)=>interactables[i].enabled=active&&sites[id].room===room&&available(s,id));
  clockFace.visible=s.step<12;laterFace.visible=s.step===12;shutter.position.x=s.peek?-13.86:-12.8;
  adultGate.position.y=s.gate?4.67:1.34;if(s.gate)gateBounds.makeEmpty();else gateBounds.setFromCenterAndSize(adultGate.position,adultGate.scale);
  if(!root.visible)return;
  clock+=dt;child.visible=s.step>=3&&s.step<11;child.position.set(s.x,0,s.z);
  const next=s.queue[0];if(next){const [x,z]=anchor(next);child.rotation.y=Math.atan2(x-s.x,z-s.z);}
  else if(s.step===3)child.rotation.y=Math.PI/2;
  child.scale.y=next==='cord'||next==='hole'?.32:.67;palm.visible=s.ack>0;
  teacher.visible=s.step>=6;teacher.position.set(s.book?s.tatikX:-20.7,0,s.book?s.tatikZ:-41.7);
  wrist.position.y=s.escorted?1.25+Math.sin(clock*4)*.03:s.pulse%2?1.05:1.43;lamp.visible=s.pulse%2===0||s.step>=7;
  runner.visible=s.runner;curtain.scale.x=s.curtain?.14:1.35;visitor.visible=s.step>=9;
  visitor.position.set(s.step>=11?-11.7:-12.9,0,s.step>=11?-32.8:-27.62);umbrella.visible=s.step>=11;
  const black=s.step>=8;ceiling.visible=!black;darkFloor.visible=black;
  prints.forEach((m,i)=>{m.visible=black&&s.leading&&i<=s.stars+(next?.startsWith('star')?1:0);
   const age=i===s.stars?s.trailAge:s.trailAge+5*(s.stars-i);if(!reduced&&i<s.stars&&age>12)m.visible=false;m.material.color.setHex(reduced?0xdeffce:age<7?0xa6ffd4:0x649187);});
  toy.position.set(s.noise==='window'?-38.5+Math.min(4.85,s.noiseAge*1.9):s.noise==='exit'?-33.6:-38.5,0,s.noise==='window'?-28.97:-31);
  const terrace=s.step>=9&&room==='terrace75',isNap=s.noise==='boards';
  const wx=terrace?-14.27:s.noise==='exit'?-33.2:-35.35,wz=terrace?-27.58:isNap?-42.1:-27.95;
  coat.visible=terrace||s.noise!==''&&room===(isNap?'nap75':'play75')&&s.noiseAge>.7;
  coat.position.set(wx,0,wz);coat.rotation.y=terrace?Math.PI:Math.atan2(toy.position.x-wx,toy.position.z-wz);
  drops.forEach((m,i)=>{m.visible=terrace||s.noise!==''&&s.noiseAge>i*.16;m.position.set(wx+i*.20-.40,.055,wz+(isNap?.54:-.54));});
  hand.visible=coat.visible||s.noise!=='';hand.position.set(wx,1.18-Math.min(.21,s.noiseAge*.2),wz+.21);handle.rotation.z=s.correct?-.55:0;
 }
 function photoSubject(cam:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
  if(!root.visible||!lastState)return null;
  for(const [g,name,id,h] of [[child,'nisa','child',.96],[teacher,'caregiver','tatik',1.56],[coat,'rain','coat',1.6]] as const)
   if(g.visible&&checkAnomalyPhotoFraming({camera:cam,target:aim.copy(g.position).add(new THREE.Vector3(0,h,0)),hasAnomaly:true,colliders,ndcMargin:.67,maxDistance:7}).captured)return {id:'daycare75_'+id,title:line(name),category:'horror' as const};
  return null;
 }
 return {update,seesChild,photoSubject,interactables,colliders:[...kit.colliders,...outside.colliders]};
}
