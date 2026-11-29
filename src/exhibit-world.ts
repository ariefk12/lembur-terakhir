import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {getRoomAt} from './rooms';
import {exhibitRooms,exhibitDoors,spots,inExhibit,type Spot} from './exhibit-layout';
import {goalFurniture,type ExhibitState} from './exhibit-case';
import {line,type Copy} from './exhibit-script';
import type {Interactable} from './types';
import {checkAnomalyPhotoFraming} from './scanner-logic';

const iron=0x384841,oak=0x8c6748,paper=0xe7ddbb,brass=0xdaac56,teal=0x559a92,ink=0x334048,red=0xb46b55;
const shoe={x:12,z:-38.18};
export function buildExhibit(scene:THREE.Scene,onUse:(id:Spot)=>void){
 const root=new THREE.Group(),atrium=new THREE.Group();scene.add(root,atrium);root.name=line('title');atrium.name=line('exhibit');
 const kit=createRoomScenery(root),lobby=createRoomScenery(atrium);
 const {box,part,sign,wallX,wallZ}=kit;
 lobby.box(oak,-.3,.47,15.25,1.88,.94,1.02,true);lobby.box(paper,-.3,.98,15.25,1.76,.08,.94);
 for(let i=0;i<4;i++)lobby.box(i%2?teal:oak,-.9+i*.36,1.15,15.08,.32,.30,.41);
 const tinyDoor=lobby.part(atrium,brass,-.1,1.20,15.46,.23,.36,.05);
 lobby.sign(line('title'),line('tiny'),-.3,1.94,14.82,0,2.4);
 lobby.box(0x263935,-2.8,1.27,13.77,1.65,2.54,.07);
 lobby.box(brass,-2.8,.06,14.15,1.67,.10,.64);
 const entryDoor=lobby.part(atrium,teal,-2.8,1.29,13.86,1.65,2.58,.13);
 lobby.sign(line('enter'),line('exhibit'),-2.8,2.96,13.88,0,2.1);
 for(const x of [-3.72,-1.88])lobby.box(iron,x,1.35,13.82,.14,2.7,.25,true);
 lobby.finish();
 for(const r of exhibitRooms){
   const b=r.bounds,x=b.minX+4,z=b.minZ+4;
   box(r.color,x,-.07,z,8,.14,8);box(0x7c887c,x,3.52,z,8,.12,8);
   for(const off of [-2.25,2.25])box(paper,x+off,3.41,z,.19,.10,2.25);
   sign(r.name,line('exhibit'),x-1.8,2.89,b.minZ+.13,0,2.7);
 }
 wallZ(-43,-8,24,iron);wallZ(-27,-8,24,iron);wallX(-8,-43,-27,iron);
 wallX(24,-43,-35,iron);
 function divide(axis:'x'|'z',at:number,lo:number,hi:number){
   const d=exhibitDoors.find(d=>d.axis===axis&&d.position[axis]===at&&(axis==='x'?d.position.z:d.position.x)>lo&&(axis==='x'?d.position.z:d.position.x)<hi);
   const wall=axis==='x'?wallX:wallZ;
   if(!d){wall(at,lo,hi,iron);return;}
   const mid=axis==='x'?d.position.z:d.position.x;
   if(d.id==='studioStore74'){
     box(iron,at,.56,(lo+mid-1.2)/2,.18,1.12,mid-1.2-lo,true);
     box(iron,at,2.98,(lo+mid-1.2)/2,.18,.72,mid-1.2-lo);
     box(brass,at,1.9,lo+1.35,.11,1.55,.08);
   }else wall(at,lo,mid-1.2,iron);
   wall(at,mid+1.2,hi,iron);
   box(iron,d.position.x,3.08,d.position.z,axis==='x'?.18:2.4,.62,axis==='x'?2.4:.18);
 }
 for(const x of [0,8,16])for(const z of [-43,-35])divide('x',x,z,z+8);
 for(const x of [-8,0,8,16])divide('z',-35,x,x+8);
 function desk(x:number,z:number,w:number){box(oak,x,.85,z,w,.16,.8,true);for(const side of [-1,1])box(iron,x+side*(w/2-.15),.40,z,.16,.8,.61,true);}
 function board(id:Spot,yaw=0,w=1.85){const t=spots[id];sign(t.label,line('exhibit'),t.x-.34*Math.sin(yaw),1.94,t.z-.34*Math.cos(yaw),yaw,w);}
 function group(name:string,x:number,z:number){const g=new THREE.Group();g.name=name;root.add(g);g.position.set(x,0,z);return g;}
 desk(-2,-27.84,2.15);box(paper,-2,.96,-27.9,.68,.07,.43);board('guest',Math.PI);
 box(teal,-6.7,1.22,-27.15,1.65,2.44,.16);board('back',Math.PI);
 desk(-5.7,-41.88,2.4);box(paper,-5.7,.97,-41.88,1.64,.08,.67);board('plans');
 for(const x of [-6.4,-3.2,-1.5]){box(oak,x,1.94,-42.82,1.18,.93,.1);box(paper,x,1.94,-42.75,1.01,.73,.06);}
 desk(5.45,-40.55,2.4);box(paper,5.45,.98,-40.55,2.12,.09,.78);
 const module=part(root,teal,5.3,1.15,-40.55,.61,.29,.13),miniTwin=part(root,brass,6.03,1.17,-40.52,.10,.33,.12);
 board('model');const realPartition=part(root,teal,9.1,1.34,-41.4,.19,2.65,1.37);
 const realBounds=kit.bounds(9.1,1.34,-41.4,.19,2.65,1.37);kit.colliders.push(realBounds);
 for(const z of [-41.1,-40.85])box(iron,11.4,.021,z,4.9,.042,.045);
 for(const x of [11.87,12.13])box(brass,x,.025,-40.05,.049,.04,1.58);
 for(const x of [11.7,12.3])box(paper,x,.04,-39.27,.10,.055,.77);
 const rack=group(line('rack'),9.65,-41.02),rackBounds=new THREE.Box3();kit.colliders.push(rackBounds);
 for(const a of [-.84,.84])for(const b of [-.18,.18]){
   part(rack,iron,a,.97,b,.08,1.65,.08);part(rack,ink,a,.14,b,.17,.24,.15);
 }
 for(const y of [.37,.94,1.55]){part(rack,oak,0,y,0,1.83,.10,.5);for(const xx of [-.55,-.08,.46])part(rack,y>.95?teal:oak,xx,y+.21,0,.39,.35,.32);}
 for(const x of [9.7,12.8]){box(iron,x,.53,-36.6,.43,1.05,.42,true);box(brass,x,1.12,-36.6,.60,.12,.12);}
 // Two geared handles drive opposite ends of the same rail.
 for(const x of [9.7,12.8]){
   box(iron,x,.055,-38.75,.05,.075,3.85);part(root,brass,x,1.15,-36.64,.11,.40,.12).rotation.z=.64;
 }
 board('rack',Math.PI);board('pullHandle',Math.PI);
 for(const off of [-.17,.17])box(paper,shoe.x+off,.035,shoe.z,.17,.05,.39);
 sign(line('mark'),line('boss'),12,2.54,-35.17,Math.PI,2.65);
 const tape=part(root,brass,12,.13,-40.15,.12,.075,2),shadow=part(root,ink,12,.03,-39.9,.18,.025,3);
 function figure(name:string,color:number,x:number,z:number){
   const g=group(name,x,z);
   for(const a of [-1,1]){part(g,ink,a*.135,.43,0,.20,.82,.23);part(g,color,a*.32,1.12,0,.15,.62,.20);}
   part(g,color,0,1.11,0,.56,.73,.36);part(g,0xc8b897,0,1.72,0,.38,.43,.33);
   part(g,ink,0,1.95,-.03,.41,.095,.35);
   for(const a of [-1,1])part(g,ink,a*.083,1.76,.17,.052,.038,.018);return g;
 }
 const foreman=figure(line('boss'),0x726651,12,-42.25);part(foreman,brass,0,1.95,.08,.55,.095,.55);
 const twin=figure(line('twin'),0x446e72,5.9,-40.58);twin.scale.setScalar(.34);twin.position.y=1.04;
 const arm=part(twin,brass,-.42,1.11,.04,.16,.57,.16);
 desk(20,-41.92,2.6);box(brass,20,.98,-41.92,1.57,.09,.61);board('plate');
 for(let j=0;j<4;j++)box(j%2?oak:paper,22.9,.23+j*.30,-42.15,1.07,.28,.71,true);
 // Alternating fins leave a walkable S-bend between the two permanent landmarks.
 box(teal,2.8,1,-32.26,.20,2,2.38,true);box(iron,5.75,.84,-30.95,.20,1.68,1.91,true);
 for(let i=0;i<8;i++)box(i%2?paper:ink,1.07+i*.26,1.52,-27.28,.265,.15,.16);
 board('pipe',Math.PI);for(let j=0;j<4;j++)box(paper,5.8,.033,-28.9+j*.16,.15+j*.23,.045,.14);
 box(brass,4.9,1.12,-34.65,.12,.54,.15);board('hook');
 desk(10.35,-33.93,1.57);board('furniture');desk(13.75,-33.93,1.58);board('photo');
 desk(14,-27.9,1.8);board('ledger',Math.PI);box(paper,14,.98,-27.89,.68,.045,.46);
 const furniture=group(line('rest'),12,-31),bench=part(furniture,teal,-.8,.49,0,1.09,.39,.47);
 const table=part(furniture,oak,.48,.74,0,.84,.18,.79),flask=part(furniture,0xb3d4c9,.8,1.03,.10,.18,.56,.18);
 const reflection=figure(line('ratih'),0x4e7975,12.9,-31.7);reflection.scale.setScalar(.75);
 // Furniture marks remain in place as the pieces are moved.
 for(const [x,z] of [[11.2,-30.35],[12.48,-31],[12.8,-30.35]]){
   for(const side of [-1,1])box(paper,x+side*.20,.018,z,.055,.036,.34);
 }
 const foldingLeaf=part(root,teal,3.55,1.23,-32.52,1.31,2.46,.14);
 const foldBounds=new THREE.Box3();kit.colliders.push(foldBounds);
 const steel=new THREE.Mesh(new THREE.CylinderGeometry(.14,.12,.46,12),new THREE.MeshStandardMaterial({color:0x9fbbb5,roughness:.21,metalness:.5}));
 furniture.add(steel);
 const flaskPortrait=part(furniture,oak,.8,1.08,.21,.065,.10,.018);
 const photoCover=part(root,oak,13.75,1.12,-33.90,.67,.09,.44);
 desk(20,-33.96,2);board('hinges');
 for(const [id,z] of [['publicStair',-32.3],['staffStair',-29.8]] as const){
   for(let j=0;j<4;j++)box(j%2?oak:brass,22.1+j*.42,.044+j*.025,z,.4,.08,1.13);
   board(id,-Math.PI/2);
 }
 for(const z of [-34.8,-32,-29.5,-27.2])box(iron,23.84,1.28,z,.13,2.55,.11,true);
 box(iron,23.82,1.05,-31,.15,.1,7.7,true);
 box(0x435952,29,-2.85,-31,10,.17,12);box(0x66766e,34,0,-31,.20,7,14);
 const visitor=figure(line('visitor'),0x687e93,-6.85,-37.65),worker=figure(line('worker'),0x526b66,9.6,-28.45);
 const lunch=part(root,red,10.25,.85,-28.55,.47,.22,.32);box(oak,10.1,.68,-28.43,1.3,.13,.7,true);
 sign('R. Wulandari',line('ratih'),-7.83,1.8,-37,Math.PI/2,1.6);
 const balconyVisitor=figure(line('visitor'),0x687e93,27.4,-32.5),balconyWorker=figure(line('worker'),0x526b66,27.4,-29.2);
 balconyVisitor.position.y=balconyWorker.position.y=-2.77;
 const ids=Object.keys(spots) as Spot[];
 const targets:Interactable[]=ids.map(id=>{const p=spots[id];return {id:'exhibit74_'+id,label:p.label,shortLabel:p.label,hint:'E / Interaksi',position:new THREE.Vector3(p.x,p.y,p.z),radius:1.80,enabled:false,onInteract:()=>onUse(id)};});
 kit.finish();
 let last:ExhibitState|undefined,lastRoom='',time=0,armed=false,grace=0,frame='';
 let tapTime=0,tapped:Copy|undefined;
 function tap(k:Copy){tapped=k;tapTime=.95;}
 function update(active:boolean,dt:number,s:ExhibitState,p:{x:number;z:number},visualDt=dt):'caught'|'pass'|undefined{
   const room=getRoomAt(p.x,p.z),inside=inExhibit(room);
   if(last!==s||room!==lastRoom){armed=false;time=0;grace=0;frame='';tapTime=0;}last=s;lastRoom=room;
   root.visible=active&&inside;atrium.visible=active&&room==='atrium';
   const key=[active,room,s.step,s.tiny,s.choice,s.landing].join('|');
   if(key!==frame){
    frame=key;
    ids.forEach((id,i)=>targets[i].enabled=active&&spots[id].room===room&&id!=='clear'&&
      (id!=='enter'||s.tiny)&&(id!=='publicStair'||s.choice==='gallery')&&(id!=='staffStair'||s.choice==='staff')&&
      (id!=='visitor'||s.choice==='gallery'&&s.landing)&&(id!=='worker'||s.choice==='staff'&&s.landing));
   }
   if(!active)return;
   tinyDoor.rotation.y=s.tiny?-1.35:0;entryDoor.position.x=s.tiny?-4.26:-2.8;
   if(!inside)return;
   time+=dt;tapTime=Math.max(0,tapTime-visualDt);
   module.rotation.y=s.module*Math.PI/2;realPartition.position.z=-41.35+(s.module===1?-1.22:s.module===2?.58:0);
   realBounds.setFromCenterAndSize(realPartition.position,realPartition.scale);
   miniTwin.position.x=6.0+(1-s.twin)*.25;twin.position.x=5.9+(1-s.twin)*.38;arm.rotation.z=(1-s.twin)*.62;
   rack.position.set(9.65+s.rail*1.175,0,s.side&&s.rail===2?-39.35:-41.02);
   rackBounds.min.set(rack.position.x-.94,.04,rack.position.z-.29);rackBounds.max.set(rack.position.x+.94,1.87,rack.position.z+.29);
   const phase=time%8,reach=phase<3?.15:phase<4?.15+(phase-3)*5:phase<5.55?5.15:Math.max(.15,5.15-(phase-5.55)*4);
   tape.scale.z=reach;tape.position.z=-42.05+reach/2;tape.visible=room==='store74'&&s.step===4;
   shadow.visible=tape.visible&&phase>2&&phase<5.55;foreman.visible=room==='store74'&&(s.step>4||s.step===4&&phase>=2.9);foreman.position.x=12+Math.sin(time*.7)*.17;
   bench.position.z=(s.bench-1)*.65;table.position.z=(s.table-1)*.65;flask.position.z=(s.flask-1)*.65;
   const matched=Number(s.bench===goalFurniture.bench)+Number(s.table===goalFurniture.table)+Number(s.flask===goalFurniture.flask);
   reflection.visible=s.step>=8;reflection.scale.setScalar(.12+.18*matched);reflection.position.y=.66-.13*matched;
   flask.rotation.z=s.step===8?Math.sin(time*4)*.085:0;photoCover.rotation.x=s.step>=9?-.8:0;
   foldingLeaf.rotation.y=(s.twin-1)*Math.PI/2;
   const half=s.twin===1?{x:.655,z:.07}:{x:.07,z:.655};
   foldBounds.min.set(3.55-half.x,0,-32.52-half.z);foldBounds.max.set(3.55+half.x,2.46,-32.52+half.z);
   const wobble=tapTime?Math.sin(tapTime*34)*.07:0;
   bench.rotation.z=tapped==='tapBench'?wobble:0;table.rotation.z=tapped==='tapTable'?wobble:0;
   steel.position.copy(flask.position);steel.rotation.z=flask.rotation.z+(tapped==='tapFlask'?wobble:0);
   flaskPortrait.position.z=flask.position.z+.145;flaskPortrait.visible=s.step>=8&&matched>0;
   twin.visible=s.step>=6;visitor.visible=s.choice==='gallery';worker.visible=lunch.visible=s.choice==='staff';
   balconyVisitor.visible=(s.choice??s.hinge)==='gallery';balconyWorker.visible=(s.choice??s.hinge)==='staff';
   if(!dt||room!=='store74'||s.step!==4)return;
   grace=Math.max(0,grace-dt);
   if(Math.hypot(p.x-shoe.x,p.z-shoe.z)<.94){
     armed=true;
     if(phase>=5.55||phase<2)grace=3;
   }
   // The wide rack blocks the foreman's line of sight while the player stays in its shadow.
   const cover=p.z>rack.position.z+.25&&Math.abs(p.x-rack.position.x)<1.04;
   if(phase>=3.9&&phase<5.55&&grace===0&&p.x>11&&p.x<14.9&&!cover){armed=false;time=0;return 'caught';}
   if(armed&&p.x>=14.72&&Math.abs(p.z+39)<1.35){armed=false;return 'pass';}
 }
 const target=new THREE.Vector3();
 function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
  if(!root.visible)return null;
  for(const [g,room,id,h] of [[foreman,'store74','foreman74',1.65],[twin,'studio74','model_twin74',.55],[reflection,'rest74','ratih74',.6]] as const){
    if(g.visible&&room===lastRoom&&checkAnomalyPhotoFraming({camera,target:target.copy(g.position).add(new THREE.Vector3(0,h,0)),colliders,hasAnomaly:true,maxDistance:8,ndcMargin:.65}).captured)return {id,title:g.name,category:'horror' as const};
  }return null;
 }
 const cue=()=>lastRoom!=='store74'||last?.step!==4?undefined:time%8<2||time%8>=5.55?'retract' as const:time%8<3.9?'warning' as const:'extended' as const;
 return {cue,tap,hasCover:()=>armed,interactables:targets,colliders:[...kit.colliders,...lobby.colliders],update,photoSubject};
}
