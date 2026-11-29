import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import {getRoomAt} from './rooms';
import {sites,trainingRooms,trainingDoors,inTraining,type Station} from './training-layout';
import {line} from './training-script';
import type {TrainingState,TrainingSenses} from './training-case';
import type {Interactable} from './types';

const iron=0x344541,wood=0x8a6445,brass=0xd8ad54,paper=0xe8ddae,teal=0x5c9a92,blue=0x80cdff;
type Footfall={x:number;z:number;t:number};
export function buildTraining(scene:THREE.Scene,use:(id:Station)=>void){
  const root=new THREE.Group(),office=new THREE.Group();
  root.name=line('title');scene.add(root,office);
  const {box,part,sign,wallX,wallZ,finish,colliders}=createRoomScenery(root);
  const entry=createRoomScenery(office);
  entry.box(iron,2.22,1.3,-9.32,1.53,2.6,.18);
  for(const x of [1.85,2.59])entry.box(0x78908a,x,1.25,-9.19,.69,2.4,.06);
  entry.sign(line('service'),line('title'),2.48,2.92,-9.12,0,2.75);
  entry.box(wood,3.5,.86,-9.03,.9,.20,.65,true);entry.box(brass,3.5,1,-8.96,.55,.055,.36);
  entry.finish();
  const concrete=0x688178;
  for(const room of trainingRooms){
    const {minX,maxX,minZ,maxZ}=room.bounds,x=(minX+maxX)/2,z=(minZ+maxZ)/2;
    if(room.id!=='bridge73')box(room.color,x,-.09,z,8,.18,8);
    box(0x7a897c,x,3.50,z,8,.13,8);
    for(const off of [-2.3,2.3])box(paper,x+off,3.39,z,.23,.10,2.1);
    sign(room.name,line('service'),x-2,2.95,minZ+.115,0,2.65);
  }
  wallX(32,-43,-27,concrete);wallX(64,-35,-27,concrete);
  wallZ(-43,32,56,concrete);wallZ(-27,32,64,concrete);
  function dividingWall(axis:'x'|'z',at:number,lo:number,hi:number){
    const door=trainingDoors.find(d=>d.axis===axis&&d.position[axis]===at&&
      (axis==='x'?d.position.z:d.position.x)>lo&&(axis==='x'?d.position.z:d.position.x)<hi);
    const wall=axis==='x'?wallX:wallZ;
    if(!door){wall(at,lo,hi,concrete);return;}
    const mid=axis==='x'?door.position.z:door.position.x;
    wall(at,lo,mid-door.width/2,concrete);wall(at,mid+door.width/2,hi,concrete);
    box(iron,door.position.x,3.06,door.position.z,axis==='x'?.18:door.width,.65,axis==='x'?door.width:.18);
  }
  for(const x of [40,48,56])for(const z of [-43,-35])dividingWall('x',x,z,z+8);
  for(const x of [32,40,48,56])dividingWall('z',-35,x,x+8);
  const chair=(x:number,z:number)=>{
    box(wood,x,.52,z,.72,.16,.71,true);box(teal,x,.9,z-.30,.72,.73,.11,true);
    for(const a of [-.25,.25])for(const b of [-.22,.22])box(iron,x+a,.24,z+b,.08,.49,.08);
  };
  const desk=(x:number,z:number,w:number)=>{
    box(wood,x,.88,z,w,.14,.78,true);
    for(const a of [-1,1])box(iron,x+a*(w/2-.13),.42,z,.13,.84,.65,true);
  };
  // Reception counter, coat pegs and a bank of little brass mailbox doors.
  desk(36.8,-28.2,3.6);
  for(let i=0;i<8;i++)box(brass,33.5+(i%4)*.44,1.55+Math.floor(i/4)*.36,-27.15,.39,.30,.14);
  sign(line('back'),line('office'),32.22,2.05,-29,Math.PI/2,2.3);box(iron,32.35,1.28,-29,.21,2.45,1.65);
  for(const x of [42.4,44.4])for(const z of [-32.9,-29])chair(x,z);
  box(0xdcd9bf,47.84,2.06,-33.46,.085,1.32,2.15); // screen beside the door
  desk(46.35,-34.22,1.82);box(paper,46.3,1,-34.07,.61,.04,.38);
  desk(47.04,-28.46,1.15);box(brass,47.08,1.12,-28.5,.24,.33,.26);
  const beam=part(root,brass,44.9,.025,-31,.92,.035,7.5);
  const shadow=part(root,iron,44.26,.035,-31,.10,.04,7.45);
  desk(36,-42.1,6.68);desk(33.05,-36.4,1.35);box(paper,33.04,1,-36.47,.52,.04,.36);
  for(const x of [33.5,36,38.5]){
    box(iron,x,1.34,-42.18,.89,.71,.5);box(x===36?0x63bba4:0x49575a,x,1.36,-41.91,.73,.50,.04);
    box(iron,x,1,-41.82,.71,.045,.23);
  }
  desk(44,-42,6.6);
  for(const x of [41.5,44,46.5]){
    box(iron,x,1.12,-42,.75,.31,.46);
    for(let j=0;j<4;j++)box(paper,x-.21+j*.135,1.29,-41.98,.045,.08,.11);
  }
  for(const x of [41.5,46.5])for(let j=0;j<4;j++)box(0x51485b,x-.48+j*.29,2.38,-42.86,.16,.66,.19);
  const lampA=part(root,0x65e3a5,41.5,1.58,-42,.31,.22,.22),lampB=part(root,0xe77772,46.5,1.58,-42,.31,.22,.22);
  box(brass,51,.035,-30.5,1.5,.065,1.5);const padLight=part(root,0x9cf4c7,51,.076,-30.5,1.14,.03,1.14);
  box(iron,53.8,.65,-30.5,.64,1.3,.58,true);part(root,brass,53.8,1.42,-30.48,.11,.48,.13).rotation.z=.41;
  for(const x of [49.4,54.2])for(const z of [-27.62,-33.98])box(wood,x,.35,z,.69,.7,.62,true);
  for(let j=0;j<9;j++){
    const z=-34.06+j*.78;
    box(j===3?0x687d73:teal,63.49,1.19,z,.77,2.38,.73,true);
    box(brass,63.08,1.13,z+.18,.05,.18,.07);
    for(let k=0;k<3;k++)box(iron,63.085,1.85+k*.09,z,.03,.035,.39);
  }
  box(iron,58.2,1.28,-27.23,1.6,2.51,.23);
  desk(52,-42,6.6);
  for(const x of [49.6,52,54.4])box(brass,x,1.03,-42,.30,.17,.32);
  for(const x of [50.3,54.1]){
    desk(x,-36.07,1.6);box(iron,x,1.24,-36.1,.11,.48,.11);box(teal,x,1.52,-36.1,.24,.27,.22);
  }
  // The walkway is above a maintenance shaft. Its glass, railings and distant
  // windows give the two lanes depth while the ordinary footprint supports movement.
  const glazing=new THREE.MeshBasicMaterial({color:0x8bbcb9,transparent:true,opacity:.29,depthWrite:false});
  const glass=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),glazing,32);
  let pane=0;
  for(const z of [-42,-40,-38,-36])for(let x=56.5;x<64;x++){
    glass.setMatrixAt(pane++,new THREE.Matrix4().makeScale(.94,.055,1.94).setPosition(x,-.035,z));
  }
  root.add(glass);
  box(0x172b35,60,-3.45,-39,8,.16,8);
  for(let x=56;x<=64;x++)box(iron,x,-.13,-39,.075,.23,8);
  for(const z of [-43,-41,-39,-37,-35])box(iron,60,-.13,z,8,.23,.075);
  for(const z of [-42.8,-35.2]){
    box(iron,60,.99,z,8,.09,.09,true);
    for(let x=56.4;x<64;x+=1.55)box(iron,x,.49,z,.08,.98,.08);
  }
  for(const x of [56.15,58.7,61.25,63.85])box(iron,x,1.73,-42.93,.11,3.46,.13,true);
  for(const z of [-42.8,-40.25,-37.7,-35.15])box(iron,63.92,1.73,z,.14,3.46,.1,true);
  box(iron,63.91,.96,-39,.12,.12,8,true);
  box(0x24333f,60,1.2,-48,22,13,.3);
  box(0x24333f,70,1.2,-39,.3,13,19);
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const lit=(i+j)%3?0x526a70:0xc89e68;
    box(lit,53.6+i*2.5,-2.4+j*2.6,-47.79,.88,.72,.07);
    box(lit,69.76,-2.4+j*2.6,-46+i*2.5,.07,.72,.88);
  }
  for(let i=0;i<5;i++)box(i%2?teal:brass,57.2+i*1.4,-3.25,-40.8+i*.68,.7,.12,.3);
  const paths=[-40.7,-37.3].map((z,i)=>Array.from({length:7},(_,j)=>part(root,i?brass:blue,57+j,.083,z,.67,.05,.13)));
  function figure(parent:THREE.Group,color:number,kind:'instructor'|'trainee'|'voice'){
    const g=new THREE.Group();parent.add(g);g.name=line(kind);
    const skin=kind==='voice'?0xabbed1:0xc2beb1;
    part(g,color,0,1.09,0,.52,.77,.32);part(g,skin,0,1.72,0,.35,.46,.32);
    for(const a of [-1,1]){
      part(g,iron,a*.14,.41,0,.18,.82,.2);part(g,iron,a*.14,.08,.06,.22,.12,.32);
      part(g,color,a*.34,1.08,0,.14,.61,.17).rotation.z=a*.13;
    }
    if(kind==='instructor'){part(g,brass,.46,.9,.13,.06,1.35,.06).rotation.z=-.36;part(g,iron,0,1.97,0,.49,.07,.38);}
    if(kind!=='instructor'){
      for(const side of [-1,1])part(g,iron,side*.083,1.77,.163,.048,.035,.016);
      part(g,iron,0,1.61,.164,.077,.019,.012);
    }
    if(kind==='trainee'){part(g,paper,.15,1.29,.18,.10,.14,.025);part(g,iron,0,1.94,-.04,.37,.11,.34);}
    if(kind==='voice')for(const a of [-1,1])part(g,iron,a*.18,1.74,0,.11,.23,.25);
    return g;
  }
  const instructor=figure(root,0x574d40,'instructor');instructor.position.set(46.6,0,-33.72);
  const double=figure(root,0x557c87,'trainee');
  const voice=figure(root,0x776185,'voice');voice.position.set(45.35,0,-41.6);
  const bridgeGuides=[figure(root,0x537585,'trainee'),figure(root,0x574d40,'instructor')];
  const riders=[figure(office,0x537585,'trainee'),figure(office,0x574d40,'instructor')];
  riders.forEach(g=>g.position.set(1.12,0,-8.37));
  const ids=Object.keys(sites) as Station[];
  const interactables:Interactable[]=ids.map(id=>{
    const s=sites[id];
    if(s.room!=='office'&&!['back','plate'].includes(id)){
      const yaw=['fina','idris','seat','otherSeat','stripe','shortcut'].includes(id)?Math.PI:id==='witness'||id==='exit'?-Math.PI/2:0;
      const z=s.z-.32*Math.cos(yaw),x=s.x-.32*Math.sin(yaw);
      sign(s.label,id==='seat'||id==='otherSeat'?line('seats'):line('title'),x,1.95,z,yaw,1.55);
    }
    return {id:'training73_'+id,label:s.label,shortLabel:s.label,hint:'E / Interaksi',position:new THREE.Vector3(s.x,s.y,s.z),radius:1.75,enabled:false,onInteract:()=>use(id)};
  });
  finish();
  const senses:TrainingSenses={crossed:false,echo:false,bridgeCrossed:false};
  let lastRoom='',lastState:TrainingState|undefined,clock=0,west=false,echoUntil=-1,recordAt=-1,playAt=-10,pulse=-1;
  let history:Footfall[]=[];
  const playback=()=>{playAt=clock;pulse=-1;};
  function update(active:boolean,dt:number,s:TrainingState,p:{x:number;z:number;yaw:number},crouching:boolean){
    const room=getRoomAt(p.x,p.z),inside=inTraining(room),changed=lastState!==s||lastRoom!==room;
    root.visible=active&&inside;office.visible=active&&room==='office';
    if(changed||!active){
      history=[];echoUntil=-1;recordAt=-1;west=false;senses.crossed=false;senses.bridgeCrossed=false;
      if(lastState!==s||room!=='booth73')playAt=-10;
    }
    lastState=s;lastRoom=room;
    for(let i=0;i<ids.length;i++){
      const id=ids[i];
      interactables[i].enabled=active&&sites[id].room===room&&(id!=='ride'||s.step>0)&&(id!=='invite'||s.step===0);
    }
    riders.forEach((g,i)=>g.visible=s.step===10&&i===(s.passenger==='fina'?0:1));
    if(!active||!inside)return;
    clock+=dt;
    const phase=clock%5.5,bright=phase>=2.35&&phase<3.85;
    beam.visible=bright;shadow.visible=phase>=1.6&&phase<3.85;
    instructor.rotation.y=-.75+Math.sin(clock*1.15)*.46;
    if(room==='class73'&&s.step===5&&dt>0){
      if(p.x<43.45)west=true;
      const covered=crouching&&Math.min(Math.abs(p.z+29),Math.abs(p.z+32.9))<1.24;
      if(bright&&Math.abs(p.x-44.9)<.47&&!covered){west=false;senses.crossed=false;return 'caught';}
      if(west&&p.x>45.55)senses.crossed=true;
    }
    const age=clock-playAt;
    lampA.visible=age>=0&&age<.55;lampB.visible=(age>=1&&age<1.36)||(age>=1.65&&age<2.01);
    voice.visible=room==='booth73'&&(s.listened||age<3);voice.rotation.y=Math.sin(clock*.8)*.3;
    if(room==='booth73'&&age<2.1&&dt>0){
      const next=age>=1.65?2:age>=1?1:0;
      if(next>pulse){pulse=next;return 'knock';}
    }
    double.visible=room==='sim73';
    if(room==='sim73'){
      if(dt>0&&(recordAt<0||clock-recordAt>=.08)){history.push({x:p.x,z:p.z,t:clock});recordAt=clock;}
      while(history.length>1&&history[1].t<=clock-2)history.shift();
      const echo=history[0],mature=echo&&clock-echo.t>=1.9;
      double.position.set(mature?echo.x:49.3,0,mature?echo.z:-32.7);
      if(mature&&Math.hypot(echo.x-51,echo.z+30.5)<.83)echoUntil=clock+1.5;
      senses.echo=clock<=echoUntil&&Math.hypot(p.x-51,p.z+30.5)>.90;
      padLight.visible=clock<=echoUntil;
    }else senses.echo=false;
    const lane=s.passenger==='idris'?1:0;
    paths.forEach((row,i)=>row.forEach(light=>light.visible=!!s.passenger&&i===lane));
    bridgeGuides.forEach((g,i)=>{g.visible=!!s.passenger&&i===lane;g.position.set(63.15,0,i?-36.9:-41.1);g.rotation.y=-Math.PI/2;});
    if(room==='bridge73'&&s.step===9&&dt>0){
      const correct=lane?p.z>-38.7:p.z<-39.3;
      if(p.x>58.4&&p.x<61.5&&!correct){senses.bridgeCrossed=false;return 'slip';}
      if(p.x>=61.5&&correct)senses.bridgeCrossed=true;
    }
  }
  const subjects=[
    {actor:instructor,room:'class73',id:'training_instructor73'},
    {actor:double,room:'sim73',id:'training_trainee73'},
    {actor:voice,room:'booth73',id:'training_voice73'},
  ];
  const aim=new THREE.Vector3();
  function photoSubject(camera:THREE.PerspectiveCamera,obstacles:THREE.Box3[]){
    if(!root.visible)return null;
    for(const {actor,room,id} of subjects){
      if(lastRoom!==room||!actor.visible)continue;
      aim.copy(actor.position).y+=1.55;
      if(checkAnomalyPhotoFraming({camera,target:aim,colliders:obstacles,hasAnomaly:true,maxDistance:8,ndcMargin:.63}).captured)
        return {id,title:actor.name,category:'horror' as const};
    }
    return null;
  }
  return {colliders:[...colliders,...entry.colliders],interactables,update,senses,playback,photoSubject};
}
